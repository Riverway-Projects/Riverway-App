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
  @Input('meetingHandler') meetingHandler: any;
  @Output() showInviteDialog = new EventEmitter<boolean>();

  participantsType = [{ label: "Active", value: "Active" }, { label: "Inactive", value: "Inactive" }];
  showParticipantsWindow: Boolean = false;
  selectedParticipantType = "Active";

  showRenameBox;
  showInvite;

  currentUser: any;
  Object = Object;

  meetingObj:any;
  participantObjs:any;

  constructor(public appContext: ContextService) { }


 ngOnInit() {

 }

  ngAfterViewInit() {
   let data = this.meetingFacade.getJSON();
   this.meetingObj = data.meeting;
   this.participantObjs = data.participants;
   console.log("received data ..",data,this.participantObjs);
    this.meetingFacade.stateChange.subscribe((data) => {
      console.log("Stage Change Triggered ..", data);
      this.meetingObj = data.meeting;
      this.participantObjs = data.participants;
    })

    this.appContext.showParticipantWindow.subscribe((data: any) => {
      if(data === "show")
      this.showParticipantsWindow = true;
    })
  }

  privateChat(uuid: string) { 
    this.meetingHandler.privateChat(uuid);
  }

  makeParticipantHost(uuid: string) { }

  hostMute(type, uuid) {
    this.meetingFacade.toggleAV(type,uuid);
   }

  hostMuteAll() { }

  hostUnMuteAll() { }

  setVolume() { }

  globalChat() { }

  ringUser() { }
}
