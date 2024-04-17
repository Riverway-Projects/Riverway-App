import {
  Component,
  OnInit,
  ComponentFactoryResolver,
  ViewChild,
  ElementRef,
  AfterViewInit,
  ViewContainerRef,
  NgZone,
} from "@angular/core";
import { FormBuilder, FormGroup, Validators } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { Platform } from "@angular/cdk/platform";
import { ContextService } from "./../service/context.service";
import { RtcService } from "./../service/rtc.service";
import { ApiService } from "./../service/api.service";
import { CommonService } from "./../service/common.service";
import { LoggerService } from "./../service/logger/logger.service";
import { LocalmediaService } from "../service/localmedia.service";
import { DebugWindowComponent } from "./../portal/debug-window/debug-window.component";
import { MatDialog } from "@angular/material/dialog";
import { RegisterComponent } from "./../auth/register/register.component";
import { LoginComponent } from "./../auth/login/login.component";

// import { MessageService } from 'primeng/api';
import { MeetingDialogComponent } from "../meeting-dialog/meeting-dialog.component";

import * as _ from "lodash";
import * as $ from "jquery";
import * as moment from "moment";
import { FeedbackComponent } from "../feedback/feedback.component";
import { ForgotPwdComponent } from "../auth/forgot-pwd/forgot-pwd.component";
import { DeleteAccountComponent } from "../delete-account/delete-account.component";
import { environment } from "src/environments/environment";

@Component({
  selector: "app-root-page",
  templateUrl: "./root-page.component.html",
  styleUrls: ["./root-page.component.scss"],
})
export class RootPageComponent implements OnInit, AfterViewInit {
  @ViewChild("meetingContainer", { read: ViewContainerRef })
  meetingContainer: any;
  @ViewChild("createMeeting", { read: ViewContainerRef }) createMeeting: any;
  @ViewChild("inputConferenceCode") inputConferenceCode;
  @ViewChild("screenShareEl") screenShareEl;

  moment = moment;
  Number = Number;
  cWindow: any = window;

  otp: number;
  subs = [];
  promptEvent: any;
  otmuInput: string = "";
  emailAddress: string = "";
  meetingDialogFactory: any;
  registerErrorMessage: string = "";
  registerError: Boolean = false;
  registerFlow: number = 0;
  ongoingMeetings: number = 0;
  previousMeetings: number = 0;

  isOkLoading: Boolean = false;
  isConfirmLoading: Boolean = false;

  showRegister: Boolean = false;
  showLoggedIn: Boolean = false;
  scannerEnabled: Boolean = true;
  showconfirm: Boolean = false;
  showJoinOtumMeet: Boolean = false;
  showInstallBanner: Boolean = false;
  showCreateUser: Boolean = false;
  showjoinoptions: Boolean = false;
  showjoinmeeting: Boolean = false;
  showScheduleMeeting: Boolean = false;
  showCreateMeetingDialog: Boolean = false;
  showjoinoptionsrefresh: Boolean = true;
  showTrackerDialog: Boolean = false;

  otum: string;
  checkdata: any;
  meetingName: string;
  meetingUUID: string;
  meetingDetails: any;
  hostrefreshmeeting;

  videoKind: string;
  audioKind: Boolean;
  meetingToken: string;
  newMeeting: Boolean = false;
  otumEntered: Boolean = false;
  registerForm: any;
  inviteMeetingData: any;
  disableJoinButtons = false;
  isAppFG = false;

  constructor(
    private router: Router,
    private rtc: RtcService,
    private api: ApiService,
    public platform: Platform,
    private logger: LoggerService,
    private route: ActivatedRoute,
    private formBuilder: FormBuilder,
    private localMedia: LocalmediaService,
    private resolver: ComponentFactoryResolver,
    private common: CommonService,
    public debugDialog: MatDialog,
    public registerDialog: MatDialog,
    public loginDialog: MatDialog,
    public ngZone: NgZone,
    public appContext?: ContextService
  ) {
    window["onSignIn"] = this.onSignIn;
    window["cdu"] = this.api.createDummyUser.bind(this.api);
  }

  installPwa(): void {
    this.promptEvent.prompt();
  }

