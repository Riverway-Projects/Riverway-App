import { Component, OnInit } from "@angular/core";
import { Router, ActivatedRoute } from '@angular/router';

import { ApiService } from "../service/api.service";
import { RtcService } from "../service/rtc.service";
import { EventService } from "../service/event.service";
import { ContextService } from "../service/context.service";
import { LoggerService } from "../service/logger/logger.service";

@Component({
  selector: "app-createevent",
  templateUrl: "./createevent.component.html",
  styleUrls: ["./createevent.component.scss"]
})
export class CreateeventComponent implements OnInit {

  otp: string;
  joinExisting: Boolean = false;
  createLoginFlow = 0;
  emailAddress: string = '';
  showScanner: Boolean = false;
  scannerEnabled: Boolean = true;
  textFound: string = '';
  conferenceCode: string;
  otumUserName: string = '';

  constructor(
    public appContext: ContextService,
    private api: ApiService,
    private rtc: RtcService,
    private event: EventService,
    private router: Router,
    private logger: LoggerService,
    private activatedRoute: ActivatedRoute
  ) { }

  ngOnInit() {
    this.appContext.newEvent.username = "";
    this.appContext.newEvent.roomname = "";
  }

  hideScanner() {
    this.showScanner = false;
  }

  scanSuccessHandler(event) {
    console.log("+++ event", event);
    this.textFound = event;
    if (event.indexOf("http") >= 0 || event.indexOf("https") >= 0) {
      location.href = event;
    }
  }

  ngAfterViewInit() {
    this.activatedRoute.queryParams.subscribe(params => {
      if (params.email) {
        this.api.loginAsUser(params.email).subscribe((e: any) => {
          if (e.status === 'success') {
            this.appContext.checkTrigger.next('check');
          }
        })
      }
    });
  }

  create() {

    if (this.appContext.newEvent.username.trim().length == 0) {//  || this.appContext.newEvent.roomname.trim().length == 0
      this.appContext.newEvent.username = "";
      this.appContext.newEvent.roomname = "";
      return;
    }

    this.appContext.showLoader = true;
    // fake timeout
    // setTimeout(() => {
      this.appContext.showLoader = true;

    this.api.createUser(this.appContext.newEvent.username).subscribe((data: any) => {
      console.log(data);
      if (data['status'] == "success") {
        this.appContext.showLoader = false;
        this.appContext.currentUser = data.userObject.userObj;
        this.router.navigate(["/"]);
      }
    });
    /*  this.api.createEvent((this.appContext.eventList && this.appContext.eventList.length) || 0).subscribe((data: any) => {
        // if (!data.data.eventData.eventName) { alert("Event Name is empty from the API response."); return; }
        this.appContext.showLoader = false;
        this.appContext.currentUser = data.data.userData;
        this.appContext.eventData = data.data.eventData;
        this.appContext.socketToken = data.data.token;

        this.rtc.init(this.appContext.socketToken);
        this.event.init(this.appContext.socketToken);
        this.logger.loggerinit(this.appContext.token, this.appContext)
        this.api.updateEventDetails(this.appContext.eventData).subscribe(e => { })
        this.router.navigate(["/"]);
        this.appContext.sendLogs('info', 1000, 'Created event', { component: 'createevent', method: 'create', data: {} });

      });*/
    // }, 1000);
  }

  joinEvent(eventUUID) {
    this.api.joinEvent(eventUUID).subscribe(data => {
      // this.appContext.joinEventTrigger.next("joinevent")
      this.appContext.sendLogs('info', 1000, 'Joined event', { component: 'createevent', method: 'joinEvent', data: {} });
      location.reload();
    })
  }

  joinSwitch() {
    this.joinExisting = !this.joinExisting;
  }

  login() {
    this.api.sendMail(this.emailAddress).subscribe((e: any) => {
      if (e.status == 200) {
        this.appContext.showSnackBar('info', 'OTP Sent', 2000);
        this.createLoginFlow = 2;
      }
    })
  }

  verifyOTP() {
    this.api.verifyOTP(this.emailAddress, this.otp).subscribe((e: any) => {
      if (e.status) {
        this.api.loginAsUser(this.emailAddress).subscribe((e: any) => {
          if (e.status === 'success') {
            this.appContext.showSnackBar('info', 'Success', 2000);
            location.reload()
          }
        })
      }
    })
  }

  joinOTUM() {
    if (this.conferenceCode.trim().length > 0 && this.otumUserName.trim().length > 0) {
      this.api.getMeetingUUIDByOTMU("otum:" + this.conferenceCode).subscribe((data: any) => {
        this.appContext.eventData = data["data"]["eventData"];
        this.appContext.meetingData = data["data"]["meetingData"];
        this.appContext.meetingHost = data["data"]["otuOwn"];

        this.api.createUser(this.otumUserName).subscribe((userData: any) => {
          this.api.joinEvent(this.appContext.eventData.eventUUID).subscribe((data: any) => {
            this.api.joinMeeting(this.appContext.meetingData.meetingUUID).subscribe(joinedData => {
              this.api.updateUserDetails({ ...userData.userObject.userObj, meetings: JSON.stringify([this.appContext.meetingData.meetingUUID]) })
                .subscribe(e => {
                  location.reload();
                })
            })
          });
        });
      });
    }
  }
}
