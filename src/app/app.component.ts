import {
  Component,
  Injector,
  OnInit,
  TemplateRef,
  ViewChild,
  ViewContainerRef,
} from "@angular/core";
import {
  ActivatedRoute,
  Event,
  Router,
  RoutesRecognized,
} from "@angular/router";

import { Platform } from "@angular/cdk/platform";
import { ApiService } from "./service/api.service";
import { RtcService } from "./service/rtc.service";
import { LoggerService } from "./service/logger/logger.service";
import { ContextService } from "./service/context.service";
import { EventService } from "./service/event.service";
import { environment } from "src/environments/environment";
@Component({
  selector: "body[loading-root]",
  templateUrl: "app.component.html",
  styleUrls: ["app.component.scss"],
})
export class AppComponent implements OnInit {
  @ViewChild("meetingDialogsContainer", { read: ViewContainerRef })
  meetingDialogsContainer;
  @ViewChild("screenShareContainer", { read: ViewContainerRef })
  screenShareContainer;

  @ViewChild("template", { read: TemplateRef }) template: TemplateRef<any>;

  private visited;
  private otum;
  checkDataAvailable: Boolean = false;

  constructor(
    private platform: Platform,
    // private splashScreen: SplashScreen,
    // private statusBar: StatusBar,
    public appContext: ContextService,

    private api: ApiService,
    private event: EventService,
    private logger: LoggerService,
    private rtc: RtcService,
    private injector: Injector,
    private router: Router,
    private route: ActivatedRoute
  ) {
    // this.meetingf = new Meeting(injector);
    this.appContext.sidebarActive = false;
    this.initializeApp();
  }

  initializeApp() {
    // this.platform.ready().then(() => {
    //   this.statusBar.styleDefault();
    //   this.splashScreen.hide();
    // });
  }

  ngOnInit() {


    if (
      !localStorage.getItem('enableLogs') && (
      environment.environment == "testing" ||
      environment.environment == "production")
    ) {
      window.console.log = () => {};
      window.console.error = () => {};
    }

    this.router.events.subscribe((event: Event) => {
      if (!!event && event instanceof RoutesRecognized) {
        const params = event.state.root.firstChild.queryParams;
        console.log("Inside routes recognized ... ", params);
        let otum = params.otum;
        this.otum = otum;
        if (
          event.state.url == "/contact" ||
          event.state.url == "/terms" ||
          event.state.url.startsWith("/recordings") ||
          event.state.url == "/privacy"
        ) {
          this.checkDataAvailable = true;
          return;
        }

        this.api.meetingCheck(otum).subscribe((data: any) => {
          console.log("meetingcheck ...", data);

          let isRegistering = localStorage.getItem("isRegistering");

          if (!data?.user?.userUUID) {
            this.appContext.noTokenLogger = this.logger.loggerinit(
              "notoken",
              {}
            );

            // cookies or third-party cookies are blocked

            if (isRegistering && isRegistering == "2") {
              this.appContext.showNotification({
                title: "Enable Cookie to complete registeration ",
                body: `It appears that your previous attempt to register was unsuccessful.
                Please check your browser's settings to see if third-party cookies are blocked
                <b>Settings -> Privacy and Security -> Cookies and Other site data -> enable Allow all cookies</b>
                `,
                duration: 50000,
                type: "error",
                placement: "bottomLeft",
              });
            }

            // if(environment.environment == 'local') {
            //   this.api.createDummyUser();
            // }
          }

          this.appContext.meetingCheckData = data;

          if (data.status != "success") {
            this.appContext.showSnackBar(
              "error",
              "Invalid Conference Code",
              2000
            );
            this.logger.info("UI", `Invalid Conference Code - ${otum}`, {});
            this.router.navigate([""]);
          }

          if (data?.user?.userUUID) {
            if (isRegistering && isRegistering == "2") {
              localStorage.removeItem("isRegistering");
            }

            // user exist case..
            // this.api.getEvent().subscribe((data: any) => {
            //   this.appContext.eventData = data["data"]["eventData"];
            // });

            this.appContext.recentMeetings = data['allMeetings'].sort((a, b) => Number(b.meetingCreatedTS) - Number(a.meetingCreatedTS));
            this.appContext.hostedMeetings =
              this.appContext.recentMeetings.filter(
                (obj) => obj.createdby == data["user"]["userUUID"] 
              );
            this.appContext.ongoingMeetings =
              this.appContext.recentMeetings.filter(
                (obj) => obj.meetingEnded != "true"
              );
            this.appContext.scheduledMeetingsList = data["allMeetings"].filter(
              (obj) => obj.type == "scheduled"
            );

            delete data["user"].state; // Temporarily removing state key because value is ==> "[object Object]"   but expected ==> { micActive: true, videoActive:false } from response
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

            if (data["usrToken"]) this.appContext.userToken = data["usrToken"];
            else this.appContext.userToken = data["meetingToken"]; // temporary.. should be fixed.

            this.rtc.init(this.appContext.userToken);

            this.rtc.waitUntilConnected().subscribe((data) => {
              console.log("connect to rtc ..existing user");
              this.checkDataAvailable = true;
            });
            if (
              environment.environment == "production" ||
              environment.environment == "testing"
            )
              this.logger.loggerinit(
                data["usrToken"],
                data,
                this.appContext.noTokenLogger
              );
          } else {
            this.checkDataAvailable = true;
          }
        });
      }
    });

    this.appContext.getMeetingsTrigger.subscribe((e) => {
      this.updateMeetingsList();
    });
  }

