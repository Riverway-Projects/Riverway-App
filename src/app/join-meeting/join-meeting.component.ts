import { Component } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';

import { ContextService } from '../service/context.service';
import { ApiService } from "./../service/api.service";
import * as _ from "lodash";

@Component({
  selector: 'app-join-meeting',
  templateUrl: './join-meeting.component.html',
  styleUrls: ['./join-meeting.component.scss']
})

export class JoinMeetingComponent {

  username: string;
  meetingData: any;
  otum:any;

  constructor(
    public appContext: ContextService,
    private api: ApiService,
    private router: Router,
    private activatedRoute: ActivatedRoute) {
      // this.activatedRoute.queryParams.subscribe(params => {
      //   if (params.data) {
      //     this.otum = params.otum;
      //   }
      // });
   }

   ngAfterViewInit() {
     console.log("joinmeeting view init",this.appContext,this.appContext.currentUser);
   }

  joinConference() {
    if (this.username.trim().length == 0) {
      this.username = "";
      return;
    }

    this.api.createUser(this.username).subscribe(userData => {
      this.api.joinEvent(this.appContext.eventData.eventUUID).subscribe((data: any) => {
        this.appContext.currentUser = data.userData;
        this.appContext.eventData = data.eventData;
        this.appContext.socketToken = data.token;

        this.api.joinMeeting(this.appContext.meetingData.meetingUUID).subscribe(joinedData => {
          this.api.updateUserDetails({ ...this.appContext.currentUser, meetings: JSON.stringify(_.uniq(this.appContext.currentUser.meetings ? [...JSON.parse(this.appContext.currentUser.meetings), this.appContext.meetingData.meetingUUID] : [this.appContext.meetingData.meetingUUID])) })
            .subscribe(e => {
              location.reload();
            })
        })
      });
    });
  }
}