  ngOnInit(): void {
    if (
      navigator.userAgent.match(/Android/i) ||
      navigator.userAgent.match(/webOS/i) ||
      navigator.userAgent.match(/iPhone/i) ||
      navigator.userAgent.match(/iPad/i) ||
      navigator.userAgent.match(/iPod/i) ||
      navigator.userAgent.match(/BlackBerry/i) ||
      navigator.userAgent.match(/Windows Phone/i)
    ) {
      this.appContext.showSnackBar(
        "warning",
        `For a better experience, it is advised to connect via a desktop or laptop with a reliable network.`,
        5000
      );
    }

    window.addEventListener("beforeinstallprompt", (event) => {
      this.promptEvent = event;
    });

    this.appContext["screenshareEl"] = this.screenShareEl;
    this.registerForm = this.formBuilder.group({
      otum: [
        "",
        [
          Validators.required,
          Validators.minLength(10),
          Validators.pattern(/[0-9]/),
        ],
      ],
    });

    this.meetingDialogFactory = this.resolver.resolveComponentFactory(
      MeetingDialogComponent
    );

    const { r } = this.route.snapshot.queryParams;
    this.appContext.servers.iceTransportPolicy = r == "y" ? "relay" : "all";

    this.common.feedback.subscribe((data) => {
      let ref = this.registerDialog.open(FeedbackComponent, {
        minWidth: "300px",
        minHeight: "400px",
        maxHeight: "500px",
      });

      ref.afterClosed().subscribe((result) => {
        this.appContext.isActiveInMeeting = false;
      });
    });

    this.common.deleteAccount.subscribe(() => {
      let ref = this.registerDialog.open(DeleteAccountComponent, {
        minWidth: "300px",
        minHeight: "200px",
        maxHeight: "250px",
      });
    });

    this.appContext.createJoinMeetingDialog.subscribe((data) => {
      if (data["type"] == "showJoinMeetingDialog") {
        this.meetingDetails = data;
        this.showjoinoptions = true;
      }
    });

    this.common["debugOpen"].subscribe((data) => {
      this.appContext.showDebugWindow = data;
    });

    this.common.createUser.subscribe((data) => {
      if (data) {
        this.showCreateUser = true;
      }
    });

    // // Initialize Janus
    // const janus = new JanusJS.Janus({
    //   server: 'wss://your.janus.server/ws', // Replace with your Janus server URL
    //   iceServers: [{ urls: 'stun:stun.l.google.com:19302' }], // Add your STUN/TURN servers if needed
    //   success: () => {
    //     // Janus is initialized, do additional setup here if needed
    //   },
    //   error: (error) => {
    //     console.error('Error initializing Janus:', error);
    //   },
    // });
  }

