import { Injectable } from '@angular/core';
import { Subject, BehaviorSubject } from 'rxjs';
import { Injector } from '@angular/core';
import {Peermanager} from './peermanager';
import {of} from 'rxjs';
@Injectable({
  providedIn: 'root'
})
export class MockPeer extends Peermanager {

  connectObservable;
  disconnectObservable;
  retryObservable;
  trackObservable;
  newUser;
  localStream:any;

  constructor() {
    super();
  }

  connect(toUserUUID, meetingUUID,localStream) {
    super.connect(toUserUUID,meetingUUID,localStream);
    this.localStream = localStream;
  }



  gettrackObservable(userId) {
    return this.trackObservable;
  }

  onTrack() {
    console.log("Returning localStream from mock peer ...")
  //  return of(this.localStream);
  navigator.mediaDevices.getUserMedia({ audio: true, video: true }).then(async (stream: MediaStream) => {
       this.trackObservable(stream);
  })
  return this.trackObservable;

  }


  reset() {

  }


}
