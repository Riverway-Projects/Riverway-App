
import { LocalmediaService } from '../service/localmedia.service';
import { ApiService } from '../service/api.service';
import { ContextService } from "../service/context.service";
import { LoggerService } from '../service/logger/logger.service';
import { Injector } from '@angular/core';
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
  userUUID: any;
  media: any;

  constructor(userDetails, inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.logger = inject.get(LoggerService);
    this.media = inject.get(LocalmediaService);
    this.trackObservable = new Subject();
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

  //

    this.peermanager = this.appContext.peermanager;
      console.log("+++ PM ", this.peermanager)
    this.userUUID = this.participant['userUUID'];
  }


  connect(addPeerData,meetingUUID) {
    this.peermanager.connect(addPeerData, meetingUUID);
  }

  onTrack() {
    console.log("Track Received in participant .... manager", this.peermanager);
    //   this.peermanager.onTrack(this.userUUID).subscribe(async (streams: any) => {
    //   //  let stream = await this.media.getMedia();
    //   console.log("Track Received in participant ....", streams, this.participant);
    //   this.trackObservable.next(streams); // remit to component or all subscribes.
    // })
    // return this.trackObservable;
    return this.peermanager.trackObservable(this.userUUID)
  }

  onConnect(meetingData) {
    // this.peermanager.onConnect(this.userUUID).subscribe(async (data: any) => {
    //   //  let stream = await this.media.getMedia();
    //   console.log("connected participant ....", data, this.participant);
    //   this.connectObservable.next(data); // remit to component or all subscribes.
    // })
    // return this.connectObservable;
    return this.peermanager.connectObservable(this.userUUID)
  }

  mute() {
    this.participant['mute'] = true;
    this.audioMuteObs.next(this.participant);
  }
  unmute() {
    this.participant['mute'] = false;
    this.audioMuteObs.next(this.participant);
  }

  onDisConnect() {
    // this.peermanager.onDisConnect(this.userUUID).subscribe(async (data: any) => {
    //   //  let stream = await this.media.getMedia();
    //   console.log("Disconnected participant ....", data, this.participant);
    //   this.disconnectObservable.next(data); // remit to component or all subscribes.
    // })
    // return this.disconnectObservable;
    return this.peermanager.disconnectObservable(this.userUUID)
  }


  onRetry() {
    // this.peermanager.onRetry(this.userUUID).subscribe(async (data: any) => {
    //   //  let stream = await this.media.getMedia();
    //   console.log("Retry Participant ....", data, this.participant);
    //   this.retryObservable.next(data); // remit to component or all subscribes.
    // })
    // return this.retryObservable;
    return this.peermanager.retryObservable(this.userUUID)

  }

  getUUID() {
    return this.userUUID;
  }

  addMethods() {

  }
  getJSON() {
    return this.participant;
  }

}