  ngAfterViewInit() {
    if (!navigator.cookieEnabled) {
      this.appContext.showSnackBar(
        "error",
        `Please enable cookies in browser setting`,
        5000
      );
      this.logger.info("UI", "Cookies are not enabled.", {}, null, true);
    }

    this.subs.map((sub) => sub.unsubscribe());

    if (!sessionStorage.getItem("root_init")) {
      this.logger.info("UI", "Root page initiated", { initial: true });
      sessionStorage.setItem("root_init", "true");
      sessionStorage.setItem("root_init_time", Date.now().toString());
    } else {
      this.logger.info("UI", "Root page initiated", { initial: false });
    }

    this.route.queryParams.subscribe((params) => {
      if (params.otum) {
        //no user case otum case
        if (this.appContext.meetingCheckData?.user?.userUUID == undefined) {
          this.meetingDetails = this.appContext.meetingCheckData?.ongoing;
          this.showjoinmeeting = true;
        } else {
          this.meetingDetails = this.appContext.meetingCheckData["ongoing"];
          this.meetingToken = this.appContext.meetingCheckData["meetingToken"];
          // this.showconfirm = true;
          this.showjoinoptions = true;
        }
      }
    });

    this.rtc.waitForConnectionTrigger.subscribe((data) => {
      if (this.appContext.currentMeetingFacade?.selfUser?.isOnline) {
        this.appContext.currentMeetingFacade.selfUser.isOnline =
          this.rtc.connected;
      }

      if (data === "disconnected") {
        this.appContext.showSnackBar(
          "warning",
          `Lost connection with server. Please check your Internet/Router.`,
          2000
        );
      }
      if (data === "connected" || data === "reconnected") {
        this.appContext.showSnackBar(
          "success",
          `Connected with server.`,
          2000,
          "rtc-connect"
        );

        if (this.appContext.currentMeetingFacade) {
          this.appContext.currentMeetingFacade.fireVerifyConnection();
        }
      }
    });

    this.common.scheduleMeeting.subscribe((data) => {
      if (data == "open") {
        this.showScheduleMeeting = true;
      }
    });

    this.common.auth.subscribe((data) => {
      if (data == "register") {
        this.cWindow.localStorage.setItem("isRegistering", "1");
        let ref = this.registerDialog.open(RegisterComponent, {
          width: "500px",
          height: "600px",
        });

        ref.afterClosed().subscribe((result) => {
          this.appContext.isActiveInMeeting = false;
        });
      }

      if (data == "login") {
        let ref = this.loginDialog.open(LoginComponent, {
          width: "200px",
          maxWidth: "200px",
        });

        ref.afterClosed().subscribe((result) => {
          this.appContext.isActiveInMeeting = false;
        });
      }

      if (data == "forgot") {
        let ref = this.registerDialog.open(ForgotPwdComponent, {
          width: "500px",
          height: "600px",
        });

        ref.afterClosed().subscribe((result) => {
          this.appContext.isActiveInMeeting = false;
        });
      }
    });

    // needed for snackbars to appear on top.
    if (document.querySelector("nz-message-container"))
      document.body.appendChild(document.querySelector("nz-message-container"));

    const openOnRefreshDialog =
      this.cWindow.localStorage.getItem("refresh_dialog") || undefined;

    if (openOnRefreshDialog == "otum") {
      this.showJoinOTMUModal(true);
      this.cWindow.localStorage.removeItem("refresh_dialog");
    }

    if (openOnRefreshDialog == "create_meeting") {
      if (this.appContext.currentUser?.userUUID) {
        this.startMeetingBtnHandle(true);
      }

      this.cWindow.localStorage.removeItem("refresh_dialog");
    }

    if (openOnRefreshDialog == "schedule_meeting") {
      if (this.appContext.currentUser?.userUUID) {
        this.scheduleMeeting(true);
      }

      this.cWindow.localStorage.removeItem("refresh_dialog");
    }

    if (openOnRefreshDialog == "join_meeting") {
      if (!this.appContext.currentUser) {
        return;
      }

      let meetingUUID = this.cWindow.localStorage.getItem(
        "refresh_create_meeting"
      );
      this.joinMeeting(meetingUUID);

      this.cWindow.localStorage.removeItem("refresh_dialog");
      this.cWindow.localStorage.removeItem("refresh_create_meeting");
    }

    if (!this.appContext.isActiveInMeeting)
      this.appContext.initTour("root", true);
  }

  ngOnDestroy() {
    this.subs.map((sub) => sub.complete());
    this.subs = [];
  }

  close() {}

  openMeetingsListDialog() {
    this.appContext.sidebarEvents.next("open-list");
    this.appContext.checkAndEndTour("root");
  }

  async meetingTopicInput(event) {
    console.log("event ...", event, event.videoKind);
    this.showCreateMeetingDialog = false;
    this.appContext.localStream = await this.localMedia.getMedia(
      event.audioKind,
      event.videoKind,
      this.meetingDetails
    );

    let meetingDialogReference = this.meetingContainer.createComponent(
      this.meetingDialogFactory
    );
    let meetingDialogReferenceInstance = meetingDialogReference.instance;
    meetingDialogReferenceInstance.videoKind = event.videoKind;
    meetingDialogReferenceInstance.audioKind = event.audioKind;
    meetingDialogReferenceInstance.meetingTopic = event.meetingTopic;

    this.appContext.meetingDialogsArray.push(meetingDialogReference);
    return;
  }

  joinMeeting(meetingUUID: string) {
    this.appContext.isActiveInMeeting = true;
    this.api.getMeetingDetails(meetingUUID).subscribe((data: any) => {
      const {
        meetingData: { meetingEnded, createdby },
      } = data;

      if (
        meetingEnded == "true" &&
        createdby == this.appContext.currentUser.userUUID
      ) {
        this.logger.info("UI", "Restarted the meeting");
      } else {
        this.logger.info("UI", "Clicked on join button in root.");
      }
      this.createMeetingInput(data);
    });
  }

  meetingInvite(meetingDetails: any) {
    this.appContext.showMeetingInvite = true;
    this.appContext.inviteMeetingDetails = meetingDetails;
  }

