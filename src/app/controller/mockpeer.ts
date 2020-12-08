import { Injectable } from '@angular/core';
import { Subject, BehaviorSubject } from 'rxjs';
import { Injector } from '@angular/core';
import {Peermanager} from './peermanager';
import {of} from 'rxjs';
@Injectable({
  providedIn: 'root'
})
export class MockPeer extends Peermanager {

  connectObservables = {};
  disconnectObservables = {};
  retryObservables = {};
  trackObservables = [];
  newUser;
  localStream:any;

  constructor(inject: Injector) {
    super();
  }

  connect(toUserUUID, meetingUUID,localStream) {
    super.connect(toUserUUID,meetingUUID,localStream);
    this.localStream = localStream;
  }



  trackObservable(userId) {
    return this.trackObservables[userId];
  }

  onTrack() {
    return of(this.localStream);
  }

  newUserObs(userId) {
    return this.trackObservables[userId];
  }

  reset() {

  }


}
