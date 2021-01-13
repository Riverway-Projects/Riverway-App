import { Component, OnInit } from '@angular/core';
import { Output, EventEmitter } from '@angular/core';

import { ApiService } from '../../service/api.service';

@Component({
  selector: 'app-createmeeting',
  templateUrl: './createmeeting.component.html',
  styleUrls: ['./createmeeting.component.scss'],
})

export class CreatemeetingComponent implements OnInit {
  @Output() hide = new EventEmitter<any>();
  @Output() meetingData = new EventEmitter<any>();

  meetingName: any;
  display: Boolean = true;
  muteAudio: Boolean = false;
  isDisabledJoinMeetBtn: Boolean = false;
  isDisabledCreateMeetBtn: Boolean = false;

  constructor(private api: ApiService) { }

  ngOnInit() { 
    this.meetingName = "";
    this.muteAudio = false;
  }

  /* startMeeting(kind) {
    console.log("createmeeting component.. start meeting click", kind)

    this.userInput.next({ meetingTopic: this.meetingName, audioKind: this.muteAudio, videoKind: kind })
  } */

  close() {
    this.hide.next({hide: "true"});
  }

  createMeeting() {
    this.api.createMeeting(this.meetingName).subscribe((meetingData) => {
      console.log(meetingData);
      this.meetingData.next(meetingData);
    })
  }
}
