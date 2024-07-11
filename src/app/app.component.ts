import {
  Component,
  OnInit,
  TemplateRef,
  ViewChild,
  ViewContainerRef,
} from "@angular/core";
import { v4 as uuidv4 } from "uuid";
import { Platform } from "@angular/cdk/platform";
import { RtcService } from "./service/rtc.service";
import { LoggerService } from "./service/logger/logger.service";
import { ContextService } from "./service/context.service";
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

  constructor(
    private platform: Platform,
    public appContext: ContextService,
    private logger: LoggerService,
    private rtc: RtcService
  ) {
    this.appContext.sidebarActive = false;
  }

  ngOnInit() {
    if (
      !localStorage.getItem("enableLogs") &&
      (environment.environment == "testing" ||
        environment.environment == "production")
    ) {
      window.console.log = () => {};
      window.console.error = () => {};
    }

    const token = localStorage.getItem("token");

    if (token) {
      this.appContext.userToken = token;
    }

    if (!sessionStorage.getItem("ulm_sid")) {
      sessionStorage.setItem("ulm_sid", uuidv4());
    }
  }

  windowEvents() {
    this.appContext.isOnline = navigator.onLine;

    window.addEventListener("online", (event) => {
      this.appContext.isOnline = true;
      this.appContext.showSnackBar("success", "You are back online", 2000);

      if (this.appContext.currentUser) {
        if (this.appContext["currentMeeting"]) {
          this.logger.info("UI", `The network connection got back`);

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

          this.appContext.currentMeetingFacade.retryJanus();
        } else {
          this.logger.info("UI", `The network connection got back`);
        }
      }

      if (this.appContext.currentMeetingFacade) {
        this.appContext.currentMeetingFacade.fireVerifyConnection();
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
      this.logger.info("UI", `The network connection has been lost`);
    });

    window.addEventListener("keydown", (event) => {
      if (
        (event.metaKey && (event.key == "r" || event.key == "R")) ||
        (event.ctrlKey && (event.key == "r" || event.key == "R"))
      ) {
        this.logger.info("UI", `Reloaded the browser`, {
          currentUser: this.appContext.currentUser,
          meetingData: this.appContext["currentMeeting"],
          eventData: { eventName: "keydown", eventDetails: event },
        });
      }
    });

    window.addEventListener("beforeunload", (event) => {
      this.logger.info("UI", `Closed/refreshed the tab/window`, { ...event });

      const rootInitTime = sessionStorage.getItem("root_init_time");
      const startTime = Number(rootInitTime);
      const endedAt = Date.now();
      const diffInMilliseconds = Math.abs(startTime - endedAt);
      const minutes = Math.floor(diffInMilliseconds / (1000 * 60));
      const seconds = Math.floor(diffInMilliseconds / 1000);

      this.logger.info("Facade", `Session duration`, {
        seconds,
        minutes,
        startTime,
        endedAt,
        meetingUUID: sessionStorage.getItem("activeMeeting"),
      });

      // if (this.appContext.currentMeetingDialog)
      //   this.appContext.currentMeetingDialog.closeDialog("leaveMeeting");
    });

    window.addEventListener("resize", (event) => {
      this.detectOrientation();
    });

    window.addEventListener("load", (event) => {
      if (window.performance && window.performance.getEntriesByType) {
        const navigationEntries = performance.getEntriesByType("navigation");

        if (navigationEntries.length > 0) {
          const navigationTiming: any = navigationEntries[0];
          this.logger.info("UI", `Browser metrics`, {
            pageLoad: Number(
              Math.abs(navigationTiming.domComplete / 1000).toFixed(2)
            ),
          });
        }
      }
    });
  }
  

  detectOrientation() {
    // const viewportWidth = window.innerWidth;
    // const viewportHeight = window.innerHeight;

    // if (viewportWidth > viewportHeight) {
    //   this.appContext.isMobile = false;
    // } else if (viewportWidth < viewportHeight) {
    //   this.appContext.isMobile = true;
    //   this.appContext.sidebarActive = false;
    // } else {
    //   this.appContext.isMobile = false;
    // }

    if (window.innerWidth < 992) {
      this.appContext.isMobile = true;
      this.appContext.sidebarActive = false;
    } else {
      this.appContext.isMobile = false;
    }
  }

  ngAfterViewInit() {
    this.appContext.meetingDialogsContainer = this.meetingDialogsContainer;
    this.appContext.screenShareContainer = this.screenShareContainer;

    this.windowEvents();
    this.detectOrientation();
  }
}
