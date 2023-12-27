import { Participant } from "./participant";
import { ApiService } from "../service/api.service";
import { ContextService } from "../service/context.service";
import { LoggerService } from "../service/logger/logger.service";
import { Injector } from "@angular/core";
import { Subject, of } from "rxjs";
import { CommonService } from "../service/common.service";

export class SelfUser extends Participant {
  common: CommonService;
  approvalStatusObs = new Subject();
  cwindow: any = window;

  constructor(selfUser, meetingUUID, inject: Injector, meetingFacade) {
    super(selfUser, meetingUUID, inject, meetingFacade);
    this.participant["isSelf"] = true;
    this.participant["state"] = {};

    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.logger = inject.get(LoggerService);
    this.appContext.selfUserRef = this;
    this.common = inject.get(CommonService);

    this.common.hostWantsTounMuteObs.subscribe((data: any) => {
      if (data.stats && !data.fromRTC) {
        this.toggleAV(data.toggleType);
      }
    });
  }

  onTrack() {
    return of(this.appContext.localStream);
  }

  setasHost() {
    this.participant["isHost"] = true;
  }

  async toggleAV(type) {
    this.appContext.toggleAVPending = true;
    if (type == "video") {
      // if (type == 'video' && this.appContext.localStream.getVideoTracks().length) {
      // this.appContext.localStream.getVideoTracks()[0].enabled = !this.appContext.localStream.getVideoTracks()[0]?.enabled;

      // if (this.appContext.peermanager && this.appContext.peermanager.peers) {
      //   Object.keys(this.appContext.peermanager.peers).map(async userUUID => {
      //     let pc = this.appContext.peermanager.peers[userUUID].connection;
      //     if (pc) {
      //       let sender = pc.getSenders().filter(sender => sender.track && sender.track.kind == 'video')[0]
      //       if (sender) {
      //         sender.track.enabled = this.participant.state.videoActive
      //       }
      //     }
      //   })
      // }

      if (this.peermanager.jPeer?.videoRoom?.videoHandle) {
        // const isVideoMuted =
        //   this.peermanager.jPeer.videoRoom.videoHandle.isVideoMuted();

        // if (isVideoMuted) {
        //   this.peermanager.jPeer.videoRoom.videoHandle.unmuteVideo();
        // } else {
        //   this.peermanager.jPeer.videoRoom.videoHandle.muteVideo();
        // }

        // this.participant.state.videoActive = isVideoMuted;


        // detach video plugin, once video is turned off.
        await this.appContext.peermanager.detachVideoRoomAsPublisher();
        this.participant.state.videoActive = false;

        this.logger.info(
          "Facade",
          `Toggle Video ${this.participant.state.videoActive}`,
          { videoActive: this.participant.state.videoActive },
          this.meetingUUID
        );
      } else {
        await this.appContext.peermanager.attachVideoRoomAsPublisher();
        this.appContext.peermanager.joinJRoom(
          "vr",
          this.meetingFacade.meeting.otum
        );
        this.participant.state.videoActive = true;
      }

      this.appContext.toggleAVPending = false;
    } else if (type == "audio") {
      if (this.peermanager.jPeer?.audioRoom?.audioHandle) {
        const isAudioMuted =
          this.peermanager.jPeer.audioRoom.audioHandle.isAudioMuted();

        if (isAudioMuted) {
          this.peermanager.jPeer.audioRoom.audioHandle.unmuteAudio();
        } else {
          this.peermanager.jPeer.audioRoom.audioHandle.muteAudio();
        }

        this.participant.state.micActive = isAudioMuted;
        this.logger.info(
          "Facade",
          `Toggle Audio ${this.participant.state.micActive}`,
          { micActive: this.participant.state.micActive },
          this.meetingUUID
        );
      }

      this.appContext.toggleAVPending = false;
    } else {
      console.log("Audio handle not found.");
      this.appContext.showSnackBar(
        "error",
        "Audio handle error.",
        2000
      );

    }

    this.dispatchOutgoing();
  }

  setSelfAVState() {
    this.participant.state.micActive =
      !this.peermanager.jPeer.audioRoom.audioHandle.isAudioMuted();
    this.participant.state.videoActive =
      !this.peermanager.jPeer.videoRoom.videoHandle.isVideoMuted();

  }

  dispatchOutgoing() {
    this.rtc.userStateChange(
      { type: "av-change", data: this.participant.state, videoInfo: this.participant.state.videoActive ? { 
        janus_isPublishing: this.appContext.currentUser.janus_isPublishing,
        janus_jUserId: this.appContext.currentUser.janus_jUserId,
        janus_jUserPvtId: this.appContext.currentUser.janus_jUserPvtId,
       }: undefined },
      function () {}
    );
    this.userStateChangeObs.next(this.participant);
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
      this.participant.state.approval = data["approval"];
      this.approvalStatusObs.next(this.participant);
    });
  }

  setAV(audioKind: Boolean, videoKind: Boolean) {
    alert(0)
    this.participant.state.micActive = audioKind;
    this.participant.state.videoActive = videoKind;
    this.dispatchOutgoing();
  }

  isSelf() {
    return true;
  }

  renameUser(fname) {
    let userData = { ...this.participant, userName: fname };
    this.apiService
      .updateUserMeetingState(this.meetingUUID, userData)
      .subscribe((data) => {
        if (this.appContext.currentUser) {
          this.appContext.currentUser.userName = fname;
        }
        this.participant.userName = fname;
        this.rtc.userStateChange(
          { type: "name-change", data: fname },
          function () {}
        );
      });

    return true;
  }

  sendProfilePicUpdate(data) {
    this.rtc.userStateChange({ type: "profile-change", data }, function () {});
    return true;
  }
}
