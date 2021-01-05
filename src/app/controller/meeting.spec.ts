import { TestBed,getTestBed } from '@angular/core/testing';
//import {HttpClientTestingModule,HttpTestingController } from '@angular/common/http/testing';
import { HttpClientModule } from "@angular/common/http";
import { Meeting } from './meeting';
import { HttpClient } from "@angular/common/http";
import {Injector} from '@angular/core';
import {ApiService} from '../service/api.service';
import {RtcService} from '../service/rtc.service';
import {LoggerService} from '../service/logger/logger.service';
import { ContextService } from "../service/context.service";
import { EventService } from "../service/event.service";
import {Router} from '@angular/router';
import { Backendpeer } from './backendpeer';

fdescribe('Meeting', async () => {
  let injector: TestBed;
  //  let httpMock: HttpClientTestingModule;
  let httpClient: HttpClient;
  beforeEach(async() => TestBed.configureTestingModule({
    imports: [HttpClientModule],
    providers: [ApiService,RtcService,ContextService,EventService],

  }));

  fit('meeting be created', async (done) => {
    //  const service: BackendpeerService = TestBed.get(BackendpeerService);
    injector = getTestBed();
    let audio_constraint = {
      sampleRate: 48000,
      channelCount: 2,
      volume: 1.0,
      echoCancellation: true,
      autoGainControl: true,
    };

    let constraints: any = {
      audio: audio_constraint,
      video: { width: 640, height: 480 }
    };

    await navigator.mediaDevices
    .getUserMedia(constraints)
    .then(async(stream) => {
      let meeting = new Meeting(injector);
      let apiService = injector.get(ApiService);
      let rtcService = injector.get(RtcService);
      apiService.createEvent(0).subscribe(userevent => {
        rtcService.init(userevent['data']['userData']['token']);

      // meeting.startMeeting("mymeeting",stream,userevent['data']['userData']).subscribe(async(data) => {
      //     meeting.initMeeting(userevent['data']['userData'],data['meetingData']);
      //
      //     let mockpeer = new Backendpeer(injector);
      //     mockpeer.addUser(userevent['data']['userData']['userUUID']);
      //     await mockpeer.connect("User:123",data['meetingData']['meetingUUID'],stream);
      //
      //     // assume addSharePeerListener is received in socket ..
      //     let meetingData = {to:"User:123"};
      //     meeting.addParticipant(meetingData,stream);
      //     meeting.onTrack(meetingData).subscribe((data)=>{
      //       console.log("Track received meeting spec....",data);
      //       console.log("to check testcase pass ....");
      //     })
      //
      //   });
      });

    });
  });
});
