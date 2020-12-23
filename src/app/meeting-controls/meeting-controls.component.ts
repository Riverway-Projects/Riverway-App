import { Component, Input, Output, OnInit, EventEmitter } from '@angular/core';
import { SelfUser } from "../controller/selfuser";
import { ContextService } from "../service/context.service";

@Component({
  selector: 'app-meeting-controls',
  templateUrl: './meeting-controls.component.html',
  styleUrls: ['./meeting-controls.component.scss'],
})
export class MeetingControlsComponent implements OnInit {
  @Input('selfUserData') selfUserData: SelfUser;
  @Input('meetingFacade') meetingFacade: SelfUser;
  // @Output() showInviteDialog = new EventEmitter<boolean>();

  currentUser: any;
  Object = Object;

  constructor(public appContext: ContextService) { }

  ngOnInit() {
    this.currentUser = this.selfUserData[Object.keys(this.selfUserData)[0]];

    this.selfUserData.userStateChangeObsListener().subscribe((data) => {
      console.log(data);
    });
  }

  showInvite(value: boolean) {
    // this.showInviteDialog.emit(value);
  }

  showParticipantListWindow() {
    this.appContext.showParticipantWindow.next(this.meetingFacade['meetingData']['meetingUUID']);
  }

  flipCamera() {
    // Code here
  }

  drawIo() {
    let drawApp = window.open('', 'draw.io', 'top=50,left=250,width=900,height=600');

    setTimeout(() => {
      drawApp.location.href = "https://app.diagrams.net/";
      drawApp.document.title = "Quickmeet Drawingboard";
    }, 1000)
  }
}
