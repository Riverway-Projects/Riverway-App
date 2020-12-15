import { Injectable } from '@angular/core';
import { Subject, BehaviorSubject } from 'rxjs';
import { Injector } from '@angular/core';
import { Peermanager } from './peermanager';
import { of } from 'rxjs';
@Injectable({
  providedIn: 'root'
})
export class MockPeer extends Peermanager {


  connectObservables = [];
  disconnectObservables= [];
  retryObservables= [];
  trackObservables= [];
  newUser;
  localStream: any;

  constructor(inject: Injector) {
    super();

  }

  connect(addPeerData, meetingUUID, localStream) {
  //  super.connect(toUserUUID, meetingUUID, localStream);
    //  this.localStream = localStream;
    let toUserUUID = addPeerData['joinee'];
    console.log(" To user id ..",toUserUUID);
    if (this.connectObservables[toUserUUID] == undefined) {
      this.connectObservables[toUserUUID] = new Subject();
      this.disconnectObservables[toUserUUID] = new Subject();
      this.retryObservables[toUserUUID] = new Subject();
      this.trackObservables[toUserUUID] = new Subject();
      //  this.newUser[toUserUUID] = new BehaviorSubject(null);
      console.log("adduser ....", toUserUUID, this.trackObservables);
    }

  }

  onTrack(userId) {
    console.log("Returning localStream from mock peer ...",this.trackObservables[userId],userId)
    //  return of(this.localStream);
    navigator.mediaDevices.getUserMedia({ audio: true, video: true }).then(async (stream: MediaStream) => {
      this.trackObservables[userId].next(stream);
    })
    return this.trackObservables[userId];
  }

  onDisConnect(userId) {
  }

  onConnect(userId) {

  }

  onRetry(userId) {
  }





}
