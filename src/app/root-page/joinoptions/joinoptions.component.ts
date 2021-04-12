import { Component, OnInit } from '@angular/core';
import { Input, Output, EventEmitter } from '@angular/core';

import { ApiService } from '../../service/api.service';
import { ContextService } from "../../service/context.service";
import { LoggerService } from '../../service/logger/logger.service';

import * as moment from 'moment';

@Component({
  selector: 'app-joinoptions',
  templateUrl: './joinoptions.component.html',
  styleUrls: ['./joinoptions.component.scss'],
})

export class JoinoptionsComponent implements OnInit {
  @Input() meetingDetails: any;
  @Output() userInput = new EventEmitter<any>();
  @Output() hide = new EventEmitter<any>();

  Number = Number;
  moment = moment;
  meetingCreator: String;
  display: Boolean = true;
  muteAudio: Boolean = false;
  isDisabledCreateMeetBtn: Boolean = false;
  isDisabledJoinMeetBtn: Boolean = false;

  constructor(private api: ApiService, private appContext: ContextService, private logger: LoggerService) { }

  ngOnInit() {
    let self = this;

    if (this.appContext.meetingCheckData.user.userUUID == this.meetingDetails['createdby']) {
      this.meetingCreator = this.appContext.meetingCheckData.user;
    } else {
      this.api.getAllUsersForMeeting(this.meetingDetails.meetingUUID).subscribe((users) => {
        users['usersdata'].filter(function (meetingUser: any) {
          if (meetingUser.userUUID == self.meetingDetails.createdby) {
            self.meetingCreator = meetingUser;
          }
        });
      });
    }
  }

  ngAfterViewInit() {
    // if (this.checkdata && this.checkdata['ongoing']) {
    //   this.meetingName = this.checkdata['ongoing']['meetingName'];
    //   this.userName = this.checkdata['otuOwn']['userName'];
    //   this.meetingCreatedTS = this.checkdata['ongoing']['meetingCreatedTS'];
    // } else if (this.checkdata && this.checkdata['meetingData']) {
    //   this.meetingName = this.checkdata['meetingData']['meetingName'];
    //   this.userName = 'Self';
    //   this.meetingCreatedTS = this.checkdata['meetingData']['meetingCreatedTS'];
    // } else {
    //   this.meetingName = this.appContext.meetingCheckData['usermeetings'][0]['meetingName'];
    //   this.userName = 'Self';
    //   this.meetingCreatedTS = this.appContext.meetingCheckData['usermeetings'][0]['meetingCreatedTS'];
    // }
  }

  joinMeeting(kind) {
    this.userInput.next({ audioKind: !this.muteAudio, videoKind: kind });

    this.logger.info("UI", `User=>${this.appContext.currentUser.userName} is Joining the meeting=>${this.meetingDetails.meetingName} with audio=>${!this.muteAudio} & video=>${kind}.`,
      { currentuser: this.appContext.currentUser, meetingDetails: this.meetingDetails }, this.meetingDetails.meetingUUID);
  }

  close() {
    this.hide.next();
  }
}
