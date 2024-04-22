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
  requests = [];


    constructor(private inject: Injector,meeting: Meeting) {
      this.apiService = inject.get(ApiService);
      this.appContext = inject.get(ContextService);
      this.rtc = inject.get(RtcService);
      //  this.participant = new Participant(inject);
      this.logger = inject.get(LoggerService);
      this.error = inject.get(ErrorService);
      this.meeting = meeting;
    }

    toggleAV(type,userUUID) {
      let participant = this.meeting.getParticipant(userUUID);
      participant.toggleAV(type);
    }


  async approveRequest(userUUID,status) {
    return new Promise(async (resolve, reject) => {
      let p = this.meeting.getParticipant(userUUID);
     let state = {"approval":status}; //status approeed or rejected string
     this.apiService.approveRequest(this.meeting.getMeetingUUID(),userUUID).subscribe(async (data)=> {
           let requests =await this.getRequests();
           resolve(requests);
     });
     this.rtc.confirmJoinMeeting({userUUID:userUUID,meetingUUID:this.meeting.getMeetingUUID()});
    console.log("approve Request by host.. ",userUUID,state);
    });

    }

    getRequests() {
      console.log("getting approval requests ",this.meeting.getMeetingUUID(),this.appContext.currentUser);
      return new Promise((resolve, reject) => {
      this.apiService.getApprovalRequests(this.meeting.getMeetingUUID()).subscribe((data) =>{
           console.log("approval requests ...",data);
           resolve(data);
         });
      })
    }


    // joinReqListener() {
    //   this.rtc.requestQueueListListener().subscribe(adata => {
    //     console.log("received approve req..",adata);
    //     this.apiService.getApprovalRequests(this.meeting.getMeetingUUID()).subscribe((data) =>{
    //          console.log("approval requests ...",data);
    //          this.joinReqObservable.next(data);
    //        });

    //   })
    //   return this.joinReqObservable;
    // }
  }
