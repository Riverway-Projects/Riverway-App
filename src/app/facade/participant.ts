
import { ApiService } from '../service/api.service';
import { ContextService } from "../service/context.service";
import { LoggerService } from '../service/logger/logger.service';
import { Injector } from '@angular/core';
import { PeerConnection } from "./peerconnection";
import { Observable, BehaviorSubject, Subject } from 'rxjs';
import { Peermanager } from './peermanager';



export class Participant {

  participant = {};
  apiService: ApiService;
  appContext: ContextService;
  logger: LoggerService;
  waitInterval: any;
  peermanager: any;
  connectObservable: any;
  disconnectObservable: any;
  retryObservable: any;
  trackObservable: any;
  audioMuteObs: any;
  videoMuteObs: any;
  newUserObs: any;


  constructor(userDetails, inject: Injector, peermanager: Peermanager) {

    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.logger = inject.get(LoggerService);
    this.trackObservable = new BehaviorSubject(null);
    this.newUserObs = new BehaviorSubject(null);
    this.disconnectObservable = new Subject();
    this.retryObservable = new Subject();
    this.connectObservable = new Subject();
    this.audioMuteObs = new Subject();
    this.videoMuteObs = new Subject();
    this.participant = {
      ...userDetails,
      isHost: false,
      micActive: true,
      videoActive: true,
      isSelf: false,
      pinned: false,
      connectionActive: false
    };
    this.peermanager = peermanager;
  }


  connect(meetingId, meetingData, stream) {

    this.peermanager.addUser(meetingData.to);
    this.peermanager.backendpeerConnectObs.subscribe((data) => {
      //   this.peermanager.update();
      // this.onTrack(meetingData);
    })
    this.peermanager.backendpeerConnected();
  }

  onTrack(meetingData) {
    this.peermanager.trackObservable(meetingData.to).subscribe((stream: any) => {
      console.log("Track Received in participant ....", this.participant);
      this.trackObservable.next({ stream: stream, participant: this.participant });
    })
    return this.trackObservable;
  }

  onConnect(meetingData) {
    // let userObj = this.appContext.allUsersObj[meetingData.to];
    // this.peerconnection.connectObservables[meetingData.to].subscribe((event: any) => {
    //   let userObj = this.appContext.allUsersObj[meetingData.to];
    //   userObj.connectionActive = true;
    //   userObj.connectionRetrying = false;
    //   userObj.retryTime = null;
    //   this.connectObservables[meetingData.to].next(event);
    // })
    return this.connectObservable;
  }

  mute() {
    this.participant['mute'] = true;
    this.audioMuteObs.next(this.participant);
  }
  unmute() {
    this.participant['mute'] = false;
    this.audioMuteObs.next(this.participant);
  }

  onDisConnect(meetingData) {
    // let userObj = this.appContext.allUsersObj[meetingData.to];
    // this.peerconnection.disconnectObservables[meetingData.to].subscribe((event: any) => {
    //   this.disconnectObservables[meetingData.to].next(event);
    //
    // })
    return this.disconnectObservable;
  }
  // newUser(meetingData) {
  //   this.peermanager.newUser().subscribe((userId: any) => {
  //     console.log("New User Received in participant ....",this.participant);
  //     this.trackObservable.next({to:userId});
  //   })
  //    return this.newUserObs;
  // }

  onRetry(meetingData) {
    return this.retryObservable;
  }

  createMeetingPeer(userUUID, stream) {

  }

  getJSON() {
    return this.participant;
  }

  getUUID() {
    return this.participant["userUUID"];
  }

  addMethods() {

  }


}
