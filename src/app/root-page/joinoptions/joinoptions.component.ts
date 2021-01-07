import { Component, OnInit } from '@angular/core';
import { Input, Output, EventEmitter } from '@angular/core';
import * as moment from 'moment';

@Component({
  selector: 'app-joinoptions',
  templateUrl: './joinoptions.component.html',
  styleUrls: ['./joinoptions.component.scss'],
})

export class JoinoptionsComponent implements OnInit {
  @Input() checkdata: any;
  @Output() userInput = new EventEmitter<any>();
  @Output() hide = new EventEmitter<any>();

  userName;
  meetingName;
  
  Number = Number;
  moment = moment;

  display: Boolean = true;
  muteAudio: Boolean = false;
  isDisabledCreateMeetBtn: Boolean = false;
  isDisabledJoinMeetBtn: Boolean = false;
  
  constructor() { }
  
  ngOnInit() { }
  
  ngAfterViewInit() {
    if (this.checkdata && this.checkdata['ongoing']) {
      this.meetingName = this.checkdata['ongoing']['meetingName'];
      this.userName = this.checkdata['otuOwn']['userName'];
    }
  }
  
  joinMeeting(kind) {
    this.userInput.next({ muteAudio: this.muteAudio, videoKind: kind })
  }

  close() {
    this.hide.next();
  }

  closeEvent() {
    // delete this.appContext.meetingDialogs[this.meetingUUID];
    // this.appContext.meetingDialogsArray = this.appContext.meetingDialogsArray.filter(meeting => meeting.instance.meetingUUID !== this.meetingUUID);
  }

  renameMeetingTitleBox() {
    // Code here
  }
}
