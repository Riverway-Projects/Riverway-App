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
    await this.peermanager.toggleAV(type);
    this.dispatchOutgoing(); 
  }

  setSelfAVState() {
    this.micState =
      !this.peermanager.jPeer.audioRoom.audioHandle.isAudioMuted();
    this.videoState =
      !this.peermanager.jPeer.videoRoom.videoHandle.isVideoMuted();
  }

  dispatchOutgoing() {
    this.rtc.userStateChange(
      {
        type: "av-change",
        data: { videoState: this.videoState, micState: this.micState },
        videoInfo: this.videoState
          ? {
              janus_isPublishing:
                this.appContext.currentUser.janus_isPublishing,
              janus_jUserId: this.appContext.currentUser.janus_jUserId,
              janus_jUserPvtId: this.appContext.currentUser.janus_jUserPvtId,
            }
          : undefined,
      },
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

  setAV(audioKind: boolean, videoKind: boolean) {
    alert(0);
    this.micState = audioKind;
    this.videoState = videoKind;
    this.dispatchOutgoing();
  }

  isSelf() {
    return true;
  }

  renameUser(fname) {
    // let userData = { ...this.participant, userName: fname };
    // this.apiService
    //   .updateUserMeetingState(this.meetingUUID, userData)
    //   .subscribe((data) => {
    //     if (this.appContext.currentUser) {
    //       this.appContext.currentUser.userName = fname;
    //     }

    //   });

    this.participant.userName = fname;
    this.rtc.userStateChange(
      { type: "name-change", data: fname },
      function () {}
    );

    return true;
  }

  sendProfilePicUpdate(data) {
    this.rtc.userStateChange({ type: "profile-change", data }, function () {});
    return true;
  }
}
