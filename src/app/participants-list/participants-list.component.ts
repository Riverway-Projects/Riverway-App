import { Component, Input, OnInit } from '@angular/core';

@Component({
  selector: 'app-participants-list',
  templateUrl: './participants-list.component.html',
  styleUrls: ['./participants-list.component.scss'],
})
export class ParticipantsListComponent implements OnInit {
  @Input('selfUserData') selfUserData: any;
  @Input('meetingFacade') meetingFacade: any;

  participantsType = [{ label: "Active", value: "Active" }, { label: "Inactive", value: "Inactive" }];
  showParticipantsWindow: Boolean = true;
  selectedParticipantType = "Active";

  showRenameBox;
  showInvite;

  currentUser: any;
  Object = Object;

  constructor() { }

  ngOnInit() {
    this.meetingFacade.stateChange.subscribe((data) => {
      console.log("Stage Change Triggered ..", data);
    })
  }

  privateChat(uuid: string) {}
  
  makeParticipantHost(uuid: string) {}

  hostMute(type, uuid) {}
  
  hostMuteAll() {}

  hostUnMuteAll() {}

  setVolume() {}

  globalChat() {}

  ringUser(){}
}
