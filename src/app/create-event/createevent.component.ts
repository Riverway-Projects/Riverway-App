import { Component, EventEmitter, Input, OnInit, Output } from "@angular/core";
import { Router, ActivatedRoute } from '@angular/router';

import { ApiService } from "../service/api.service";
import { RtcService } from "../service/rtc.service";
import { EventService } from "../service/event.service";
import { ContextService } from "../service/context.service";
import { LoggerService } from "../service/logger/logger.service";
import { LocationEventService } from '../service/tracker-location.service';

import { environment } from 'src/environments/environment';
import { TrackerEventService } from "../service/tracker-event.service";
import { SubscriptionService } from "../service/subscription.service";
import { TrackerApiSocketService } from "../service/tracker-api-socket-service";
import { env } from "process";
import { ToastrService } from "ngx-toastr";

@Component({
  selector: "app-createevent",
  templateUrl: "./createevent.component.html",
  styleUrls: ["./createevent.component.scss"]
})
export class CreateeventComponent implements OnInit {
  @Output() hide = new EventEmitter<boolean>();
  @Output() nextDialog = new EventEmitter<any>();
  @Input() allEventsData;
  otp: string;
  display = true;
  createLoginFlow: number = 0;

  textFound: string = '';
  conferenceCode: string;
  emailAddress: string = '';
  otumUserName: string = '';
  disableSubmit = false;
  adminSubmitShow: boolean = true;
  // showScanner: Boolean = false;
  joinExisting: Boolean = false;
  // scannerEnabled: Boolean = true;

  constructor(
    private router: Router,
    private api: ApiService,
    private rtc: RtcService,
    private event: EventService,
    private logger: LoggerService,
    public appContext: ContextService,
    private activatedRoute: ActivatedRoute,
    private locationService: LocationEventService,
    private trackerEventService: TrackerEventService,
    private trackerApiSocketService: TrackerApiSocketService,
    private subscriptionService: SubscriptionService,
    private toaster: ToastrService,
  ) { }

  ngOnInit() {
    this.appContext.newEvent.username = "";
    this.appContext.newEvent.roomname = "";
  }

  // hideScanner() {
  //   this.showScanner = false;
  // }

