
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

  constructor(userDetails, inject: Injector, peermanager: Peermanager) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.logger = inject.get(LoggerService);
    this.media = inject.get(LocalmediaService);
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

    console.log("+++ PM ", peermanager)

    this.peermanager = peermanager;
    this.userUUID = this.participant['userUUID'];
  }


  connect(userUUID, meetingUUID, localStream) {
    this.peermanager.connect(userUUID, meetingUUID, localStream);
  }

  onTrack() {
    this.peermanager.onTrack(this.userUUID).subscribe(async (streams: any) => {
      //  let stream = await this.media.getMedia();
      console.log("Track Received in participant ....", streams, this.participant);
      this.trackObservable.next(streams); // remit to component or all subscribes.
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

  onDisConnect() {
    return this.disconnectObservable;
  }


  onRetry() {
    return this.retryObservable;
  }

  getUUID() {
    return this.userUUID;
  }

  addMethods() {

  }

}
