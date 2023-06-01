import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { ContextService } from "../service/context.service";
import { RtcService } from "../service/rtc.service";
import { environment } from "src/environments/environment";

@Component({
  selector: 'app-participants-list',
  templateUrl: './participants-list.component.html',
  styleUrls: ['./participants-list.component.scss'],
})
export class ParticipantsListComponent implements OnInit {
  @Input('selfUserData') selfUserData: any;
  @Input('meetingFacade') meetingFacade: any;
  @Input('participantCards') participantCards: any;
  @Input('meetingHandler') meetingHandler: any;
  @ViewChild("participantListDialog") participantListDialog;

  environment = environment;
  // participantsType = [{ label: "Active", value: "Active" }, { label: "Inactive", value: "Inactive" }];
  showParticipantsWindow: Boolean = false;
  // selectedParticipantType = "Active";

  showRenameBox;

  currentUser: any;
  Object = Object;

  meetingObj: any;
  participantObjs: any;

  constructor(public appContext: ContextService, public rtc: RtcService) { }

  ngOnInit() { }

  ngAfterViewInit() {
    let data = this.meetingFacade.getJSON();
    this.meetingObj = data.meeting;

    this.meetingFacade.stateChange.subscribe((data) => {
      this.meetingObj = data.meeting;
    })

    this.appContext.showParticipantWindow.subscribe((data: any) => {
      if (data === "show") {
        this.showParticipantsWindow = true;
        setTimeout(() => {
          this.participantListDialog.moveOnTop();
        }, 100);
      } else {
        this.showParticipantsWindow = false;
      }
    })
  }

  removeParticipant(userUUID, kind = 'block') {
    this.rtc.removeParticipant(userUUID, kind);
    this.meetingFacade.updateBlockUser(userUUID, kind);
  }

  privateChat(uuid: string) {
    this.meetingHandler.privateChat(uuid);
  }

  makeParticipantHost(uuid: string) { }

  hostMute(type, uuid) {
    this.meetingFacade.toggleAV(type, uuid);
  }

  showInvite() {
    this.appContext.showMeetingInvite = true;
    this.appContext.inviteMeetingDetails = this.appContext.currentMeeting;
  }

  hostMuteAll() { }

  hostUnMuteAll() { }

  setVolume() { }

  globalChat() { }

  ringUser() { }
}
