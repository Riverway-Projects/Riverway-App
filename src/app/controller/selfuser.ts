import { Participant } from "./participant";
import { ApiService } from '../service/api.service';
import { ContextService } from "../service/context.service";
import { LoggerService } from '../service/logger/logger.service';
import { Injector } from '@angular/core';
import { PeerConnection } from "./peerconnection";
import { Subject, of } from 'rxjs';
import { Peermanager } from './peermanager';

export class SelfUser extends Participant {

  approvalStatusObs = new Subject();

  constructor(selfUser, meetingUUID, inject: Injector) {
    super(selfUser, meetingUUID, inject);
    this.participant['isSelf'] = true;
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.logger = inject.get(LoggerService);
  }

  onTrack() {
    return of(this.appContext.localStream)
  }

  setasHost() {
    this.participant['isHost'] = true;
  }

  async toggleAV(type) {
    console.log("toggle Av self user..", this.peermanager.peers)
    if (type == 'video') {
      for (let userUUID in this.peermanager.peers) {
        let pc = this.peermanager.peers[userUUID]
        console.log("+++ PEER", pc, userUUID);

        if (pc) {
          let sender = pc.getVideoSender();

          if (this.appContext.localStream.getVideoTracks().length && this.appContext.localStream.getVideoTracks()[0].enabled) {
            pc.connection.removeTrack(sender);
            this.appContext.localStream.getVideoTracks().forEach(track => {
              track.stop();
              this.appContext.localStream.removeTrack(track);
            });
          } else {

            let constraints: any = {
              video: { width: 480, height: 360, frameRate: { max: 24 } }
            };

            navigator.mediaDevices
              .getUserMedia(constraints)
              .then((stream) => {
                stream.getVideoTracks().forEach(track => this.appContext.localStream.addTrack(track))
                this.appContext.localStream
                  .getVideoTracks()
                  .forEach((track) => {
                    pc.connection.addTrack(track, this.appContext.localStream)
                    console.log("++++ AUDIO TRACK ADDED ", track, pc.connection.getSenders())
                  });
              })


          }
        }
      }

    } else {
      console.log("to do toggle  ..", this.participant.state)

      for (let userUUID in this.peermanager.peers) {
        let pc = this.peermanager.peers[userUUID]
        console.log("+++ PEER", pc, userUUID);

        if (pc) {
          let sender = pc.getAudioSender();

          if (this.appContext.localStream.getAudioTracks().length && this.appContext.localStream.getAudioTracks()[0].enabled) {
            pc.connection.removeTrack(sender);
            this.appContext.localStream.getAudioTracks().forEach(track => {
              track.stop();
              this.appContext.localStream.removeTrack(track);
            });
          } else {

            let constraints: any = {
              audio: true
            };

            navigator.mediaDevices
              .getUserMedia(constraints)
              .then((stream) => {
                stream.getAudioTracks().forEach(track => this.appContext.localStream.addTrack(track))
                this.appContext.localStream
                  .getAudioTracks()
                  .forEach((track) => {
                    pc.connection.addTrack(track, this.appContext.localStream)
                    console.log("++++ AUDIO TRACK ADDED ", track, pc.connection.getSenders())
                  });
              })


          }
        }
      }

      // if (this.appContext.localStream.getAudioTracks().length) {
      //   this.appContext.localStream.getAudioTracks()[0].enabled = !this.appContext.localStream.getAudioTracks()[0].enabled
      //   this.participant.state.micActive = this.appContext.localStream.getAudioTracks()[0].enabled
      //   console.log("toggle done ..", this.participant.state)
      // }
    }
    this.dispatchOutgoing();
  }

  dispatchOutgoing() {
    this.rtc.userStateChange({ data: this.participant.state }, function () { })
    console.log(this.meetingUUID, this.participant);
    this.apiService.updateUserMeetingState(this.meetingUUID, this.participant).subscribe((data) => {
    });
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
    this.apiService.updateUserMeetingState(this.meetingUUID, this.participant).subscribe((data) => {

    });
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
}
