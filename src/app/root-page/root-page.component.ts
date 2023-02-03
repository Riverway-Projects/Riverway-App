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

@Component({
  selector: "app-root-page",
  templateUrl: "./root-page.component.html",
  styleUrls: ["./root-page.component.scss"],
  // providers: [MessageService]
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

  showInvite: Boolean = false;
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
  showCreateMeetingTopic: Boolean = false;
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
  }

  installPwa(): void {
    this.promptEvent.prompt();
  }

  ngOnInit(): void {
    if (navigator.userAgent.match(/Android/i)
    || navigator.userAgent.match(/webOS/i)
    || navigator.userAgent.match(/iPhone/i)
    || navigator.userAgent.match(/iPad/i)
    || navigator.userAgent.match(/iPod/i)
    || navigator.userAgent.match(/BlackBerry/i)
    || navigator.userAgent.match(/Windows Phone/i)) {
      this.appContext.showSnackBar(
        "warning",
        `For a better experience, it is advised to connect via a desktop or laptop with a reliable network.`,
        5000
      );
    }
    let isAppFGTrue = localStorage.getItem("isAppFG");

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

    this.appContext.meetingInviteTrigger.subscribe((data) => {
      if (data) {
        this.meetingInvite(data);
      }
    });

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
      if (data) {
        this.openDialog();
      }
    });

    this.common.createUser.subscribe((data) => {
      if (data) {
        this.showCreateUser = true;
      }
    });

    setInterval(() => {
      if (this.rtc.connected) {
        this.rtc.sendPing({ timestamp: Date.now() });
      }
    }, 2000);
  }

  ngAfterViewInit() {
    if (!navigator.cookieEnabled)
      this.appContext.showSnackBar(
        "error",
        `Please enable cookies in browser setting`,
        5000
      );

    this.subs.map((sub) => sub.unsubscribe());
    this.logger.info(
      "UI",
      !this.appContext.currentUser
        ? "Root Page Initiated"
        : `Root Page for user=>'${this.appContext.currentUser.userName}'`,
      {}
    );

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
      console.log("waitFor connection Trigger 2.", data);
      if (data === "disconnected") {
        this.appContext.showSnackBar(
          "warning",
          `Lost connection with server. Please check your Internet/Router.`,
          2000
        );
      }
      if (data === "connected") {
        this.appContext.showSnackBar(
          "success",
          `Connected with server.`,
          2000,
          "rtc-connect"
        );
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
  }

  ngOnDestroy() {
    this.subs.map((sub) => sub.complete());
    this.subs = [];
  }

  getCreatorName(meeting) {
    return meeting.createdby == this.appContext.currentUser?.userUUID
      ? this.appContext.currentUser.userName
      : this.appContext.allUsers?.filter(
          (m) => m.userUUID === meeting.createdby
        )[0]?.userName;
  }

  openMeetingsListDialog() {
    this.appContext.sidebarEvents.next("open-list");
  }

  async meetingTopicInput(event) {
    console.log("event ...", event, event.videoKind);
    this.showCreateMeetingTopic = false;
    //  this.createMeetingDialog(event)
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
      this.createMeetingInput(data);
    });
  }

  meetingInvite(meetingDetails: any) {
    this.api
      .getMeetingOTMU({ meetingUUID: meetingDetails["meetingUUID"] })
      .subscribe((data: any) => {
        this.meetingName = meetingDetails["meetingName"];
        this.showInvite = true;
        this.otum = data["otum"];
        this.inviteMeetingData = meetingDetails;
      });

    this.logger.info(
      "UI",
      `User=>'${this.appContext?.currentUser?.userName}' opened Invite window from root-page in meeting =>'${meetingDetails["meetingName"]}'`,
      { meetingData: meetingDetails, currentUser: this.appContext.currentUser },
      meetingDetails["meetingUUID"],
      true
    );
  }

  createMeetingInput(data: any) {
    if (this.appContext.isMobile) {
      this.isAppFG = true;
      localStorage.setItem("isAppFG", "false");
    }
    this.showCreateMeetingTopic = false;
    this.meetingDetails = data["meetingData"];
    this.meetingToken = data["meetingToken"];
    this.newMeeting = true;
    this.showjoinoptions = true;

    let logMsg;
    let meetingData = data["meetingData"];
    meetingData["meetingToken"] = data["meetingToken"];
    if (data["meetingToken"]) {
      this.appContext.newlyCreatedMeetings.push(meetingData);
      logMsg = "created new";
    } else {
      logMsg = "is joining the";
    }

    this.logger.info(
      "UI",
      `User=>'${this.appContext.currentUser.userName}' ${logMsg} meeting=>'${data["meetingData"]["meetingName"]}' from Root-page`,
      {
        meetingData: this.meetingDetails,
        currentUser: this.appContext.currentUser,
      },
      this.meetingDetails["meetingUUID"],
      true
    );
  }

  scheduledMeetingData() {
    // Code here
  }

  showMeetingDialog() {
    this.logger.info("UI", "Start meeting button clicked", {});

    if (
      !this.appContext.currentUser?.["email"] &&
      !this.appContext.currentUser?.["phone"] &&
      this.appContext.currentUser?.["userUUID"]
    ) {
      this.common.auth.next("register");
      this.logger.info("UI", "Register dialog opened after user created", {});
      return;
    }

    if (
      this.appContext.meetingCheckData["user"]["userUUID"] ||
      this.appContext.currentUser
    ) {
      this.showCreateMeetingTopic = true;
      this.logger.info(
        "UI",
        "Create-meeting dialog opened",
        this.appContext.meetingCheckData["user"]
          ? this.appContext.meetingCheckData["user"]
          : this.appContext.currentUser
      );
    } else {
      // this.showCreateUser = true;
      this.common.auth.next("register");
      this.appContext["nextDialog"] = "meeting";
      this.logger.info("UI", "Register dialog opened", {});
    }

    this.appContext.isActiveInMeeting = true;
  }

  showFeedbackDialog() {
    this.common.feedback.next("");
  }

  scheduleMeeting() {
   console.log("MCD", this.appContext.meetingCheckData, "CU", this.appContext.currentUser);

    this.logger.info("UI", "Schedule meeting button clicked", {});

    if (!this.appContext.currentUser?.["userUUID"] || this.appContext.currentUser?.["userUUID"] && this.appContext.currentUser?.["isPhoneEmail"] === 'none'){
      this.common.auth.next("register");
      this.logger.info("UI", "Register dialog opened after user created", {});
      return;
    }
   console.log("***MCD", this.appContext.meetingCheckData, "***CU", this.appContext.currentUser);

    if (
      this.appContext.meetingCheckData["user"]["userUUID"] ||
      this.appContext.currentUser ||
      this.appContext.meetingCheckData["user"]["email"]
    ) {
      this.showScheduleMeeting = true;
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
      this.logger.info(
        "UI",
        "User not registered, Create User dialog opened",
        {}
      );
    }
  }

  showNextDialog() {
    if (this.appContext["nextDialog"] == "meeting") {
      this.showCreateMeetingTopic = true;
    } else if (this.appContext["nextDialog"] == "schedule-meeting") {
      this.showScheduleMeeting = true;
    } else if (this.appContext["nextDialog"] == "tracker") {
      this.showTrackerDialog = true;
    }
    delete this.appContext["nextDialog"];
  }

  showJoinOTMUModal(): void {
    this.logger.info("UI", "Join meeting button clicked", {});

    if (
      this.appContext.currentUser ||
      Object.keys(this.appContext.meetingCheckData["user"]).length
    ) {
      this.showJoinOtumMeet = true;
      this.logger.info(
        "UI",
        "Join Meeting dialog opened",
        this.appContext.meetingCheckData["user"]
          ? this.appContext.meetingCheckData["user"]
          : this.appContext.currentUser
      );
      setTimeout(() => {
        this.inputConferenceCode.nativeElement.focus();
      }, 300);
    } else {
      this.showCreateUser = true;
      this.cWindow.localStorage.setItem("isRegistering", "1");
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
    this.showCreateMeetingTopic = false;
    this.appContext.isActiveInMeeting = false;
  }

  hideCreateUserDialog() {
    this.showCreateUser = false;
    this.appContext.isActiveInMeeting = false;
  }

  hideJoinMeeting() {
    this.showjoinoptions = false;
    this.appContext.isActiveInMeeting = false;
  }

  hideScheduleMeetingDialog() {
    this.showScheduleMeeting = false;
    this.appContext.isActiveInMeeting = false;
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
      this.registerForm.value.otum.length == 10 &&
      Number.isInteger(parseInt(this.registerForm.value.otum))
    ) {
      this.isConfirmLoading = true;

      this.api
        .meetingCheck(this.registerForm.value.otum)
        .subscribe((data: any) => {
          console.log("check data at rootpage", data);
          this.showjoinmeeting = false;
          this.isConfirmLoading = false;
          this.showJoinOtumMeet = false;
          this.otumEntered = false;
          this.inputConferenceCode.nativeElement.value = "";

          if (data.status == "success") {
            console.log("redirecting join meeting..");
            Object.assign(this.appContext.meetingCheckData, data);

            if (data["user"] && data["user"]["userUUID"] == undefined) {
              this.router.navigate(["/joinconference"], {
                queryParams: { otum: this.registerForm.value.otum },
              });
              return;
            }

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

            // if (data['user']['userUUID'] != data['ongoing']['createdby']) { // Not a host
            //   this.showjoinoptions = true;
            // } else {
            this.showjoinoptions = true;
            // }

            this.logger.info(
              "UI",
              `User=>'${data["user"]["userName"]}' Joined meeting=>'${this.meetingDetails["meetingName"]}' via conference code=>'${this.registerForm.value.otum}'`,
              { currentUser: data["user"], meetingData: this.meetingDetails },
              this.meetingUUID
            );
          } else if (data.status == "failure") {
            this.inputConferenceCode.nativeElement.value = "";
            this.otumEntered = false;
            this.appContext.showSnackBar(
              "error",
              "Invalid Conference Code",
              2000
            );
            this.logger.info(
              "UI",
              `User=>'${this.appContext.currentUser["userName"]}' trying to join meeting via conference code=>'${this.registerForm.value.otum}' is invalid`,
              { currentUser: this.appContext.currentUser }
            );
          }
        });
    }
  }

  joinReqApproved($event) {
    // this.showjoinoptions = true;
    if ($event == "approved") {
      this.showconfirm = false;
      this.showJoinOtumMeet = false;
      this.createMeetingDialog();
    }
  }

  joinReqRejected($event) {
    this.showjoinoptions = false;
    // this.showconfirm = false;
  }

  async createMeetingDialogOtum(event) {
    console.log("event....fron join options", event);
    this.showjoinoptions = false;
    this.createMeetingDialog();
  }

  createMeetingDialogAVInput(event) {
    console.log("event....fron join options AV input", event);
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
  }

  registerCancel() {
    this.emailAddress = "";
    this.otp = null;
    this.showRegister = false;
    setTimeout(() => {
      this.registerFlow = 0;
    }, 100);
  }

  shareLink(kind: string) {
    if (this.inviteMeetingData?.type == "scheduled") {
      this.appContext.copyInvite({
        ...this.inviteMeetingData,
        otum: this.otum,
        kind,
      });
      return;
    }

    try {
      let meetingLink =
        document.location.origin + "/joinconference?otum=" + this.otum;
      let meetingTopic = this.meetingName;
      let conferenceTopic = _.capitalize(meetingTopic);
      let shareLinkTemplate = `*${this.appContext.currentUser.userName}* is inviting you to join *${conferenceTopic}*.\n\nJoin using link: \n${meetingLink}\n\nJoin using Conference Code: *${this.otum}*`;

      if (kind == "copy-clipboard" || kind == "iOS") {
        let $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(shareLinkTemplate).select();
        document.execCommand("copy");
        $temp.remove();

        this.appContext.showSnackBar("success", `Copied To Clipboard`, 2000);
      } else if (kind == "whatsapp") {
        window.open(
          `https://api.whatsapp.com/send?text=${encodeURIComponent(
            shareLinkTemplate
          )}`
        );
      } else if (kind == "twitter") {
        window.open(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(
            shareLinkTemplate
          )}`
        );
      } else if (kind == "gmail") {
        if (!this.platform.ANDROID && !this.platform.IOS) {
          window.open(`https://mail.google.com/mail/u/0/?fs=1
          &body=${encodeURIComponent(shareLinkTemplate)}&tf=cm`);
          // &su=*${this.appContext.currentUser.userName}* is inviting you to join *${conferenceTopic}*
        } else if (this.platform.ANDROID || this.platform.IOS) {
          window.open(
            `mailto:?subject=&body=${encodeURIComponent(shareLinkTemplate)}`
          );
        }
      } else if (kind == "sms") {
        window.open(`sms:?=&body=${encodeURIComponent(shareLinkTemplate)}`);
      } else if (kind == "copy-link") {
        var $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(meetingLink).select();
        document.execCommand("copy");
        $temp.remove();
        this.appContext.showSnackBar(
          "success",
          `Link Copied To Clipboard`,
          2000
        );
      } else if (kind == "copy-code") {
        var $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(this.otum).select();
        document.execCommand("copy");
        $temp.remove();
        this.appContext.showSnackBar(
          "success",
          `Conference Code Copied To Clipboard`,
          2000
        );
      }

      this.logger.info(
        "UI",
        `User=>'${this.appContext.currentUser.userName}' Shared a invite through ${kind} in the meeting => '${this.meetingName}'`,
        {
          meetingData: this.appContext.currentMeeting,
          currentUser: this.appContext.currentUser,
          shareLinkTemplate: shareLinkTemplate,
        }
      );
    } catch (error) {
      this.logger.error(
        "UI",
        "Angular exception handler inside shareLink() in meeting-dialog.component",
        error
      );
    }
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
