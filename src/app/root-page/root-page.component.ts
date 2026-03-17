import {
  Component,
  OnInit,
  ComponentFactoryResolver,
  ViewChild,
  ElementRef,
  AfterViewInit,
  ViewContainerRef,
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
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA, MatDialogConfig } from '@angular/material/dialog';

// import { MessageService } from 'primeng/api';
import { MeetingDialogComponent } from "../meeting-dialog/meeting-dialog.component";

import * as _ from "lodash";
import * as $ from "jquery";
import * as moment from "moment";
import { FeatureComingSoonComponent } from "../feature-coming-soon/feature-coming-soon.component";
import { ListDialogComponent } from "../list-dialog/list-dialog.component";
import { TrackerApiService } from "../service/tracker-api.service";
import { LocationEventService } from "../service/tracker-location.service";
import { EventService } from "../service/event.service";
import { ToastrService } from "ngx-toastr";
import { environment } from "src/environments/environment";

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
  loading = false;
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
  allEventsData = [];
  newCreateUser: boolean = false;

  // Computes remaining days for current entitlement; null when unavailable/invalid.
  get planDaysRemaining(): number | null {
    const expiresAt = this.appContext?.currentUser?.entitlement?.expiresAt;
    if (!expiresAt) return null;

    const expiry = moment(expiresAt);
    if (!expiry.isValid()) return null;

    const today = moment().startOf("day");
    const daysLeft = expiry.startOf("day").diff(today, "days");
    return daysLeft >= 0 ? daysLeft : 0;
  }

  get hasActivatePlan(): number | null {
    const hasActiveSubscription = this.appContext?.currentUser?.entitlement?.hasActiveSubscription;
    const canAccess = this.appContext?.currentUser?.entitlement?.canAccess;

    if (hasActiveSubscription && canAccess) {
      return 1; // Active and can access
    } else if (hasActiveSubscription && !canAccess) {
      return 0; // Active but cannot access (e.g. pending activation)
    } else {
      return null; // No active subscription
    }
  }

  constructor(
    private router: Router,
    private rtc: RtcService,
    private api: ApiService,
    private trackerEventLocation: LocationEventService,
    private event: EventService,
    public platform: Platform,
    private logger: LoggerService,
    private route: ActivatedRoute,
    private formBuilder: FormBuilder,
    private localMedia: LocalmediaService,
    private resolver: ComponentFactoryResolver,
    private common: CommonService,
    public debugDialog: MatDialog,
    public appContext?: ContextService,
    public trackerApi?: TrackerApiService,
    private dialog?: MatDialog,
    private listDialogRef?: MatDialogRef<ListDialogComponent>,
    private toastr?: ToastrService
  ) { }

  installPwa(): void {
    this.promptEvent.prompt();
  }

  ngOnInit(): void {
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
        console.log("+++DATA", data);
        this.meetingInvite(data);
      }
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
      this.appContext.showSnackBar("error", `Please enable cookies in browser setting`, 5000);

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
        if (this.appContext.meetingCheckData["user"]["userUUID"] == undefined) {
          this.meetingDetails = this.appContext.meetingCheckData["ongoing"];
          this.showjoinmeeting = true;
        } else {
          this.meetingDetails = this.appContext.meetingCheckData["ongoing"];
          this.meetingToken = this.appContext.meetingCheckData["meetingToken"];
          // this.showconfirm = true;
          this.showjoinoptions = true;
        }
      }
      console.log(this.appContext?.currentUser, "this.appContext?.currentUser")
      if (this.appContext?.currentUser != undefined) {
        this.trackerApi.getAllEvents().subscribe((res: any) => {
          console.log(res, "res all events check")
          this.allEventsData = res?.data.sort((a, b) => b.eventCreatedTS - a.eventCreatedTS);
          this.appContext.eventData = this.allEventsData[0];
          this.appContext.allEvents = this.allEventsData;
        });
      }
      this.showTrackerDialog = false;
    });

    this.rtc.waitForConnectionTrigger.subscribe((data) => {
      console.log("waitFor connection Trigger 2.");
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

        this.rtc.newConnectionOpened().subscribe((data) => {
          if (document.querySelector(".new-session")) {
            document.querySelector(".new-session").classList.add("show");
          }
        });
      }
    });
  }
  startTeamTrack(data: any) {
    this.event.disconnectSocketfromclient();
    this.trackerEventLocation.disconnectSocketfromclient();
    this.loading = true;
    this.appContext.eventData = data;
    this.trackerApi?.joinEvent(this.appContext.eventData?.eventUUID).subscribe((res: any) => {
      this.loading = false;
      console.log(res, "cureent details");
      this.appContext.eventData = res?.data?.eventData;
      this.appContext.eventToken = res?.data?.eventToken;
      this.appContext.currentUser = res?.data?.userData;
      this.appContext.currentUser['trackFrom'] = this.appContext.currentUser['trackFrom'] ? this.appContext.currentUser['trackFrom'] : "Web App"
      // localStorage.setItem("trackertoken", this.appContext.currentUser?.token);
      localStorage.setItem("trackereventtoken", res?.data?.eventToken);
      console.log(this.appContext, "this.appContext")
      this.trackerEventLocation.listeners(this.appContext.eventToken, this.appContext.currentUser?.trackFrom);
      this.event.init(this.appContext.eventToken);
      // if (environment.environment != 'local'){
      // this.logger.loggerinit(localStorage.getItem("trackertoken"), { user: res?.data?.userData, eventData: this.appContext.eventData });
      // }
      this.appContext["nextDialog"] = "tracker";
      this.showTrackerDialog = true;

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
      this.logger.info("UI", "join event api response", loggerPayload);

    }, err => {
      console.log(err, "error")
      this.loading = false;
      this.toastr.error(err?.error?.message);
    })
    // this.showTrackTeamDialog();


  }
  ngOnDestroy() {
    this.subs.map((sub) => sub.complete());
    this.subs = [];
  }

  navigateToSubscriptionOptions() {
    this.router.navigate(['/subscription']);
  }

  openMeetingsListDialog() {
    // this.appContext.sidebarEvents.next("open-list");
    this.appContext.sidebarActive = false;
    const dialogConfig: any = new MatDialogConfig();

    if (window.innerWidth > 800) {
      dialogConfig.height = "400px";
      dialogConfig.width = "650px";
    }
    dialogConfig.autoFocus = false;
    dialogConfig.panelClass = "list-dialog-dialog";

    let data: any = {};

    data = {
      ...data,
      title: 'Meetings',
      key: 'group',
      all: this.appContext.allEvents,
      hosted: this.appContext.hostedMeetingsList,
      ongoing: this.appContext.ongoingMeetingsList,
      scheduled: this.appContext.scheduledMeetingsList,
      joined: this.appContext.joinedMeetingsList,
    }
    dialogConfig.data = data;

    // this.listDialogRef = this.dialog.open(ListDialogComponent, dialogConfig);
    let dialogRef = this.dialog.open(ListDialogComponent,
      {

        data: dialogConfig,
        panelClass: 'customcamerimagepopup'
      });
    dialogRef.afterClosed().subscribe((result: any) => {
      if (result?.event === 'start') {
        console.log(result?.data, "respected event")
        this.startTeamTrack(result?.data);
      }
    })
  }
  taskManagementRoute() {
    this.router.navigate(['/taskManagement'])
    this.appContext.sidebarActive = false;
    this.appContext.isActiveInMeeting = false;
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
      this.meetingDataInput(data);
    });
  }

  meetingInvite(meetingDetails: any) {
    this.showInvite = true;
    // this.api
    //   .getMeetingOTMU({ meetingUUID: meetingDetails["meetingUUID"] })
    //   .subscribe((data: any) => {
    //     this.meetingName = meetingDetails["meetingName"];
    //     this.showInvite = true;
    //     this.otum = data["otum"];
    //     this.inviteMeetingData = meetingDetails;
    //   });

    // this.logger.info(
    //   "UI",
    //   `User=>'${this.appContext.currentUser.userName}' opened Invite window from root-page in meeting =>'${meetingDetails["meetingName"]}'`,
    //   { meetingData: meetingDetails, currentUser: this.appContext.currentUser },
    //   meetingDetails["meetingUUID"],
    //   true
    // );
  }

  meetingDataInput(data: any) {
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
    if (
      this.appContext.meetingCheckData["user"]["userUUID"] ||
      this.appContext.currentUser
    ) {
      this.showCreateMeetingTopic = true;
      this.logger.info(
        "UI",
        "show create-meeting dialog",
        this.appContext.meetingCheckData["user"]
          ? this.appContext.meetingCheckData["user"]
          : this.appContext.currentUser
      );
    } else {
      this.showCreateUser = true;
      this.appContext["nextDialog"] = "meeting";
      this.logger.info("UI", "show create-user dialog", {});
    }

    this.appContext.isActiveInMeeting = true;
  }

  scheduleMeeting() {
    if (
      this.appContext.meetingCheckData["user"]["userUUID"] ||
      this.appContext.currentUser
    ) {
      this.showScheduleMeeting = true;
      this.logger.info(
        "UI",
        "show schedule-meeting dialog",
        this.appContext.meetingCheckData["user"]
          ? this.appContext.meetingCheckData["user"]
          : this.appContext.currentUser
      );
    } else {
      this.showCreateUser = true;
      this.appContext["nextDialog"] = "schedule-meeting";
      this.logger.info(
        "UI",
        "show create-user dialog (Triggered on-click of shedule-meeting)",
        {}
      );
    }
  }

  showNextDialog() {
    // if (this.appContext["nextDialog"] == "meeting") {
    //   this.showCreateMeetingTopic = true;
    // } else if (this.appContext["nextDialog"] == "schedule-meeting") {
    //   this.showScheduleMeeting = true;
    // } else if (this.appContext["nextDialog"] == "tracker") {
    //   this.showTrackerDialog = true;
    // }
    this.trackerApi.getAllEvents().subscribe((res: any) => {
      console.log(res, "res all events check")
      this.allEventsData = res?.data.sort((a, b) => b.eventCreatedTS - a.eventCreatedTS);
      this.appContext.allEvents = this.allEventsData;
    })
    this.appContext["nextDialog"] = "tracker";
    this.showTrackerDialog = true;
    delete this.appContext["nextDialog"];
  }

  showJoinOTMUModal(): void {
    if (
      this.appContext.currentUser ||
      Object.keys(this.appContext.meetingCheckData["user"]).length
    ) {
      this.showJoinOtumMeet = true;
      this.logger.info(
        "UI",
        "Show join via OTMU modal-dialog",
        this.appContext.meetingCheckData["user"]
          ? this.appContext.meetingCheckData["user"]
          : this.appContext.currentUser
      );
      setTimeout(() => {
        this.inputConferenceCode.nativeElement.focus();
      }, 300);
    } else {
      this.showCreateUser = true;
    }
  }

  showTrackTeamDialog() {
    // if (
    //   this.appContext.currentUser ||
    //   Object.keys(this.appContext.meetingCheckData["user"]).length
    // ) {
    //   alert("if")
    //   this.showTrackerDialog = true;
    //   this.appContext.markerTrigger.next('show');
    //   this.common.setupPrereq.next("setup");
    // } else {
    //   alert("else")
    //   this.showCreateUser = true;
    //   this.appContext["nextDialog"] = "tracker";
    //   this.logger.info("UI", "show tracker dialog", {});
    // }

    this.showCreateUser = true;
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

  hideJoinMeetingDialog() {
    this.showjoinmeeting = false;
    this.showjoinoptions = true;
    this.appContext.isActiveInMeeting = false;
    // this.showconfirm = true;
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
              this.appContext.currentUser["autoPopup"] = false;
            } else {
              this.appContext.currentUser["autoPopup"] =
                data["user"]["autoPopup"] === "true";
            }
            if (!data["user"].hasOwnProperty("autoPopupDelay")) {
              this.appContext.currentUser["autoPopupDelay"] = "5";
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
    setTimeout(() => {
      this.createMeetingDialog(event.cb); // event not going to be used.
    }, Math.floor(Math.random() * (2000 - 500 + 1)) + 500);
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
      let shareLinkTemplate = `*${this.appContext.currentUser.userName
        }* is inviting you to join *${conferenceTopic}*.\n\nJoin through web browser: \n${meetingLink}\n\nJoin through QuickMeet iOS App: \n${meetingLink.replace(
          /http(s)?/g,
          "QuickMeet"
        )}\n\nJoin using Conference Code: *${this.otum}*`;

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
  trackDeliveries() {
    this.debugDialog.open(FeatureComingSoonComponent,
      {
        width: '400px',
        height: '300px',
        panelClass: 'feature-coming-popup',

      });
  }
}