  createMeetingInput(data: any) {
    if (this.appContext.isMobile) {
      this.isAppFG = true;
      localStorage.setItem("isAppFG", "false");
    }
    this.showCreateMeetingDialog = false;
    this.meetingDetails = data["meetingData"];
    this.meetingToken = data["meetingToken"];
    this.newMeeting = true;
    this.showjoinoptions = true;

    let meetingData = data["meetingData"];
    meetingData["meetingToken"] = data["meetingToken"];
    this.logger.setMeeting(meetingData);
  }

  scheduledMeetingData() {}

  startMeetingBtnHandle(refreshOpen = false) {
    if (!refreshOpen) {
      this.logger.info("UI", "Start meeting button clicked");
    }

    if (environment.enableRegistrationCheck) {
      if (
        !this.appContext.currentUser?.["email"] &&
        !this.appContext.currentUser?.["phone"] &&
        this.appContext.currentUser?.["userUUID"]
      ) {
        this.common.auth.next("register");
        this.logger.info("UI", "Register dialog opened after user created", {});
        return;
      }
    }

    // if (
    //   this.appContext.currentUser
    // ) {
    this.showCreateMeetingDialog = true;
    this.logger.info("UI", "Create meeting dialog opened");
    this.appContext.initTour("createMeet", true);
    // } else {
    // if (environment.enableRegistrationCheck) {
    //   this.common.auth.next("login");
    //   this.logger.info("UI", "Login dialog opened", {});
    // } else {
    // this.showCreateUser = true;
    // this.logger.info(
    //   "UI",
    //   "User not registered, Create User dialog opened - create meeting"
    // );
    // this.cWindow.localStorage.setItem("refresh_dialog", "create_meeting");
    //   }

    //   this.appContext["nextDialog"] = "meeting";
    // }

    this.appContext.isActiveInMeeting = true;
  }

  showFeedbackDialog() {
    this.common.feedback.next("");
  }

  scheduleMeeting(refreshOpen = false, editMeeting = null) {
    if (!refreshOpen) {
      this.logger.info("UI", "Schedule meeting button clicked", {});
    }

    if (environment.enableRegistrationCheck) {
      if (
        !this.appContext.currentUser?.["userUUID"] ||
        (this.appContext.currentUser?.["userUUID"] &&
          this.appContext.currentUser?.["isPhoneEmail"] === "none")
      ) {
        this.common.auth.next("login");
        this.logger.info("UI", "Login dialog opened after user created", {});
        return;
      }
    }

    if (
      this.appContext.meetingCheckData["user"]["userUUID"] ||
      this.appContext.currentUser ||
      this.appContext.meetingCheckData["user"]["email"]
    ) {
      if (editMeeting) {
        this.appContext.editScheduleMeetingObj = editMeeting;
      } else {
        this.appContext.editScheduleMeetingObj = null;
      }

      this.showScheduleMeeting = true;
      this.appContext.checkAndEndTour("root");
      this.logger.info(
        "UI",
        "Schedule-meeting dialog opened",
        this.appContext.meetingCheckData["user"]
          ? this.appContext.meetingCheckData["user"]
          : this.appContext.currentUser
      );
    } else {
      this.showCreateUser = true;
      this.appContext["nextDialog"] = "schedule-meeting";
      this.cWindow.localStorage.setItem("refresh_dialog", "schedule_meeting");
      this.logger.info(
        "UI",
        "User not registered, Create User dialog opened - schedule meeting"
      );
    }
  }

  showNextDialog() {
    if (this.appContext["nextDialog"] == "meeting") {
      this.showCreateMeetingDialog = true;
    } else if (this.appContext["nextDialog"] == "schedule-meeting") {
      this.showScheduleMeeting = true;
    } else if (this.appContext["nextDialog"] == "tracker") {
      this.showTrackerDialog = true;
    }
    delete this.appContext["nextDialog"];
  }

  showJoinOTMUModal(refreshOpen = false): void {
    if (!refreshOpen) {
      this.logger.info("UI", "Join meeting button clicked", {});
    }

    if (
      this.appContext.currentUser ||
      Object.keys(this.appContext.meetingCheckData["user"]).length
    ) {
      this.showJoinOtumMeet = true;
      this.appContext.checkAndEndTour("root");
      this.logger.info("UI", "OTUM join dialog opened");
      setTimeout(() => {
        this.inputConferenceCode.nativeElement.focus();
      }, 300);
    } else {
      this.showCreateUser = true;
      this.cWindow.localStorage.setItem("isRegistering", "1");
      this.cWindow.localStorage.setItem("refresh_dialog", "otum");
    }
  }

