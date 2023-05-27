import { Component, EventEmitter, OnInit, Output } from "@angular/core";
import { Router, ActivatedRoute } from "@angular/router";

import { ApiService } from "../service/api.service";
import { RtcService } from "../service/rtc.service";
import { EventService } from "../service/event.service";
import { ContextService } from "../service/context.service";
import { LoggerService } from "../service/logger/logger.service";

import { environment } from "src/environments/environment";

@Component({
  selector: "app-createevent",
  templateUrl: "./createevent.component.html",
  styleUrls: ["./createevent.component.scss"],
})
export class CreateeventComponent implements OnInit {
  @Output() hide = new EventEmitter<any>();
  @Output() nextDialog = new EventEmitter<any>();

  otp: string;
  display = true;
  createLoginFlow: number = 0;

  textFound: string = "";
  conferenceCode: string;
  emailAddress: string = "";
  otumUserName: string = "";
  disableSubmit = false;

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
  ) {}

  ngOnInit() {
    this.appContext.newEvent.username = "";
    this.appContext.newEvent.roomname = "my default group";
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
    this.activatedRoute.queryParams.subscribe((params) => {
      if (params.email) {
        this.api.loginAsUser(params.email).subscribe((e: any) => {
          if (e.status === "success") {
            this.appContext.checkTrigger.next("check");
          }
        });
      }

      if (params["otum"]) {
        this.createLoginFlow = 4;
        this.conferenceCode = params["otum"];
      }
      console.log("createevent..params", this.createLoginFlow);
    });
    console.log("creat ng after view init ..", this);
  }

  create() {
    this.disableSubmit = true;
    this.appContext.showLoader = true;
    this.api
      .createUser({ userName: this.appContext.newEvent.username.trim() })
      .subscribe((data: any) => {
        if (data["status"] == "success") {
          location.reload();
          return;
        }
        this.disableSubmit = false;
      });
  }

  joinEvent(eventUUID) {
    this.api.joinEvent(eventUUID).subscribe((data) => {
      // this.appContext.joinEventTrigger.next("joinevent")
      this.appContext.sendLogs("info", 1000, "Joined event", {
        component: "createevent",
        method: "joinEvent",
        data: {},
      });
      location.reload();
    });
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
        this.appContext.showSnackBar("info", "OTP Sent", 2000);
        this.createLoginFlow = 2;
      }
    });
  }

  verifyOTP() {
    this.api.verifyOTP(this.emailAddress, this.otp).subscribe((e: any) => {
      if (e.status) {
        this.api.loginAsUser(this.emailAddress).subscribe((e: any) => {
          if (e.status === "success") {
            this.appContext.showSnackBar("info", "Success", 2000);
            location.reload();
          }
        });
      }
    });
  }

  joinOTUM() {
    if (
      this.conferenceCode.trim().length > 0 &&
      this.otumUserName.trim().length > 0
    ) {
      this.api.createUser(this.otumUserName).subscribe((userData: any) => {
        this.api.meetingCheck(this.conferenceCode.trim()).subscribe({
          next: (data: any) => {
            this.router.navigate(["/"]);
          },
          error: () => {},
        });
      });
    }
  }
}