  windowEvents() {
    this.appContext.isOnline = navigator.onLine;

    window.addEventListener("online", (event) => {
      this.appContext.isOnline = true;
      this.appContext.showSnackBar("success", "You are back online", 2000);

      if (this.appContext.currentUser) {
        if (this.appContext["currentMeeting"]) {
          this.logger.info(
            "UI",
            `The network connection got back for user=>'${this.appContext.currentUser.userName}' who was in meeting=>'${this.appContext["currentMeeting"]["meetingName"]}'`,
            {
              currentUser: this.appContext.currentUser,
              meetingData: this.appContext["currentMeeting"],
              eventData: { eventName: "online" },
            },
            this.appContext["currentMeeting"]["meetingUUID"]
          );

          if (this.platform.ANDROID || this.platform.IOS) {
            // This changes is to set updating Grid UI in chrome on network back
            setTimeout(() => {
              this.appContext.meetingDialogsArray[0].instance.windowResize =
                "default";
              // this.appContext.meetingDialogsArray[0].instance.updateParticipantCardUI();
            }, 6000);
          }

          if (this.rtc.connected) {
            setTimeout(() => {
              // this.rtc.getScreenShare();
            }, 0);
          }
        } else {
          this.logger.info(
            "UI",
            `The network connection got back for user=>'${this.appContext.currentUser.userName}`,
            {
              currentUser: this.appContext.currentUser,
              eventData: { eventName: "online" },
            }
          );
        }
      }
    });

    window.addEventListener("offline", (event) => {
      this.appContext.isOnline = false;
      this.appContext.isShowScreenShare = false;

      if (this.appContext?.screenshareStream?.stream) {
        this.appContext.screenshareStream.stream
          .getTracks()
          .forEach((track) => track.stop());
        this.appContext.screenshareStream = null;
      }

      if (
        this.appContext.currentMeeting &&
        typeof this.appContext.currentMeeting.stopScreenShare == "function"
      ) {
        this.appContext.currentMeeting.stopScreenShare();
      }

      this.appContext.showSnackBar("error", "You are offline", 2000);

      if (this.appContext.currentUser) {
        if (this.appContext["currentMeeting"]) {
          this.logger.info(
            "UI",
            `The network connection has been lost for user=>'${this.appContext.currentUser.userName}' who was in meeting=>'${this.appContext["currentMeeting"]["meetingName"]}'`,
            {
              currentUser: this.appContext.currentUser,
              meetingData: this.appContext["currentMeeting"],
              eventData: { eventName: "offline" },
            },
            this.appContext["currentMeeting"]["meetingUUID"]
          );
        } else {
          this.logger.info(
            "UI",
            `The network connection has been lost for user=>'${this.appContext.currentUser.userName}`,
            {
              currentUser: this.appContext.currentUser,
              eventData: { eventName: "offline" },
            }
          );
        }
      }
    });

    setTimeout(() => {}, 1000);

    document.addEventListener("visibilitychange", (event) => {
      if (this.appContext.currentUser) {
        if (this.appContext["currentMeeting"]) {
          if (document.visibilityState === "visible") {
            this.logger.info(
              "UI",
              `User=>'${this.appContext.currentUser.userName}' switched back this site who was in meeting=>'${this.appContext["currentMeeting"]["meetingName"]}'.`,
              {
                currentUser: this.appContext.currentUser,
                meetingData: this.appContext["currentMeeting"],
                eventData: {
                  eventName: "visibilitychange",
                  eventState: document.visibilityState,
                },
              },
              this.appContext["currentMeeting"]["meetingUUID"]
            );
          } else {
            this.logger.info(
              "UI",
              `User=>'${this.appContext.currentUser.userName}' switched away from this site who was in meeting=>'${this.appContext["currentMeeting"]["meetingName"]}'.`,
              {
                currentUser: this.appContext.currentUser,
                meetingData: this.appContext["currentMeeting"],
                eventData: {
                  eventName: "visibilitychange",
                  eventState: document.visibilityState,
                },
              },
              this.appContext["currentMeeting"]["meetingUUID"]
            );
            // 'User navigated to a new page, switched to other tab, closed the tab, minimized or closed the browser, OR, on mobile, switched from the browser to a different app.'
          }
        } else {
          // User not in meeting
          if (document.visibilityState === "visible") {
            this.logger.info(
              "UI",
              `User=>'${this.appContext.currentUser.userName}' switched back this site.`,
              {
                currentUser: this.appContext.currentUser,
                eventData: {
                  eventName: "visibilitychange",
                  eventState: document.visibilityState,
                },
              }
            );
          } else {
            this.logger.info(
              "UI",
              `User=>'${this.appContext.currentUser.userName}' switched away from this site.`,
              {
                currentUser: this.appContext.currentUser,
                eventData: {
                  eventName: "visibilitychange",
                  eventState: document.visibilityState,
                },
              }
            );
            // 'User navigated to a new page, switched to other tab, closed the tab, minimized or closed the browser, OR, on mobile, switched from the browser to a different app.'
          }
        }
      }
    });

    window.addEventListener("keydown", (event) => {
      if (this.appContext.currentUser) {
        if (this.appContext["currentMeeting"]) {
          if (
            (event.metaKey && (event.key == "r" || event.key == "R")) ||
            (event.ctrlKey && (event.key == "r" || event.key == "R"))
          ) {
            this.logger.info(
              "UI",
              `User=>'${this.appContext.currentUser.userName}' who was in meeting=>'${this.appContext["currentMeeting"]["meetingName"]}' Reloaded the browser`,
              {
                currentUser: this.appContext.currentUser,
                meetingData: this.appContext["currentMeeting"],
                eventData: { eventName: "keydown", eventDetails: event },
              }
            );
          }
        } else {
          if (
            (event.metaKey && (event.key == "r" || event.key == "R")) ||
            (event.ctrlKey && (event.key == "r" || event.key == "R"))
          ) {
            this.logger.info(
              "UI",
              `User=>'${this.appContext.currentUser.userName}' Reloaded the browser`,
              {
                currentUser: this.appContext.currentUser,
                eventData: { eventName: "keydown", eventDetails: event },
              }
            );
          }
        }
      }
      // window.location.reload();
    });

    window.addEventListener("beforeunload", (event) => {
      if (this.appContext.currentUser) {
        if (this.appContext["currentMeeting"]) {
          for (let i = 0; i < this.appContext.meetingDialogsArray.length; i++) {
            if (
              this.appContext.meetingDialogsArray[i].instance.meetingDetails
                .meetingUUID == this.appContext["currentMeeting"]["meetingUUID"]
            ) {
              this.appContext["closedBrowserTabManualy"] = true;

              this.logger.info(
                "UI",
                `User=>'${this.appContext.currentUser.userName}' closed the browser tab/window manually who was in meeting=>'${this.appContext["currentMeeting"]["meetingName"]}'.`,
                {
                  currentUser: this.appContext.currentUser,
                  meetingData: this.appContext["currentMeeting"],
                  eventData: { eventName: "beforeunload", eventState: "" },
                },
                this.appContext["currentMeeting"]["meetingUUID"]
              );

              this.appContext.meetingDialogsArray[i].instance.closeDialog(
                "leaveMeeting"
              );
            }
          }
        } else {
          this.logger.info(
            "UI",
            `User=>'${
              this.appContext.currentUser
                ? this.appContext.currentUser.userName
                : ""
            }' closed the browser tab/window manually.`,
            { currentUser: this.appContext.currentUser }
          );
        }
      }
    });

    window.addEventListener("unload", (event) => {
      this.logger.info(
        "UI",
        `User=>'${
          this.appContext.currentUser
            ? this.appContext.currentUser.userName
            : ""
        }' Unloaded the browser.`,
        {
          currentUser: this.appContext.currentUser,
          eventData: { eventName: "unload", eventDetails: event },
        }
      );
    });

    window.addEventListener("resize", (event) => {
      if (window.innerWidth < 992) {
        this.appContext.isMobile = true;
        this.appContext.sidebarActive = false;
      } else {
        this.appContext.isMobile = false;
      }
    });
  }

  ngAfterViewInit() {
    this.appContext.meetingDialogsContainer = this.meetingDialogsContainer;
    this.appContext.screenShareContainer = this.screenShareContainer;

    if (window.innerWidth < 992) {
      this.appContext.isMobile = true;
      this.appContext.sidebarActive = false;
    }
    this.windowEvents();

    if (!sessionStorage.getItem("refresh")) {
      location.reload(true);
      sessionStorage.setItem("refresh", "true");
    }
  }

  updateMeetingsList() {
    if (!this.appContext.currentUser?.userUUID) return;

    this.api.meetingCheck(this.otum).subscribe((data: any) => {
      this.appContext.recentMeetings = data['allMeetings'] ? data['allMeetings'].sort((a, b) => Number(b.meetingCreatedTS) - Number(a.meetingCreatedTS)) : []
      this.appContext.hostedMeetings = this.appContext.recentMeetings.filter(
        (obj) => obj.createdby == data["user"]["userUUID"]
      );
      this.appContext.ongoingMeetings = this.appContext.recentMeetings.filter(
        (obj) => obj.meetingEnded != "true"
      );
      this.appContext.scheduledMeetingsList = (
        data["allMeetings"] || []
      ).filter((obj) => obj.type == "scheduled");
    });
  }
}
