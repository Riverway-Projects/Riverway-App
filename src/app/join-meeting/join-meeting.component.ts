import { Component } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';

import { ContextService } from '../service/context.service';
import { ApiService } from "./../service/api.service";
import {Input,Output,EventEmitter} from '@angular/core';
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
  @Input() checkdata:any;
  @Output() usercreated = new EventEmitter();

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
      this.usercreated.next(userData['userObject']['userObj']);
    });
  }
}
