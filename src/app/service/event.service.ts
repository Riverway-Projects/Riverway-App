import { Injectable } from "@angular/core";
import * as io from "socket.io-client";
import { Observable } from "rxjs";
import { ContextService } from "./context.service";
import { Utility } from "src/assets/util";

@Injectable({
  providedIn: "root"
})
export class EventService {
  private url;
  private socket: io;
  subscribedata: any;
  connected = false;
  waitForConnectionTrigger;

  constructor(protected appContext: ContextService) {}

  init(token) {
    let utility = new Utility();
    this.url = utility.getEventSocketURL("");

    this.socket = io(this.url, {
      query: { token: token }
    });

    if (this.subscribedata != null) {
      this.socket.emit("subscribe", this.subscribedata);
    }

    this.listeners();
  }

  listeners() {
    this.socket.userLocationUpdatedObservers = {};
    this.socket.userDetailUpdatedObservers = {};
    this.socket.userRemovedObservers = {};
    this.socket.userDetailUpdatedCMObservers = {};

    this.socket.on("UserRemoved", user => {
      let observer = this.socket.userRemovedObservers[user.userObject.userUUID]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
      if (observer) {
        observer.next(user);
      }
    });
    this.socket.on("disconnect", msg => {
    });

    this.socket.on("reconnecting", () => {
      console.log("Socket Reconnecting .... ");
      // this.logger.debug(12000, "socket Reconnecting", "Reconnecting");
    });
    this.socket.on("error", () => {
      console.log("Socket ERROR Cannot Connect .... ");
      // this.logger.debug(12000, "socket connect Error Reconnecting", "Socket Error");
    });
    this.socket.on("connecting", () => {
      console.log("Socket connecting .... ");
      // this.logger.debug(12000, "socket Reconnecting", "Reconnecting");
    });

    this.socket.on("reconnect_error", () => {
      console.log("Socket Reconnect ERROR !");
      // this.logger.debug(12000, "Socket Reconnect Error", "Reconnect Error");
    });

    this.socket.on("reconnect_failed", () => {
      console.log("Socket Reconnect FAILED !!!!!");
      // this.logger.debug(12000, "Socket Reconnect Failed", "Reconnect Failed");
    });

    this.socket.on("connect", () => {
      console.log("Event Socket Connected");
      this.connected = true;
      setTimeout(() => {
        if (this.subscribedata != null)
          this.socket.emit("subscribe", this.subscribedata);
      }, 500);
      this.waitForConnectionTrigger.next("connected");
    });
  }

  waitForConnection() {
    return Observable.create((observer) => {
      this.waitForConnectionTrigger = observer;
    });
  }

  listenForUsernames() {
    return Observable.create(observer => {
      this.socket.on("usernames", data => {
        observer.next(data);
      });
    });
  }

  groupEventsSubscribe(data) {
    this.subscribedata = data;
    this.socket.emit("subscribe", data);
  }

  groupEventsUnsubscribe(data) {
    this.socket.emit("unsubscribe", data);
  }

  userEventsSubscribe(data) {
    this.subscribedata = data;
    setTimeout(() => {
      this.socket.emit("subscribeuser", data);
    }, 500);
  }

  userEventsUnsubscribe(data) {
    this.socket.emit("unsubscribeuser", data);
  }

  error(dataname, error) {
    console.log("Socket Events Error:" + dataname, error);
  }

  userAdded = () => {
    return Observable.create(observer => {
      this.socket.on("UserAdded", message => {
        observer.next(message);
      });
    });
  };

  userDetailUpdatedFor = userId => {
    let observervable = Observable.create(observer => {
      this.socket.userDetailUpdatedObservers[userId] = observer;
    });
    return observervable;
  };

  userRemovedFor = userId => {
    let observervable = Observable.create(observer => {
      this.socket.userRemovedObservers[userId] = observer;
    });
    return observervable;
  };

  userDetailUpdated = () => {
    return Observable.create(observer => {
      this.socket.on("UserUpdated", userObj => {
        observer.next(userObj);
      });
    });
  };

  userRemoved = () => {
    return Observable.create(observer => {
      this.socket.on("UserRemoved", userObj => {
        observer.next(userObj);
      });
    });
  };

  eventUpdated = () => {
    return Observable.create(observer => {
      this.socket.on("EventDetailsUpdated", eventObj => {
        observer.next(eventObj);
      });
    });
  };
}
