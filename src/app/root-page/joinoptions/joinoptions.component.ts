import { Component, OnInit } from '@angular/core';
import {Input,Output,EventEmitter} from '@angular/core';
@Component({
  selector: 'app-joinoptions',
  templateUrl: './joinoptions.component.html',
  styleUrls: ['./joinoptions.component.scss'],
})
export class JoinoptionsComponent implements OnInit {
  @Output() userInput = new EventEmitter<any>();
  muteAudio: Boolean = false;
  @Input() checkdata: any;
  userName;
  meetingName;
  isDisabledCreateMeetBtn: Boolean = false;
display: Boolean = true;
isDisabledJoinMeetBtn: Boolean = false;
  constructor() { }

  ngOnInit() {}
  ngAfterViewInit() {
    this.meetingName = this.checkdata['ongoing']['meetingName'];
    this.userName = this.checkdata['otuOwn']['userName'];
  }
  joinMeeting(kind) {
    console.log("joinoptions component.. start meeting click",kind)
    this.userInput.next({muteAudio:this.muteAudio,videoKind:kind})
  }
}