  scanSuccessHandler(event) {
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

      if (params['otum']) {
        this.createLoginFlow = 4;
        this.conferenceCode = params['otum'];
      }
      console.log("createevent..params", this.createLoginFlow);
    });
    console.log("creat ng after view init ..", this);
  }

  create() {
    this.disableSubmit = true;
    // setTimeout(() => {
    if (this.appContext.newEvent.username.trim() && this.appContext.newEvent.roomname.trim()) {
      this.appContext.showLoader = true;
      this.api.createEvent(this.appContext.newEvent.roomname.trim()).subscribe((data: any) => {

        if (data['status'] == "success") {
          this.adminSubmitShow = false;
          if (!data.data.eventData.eventName) { alert("Event Name is empty from the API response."); return; }
          this.appContext.showLoader = false;
          this.appContext.eventData = data?.data?.eventData;
          this.appContext.socketToken = data?.data?.userData?.token;

          this.appContext.currentUser = data['data']['userData'];
          this.appContext.currentUser['translate'] = false;
          this.appContext.currentUser['translateLanguage'] = "en";
          this.appContext.currentUser['autoPopup'] = false;
          this.appContext.currentUser['autoPopupDelay'] = "5";
          this.appContext.currentUser['trackFrom'] = this.appContext.currentUser['trackFrom'] ? this.appContext.currentUser['trackFrom'] : "Web App";
          localStorage.setItem("trackertoken", data['data']['userData']['token']);
          localStorage.setItem("trackereventtoken", data['data']['eventToken']);
          // this.rtc.init(data['data']['userData']['token']);
          console.log(data, "listeners create")
          this.event.init(data['data']['eventToken']);
          this.locationService.listeners(data['data']['eventToken'], this.appContext.currentUser['trackFrom']);
          // this.trackerApiSocketService.trackerApiSocketServiceinit(data['data']['userData']['token'])
          //udhay sir said remove it no need rtc socket in tracker
          // this.rtc.waitUntilConnected().subscribe((data) => {
          // console.log(data,"wait until")
          this.appContext["nextDialog"] = "tracker"
          this.hide.next(true);
          this.nextDialog.next(true);
          // });

          // this.api.generateOneTimeURL().subscribe((otu) => {
          //   this.appContext['joinEventLink'] = otu['OneTimeURL'].replace(/\/app\?/, "/join-group?").replace(/staging3/g, "falcon").replace(/mutrack/g, "meet");
          // });

          // if (environment.environment != 'local'){
          this.logger.loggerinit(data['data']['userData']['token'], { user: data['data']['userData'], eventData: data.data.eventData });

          this.logger.connectionObserver.subscribe(mydata => {
            this.logger.info("UI", "New User & Group Created", {});
          });
          const {
            token,
            ...safeUserData
          } = data?.data?.userData || {};

          const {
            eventToken,
            ...safeData
          } = data?.data || {};

          const loggerPayload = {
            ...data,
            data: {
              ...safeData,
              userData: safeUserData
            }
          };
          console.log('Logger payload:', loggerPayload);
          setTimeout(() => {
            this.api.getSubscription().subscribe((res: any) => {
              this.subscriptionService.subscription = res?.data?.subscription;
              this.subscriptionService.entitlement = res?.data?.entitlement;
              console.log(res, "subscription details", this.subscriptionService)
            });
            this.logger.info("UI", "Event group api response create event component", loggerPayload);
          }, 2000)
          // }
        }

        this.disableSubmit = false;
      }, err => {
        if (err?.error == undefined) {
          this.toaster.error("some server issue please wait some time");
        }
        console.log(err?.error, "error checking in app")
        console.log(err?.error?.message, "eror check")
        if (err?.error?.message) {
          this.toaster.error(err?.error?.message);
        }
      });
    }
    // }, 500);
  }

  joinGroup() {
    // this.api.joinNewUserByLink(this.appContext.newEvent.username).subscribe(data => {
    this.api.groupCreateuser(this.appContext.newEvent.username).subscribe(data => {
      console.log(data, "join group data");
      console.log(this.appContext?.eventData, "this.appContext?.eventData")
      localStorage.setItem("trackertoken", data['data']['token']);
      // if (data['status'] == 202) {
      //   this.appContext.currentUser = data['data']['userData'];
      //   this.appContext.currentUser['translate'] = false;
      //   this.appContext.currentUser['translateLanguage'] = "en";
      //   this.appContext.currentUser['autoPopup'] = false;
      //   this.appContext.currentUser['autoPopupDelay'] = "5";
      //   this.appContext.currentUser['trackFrom'] = "Web App";
      //   localStorage.setItem("token", data['data']['userData']['token']);
      //   // this.rtc.init(data['data']['userData']['token']);
      //   console.log(data,"listeners join group")
      //   // this.trackerApiSocketService.trackerApiSocketServiceinit(data['data']['userData']['token']);
      //   this.trackerEventService.eventInit(data['data']['userData']['token']);
      //   this.event.init(data['data']['userData']['token']);
      //   this.locationService.listeners(data['data']['eventData']['token']); 
      //   // this.locationService.locationInit();
      //   // this.api.joinEvent(data['data']['eventData']['eventUUID']).subscribe(res=>{
      //   //   alert("call")
      //   //   console.log(res,"res join event");
      //   //   // this.trackingUsersSocketService.userAddedEmit(res?.)
      //   // })
      //   // this.rtc.waitUntilConnected().subscribe((data) => {
      //     this.hide.emit(true);
      //     this.nextDialog.emit(true);
      //   // });

      //   if (environment.environment == 'production' || environment.environment == 'testing')
      //     this.logger.loggerinit(data['data']['userData']['token'], { user: data['data']['userData'] });

      //   this.appContext.showSnackBar('success', 'Successfully Joined the Group.', 2000);
      //   this.appContext.sendLogs('info', 1000, 'Joined Group', { component: 'createevent', method: 'joinGroup', data: data });
      //   this.logger.info("UI", "New User joined &  Group Created", { userDetails: data['data']['userData']});
      // }


      //call to joinEvent for token
      this.api?.joinEvent(this.appContext.eventData?.eventUUID).subscribe((res: any) => {

        console.log(res, "cureent details");
        localStorage.setItem("trackereventtoken", res['data']['eventToken']);
        this.appContext.eventData = res['data']['eventData'];
        this.appContext.eventToken = res['data']['eventToken'];
        this.appContext.currentUser = res['data']['userData'];
        this.appContext.currentUser['translate'] = false;
        this.appContext.currentUser['translateLanguage'] = "en";
        this.appContext.currentUser['autoPopup'] = false;
        this.appContext.currentUser['autoPopupDelay'] = "5";
        this.appContext.currentUser['trackFrom'] = this.appContext.currentUser['trackFrom'] ? this.appContext.currentUser['trackFrom'] : "Web App";
        console.log(this.appContext, "this.appContext");
        // this.trackerEventLocation.listeners(this.appContext.eventData?.token);
        // this.event.init(this.appContext.currentUser?.token);
        // this.trackerEventService.eventInit(res['userData']['token']);
        this.event.init(res['data']['eventToken']);
        this.locationService.listeners(res['data']['eventToken'], this.appContext.currentUser['trackFrom']);
        this.appContext["nextDialog"] = "tracker"
        this.hide.next(true);
        this.nextDialog.next(true);

        // if (environment.environment != 'local'){
        this.logger.loggerinit(res['data']['userData']['token'], { user: res['data']['userData'], eventData: this.appContext.eventData });
        this.appContext.showSnackBar('success', 'Successfully Joined the Group.', 2000);
        this.appContext.sendLogs('info', 1000, 'Joined Group', { component: 'createevent', method: 'joinGroup', data: res });


        const {
          token,
          ...safeUserData
        } = res?.data?.userData || {};

        const {
          eventToken,
          ...safeData
        } = res?.data || {};

        const loggerPayload = {
          ...res,
          data: {
            ...safeData,
            userData: safeUserData
          }
        };
        console.log('Logger payload:', loggerPayload);
        setTimeout(() => {
          this.logger.info("UI", "join event api response create event component", loggerPayload);
        }, 2000)

        // }

      }, err => {
        if (err?.error == undefined) {
          this.toaster.error("some server issue please wait some time");
        }

        if (err?.error?.message) {
          this.toaster.error(err?.error?.message);
        }
      }
      )
    })
  }
  createMultipleEvents() {
    this.disableSubmit = true;
    this.api.createMultipleEvents().subscribe(data => {
      this.disableSubmit = false;
      console.log(data, "multiple events");
      this.appContext["nextDialog"] = "tracker";
      this.appContext.eventData = data['data']['eventData'];
      this.appContext.eventData['token'] = data['data']['eventToken'];
      this.appContext.currentUser = data['data']['userData'];
      this.appContext.currentUser['translate'] = false;
      this.appContext.currentUser['translateLanguage'] = "en";
      this.appContext.currentUser['autoPopup'] = false;
      this.appContext.currentUser['autoPopupDelay'] = "5";
      this.appContext.currentUser['trackFrom'] = this.appContext.currentUser['trackFrom'] ? this.appContext.currentUser['trackFrom'] : "Web App";
      this.appContext.currentUser['token'] = localStorage.getItem("trackertoken");
      localStorage.setItem("trackereventtoken", data['data']['eventData']['token']);
      this.trackerEventService.eventInit(this.appContext.currentUser['token']);
      this.event.init(this.appContext.eventData['token']);
      this.locationService.listeners(this.appContext.eventData['token'], this.appContext.currentUser['trackFrom']);
      this.hide.next(true);
      this.nextDialog.next(true);
    }, err => {
      this.disableSubmit = false;
      if (err?.error == undefined) {
        this.toaster.error("some server issue please wait some time");
      }
      console.log(err?.error, "error checking in app")
      console.log(err?.error?.message, "eror check")
      if (err?.error?.message) {
        this.toaster.error(err?.error?.message);
      }
    })
  }
  joinSwitch() {
    this.joinExisting = !this.joinExisting;
  }

  close() {
    this.hide.emit(true);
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
      this.api.createUser(this.otumUserName).subscribe((userData: any) => {
        this.api.meetingCheck(this.conferenceCode.trim()).subscribe((data: any) => {
          this.router.navigate(["/"]);
        });
      });
    }
  }
}
