import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { ContextService } from "../service/context.service";

@Component({
  selector: 'app-participants-list',
  templateUrl: './participants-list.component.html',
  styleUrls: ['./participants-list.component.scss'],
})
export class ParticipantsListComponent implements OnInit {
  @Input('selfUserData') selfUserData: any;
  @Input('meetingFacade') meetingFacade: any;
  @Output() showInviteDialog = new EventEmitter<boolean>();

  participantsType = [{ label: "Active", value: "Active" }, { label: "Inactive", value: "Inactive" }];
  showParticipantsWindow: Boolean = false;
  selectedParticipantType = "Active";

  showRenameBox;
  showInvite;

  currentUser: any;
  Object = Object;

  constructor(public appContext: ContextService) { }

  ngOnInit() {
    
    this.meetingFacade.stateChange.subscribe((data) => {
      console.log("Stage Change Triggered ..", data);
    })

    this.appContext.showParticipantWindow.subscribe((data: any) => {
      if(data === "show")
      this.showParticipantsWindow = true;
      // if (data) {
      //   if (data == this.meetingFacade['meetingData']['meetingUUID']) {
      //
      //   }
      // }
    })
  }

  privateChat(uuid: string) { }

  makeParticipantHost(uuid: string) { }

  hostMute(type, uuid) { }

  hostMuteAll() { }

  hostUnMuteAll() { }

  setVolume() { }

  globalChat() { }

  ringUser() { }
}
