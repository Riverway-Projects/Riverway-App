import { Participant } from "./participant";
import { ApiService } from '../service/api.service';
import { ContextService } from "../service/context.service";
import { LoggerService } from '../service/logger/logger.service';
import { Injector } from '@angular/core';
import { PeerConnection } from "./peerconnection";
import { Observable, BehaviorSubject, Subject, of } from 'rxjs';
import { Peermanager } from './peermanager';


export class SelfUser extends Participant {
  localStream: any;
  localVideo: any;
  drawingStream: null; //self user only
  shareScreenStream: null;
  screenSharePeers: any[]; // List of connections to other peers. mapped to userUUID of other.
  drawingBoardPeers: any[];
  awaitConfirmation: boolean;
  isHost;
  videoActive: boolean;
  audioMute = false;
  videoMute = false;
  gotStream = new Subject();
  rtcService: any;

  constructor(selfUser, inject: Injector, peermanager: Peermanager) {
    super(selfUser, inject);
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
  //  this.rtcService = inject.get(RtcService);
    //  this.peermanager = inject.get(PeermanagerService);
    this.logger = inject.get(LoggerService);
  }

  init() {

  }


  onTrack() {
    return of(this.appContext.localStream)
  }




}
