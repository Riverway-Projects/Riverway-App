import { Injectable } from "@angular/core";
import { Platform } from '@angular/cdk/platform';

import { BehaviorSubject, Observable } from "rxjs";
import { Utility } from "src/assets/util";

import * as Bowser from "bowser";
import { io } from "socket.io-client";
// import * as DetectWebRTC from 'detectrtc';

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
  connectionObserver = new BehaviorSubject("");;

  constructor(private platform: Platform) {
    this.url = new Utility().getLoggerURL();
    this.userName = "New User";
    this.eventName = "New Event";
  }

  loggerinit(token, data, noTokenSocket?) {

    if (token != 'notoken' && noTokenSocket) {
      noTokenSocket.disconnect();
    }

    if (this.liveTrace == true) {
      var u = this.url + "?token=" + token + "&app=ConferencingApp";
      this.socket = io(this.url + "?token=" + token + "&app=ConferencingApp");

      this.socket.on("connect", () => {
        console.log("Logger Socket Connected", token == 'notoken' ? " - With No Token." : "");
        this.setData(data);
        this.loggersubscribe();
        this.connected = true;
        this.connectionObserver.next('');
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
    if (this.data == undefined) return;
    console.log("Logger subscribing to", this.data);
    if (this.liveTrace == true && this.socket) this.socket.emit("subscribe", this.data);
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
        console.log(this.data);
      }

      this.browserDetails = {
        "_ua": Bowser.getParser(window.navigator.userAgent)['_ua'],
        "os_name": Bowser.getParser(window.navigator.userAgent)['parsedResult']['os']['name'],
        "os_version": Bowser.getParser(window.navigator.userAgent)['parsedResult']['os']['version'],
        "platform_vendor": Bowser.getParser(window.navigator.userAgent)['parsedResult']['platform']['vendor'],
        "platform_type": Bowser.getParser(window.navigator.userAgent)['parsedResult']['platform']['type'],
        "engine_name": Bowser.getParser(window.navigator.userAgent)['parsedResult']['engine']['name'],
        "browser_name": Bowser.getParser(window.navigator.userAgent)['parsedResult']['browser']['name'],
        "browser_version": Bowser.getParser(window.navigator.userAgent)['parsedResult']['browser']['version'],
      };
    } catch (error) {
      this.error("UI", "Angular exception handler inside logger.service.ts", { error: error });
    }
  }

  setMeeting(meeting: string) {
    this.meetingDetails = meeting;
  }

  error(module: string, message: string, data: any = {}, meetingUUID?: string) {
    if(message.trim().length <= 0) {
      return;
    }
    var item = {
      logMessage: message,
      app: "Riverway App",
      log: "FE-angular",
      logType: "error",
      module: module,
      Appversion: "1.12",//environment.version,
      logCode: 400,
      userUUID: this.userUUID,
      eventUUID: this.eventUUID,
      meetingUUID: this.meetingDetails.meetingUUID || meetingUUID,
      userName: this.userName,
      eventName: this.eventName,
      environment: environment.environment,
      timestamp: new Date(),
      hostURL: document.location.host,
      data: {
        ...data
      },
    };
    item.data['clientDetails'] = this.browserDetails;
    if (this.TRACE) console.error(item);
    if (this.liveTrace == true && this.socket) this.socket.emit("log.error", JSON.stringify(item))
  }

  debug(module: string, message: string, data: any, meetingUUID?: string) {
    if(message.trim().length <= 0) {
      return;
    }
    var item = {
      logMessage: message,
      log: "FE-angular",
      logType: "debug",
      logCode: 300,
      app: "Riverway App",
      module: module,
      Appversion: environment.version,
      userUUID: this.userUUID,
      eventUUID: this.eventUUID,
      meetingUUID: this.meetingDetails.meetingUUID || meetingUUID,
      userName: this.userName,
      eventName: this.eventName,
      environment: environment.environment,
      timestamp: new Date(),
      hostURL: document.location.host,
      data: {
        ...data
      },
    };
    if (this.TRACE) console.log(item);
    if (this.liveTrace == true && this.socket) this.socket.emit("log.debug", JSON.stringify(item))
  }

  info(module: string, message: string, data: any = {}, meetingUUID?: string, includeClientDetails?: boolean) {
    if(message.trim().length <= 0) {
      return;
    }
    var item = {
      logMessage: message,
      log: "FE-angular",
      logType: "info",
      app: "Riverway App",
      module: module,
      Appversion: "1.12",//environment.version,
      logCode: 100,
      userUUID: this.userUUID,
      eventUUID: this.eventUUID,
      meetingUUID: this.meetingDetails.meetingUUID || meetingUUID,
      userName: this.userName,
      eventName: this.eventName,
      environment: environment.environment,
      timestamp: new Date(),
      hostURL: document.location.host,
      data: {
        ...data
      },
    };
    if (includeClientDetails) item.data['clientDetails'] = this.browserDetails;
    if (this.TRACE) console.log(item);
    if (this.liveTrace == true && this.socket) this.socket.emit("log.info", JSON.stringify(item));
  }
}
