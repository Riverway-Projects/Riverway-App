import { Component, EventEmitter, OnInit, Output } from "@angular/core";
import { Router, ActivatedRoute } from '@angular/router';

import { ApiService } from "../service/api.service";
import { RtcService } from "../service/rtc.service";
import { EventService } from "../service/event.service";
import { ContextService } from "../service/context.service";
import { LoggerService } from "../service/logger/logger.service";

import { environment } from 'src/environments/environment';

@Component({
  selector: "app-createevent",
  templateUrl: "./createevent.component.html",
  styleUrls: ["./createevent.component.scss"]
})
export class CreateeventComponent implements OnInit {
  @Output() hide = new EventEmitter<any>();
  @Output() nextDialog = new EventEmitter<any>();

  otp: string;
  display = true;
  createLoginFlow: number = 0;

  textFound: string = '';
  conferenceCode: string;
  emailAddress: string = '';
  otumUserName: string = '';

  // showScanner: Boolean = false;
  joinExisting: Boolean = false;
  // scannerEnabled: Boolean = true;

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

  // hideScanner() {
  //   this.showScanner = false;
  // }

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

      if (params['otum']) {
        this.createLoginFlow = 4;
        this.conferenceCode = params['otum'];
      }
      console.log("createevent..params", this.createLoginFlow);
    });
    console.log("creat ng after view init ..", this);
  }

  create() {

    if (this.appContext.newEvent.username.trim() && this.appContext.newEvent.roomname.trim()) {
      this.appContext.showLoader = true;

      /*this.api.createUser(this.appContext.newEvent.username).subscribe((data: any) => {
        if (data['status'] == "success") {
          this.appContext.currentUser = data['userObject']['userObj'];
          this.appContext.currentUser['translate'] = false;
          this.appContext.currentUser['translateLanguage'] = "en";
          this.appContext.currentUser['autoPopup'] = false;
          this.appContext.currentUser['autoPopupDelay'] = "5";

          this.rtc.init(data['userObject']['userObj']['token']);
          this.rtc.waitUntilConnected().subscribe((data) => {
            this.hide.next(true);
            this.startMeeting.next(true);
          });

          if (environment.environment == 'production' || environment.environment == 'testing')
            this.logger.loggerinit(data['userObject']['userObj']['token'], { user: data['userObject']['userObj'] });

          this.logger.connectionObserver.subscribe(mydata => {
            this.logger.info("UI", "New User Created", data['userObject']['userObj']);
          });
        }
      });*/

      this.api.createEvent(this.appContext.newEvent.roomname.trim()).subscribe((data: any) => {
        if (data['status'] == "success") {
          if (!data.data.eventData.eventName) { alert("Event Name is empty from the API response."); return; }
          this.appContext.showLoader = false;
          this.appContext.eventData = data.data.eventData;
          this.appContext.socketToken = data.data.token;

          this.appContext.currentUser = data['data']['userData'];
          this.appContext.currentUser['translate'] = false;
          this.appContext.currentUser['translateLanguage'] = "en";
          this.appContext.currentUser['autoPopup'] = false;
          this.appContext.currentUser['autoPopupDelay'] = "5";

          this.rtc.init(data['data']['userData']['token']);
          this.rtc.waitUntilConnected().subscribe((data) => {
            this.hide.next(true);
            this.nextDialog.next(true);
          });

          this.event.init(data['data']['userData']['token']);

          this.api.generateOneTimeURL().subscribe((otu) => {
            this.appContext['joinEventLink'] = otu['OneTimeURL'].replace(/\/app\?/, "/join-group?").replace(/staging3/g, "falcon").replace(/mutrack/g, "meet");
          });

          if (environment.environment == 'production' || environment.environment == 'testing')
            this.logger.loggerinit(data['data']['userData']['token'], { user: data['data']['userData'] });

          this.logger.connectionObserver.subscribe(mydata => {
            this.logger.info("UI", "New User & Group Created", { userDetails: data['data']['userData'], eventData: data.data.eventData });
          });
        }
      });
    }
  }

  joinGroup() {
    this.api.joinNewUserByLink(this.appContext.newEvent.username).subscribe(data => {
      if (data['status'] == 202) {
        this.appContext.showSnackBar('success', 'Successfully Joined the Group.', 2000);
        this.appContext.sendLogs('info', 1000, 'Joined Group', { component: 'createevent', method: 'joinGroup', data: data });
        this.hide.next(true);
        this.nextDialog.next(true);
      }
    })
  }

  joinSwitch() {
    this.joinExisting = !this.joinExisting;
  }

  close() {
    this.hide.next(true);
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
