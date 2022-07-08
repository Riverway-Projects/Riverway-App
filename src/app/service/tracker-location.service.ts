import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { Utility } from 'src/assets/util';
import io from 'socket.io-client';

import { TrackerApiService } from './tracker-api.service';
import { ContextService } from './context.service';
import { LoggerService } from './logger/logger.service';

@Injectable({
  providedIn: 'root'
})

export class LocationEventService {

  private url;
  private socket;
  subscribedata: any;

  panToUserSubject = new Subject<object>();
  lastSeenSubject = new Subject<string>();

  constructor(protected _appContext: ContextService, protected logger: LoggerService, protected api: TrackerApiService) {
    let utility = new Utility();
    this.url = utility.getLocationUrl('');

    console.log(this.url, this._appContext.socketToken);
  }

  locationInit() {
    this.listeners();
  }

  listeners() {

    this.socket = io(this.url,
      {
        query: { token: this._appContext.socketToken },
        transports: ['websocket'],
        upgrade: false
      });


    setInterval(() => {
      if (!this.socket.connected) {
        if (this.subscribedata != null) this.socket.emit('subscribe', this.subscribedata);
      }
    }, 500);

    this.socket.on('userLoc', function (data) {
      console.log('tracker-location Socket +++');
    })

    this.socket.userLocationUpdatedObservers = {};

    this.socket.on('userLoc', (location) => {
      // var t = new Date().getTime() - location.currentTS;
      console.log('Location Update from', location.userUUID, new Date().getTime() - location.currentTS + 'ms');
      let observer = this.socket.userLocationUpdatedObservers[location.userUUID]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
      if (observer) {
        observer.next(location);
      }
    });

    this.socket.on('disconnect', (msg) => {
      this.logger.debug("UI", "tracker-location socket - disconnect called", msg);
    });

    this.socket.on('connect', () => {
      this.logger.debug("UI", "tracker-location Socket connected", "connected");
      if (this.subscribedata != null) this.socket.emit('subscribe', this.subscribedata);
    });

    this.socket.on('reconnecting', () => {
      this.logger.debug("UI", "socket Reconnecting", "Reconnecting");
    });

    this.socket.on('reconnect_error', () => {
      this.logger.debug("UI", "Socket Reconnect Error", "Reconnect Error");
    });

    this.socket.on('reconnect_failed', () => {
      this.logger.debug("UI", "Socket Reconnect Failed", "Reconnect Failed");
    });
  }

  groupEventsSubscribe(data) {
    this.subscribedata = data;
    this.socket.emit('subscribe', data);
  }

  groupEventsUnsubscribe(data) {
    this.socket.emit('unsubscribe', data);
  }

  userEventsSubscribe(data) {
    this.subscribedata = data;
    this.socket.emit('subscribeuser', data);
  }

  userEventsUnsubscribe(data) {
    this.socket.emit('unsubscribeuser', data);
  }

  updateLocation(location) {
    console.log(location,"location checking")
    this.socket.emit('userLocationUpdated', location);
  }

  userLocationUpdated = (userId) => {
    let observervable = Observable.create((observer) => {
      this.socket.userLocationUpdatedObservers[userId] = observer;
    });
    return observervable
  }

}
