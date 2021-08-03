import { Injectable } from '@angular/core';
import * as io from 'socket.io-client';
import { Observable, Subject } from 'rxjs';
import { Utility } from 'src/assets/util';

import { ContextService } from './context.service';
import { LoggerService } from './logger/logger.service';

@Injectable({
  providedIn: 'root'
})
export class TrackerEventService {

  private url;
  private socket;
  panToUserSubject = new Subject<object>();
  lastSeenSubject = new Subject<string>();
  subscribedata: any;

  constructor(protected appContext: ContextService, protected logger: LoggerService) {
    let utility = new Utility();
    this.url = utility.getSocketUrl('');
  }

  eventInit(token) {
    if (this.socket)
      return;

    this.socket = io(this.url, {
      query: { token: token },
      transports: ['websocket'],
      upgrade: false
      // reconnection: true,
      // reconnectionDelay: 1000,
      // reconnectionDelayMax: 5000,
      // reconnectionAttempts: Infinity
    });


    setInterval(() => {
      //console.log(this.socket.connected);
      if (!this.socket.connected) {
        if (this.subscribedata != null) this.socket.emit('subscribe', this.subscribedata);
      }
    }, 10000);

    this.socket.on('userLoc', function (data) {
      //  console.log(data);
    })

    this.socket.thresEnter = {};
    this.socket.thresExit = {};
    this.socket.fenceEnter = {};
    this.socket.fenceExit = {};
    this.socket.deleteGfAg = {};
    this.socket.publishGfAg = {};
    this.socket.updateGfFenceAg = {};
    this.socket.updateGfUsrListAg = {};
    this.socket.userRemovedObservers = {};
    this.socket.userDetailUpdatedObservers = {};
    this.socket.userLocationUpdatedObservers = {};
    this.socket.userDetailUpdatedCMObservers = {};

    this.socket.on('userLoc', (location) => {
      // console.log('Not Expected on this socket::Location Update from',location.userUUID);
      //  let observer = this.socket.userLocationUpdatedObservers[location.userUUID]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
      //  if (observer) {
      //    observer.next(location);
      //  }
    });

    this.socket.on('UserUpdated', (user) => {
      let observer = this.socket.userDetailUpdatedObservers[user.userUUID]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
      let observer1 = this.socket.userDetailUpdatedCMObservers[user.userUUID];
      if (observer) {
        this.logger.debug("Fascade", 'UserDetailUpdated', { user: this.appContext.currentUser });
        observer.next(user);
      }
      if (observer1) {
        this.logger.debug("Fascade", 'UserDetailUpdatedCM', { user: this.appContext.currentUser });
        observer1.next(user);
      }
    });

    this.socket.on('UserRemoved', (user) => {
      let observer = this.socket.userRemovedObservers[user.userObject.userUUID]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
      if (observer) {
        this.logger.debug("Fascade", 'UserRemoved', { user: this.appContext.currentUser });
        observer.next(user);
      }
    });

    this.socket.on('thresEnter', (location) => {
      let observer = this.socket.thresEnter[location.ownerId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
      if (observer) {
        this.logger.debug("Fascade", 'thresEnter', { user: this.appContext.currentUser, location: location });
        observer.next(location);
      }
    });

    this.socket.on('publishGfAg', (data) => {
      let observer = this.socket.publishGfAg[data.ownerId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
      if (observer) {
        this.logger.debug("Fascade", 'publishGfAg', { user: this.appContext.currentUser, data: data });
        observer.next(data);
      }
    });

    this.socket.on('updateGfFenceAg', (data) => {
      let observer = this.socket.updateGfFenceAg[data.fenceId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
      if (observer) {
        this.logger.debug("Fascade", 'updateGfFenceAg', { user: this.appContext.currentUser, data: data });
        observer.next(data);
      }
    });

    this.socket.on('updateGfUsrListAg', (data) => {
      let observer = this.socket.updateGfUsrListAg[data.fenceId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
      if (observer) {
        this.logger.debug("Fascade", 'updateGfUsrListAg', { user: this.appContext.currentUser, data: data });
        observer.next(data);
      }
    });

    this.socket.on('deleteGfAg', (data) => {
      let observer = this.socket.deleteGfAg[data.fenceId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
      if (observer) {
        this.logger.debug("Fascade", 'deleteGfAg', { user: this.appContext.currentUser, data: data });
        observer.next(data);
      }
    });

    this.socket.on('thresExit', (location) => {
      let observer = this.socket.thresExit[location.ownerId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
      if (observer) {
        this.logger.debug("Fascade", 'thresExit', { user: this.appContext.currentUser, location: location });
        observer.next(location);
      }
    });

    this.socket.on('fenceEnter', (location) => {
      let observer = this.socket.fenceEnter[location.ownerId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
      if (observer) {
        this.logger.debug("Fascade", 'fenceEnter', { user: this.appContext.currentUser, location: location });
        observer.next(location);
      }
    });

    this.socket.on('fenceExit', (location) => {
      let observer = this.socket.fenceExit[location.ownerId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
      if (observer) {
        this.logger.debug("Fascade", 'fenceExit', { user: this.appContext.currentUser, location: location });
        observer.next(location);
      }
    });

    this.socket.on('disconnect', (msg) => {
      this.logger.debug("Fascade", "disconnect called", msg);
    });

    this.socket.on('connect', () => {
      this.logger.debug("Fascade", "socket Connected", { user: this.appContext.currentUser });
      if (this.subscribedata != null) this.socket.emit('subscribe', this.subscribedata);
      if (this.subscribedata != null) this.socket.emit('subscribeuser', this.subscribedata);
    });

    this.socket.on('reconnecting', () => {
      this.logger.debug("Fascade", "socket Reconnecting", { user: this.appContext.currentUser });
    });

    this.socket.on('error', () => {
      this.logger.debug("Fascade", "socket connect Error Reconnecting", { user: this.appContext.currentUser });
    });

    this.socket.on('connecting', () => {
      //this.logger.debug("Fascade", "socket Reconnecting", { user: this.appContext.currentUser });
    });

    this.socket.on('reconnect_error', () => {
      this.logger.debug("Fascade", "Socket Reconnect Error", { user: this.appContext.currentUser });
    });

    this.socket.on('reconnect_failed', () => {
      this.logger.debug("Fascade", "Socket Reconnect Failed", { user: this.appContext.currentUser });
    });

    this.socket.on('publishGfAg', (data) => {
      this.socket.emit('publishGf', data);
    });

    this.socket.on('updateGfFenceAg', (data) => {
      this.socket.emit('updateGfFence', data);
    });

    this.socket.on('updateGfUsrListAg', (data) => {
      this.socket.emit('updateGfUsrList', data);
    });

    this.socket.on('deleteGfAg', (data) => {
      this.socket.emit('deleteGf', data);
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

  userLocationGeoFence = () => {
    // To Observe Location change and pan all users to bounds
    return Observable.create((observer) => {
      this.socket.on('userLoc', (loc) => {
        observer.next(loc);
      });
    });
  }

  updateLocation(location) {
    // console.log("update location");
    //  this.socket.emit('userLocationUpdated', location);
    //  this.loc.updateLocation(location);

    //      console.log('Emit Location',location);
  }

  publishGF(data) {
    this.socket.emit('publishGF', data);
  }

  updateGfFence(data) {
    this.socket.emit('updateGfFence', data);
  }

  updateGfUsrList(data) {
    this.socket.emit('updateGfUsrList', data);
  }

  deleteGf(data) {
    this.socket.emit('deleteGf', data);
  }

  userAdded = () => {
    return Observable.create((observer) => {
      this.socket.on('UserAdded', (message) => {
        observer.next(message);
      })
    });
  }

  thresEnter = (userId) => {
    let observervable = Observable.create((observer) => {
      this.socket.thresEnter[userId] = observer;
    });
    return observervable;
  }

  thresExit = (userId) => {
    let observervable = Observable.create((observer) => {
      this.socket.thresExit[userId] = observer;
    });
    return observervable;
  }

  fenceEnter = (userId) => {
    let observervable = Observable.create((observer) => {
      this.socket.fenceEnter[userId] = observer;
    });
    return observervable;
  }

  fenceExit = (userId) => {
    let observervable = Observable.create((observer) => {
      this.socket.fenceExit[userId] = observer;
    });
    return observervable;
  }

  publishGfAg = (userId) => {
    let observervable = Observable.create((observer) => {
      this.socket.publishGfAg[userId] = observer;
    });
    return observervable;
  }

  updateGfFenceAg = (fenceId) => {
    let observervable = Observable.create((observer) => {
      this.socket.updateGfFenceAg[fenceId] = observer;
    });
    return observervable;
  }

  updateGfUsrListAg = (fenceId) => {
    let observervable = Observable.create((observer) => {
      this.socket.updateGfUsrListAg[fenceId] = observer;
    });
    return observervable;
  }

  deleteGfAg = (fenceId) => {
    let observervable = Observable.create((observer) => {
      this.socket.deleteGfAg[fenceId] = observer;
    });
    return observervable;
  }


  userLocationUpdated = (userId) => {
    let observervable = Observable.create((observer) => {
      this.socket.userLocationUpdatedObservers[userId] = observer;
    });
    return observervable
  }

  allUserLocationUpdateReceive = () => {
    // To Observe Location change and pan all users to bounds
    return Observable.create((observer) => {
      this.socket.on('userLoc', (loc) => {
        observer.next(loc);
      });
    });
  }

  userDetailUpdatedFor = (userId) => {
    let observervable = Observable.create((observer) => {
      this.socket.userDetailUpdatedObservers[userId] = observer;
    });
    return observervable
  }

  userDetailUpdatedForCM = (userId) => {
    let observervable = Observable.create((observer) => {
      this.socket.userDetailUpdatedCMObservers[userId] = observer;
    });
    return observervable
  }

  userRemovedFor = (userId) => {
    let observervable = Observable.create((observer) => {
      this.socket.userRemovedObservers[userId] = observer;
    });
    return observervable
  }

  userDetailUpdated = () => {
    return Observable.create((observer) => {
      this.socket.on('UserUpdated', (userObj) => {
        observer.next(userObj);
      });
    });
  }

  userRemoved = () => {
    return Observable.create((observer) => {
      this.socket.on('UserRemoved', (userObj) => {
        observer.next(userObj);
      });
    });
  }

  eventUpdated = () => {
    return Observable.create((observer) => {
      this.socket.on('EventDetailsUpdated', (eventObj) => {
        observer.next(eventObj);
      });
    });
  }

}
