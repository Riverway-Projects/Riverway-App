import { Component, OnInit } from '@angular/core';
import { Input, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-createmeeting',
  templateUrl: './createmeeting.component.html',
  styleUrls: ['./createmeeting.component.scss'],
})

export class CreatemeetingComponent implements OnInit {
  @Output() userInput = new EventEmitter<any>();
  @Output() hide = new EventEmitter<any>();

  meetingName: any;
  display: Boolean = true;
  muteAudio: Boolean = false;
  isDisabledJoinMeetBtn: Boolean = false;
  isDisabledCreateMeetBtn: Boolean = false;

  constructor() {
   }

  ngOnInit() { 
    this.meetingName = "";
    this.muteAudio = false;
  }

  startMeeting(kind) {
    console.log("createmeeting component.. start meeting click", kind)

    this.userInput.next({ meetingTopic: this.meetingName, audioKind: this.muteAudio, videoKind: kind })
  }

  close() {
    this.hide.next({hide: "true"});
  }

  closeEvent() {
    // delete this.appContext.meetingDialogs[this.meetingUUID];
    // this.appContext.meetingDialogsArray = this.appContext.meetingDialogsArray.filter(meeting => meeting.instance.meetingUUID !== this.meetingUUID);
  }

  renameMeetingTitleBox() {
    // Code here
  }
}
