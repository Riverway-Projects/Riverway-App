import { Component, OnInit } from '@angular/core';
import { Input, Output, EventEmitter } from '@angular/core';

import { ContextService } from "../../service/context.service";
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
  meetingCreatedTS;
  
  Number = Number;
  moment = moment;

  display: Boolean = true;
  muteAudio: Boolean = false;
  isDisabledCreateMeetBtn: Boolean = false;
  isDisabledJoinMeetBtn: Boolean = false;
  
    constructor(public appContext: ContextService) { }
  
  ngOnInit() { }
  
  ngAfterViewInit() {
    if (this.checkdata && this.checkdata['ongoing']) {
      this.meetingName = this.checkdata['ongoing']['meetingName'];
      this.userName = this.checkdata['otuOwn']['userName'];
      this.meetingCreatedTS = this.checkdata['ongoing']['meetingCreatedTS'];
    } else {
      this.meetingName = this.appContext.meetingCheckData['usermeetings'][0]['meetingName'];
      this.userName = 'Self';
      this.meetingCreatedTS = this.appContext.meetingCheckData['usermeetings'][0]['meetingCreatedTS'];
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
