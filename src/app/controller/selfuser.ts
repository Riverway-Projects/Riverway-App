import { Participant } from "./participant";
import { ApiService } from '../service/api.service';
import { ContextService } from "../service/context.service";
import { LoggerService } from '../service/logger/logger.service';
import { Injector } from '@angular/core';
import { PeerConnection } from "./peerconnection";
import { Subject, of } from 'rxjs';
import { Peermanager } from './peermanager';
import { CommonService } from '../service/common.service';

export class SelfUser extends Participant {

  common: CommonService;
  approvalStatusObs = new Subject();
  cwindow: any = window;

  constructor(selfUser, meetingUUID, inject: Injector, meetingFacade) {
    super(selfUser, meetingUUID, inject, meetingFacade);
    this.participant['isSelf'] = true;
    this.participant['state'] = {};

    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.logger = inject.get(LoggerService);
    this.appContext.selfUserRef = this;
    this.common = inject.get(CommonService);

    this.common.hostWantsTounMuteObs.subscribe((data: any) => {
      if (data.stats && !data.fromRTC) {
        this.toggleAV(data.toggleType);
      }
    })

    setInterval(() => {
      let videoStatus = this.appContext.localStream.getVideoTracks()[0]?.enabled;
      let audioStatus = this.appContext.localStream.getAudioTracks()[0]?.enabled;
      this.rtc.sendPeerStatus({ audioStatus: audioStatus, videoStatus: videoStatus, userName: this.userName });
    }, 5000)
  }

  onTrack() {
    return of(this.appContext.localStream)
  }

  setasHost() {
    this.participant['isHost'] = true;
  }

  async toggleAV(type) {
    this.appContext.toggleAVPending = true;
    console.log("toggle Av self user..", this.peermanager.peers, this.appContext.localStream.getVideoTracks(), type)
    if (type == 'video' && this.appContext.localStream.getVideoTracks().length) {
      console.log("to do toggle  ..", this.participant.state)
      this.appContext.localStream.getVideoTracks()[0].enabled = !this.appContext.localStream.getVideoTracks()[0]?.enabled;
      this.participant.state.videoActive = !this.participant.state.videoActive;

      if (this.appContext.peermanager && this.appContext.peermanager.peers) {
        Object.keys(this.appContext.peermanager.peers).map(async userUUID => {
          let pc = this.appContext.peermanager.peers[userUUID].connection;
          if (pc) {
            let sender = pc.getSenders().filter(sender => sender.track && sender.track.kind == 'video')[0]
            if (sender) {
              sender.track.enabled = this.participant.state.videoActive
            }
          }
          console.log("+++ PEER CONNECTION", pc)
        })
      }

      console.log("toggle done ..", this.participant.state)
      this.logger.info("Facade", `Toggle Video ${this.participant.state.videoActive}`, { videoActive: this.participant.state.videoActive }, this.meetingUUID);
      setTimeout(() => {
        this.appContext.toggleAVPending = false;
      }, 200);
    } else if(type == 'audio' && this.appContext.localStream.getAudioTracks().length) {
      console.log("to do toggle  ..", this.participant.state)
      this.appContext.localStream.getAudioTracks()[0].enabled = !this.appContext.localStream.getAudioTracks()[0].enabled;

      if(this.appContext.audioLevelCtx) {
        if(this.appContext.localStream.getAudioTracks()[0].enabled) {
          this.appContext.audioLevelCtx.resume();
        } else {
          this.appContext.audioLevelCtx.suspend();
        }
      } else {
        this.appContext.createAudioMeter();
      }
      

      this.participant.state.micActive = !this.participant.state.micActive;

      // if (this.appContext.peermanager && this.appContext.peermanager.peers) {
      //   Object.keys(this.appContext.peermanager.peers).map(async userUUID => {
      //     let pc = this.appContext.peermanager.peers[userUUID].connection;
      //     if (pc) {
      //       let sender = pc.getSenders().filter(sender => sender.track && sender.track.kind == 'audio')[0]
      //       if (sender) {
      //         sender.track.enabled = this.participant.state.micActive
      //       }
      //     }
      //     console.log("+++ PEER CONNECTION", pc)
      //   })
      // }

      console.log("toggle done ..", this.participant.state)
      this.logger.info("Facade", `Toggle Audio ${this.participant.state.micActive}`, { micActive: this.participant.state.micActive }, this.meetingUUID);
      setTimeout(() => {
        this.appContext.toggleAVPending = false;
      }, 200);
    }


    this.dispatchOutgoing();
  }

  dispatchOutgoing() {
    this.rtc.userStateChange({ data: this.participant.state }, function () { })
    console.log(this.meetingUUID, this.participant);
    this.userStateChangeObs.next(this.participant);
  }

  userStateChangeObsListener() {
    return super.userStateChangeObsListener();
  }

  //work in progress
  sendApprovalRequest() {
    this.participant.state.approval = "awaiting";
    //this.rtc.app({ data: this.participant.state }, function () { })
    console.log(this.meetingUUID, this.participant);
  }

  //work in progress
  approvalStatusListener() {
    this.rtc.approvalStatusListener().subscribe((data) => {
      console.log("Approval Status received ..", data);
      this.participant.state.approval = data['approval'];
      this.approvalStatusObs.next(this.participant);
    });
  }

  setAV(audioKind: Boolean, videoKind: Boolean) {
    this.participant.state.micActive = audioKind;
    this.participant.state.videoActive = videoKind;
    this.dispatchOutgoing();
  }

  isSelf() {
    return true;
  }

  renameUser(fname) {
    let userData = { ...this.participant, userName: fname }
    this.apiService.updateUserMeetingState(this.meetingUUID, userData).subscribe((data) => {
      if (this.appContext.currentUser) {
        this.appContext.currentUser.userName = fname
      }
      this.participant.userName = fname
      this.rtc.userStateChange({ type: 'name-change', data: this.participant }, function () { })
    });

    return true;
  }

  updateDisplayPicture() {
    this.rtc.userStateChange({ type: 'profile-change', data: this.participant }, function () { })
    console.log("+++ updated", this.participant)
    return true;
  }
}
