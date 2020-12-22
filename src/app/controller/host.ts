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

export class Host {
  // Concept: Update State in this object and inform GUI
  //  meeting:MeetingState;
  apiService: ApiService;
  appContext: ContextService;
  error: ErrorService;
  rtc: RtcService;
  logger: LoggerService;
  joinReqObservable = new Subject();
  meeting: Meeting;

    constructor(private inject: Injector,meeting: Meeting) {
      this.apiService = inject.get(ApiService);
      this.appContext = inject.get(ContextService);
      this.rtc = inject.get(RtcService);
      //  this.participant = new Participant(inject);
      this.logger = inject.get(LoggerService);
      this.error = inject.get(ErrorService);
      this.meeting = meeting;
    }

    toggleAudio(userUUID) {

    }
    toggleVideo(userUUID) {

    }

    approveRequest(userUUID) {
      let p = this.meeting.getParticipant(userUUID);
    //  p.updateState({approval:"approved"})


    }
    joinReqListener() {
      this.rtc.joinReqListener().subscribe((data) => {
        console.log("Join REq Listener ...", data);
        if (data['requestQueue'].length == 0) {
          return;
          //  this.joinReqObservable.next([]);
        }
        let user = data['requestQueue'][0].split("_#_")[0];
        console.log("...........user ..", user);
        this.joinReqObservable.next(user); // components will subscribe to this.
      })

      return this.joinReqObservable;
    }


  }
