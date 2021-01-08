import { Component, OnInit } from '@angular/core';
import { Input, Output, EventEmitter } from '@angular/core';

import { ApiService } from "../../service/api.service";
import { RtcService } from "../../service/rtc.service";
import { ContextService } from "../../service/context.service"

@Component({
  selector: 'app-awaitconfirm',
  templateUrl: './awaitconfirm.component.html',
  styleUrls: ['./awaitconfirm.component.scss'],
})

export class AwaitconfirmComponent implements OnInit {
  @Input() meetingDetails: any;
  @Output() approved = new EventEmitter<string>();
  @Output() rejected = new EventEmitter<string>();

  isDisabledCreateMeetBtn: Boolean = false;
  display: Boolean = true;
  debug: Boolean = true;
  retryJoinBtn: Boolean = true;
  meetingUUID: any;

  awaitConfirmationMsg = {
    main: 'Awaiting Confirmation',
    sub: 'Please wait while the host approves your request.'
  };

  constructor(private api: ApiService, private rtc: RtcService, private app: ContextService) { }

  ngOnInit() { }

  ngAfterViewInit() {
    this.meetingUUID = this.meetingDetails['meetingUUID'];
    if (this.app.currentUser['userUUID'] == this.meetingDetails['createdby']) {
      this.approved.next("approved"); // host case
    }
    this.checkApprovalorsendApprovalRequest();
  }

  checkApprovalorsendApprovalRequest() {

    this.api.checkIfApproved(this.meetingUUID).subscribe((data) => {
      // if block send request and await. elseif already awaiting means await
      if (this.debug) console.log("check if approved response..", data)
      if (data['data']['approval'] == undefined) { // undefined means approval req never sent already
        console.log("Approval reqest not yet sent.. sending now..")
        this.rtc.makeJoinRequest(this.meetingUUID);
        this.api.approvalRequest(this.meetingUUID).subscribe((adata) => {
          //this.rtc.app({ data: this.participant.state }, function () { })
        });
        this.approvalStatusListener();
        return;
      }
      else if (data['data']['approval'] == "awaiting") {
        this.approvalStatusListener();
        return;
      }
      this.emitStatus(data);
    });
    // console.log("Trigger approved for testing..")
    // this.approved.next("approved"); //bypass approval for testing.
  }

  emitStatus(data) {
    if (data['data']['approval'] == "approved") {
      if (this.debug) console.log("emit approved")
      this.approved.next("approved");

    }
    if (data['data']['approval'] == "rejected") {
      if (this.debug) console.log("emit rejected")
      this.rejected.next("rejected");
    }
    //destroy myself .. no more needed
  }

  retryJoinMeeting() { 
    // Code here
  }

  cancelJoinMeetingReq(value) {
    // Code here
  }

  close() {
    // this.hide.next();
  }

  approvalStatusListener() {
    if (this.debug) console.log("awaiting for approval")
    this.rtc.approvalStatusListener().subscribe((data) => {
      if (this.debug) console.log("data received from rtc..", data)
      //this.emitStatus(data);
      if (data['approval'] == "approved") {
        this.approved.next("approved");
      }
      if (data['rejected'] == "rejected") {
        this.rejected.next("rejected");
      }
    });
  }
}