  showTrackTeamDialog() {
    if (
      this.appContext.currentUser ||
      Object.keys(this.appContext.meetingCheckData["user"]).length
    ) {
      this.showTrackerDialog = true;
    } else {
      this.showCreateUser = true;
      this.appContext["nextDialog"] = "tracker";
      this.logger.info("UI", "show tracker dialog", {});
    }
  }

  hideTrackerDialog() {
    this.showTrackerDialog = false;
  }

  hideCreateMeeting(event) {
    this.showCreateMeetingDialog = false;
    this.appContext.isActiveInMeeting = false;
    this.logger.info("UI", "Create meeting dialog closed");
    this.cWindow.localStorage.removeItem("refresh_dialog");
  }

  hideCreateUserDialog() {
    this.showCreateUser = false;
    this.appContext.isActiveInMeeting = false;
    this.cWindow.localStorage.removeItem("refresh_dialog");
    this.logger.info("UI", "Create user dialog closed");
  }

  hideJoinMeeting() {
    this.showjoinoptions = false;
    this.appContext.isActiveInMeeting = false;
    this.cWindow.localStorage.removeItem("refresh_dialog");
    this.logger.info("UI", "Join meeting dialog closed");
  }

  hideScheduleMeetingDialog() {
    this.showScheduleMeeting = false;
    this.appContext.isActiveInMeeting = false;
    this.cWindow.localStorage.removeItem("refresh_dialog");
    this.logger.info("UI", "Schedule meeting dialog closed");
  }

  onSignIn(user) {}

  hideJoinMeetingDialog(isAccepted = true) {
    if (isAccepted) {
      this.showjoinmeeting = false;
      this.showjoinoptions = true;
      this.appContext.isActiveInMeeting = false;
    } else {
      this.showjoinmeeting = false;
      this.appContext.isActiveInMeeting = false;
    }
  }

  // convenience getter for easy access to form fields
  get form() {
    return this.registerForm.controls;
  }

  otmuJoin() {
    this.otumEntered = true;
    if (
      this.registerForm.value.otum.trim().length == 10 &&
      Number.isInteger(parseInt(this.registerForm.value.otum))
    ) {
      this.isConfirmLoading = true;
      this.logger.info("UI", "OTUM join clicked", {
        otum: this.registerForm.value.otum.trim(),
      });

      this.api
        .meetingCheck(this.registerForm.value.otum)
        .subscribe((data: any) => {
          console.log("check data at rootpage", data);
          this.showjoinmeeting = false;
          this.isConfirmLoading = false;
          this.showJoinOtumMeet = false;
          this.otumEntered = false;
          this.inputConferenceCode.nativeElement.value = "";

          if (data.status == "failed") {
            this.inputConferenceCode.nativeElement.value = "";
            this.otumEntered = false;
            this.appContext.showSnackBar(
              "error",
              "Invalid Conference Code",
              2000
            );
            this.logger.error(
              "UI",
              `Invalid Conference Code: ${this.registerForm.value.otum}`
            );

            return;
          }

          if (data.status == "success") {
            console.log("redirecting join meeting..");
            Object.assign(this.appContext.meetingCheckData, data);

            this.appContext.currentUser = data["user"];
            if (!data["user"].hasOwnProperty("translate")) {
              this.appContext.currentUser["translate"] = false;
            } else {
              this.appContext.currentUser["translate"] =
                data["user"]["translate"] === "true";
            }
            if (!data["user"].hasOwnProperty("translateLanguage")) {
              this.appContext.currentUser["translateLanguage"] = "en";
            }
            if (!data["user"].hasOwnProperty("autoPopup")) {
              this.appContext.currentUser["autoPopup"] = true;
            }
            if (!data["user"].hasOwnProperty("autoPopupDelay")) {
              this.appContext.currentUser["autoPopupDelay"] = "3";
            }

            this.checkdata = data;

            this.meetingUUID = data["ongoing"]["meetingUUID"];
            this.meetingName = data["ongoing"]["meetingName"];
            this.meetingDetails = data["ongoing"];
            this.meetingToken = data["meetingToken"];

            this.showjoinoptions = true;

            this.logger.info(
              "UI",
              `${data["user"]["userName"]}' joined '${this.meetingDetails["meetingName"]}' via conference code '${this.registerForm.value.otum}'`
            );
          }
        });
    }
  }

