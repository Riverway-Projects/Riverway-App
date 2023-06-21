import { Injectable } from "@angular/core";
import { Platform } from "@angular/cdk/platform";
import { ErrorLog } from "./../../types/ErrorLog.type";
import { BehaviorSubject, Observable } from "rxjs";
import { Utility } from "src/assets/util";

import * as Bowser from "bowser";
import { io } from "socket.io-client";
// import * as DetectWebRTC from 'detectrtc';
import * as moment from 'moment';
import { environment } from "../../../environments/environment";

@Injectable({
  providedIn: "root",
})
export class LoggerService {
  private url;
  private socket;
  private TRACE = true;
  private liveTrace = true;
  userUUID: string;
  eventUUID: string;
  userName: string;
  meetingDetails: any = {};
  eventName: string;
  data: any;
  connected = false;
  browserDetails: any;
  connectionObserver = new BehaviorSubject("");
  sessionId;

  constructor(private platform: Platform) {
    this.url = new Utility().getLoggerURL();
    this.userName = "New User";
    this.eventName = "New Event";
  }

  loggerinit(token, data, noTokenSocket?) {
    this.setData(data);
    this.sessionId = sessionStorage.getItem('ulm_sid');

    if (token != "notoken" && noTokenSocket) {
      noTokenSocket.disconnect();
    }

    if (this.liveTrace == true) {
      let u = this.url + "?token=" + token + "&app=ConferencingApp";
      this.socket = io(this.url + "?token=" + token + "&app=ConferencingApp");

      this.socket.on("connect", () => {
        console.log(
          "Logger Socket Connected",
          token == "notoken" ? " - With No Token." : ""
        );
        this.loggersubscribe();
        this.connected = true;
        this.connectionObserver.next("");
      });

      this.socket.on("disconnect", (msg) => {
        console.log("Logger Socket disconnect called", msg);
      });

      this.socket.on("reconnecting", () => {
        console.log("Logger Socket Reconnecting .... ");
      });

      this.socket.on("reconnect_error", () => {
        console.log("Logger Socket Reconnect ERROR !");
      });

      this.socket.on("reconnect_failed", () => {
        console.log("Logger Socket Reconnect FAILED !!!!!");
      });
    }

    const browserObj: any = Bowser.getParser(window.navigator.userAgent);

    this.browserDetails = {
      _ua: browserObj._ua,
      os_name: browserObj.parsedResult.os.name,
      os_version: browserObj.parsedResult.os.version,
      platform_vendor: browserObj.parsedResult.platform.vendor,
      platform_type: browserObj.parsedResult.platform.type,
      engine_name: browserObj.parsedResult.engine.name,
      browser_name: browserObj.parsedResult.browser.name,
      browser_version: browserObj.parsedResult.browser.version,
    };

    return this.socket;
  }

  waitForConnection = () => {
    return Observable.create((observer) => {
      this.connectionObserver = observer;
    });
  };

  setandsubscribe(data) {
    this.setData(data);
    this.loggersubscribe();
  }

  loggersubscribe() {
    if (this.data == undefined) {
      return;
    }
    console.log("Logger subscribing to", this.data);
    if (this.liveTrace == true && this.socket) {
      this.socket.emit("subscribe", this.data);
    }
  }

  setData(data: any) {
    try {
      if (data.user == undefined) {
        this.userUUID = "New User";
        this.userName = "New User";
      } else {
        this.userUUID = data.user.userUUID;
        this.userName = data.user.userName;
      }

      if (data.eventData == undefined) {
        this.eventUUID = "No Event";
        this.eventName = "New Event";
      } else {
        this.eventUUID = data.eventData.eventUUID;
        this.eventName = data.eventData.eventName;
        this.data = {
          eventUUID: this.eventUUID,
          eventName: this.eventName,
          userUUID: this.userUUID,
          userName: this.userName,
          appName: "Riverway App",
          env: environment.environment,
        };
      }

    } catch (error) {
      this.error("UI", "Angular exception handler inside logger.service.ts", { stack: error.stack, error: error.message });
    }
  }

  setMeeting(meeting: string) {
    this.meetingDetails = meeting;
  }

  error(module: string, message: string, data: any = {}, meetingUUID?: string) {
    if (message.trim().length <= 0) {
      return;
    }
    let item = {
      logMessage: message,
      app: "Riverway App",
      log: "FE-angular",
      logType: "error",
      module,
      Appversion: "1.12", // environment.version,
      logCode: 400,
      userUUID: this.userUUID,
      eventUUID: this.eventUUID,
      meetingUUID: this.meetingDetails.meetingUUID || meetingUUID,
      userName: this.userName,
      eventName: this.eventName,
      environment: environment.environment,
      timestamp: new Date(),
      hostURL: document.location.host,
      sessionId: this.sessionId,
      timezoneOffset: new Date().getTimezoneOffset(),
      timezone: moment.tz.guess(),
      data: {
        ...data,
      },
    };
    item.data.clientDetails = this.browserDetails;
    if (this.TRACE) {
      console.error(item);
    }
    if (this.liveTrace == true && this.socket) {
      this.socket.emit("log.error", JSON.stringify(item));
    }
  }

  debug(module: string, message: string, data: any, meetingUUID?: string) {
    if (message.trim().length <= 0) {
      return;
    }
    let item = {
      logMessage: message,
      log: "FE-angular",
      logType: "debug",
      logCode: 300,
      app: "Riverway App",
      module,
      Appversion: environment.version,
      userUUID: this.userUUID,
      eventUUID: this.eventUUID,
      meetingUUID: this.meetingDetails.meetingUUID || meetingUUID,
      userName: this.userName,
      eventName: this.eventName,
      environment: environment.environment,
      timestamp: new Date(),
      sessionId: this.sessionId,
      hostURL: document.location.host,
      timezoneOffset: new Date().getTimezoneOffset(),
      timezone: moment.tz.guess(),
      data: {
        ...data,
      },
    };
    if (this.TRACE) {
      console.log(item);
    }
    if (this.liveTrace == true && this.socket) {
      this.socket.emit("log.debug", JSON.stringify(item));
    }
  }

  info(
    module: string,
    message: string,
    data: any = {},
    meetingUUID?: string,
    includeClientDetails?: boolean
  ) {
    if (message.trim().length <= 0) {
      return;
    }
    let item = {
      logMessage: message,
      log: "FE-angular",
      logType: "info",
      app: "Riverway App",
      module,
      Appversion: "1.12", // environment.version,
      logCode: 100,
      userUUID: this.userUUID,
      eventUUID: this.eventUUID,
      meetingUUID: this.meetingDetails.meetingUUID || meetingUUID,
      userName: this.userName,
      eventName: this.eventName,
      environment: environment.environment,
      timestamp: new Date(),
      sessionId: this.sessionId,
      hostURL: document.location.host,
      timezoneOffset: new Date().getTimezoneOffset(),
      timezone: moment.tz.guess(),
      data: {
        ...data,
      },
    };
    if (includeClientDetails) {
      item.data.clientDetails = this.browserDetails;
    }
    if (this.TRACE) {
      console.log(item);
    }
    if (this.liveTrace == true && this.socket) {
      this.socket.emit("log.info", JSON.stringify(item));
    }
  }
}
