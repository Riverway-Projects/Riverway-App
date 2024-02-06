import {
  Component,
  Input,
  OnInit,
  ViewChild,
} from "@angular/core";
import { ContextService } from "../service/context.service";
import { RtcService } from "../service/rtc.service";
import { environment } from "src/environments/environment";
import { Meeting } from "../controller/meeting";

@Component({
  selector: "app-participants-list",
  templateUrl: "./participants-list.component.html",
  styleUrls: ["./participants-list.component.scss"],
})
export class ParticipantsListComponent implements OnInit {
  @Input("meetingFacade") meetingFacade: Meeting;
  @ViewChild("participantListDialog") participantListDialog;

  environment = environment;
  showParticipantsWindow: Boolean = false;
  showRenameBox;
  Object = Object;
  constructor(public appContext: ContextService, public rtc: RtcService) {}

  ngOnInit() {}

  ngAfterViewInit() {
    let data = this.meetingFacade.getJSON();

    this.appContext.showParticipantWindow.subscribe((data: any) => {
      if (data === "show") {
        this.showParticipantsWindow = true;
        setTimeout(() => {
          this.participantListDialog.moveOnTop();
        }, 100);
      } else {
        this.showParticipantsWindow = false;
      }
    });
  }

  removeParticipant(userUUID, kind = "block") {
    this.rtc.removeParticipant(userUUID, kind);
    this.meetingFacade.updateBlockUser(userUUID, kind);
  }

  privateChat(uuid: string) {
    // this.meetingFacade.meetingDialogRef.privateChat(uuid);
  }

  makeParticipantHost(uuid: string) {}

  hostMute(type, uuid) {
    this.meetingFacade.toggleAV(type, uuid);
  }

  showInvite() {
    this.appContext.showMeetingInvite = true;
    this.appContext.inviteMeetingDetails = this.appContext.currentMeeting;
  }

  hostMuteAll() {}

  hostUnMuteAll() {}

  setVolume() {}

  globalChat() {}

  ringUser() {}
}
