import { Component, OnInit } from '@angular/core';
import { Input, Output, EventEmitter } from '@angular/core';

import { ApiService } from '../../service/api.service';
import { ContextService } from "../../service/context.service";
import { LoggerService } from '../../service/logger/logger.service';
import { RtcService } from '../../service/rtc.service';
import { CommonService } from "../../service/common.service";

import * as _ from "lodash";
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
  isOnlyScreen = 'false';
  disableJoinButton = false;
  subscribers = [];


  constructor(private api: ApiService, private appContext: ContextService, private logger: LoggerService,  private rtc: RtcService, private common: CommonService) { }

  ngOnInit() {
    let self = this;
    this.appContext.isActiveInMeeting = true;
    
    if (this.appContext.meetingCheckData.user.userUUID == this.meetingDetails['createdby']) {
      this.meetingCreator = this.appContext.meetingCheckData.user;

      this.api.getAllUsersForMeeting(this.meetingDetails.meetingUUID).subscribe((users: any) => {
        this.appContext.allUsers = users.usersdata
      });
    } else {
      this.api.getAllUsersForMeeting(this.meetingDetails.meetingUUID).subscribe((users: any) => {
        this.appContext.allUsers = users.usersdata
        users['usersdata'].filter(function (meetingUser: any) {
          if (meetingUser.userUUID == self.meetingDetails.createdby) {
            self.meetingCreator = meetingUser;
          }
        });
      });
    }

    this.isOnlyScreen = this.meetingDetails.isOnlyScreen
  }

  // ngAfterViewInit() {
  //   setTimeout(() => {
  //     this.joinMeeting('withoutVideo')
  //   }, 0);
  // }
  joinMeeting(kind) {
    this.disableJoinButton = true;

    this.api.getMeetingDetails(this.meetingDetails.meetingUUID).subscribe((newMeetingData: any) => {
      let meetingDetails = newMeetingData.meetingData
    console.log(newMeetingData, "@@");

      if (meetingDetails.meetingEnded == 'true' && meetingDetails.createdby !== this.appContext.currentUser.userUUID ) {
        this.appContext.showSnackBar("error", `Meeting has been ended.`, 5000);
        this.common.nextMessageAwait.next({
          main: 'Meeting Has Ended!',
          sub: 'Meeting you are trying to join has been ended.'
        })
      
      this.disableJoinButton = false;
      return
    }
    
    this.userInput.next({ audioKind: this.muteAudio, videoKind: kind, cb: () => { this.disableJoinButton = false } });
    this.logger.info("UI", `User=>'${this.appContext.currentUser.userName}' is Joining the meeting=>'${this.meetingDetails.meetingName}' with audio=>'${this.muteAudio}' & video=>'${kind}'.`,
      { currentuser: this.appContext.currentUser, meetingDetails: this.meetingDetails }, this.meetingDetails.meetingUUID);
    });
    
    
  }

  close() {
    let self = this;
    let isMeetingNewlyCreated = _.some(this.appContext.newlyCreatedMeetings, function(meeting){
      return meeting.meetingUUID == self.meetingDetails['meetingUUID'];
    });
    
    if (isMeetingNewlyCreated && this.appContext.recentMeetings && this.appContext.meetingCheckData?.allMeetings) {
      this.appContext.recentMeetings.unshift(this.meetingDetails);
      this.appContext.meetingCheckData['allMeetings'].unshift(this.meetingDetails);
    }
    this.hide.next(true);
    this.appContext.isActiveInMeeting = false;
  }
}
