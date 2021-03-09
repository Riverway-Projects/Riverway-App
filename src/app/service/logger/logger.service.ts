import { Injectable } from "@angular/core";

import { Observable } from "rxjs";
import { Utility } from "src/assets/util";

import * as Bowser from "bowser";
import * as io from "socket.io-client";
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
  eventName: string;
  data: any;
  connected = false;
  connectionObserver;

  constructor() {
    this.url = new Utility().getLoggerURL();
    this.userName = "New User";
    this.eventName = "New Event";
  }

  loggerinit(token, data) {
    if (this.liveTrace == true) {
      var u = this.url + "?token=" + token + "&app=ConferencingApp";
      this.socket = io(this.url + "?token=" + token + "&app=ConferencingApp");

      this.socket.on("connect", () => {
        console.log("Logger Socket Connected");
        this.setData(data);
        this.loggersubscribe();
        this.connected = true;
        // this.connectionObserver.next();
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

  setData(data:any) {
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
  }

  error(errorcode, message1, data) {
    var item = {
      logMessage: message1,
      clientDetails: Bowser.getParser(window.navigator.userAgent),
      hostURL: document.location.host,
      // webRTC: DetectWebRTC,
      app: "Riverway App",
      log: "conference_app",
      logType: "error",
      Appversion: environment.version,
      logCode: errorcode,
      userUUID: this.userUUID,
      eventUUID: this.eventUUID,
      userName: this.userName,
      eventName: this.eventName,
      environment: environment.environment,
      data: data,
    };
    if (this.TRACE) console.log(item);
    if (this.liveTrace == true && this.socket) this.socket.emit("log.error", JSON.stringify(item))
  }

  warning(errorcode, message1, data) {
    var item = {
      logMessage: message1,
      clientDetails: Bowser.getParser(window.navigator.userAgent),
      hostURL: document.location.host,
      // webRTC: DetectWebRTC,
      log: "conference_app",
      logType: "warning",
      logCode: errorcode,
      app: "Riverway App",
      Appversion: environment.version,
      userUUID: this.userUUID,
      eventUUID: this.eventUUID,
      userName: this.userName,
      eventName: this.eventName,
      environment: environment.environment,
      data: data,
    };
    if (this.TRACE) console.log(item);
    if (this.liveTrace == true && this.socket) this.socket.emit("log.warning", JSON.stringify(item))
  }

  info(errorcode, message1, data) {
    var item = {
      logMessage: message1,
      clientDetails: Bowser.getParser(window.navigator.userAgent),
      hostURL: document.location.host,
      // webRTC: DetectWebRTC,
      log: "conference_app",
      logType: "info",
      app: "Riverway App",
      Appversion: 1.1,
      logCode: errorcode,
      userUUID: this.userUUID,
      eventUUID: this.eventUUID,
      userName: this.userName,
      eventName: this.eventName,
      environment: environment.environment,
      data: data,
    };
    if (this.TRACE) console.log(item);
    if (this.liveTrace == true && this.socket) this.socket.emit("log.info", JSON.stringify(item));
  }

  debug(errorcode, message1, data) {
    var item = {
      logMessage: message1,
      clientDetails: Bowser.getParser(window.navigator.userAgent),
      hostURL: document.location.host,
      // webRTC: DetectWebRTC,
      log: "conference_app",
      logType: "debug",
      app: "Riverway App",
      Appversion: environment.version,
      logCode: errorcode,
      userUUID: this.userUUID,
      eventUUID: this.eventUUID,
      userName: this.userName,
      eventName: this.eventName,
      environment: environment.environment,
      data: data,
    };
    if (this.TRACE) console.log(item);
    if (this.liveTrace == true && this.socket) this.socket.emit("log.debug", JSON.stringify(item))
  }

  ingest(errorcode, message1, data) {
    var item = {
      logMessage: message1,
      clientDetails: Bowser.getParser(window.navigator.userAgent),
      hostURL: document.location.host,
      // webRTC: DetectWebRTC,
      log: "conference_app",
      app: "Riverway App",
      Appversion: environment.version,
      logType: "ingest",
      logCode: errorcode,
      userUUID: this.userUUID,
      eventUUID: this.eventUUID,
      userName: this.userName,
      eventName: this.eventName,
      environment: environment.environment,
      data: data,
    };
    if (this.TRACE) console.log(item);
    if (this.liveTrace == true && this.socket) this.socket.emit("log.ingest", JSON.stringify(item))
  }
}
