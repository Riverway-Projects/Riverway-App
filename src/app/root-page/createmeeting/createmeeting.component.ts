import { Component, OnInit } from '@angular/core';
import {Input,Output,EventEmitter} from '@angular/core';

@Component({
  selector: 'app-createmeeting',
  templateUrl: './createmeeting.component.html',
  styleUrls: ['./createmeeting.component.scss'],
})


export class CreatemeetingComponent implements OnInit {
@Output() userInput = new EventEmitter<any>();
muteAudio: Boolean = false;
meetingName: any;
  isDisabledCreateMeetBtn: Boolean = false;
  isDisabledJoinMeetBtn: Boolean = false;
  display: Boolean = true;
  constructor() { }

  ngOnInit() {}
  startMeeting(kind) {
    console.log("createmeeting component.. start meeting click",kind)
    this.userInput.next({meetingTopic:this.meetingName,muteAudio:this.muteAudio,videoKind:kind})
  }

}
