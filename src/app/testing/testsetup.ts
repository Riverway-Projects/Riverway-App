import { Component, OnInit, ViewContainerRef, ViewChild } from '@angular/core';
import { Meeting } from '../controller/meeting';
import { Injector, } from '@angular/core';
import { ApiService } from '../service/api.service';
import { ContextService } from "../service/context.service";
import { RtcService } from '../service/rtc.service';
import { ActivatedRoute } from '@angular/router';
import { LocalmediaService } from '../service/localmedia.service';
import { Participant } from '../controller/participant';


export class TestSetup {

  videos: any;
  localVideoUI: any;
  videoElements = {};

  apiService: ApiService;
  appContext: ContextService;
  rtc: RtcService;
  pc: any;
  route: any;
  media: any;
  otum = ''
  showJoin = false;

  constructor(public inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.route = inject.get(ActivatedRoute);
    this.media = inject.get(LocalmediaService);
  }


  async startMeetingSetup() {
    return new Promise(async (res, rej) => {
    let meetingf = new Meeting(this.inject);
    let stream = await this.media.getMedia();
    this.apiService.createUser("testuser").subscribe((data: any) => {
      let userUUID = data.userObject.userObj.userUUID
      this.apiService.createMeeting("mymeeting").subscribe((meeting: any) => {
        this.apiService.meetingCheck().subscribe(checkdata => {
          let user = checkdata['user'];
          let cmeeting = checkdata['usermeetings'][0];
          let otmu = checkdata['otum'];
          this.otum = `${location.href}?otum=${meeting.otum}`
          this.rtc.init(meeting['meetingToken']);
          console.log(checkdata);
          console.log("this user ..", user);
          this.rtc.waitForConnection().subscribe((data) => {
            this.appContext.rtcServerConnected = true;
            console.log("Rtc Connected ..");
            // meetingf.startMeetingObj(cmeeting, stream, user);
            // meetingf.initMeeting(user, cmeeting);
            res(meetingf);
          });
        });
      });
    });
  });
  }

  async joinMeetingSetup(otum) {
    return new Promise( async (res, rej) =>  {
    let meetingf = new Meeting(this.inject);
    let stream = await this.media.getMedia()

    this.apiService.createUser("testuser").subscribe((userObj: any) => {
      let userUUID = userObj.userObject.userObj.userUUID
      //    this.apiService.createMeeting("mymeeting").subscribe(meeting => {
      this.apiService.meetingCheck(otum).subscribe((checkdata: any) => {
        let user = checkdata['user'];
        let userid = user['userUUID'];
        let cmeeting = checkdata['ongoing'];
        let otmu = checkdata['otum'];
        console.log("this user ..", user);
        this.rtc.init(checkdata.meetingToken);
        this.rtc.waitForConnection().subscribe((data) => {
          this.appContext.rtcServerConnected = true;
          // m.joinMeeting(stream, user, cmeeting);
          // meetingf.joinMeeting(stream, user, cmeeting).subscribe((participants: Participant[]) => {
          //
          //   console.log("Received participants", participants);
          //   res({"meeting":meetingf,"participants":participants});
          //   //for each participant subscribe to onTrack();
          //   // participant.onTrack().subscribe((rstream) => {
          //   //   this.showVideo(participant.getUUID(), rstream);
          //   // });
          //   //  });
          // });
        });
      });
    });
  });
  }
}
