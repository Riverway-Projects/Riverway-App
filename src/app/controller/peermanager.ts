import { Injectable } from '@angular/core';
import { Backendpeer } from './backendpeer';
import { Subject, BehaviorSubject } from 'rxjs';
import { Injector } from '@angular/core';
import { PeerConnection } from "./peerconnection";

@Injectable({
  providedIn: 'root'
})
export class Peermanager {

  constructor() {

  }

  connect(toUserUUID, meetingUUID, localStream) {
  }

  // connectObservable(userId)  {
  //
  // }
  // disconnectObservable(userId) {
  //
  // }
  // retryObservable(userId) {
  //
  // }
  //
  // trackObservable(userId) {
  // //  return this.trackObservables[userId];
  // }

onDisConnect(userId) {
}

onConnect(userId) {

}

onRetry(userId) {
}

onTrack(userId) {
}

  // newUserObs(userId) {
  //   return this.trackObservables[userId];
  // }

  reset(userId) {

  }

  disconnect(userId) {

  }

}
