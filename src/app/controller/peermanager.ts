import { Injectable } from '@angular/core';
import { Backendpeer } from './backendpeer';
import { Subject, BehaviorSubject } from 'rxjs';
import { Injector } from '@angular/core';
import { PeerConnection } from "./peerconnection";

@Injectable({
  providedIn: 'root'
})
export class Peermanager {

  connectObservables = {};
  disconnectObservables = {};
  retryObservables = {};
  trackObservables = [];
  newUser;

  constructor() {
    this.newUser = new BehaviorSubject(null);
  }

  connect(toUserUUID, meetingUUID, localStream?) {
    if (this.connectObservables[toUserUUID] == undefined) {
      this.connectObservables[toUserUUID] = new Subject();
      this.disconnectObservables[toUserUUID] = new Subject();
      this.retryObservables[toUserUUID] = new Subject();
      this.trackObservables[toUserUUID] = new BehaviorSubject(null);
      //  this.newUser[toUserUUID] = new BehaviorSubject(null);
      console.log("adduser ....", toUserUUID, this.trackObservables);
    }
  }

  addUser(toUserUUID, meetingUUID) {
    if (this.connectObservables[toUserUUID] == undefined) {
      this.connectObservables[toUserUUID] = new Subject();
      this.disconnectObservables[toUserUUID] = new Subject();
      this.retryObservables[toUserUUID] = new Subject();
      this.trackObservables[toUserUUID] = new Subject();

      console.log("adduser ....", toUserUUID, this.trackObservables);
    }
  }

  trackObservable(userId) {
    return this.trackObservables[userId];
  }

  newUserObs(userId) {
    return this.trackObservables[userId];
  }

  reset() {

  }


}