  joinReqApproved($event) {
    if ($event == "approved") {
      this.showconfirm = false;
      this.showJoinOtumMeet = false;
      this.createMeetingDialog();
    }
  }

  joinReqRejected($event) {
    this.showjoinoptions = false;
  }

  async createMeetingDialogOtum(event) {
    this.showjoinoptions = false;
    this.createMeetingDialog();
  }

  createMeetingDialogAVInput(event) {
    this.audioKind = event.audioKind;
    this.videoKind = event.videoKind;
    this.createMeetingDialog(event.cb); // event not going to be used.
  }

  async createMeetingDialog(cb = null) {
    this.appContext.localStream = await this.localMedia.getMedia(
      this.audioKind,
      this.videoKind,
      this.meetingDetails
    );
    if (!this.meetingToken) {
      this.api
        .getMeetingToken(this.meetingDetails["meetingUUID"])
        .subscribe((data) => {
          this.meetingToken = data["meetingToken"];
          this.createMeetingDialogComponent(cb);
        });
    } else {
      this.createMeetingDialogComponent(cb);
    }
  }

  createMeetingDialogComponent(cb = null) {
    this.showjoinoptions = false;
    if (typeof cb == "function") {
      cb();
    }

    let meetingDialogReference = this.meetingContainer.createComponent(
      this.meetingDialogFactory
    );
    let meetingDialogReferenceInstance = meetingDialogReference.instance;
    meetingDialogReferenceInstance.videoKind = this.videoKind;
    meetingDialogReferenceInstance.audioKind = this.audioKind;
    meetingDialogReferenceInstance.meetingDetails = this.meetingDetails; // should be already set somewhere.
    meetingDialogReferenceInstance.token = this.meetingToken;
    meetingDialogReferenceInstance.newMeeting = this.newMeeting; // new Meeting .. joinMeeting false .. newMeeting true

    this.appContext.meetingDialogsArray.push(meetingDialogReference);
  }

  otmuJoinCancel(): void {
    this.showJoinOtumMeet = false;
    this.otmuInput = "";
    this.isConfirmLoading = false;
    this.logger.info("UI", "OTUM join dialog closed");
  }

  registerCancel() {
    this.emailAddress = "";
    this.otp = null;
    this.showRegister = false;
    setTimeout(() => {
      this.registerFlow = 0;
    }, 100);
  }

  openDialog() {
    this.appContext.debugWindowRef = this.debugDialog.open(
      DebugWindowComponent,
      { width: "100vw", maxWidth: "100vw" }
    );

    this.appContext.debugWindowRef.afterClosed().subscribe((result) => {
      console.log(`Dialog result: ${result}`);
    });
  }

  register() {
    this.isConfirmLoading = true;
    this.registerError = false;
    this.api.sendMail(this.emailAddress).subscribe((e: any) => {
      if (e.status == 200) {
        this.appContext.showSnackBar("info", "OTP Sent", 2000);
        this.isConfirmLoading = false;
        this.registerFlow = 1;
      }
    });
  }

  registerOTPVerify() {
    this.isConfirmLoading = true;
    this.api.verifyEmailOTP(this.emailAddress, this.otp).subscribe((e: any) => {
      if (e.status) {
        this.appContext.showSnackBar("info", "OTP Verify Success", 2000);
        this.api
          .updateUserDetails({
            ...this.appContext.allUsersObj[
              this.appContext.currentUser.userUUID
            ],
            verifiedemail: this.emailAddress,
          })
          .subscribe((e) => {
            this.isConfirmLoading = false;
            this.appContext.allUsersObj[
              this.appContext.currentUser.userUUID
            ].verifiedemail = this.emailAddress;
            this.appContext.showSnackBar("info", "Email Updated", 2000);
            this.registerFlow = 0;
            this.otp = null;
            this.emailAddress = "";
            this.showRegister = false;
          });
      } else {
        this.isConfirmLoading = false;
        this.registerError = true;
        this.registerErrorMessage = "Entered OTP is incorrect/ expired.";
        this.appContext.showSnackBar("error", "Error", 2000);
      }
    });
  }

  keepAppFG() {
    this.isAppFG = false;
    localStorage.setItem("isAppFG", "true");
  }
}
