import { Component, OnInit, Injector, Input, Output, EventEmitter } from '@angular/core';

import { Meeting } from '../../controller/meeting';
import { ContextService } from "../../service/context.service"
import { CommonService } from "../../service/common.service"

@Component({
  selector: 'app-awaitconfirm',
  templateUrl: './awaitconfirm.component.html',
  styleUrls: ['./awaitconfirm.component.scss'],
})

export class AwaitconfirmComponent implements OnInit {
  @Input() meetingDetails: any;
  @Output() hide = new EventEmitter<any>();
  @Output() retryJoinMeeting = new EventEmitter<any>();
  @Output() cancelJoinRequest = new EventEmitter<any>();
  
  @Output() approved = new EventEmitter<string>();
  @Output() rejected = new EventEmitter<string>();

  isDisabledCreateMeetBtn: Boolean = false;
  display: Boolean = true;
  notStarted: Boolean = false;
  retryJoinBtn: Boolean = true;
  meetingUUID: any;
  meetingFacade: any;

  awaitConfirmationMsg = {
    main: '',
    sub: ''
  };

  isBanned: Boolean = false;

  constructor(private app: ContextService, private common: CommonService, private inject: Injector) { }


  ngOnInit() { }

  ngAfterViewInit() {
    // this.meetingFacade = new Meeting(this.inject);
    // this.approvalStatusListener();

    // this.meetingUUID = this.meetingDetails['meetingUUID'];
    // if (this.app.currentUser['userUUID'] == this.meetingDetails['createdby']) {
    //   this.approved.next("approved"); // host case
    // } else {
    //   this.meetingFacade.makeJoinRequest(data => {
    //     console.log("+++ MAKE JOIN", data)
    //   }, this.meetingDetails['meetingUUID']);
    // }

    setTimeout(() => {
      if (this.app.currentMeeting ?.type && this.app.currentMeeting.type == 'scheduled') {
        this.awaitConfirmationMsg = {
          main: 'Meeting to start shortly',
          sub: 'Your request has been sent to host. Please wait until host start the meeting.'
        };
      } else {
        this.awaitConfirmationMsg = {
          main: 'Awaiting Confirmation',
          sub: 'Please wait while the host approves your request.'
        };
      }
    }, 0);

    this.common.nextMessageAwait.subscribe((data: any) => {
      this.awaitConfirmationMsg.main = data.main
      this.awaitConfirmationMsg.sub = data.sub

      if (data.isBanned) {
        this.isBanned = true;
      }
    })
  }

  retryJoin() {
    this.retryJoinMeeting.next(true);
  }

  close() {
    this.hide.next(true);
    this.cancelJoinRequest.next(true);
    this.app.isActiveInMeeting = false;
  }

  // approvalStatusListener() {
  //   // if (this.debug) console.log("awaiting for approval")
  //   this.meetingFacade.approvalStatusListener().subscribe((data) => {
  //     console.log("data received from rtc..", data)
  //     //this.emitStatus(data);
  //     if (data['status'] == "approved") {
  //       this.approved.next("approved");
  //     }
  //     if (data['status'] == "rejected") {
  //       this.rejected.next("rejected");
  //     }
  //   });
  // }
}
