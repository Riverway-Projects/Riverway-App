import { Participant } from "./participant";
import { SelfUser } from "./selfuser";
import { of } from 'rxjs';
import { ApiService } from '../service/api.service';
import { RtcService } from '../service/rtc.service';
import { LoggerService } from '../service/logger/logger.service';
import { ContextService } from "../service/context.service";
import { Injector } from '@angular/core';
import { tap, map } from 'rxjs/operators';
import { Observable, BehaviorSubject, Subject } from 'rxjs';

import { ErrorService } from './../service/error.service';
import {Meeting} from './meeting'
import {PeerConnection} from './peerconnection';

export class ShareReceiver {
  // Concept: Update State in this object and inform GUI
  //  meeting:MeetingState;
  apiService: ApiService;
  appContext: ContextService;
  error: ErrorService;
  rtc: RtcService;
  logger: LoggerService;
  meeting: Meeting;
  peer;

    constructor(private inject: Injector,meeting:Meeting) {
      this.apiService = inject.get(ApiService);
      this.appContext = inject.get(ContextService);
      this.rtc = inject.get(RtcService);
      //  this.participant = new Participant(inject);
      this.logger = inject.get(LoggerService);
      this.error = inject.get(ErrorService);
      this.meeting = meeting;
    }

    connect(userUUID) {
      this.peer = new PeerConnection(userUUID, this.inject);
      this.peer.connect(true);
    }

    disconnect() {

    }

      onTrack() {
      //  console.log("track received in share receiver..")
        return this.peer.trackObservable;
      }

  }
