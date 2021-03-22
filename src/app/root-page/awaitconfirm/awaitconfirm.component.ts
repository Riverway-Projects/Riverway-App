import { Component, OnInit, Injector, Input, Output, EventEmitter } from '@angular/core';

import { Meeting } from '../../controller/meeting';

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
  @Output() hide = new EventEmitter<any>();
  @Output() approved = new EventEmitter<string>();
  @Output() rejected = new EventEmitter<string>();

  isDisabledCreateMeetBtn: Boolean = false;
  display: Boolean = true;
  notStarted: Boolean = false;
  retryJoinBtn: Boolean = true;
  meetingUUID: any;
  meetingFacade: any;

  awaitConfirmationMsg = {
    main: 'Awaiting Confirmation',
    sub: 'Please wait while the host approves your request.'
  };

  constructor(private api: ApiService, private rtc: RtcService, private app: ContextService, public inject: Injector) { }

  ngOnInit() { }

  ngAfterViewInit() {
    this.meetingFacade = new Meeting(this.inject);

    this.meetingUUID = this.meetingDetails['meetingUUID'];
    if (this.app.currentUser['userUUID'] == this.meetingDetails['createdby']) {
      this.approved.next("approved"); // host case
    } else {
      this.meetingFacade.makeJoinRequest(data => {
        console.log("+++ MAKE JOIN", data)
      });
    }
    this.approvalStatusListener();
  }

  retryJoinMeeting() {
    // Code here
  }

  close() {
    this.hide.next();
  }

  approvalStatusListener() {
    // if (this.debug) console.log("awaiting for approval")
    this.meetingFacade.approvalStatusListener().subscribe((data) => {
      console.log("data received from rtc..", data)
      //this.emitStatus(data);
      if (data['status'] == "approved") {
        this.approved.next("approved");
      }
      if (data['status'] == "rejected") {
        this.rejected.next("rejected");
      }
    });
  }
}
