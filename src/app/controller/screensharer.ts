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


export class ScreenSharer {
  // Concept: Update State in this object and inform GUI
  //  meeting:MeetingState;
  apiService: ApiService;
  appContext: ContextService;
  error: ErrorService;
  rtc: RtcService;
  logger: LoggerService;
  meeting: Meeting;
  peers = [];

    constructor(private inject: Injector,meeting:Meeting) {
      this.apiService = inject.get(ApiService);
      this.appContext = inject.get(ContextService);
      this.rtc = inject.get(RtcService);
      //  this.participant = new Participant(inject);
      this.logger = inject.get(LoggerService);
      this.error = inject.get(ErrorService);
      this.meeting = meeting;
    }

    connect(stream) {

      let selfUser = this.appContext.currentUser;
      let participants = this.meeting.getParticipants();
      console.log("object keyes..",Object.keys(participants))
      Object.keys(participants).map((targetUUID) => {
        let data = {from:selfUser['userUUID'],to:targetUUID};

      if(targetUUID == selfUser['userUUID']) { console.log("self user return");return;}
      this.rtc.screenShare(data);
      console.log("sending screenshare data..",data);
      this.peers[targetUUID] = new PeerConnection(targetUUID, this.inject);
      this.peers[targetUUID].addTracks(stream);
      this.peers[targetUUID].connect(false);

   });
    }

    disconnect() {

    }


  }
