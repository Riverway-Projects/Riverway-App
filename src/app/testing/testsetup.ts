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


  async startMeetingSetup(meetingTopic?) {
    return new Promise<Meeting>(async (res, rej) => {
      this.rtc.waitForConnection().subscribe(async (connectData) => {
        console.log("+++++ called", connectData)

        if (connectData == 'connected' || connectData == 'reconnected') {
          this.appContext.rtcServerConnected = true;
        } else {
          this.appContext.rtcServerConnected = false;
        }

        if (connectData == 'reconnected' || connectData == 'disconnected') {
          return;
        }

        let meetingObj = new Meeting(this.inject);
        let stream = await this.media.getMedia(true, 'withVideo');
        console.log("meeting check");
        this.apiService.meetingCheck().subscribe(async (data: any) => {

          //    if (this.appContext.currentUser) {
          let userUUID = data['user']['userUUID'];
          console.log("meetingcheck data", data, userUUID);
          let cmeeting = data['usermeetings'] ? data['usermeetings'][0]: null;
          let user = data['user'];
          //    let meetingData: any = await meetingObj.createMeeting('mymeeting', data['user'])
          if (cmeeting) {
          // if (meetingTopic !== undefined) {
            console.log("starting meeting ..", cmeeting);
            // let meetingData: any = meetingObj.startMeeting(cmeeting, data['user']) 
            this.apiService.getMeetingToken(cmeeting.meetingUUID).subscribe(async (tdata: any) => {
              let token = tdata['meetingToken'];
              meetingObj.joinMeeting(token, user, cmeeting) 
              res(meetingObj);
            })
          } else { 
            let meetingData: any = await meetingObj.createMeeting(meetingTopic, data['user'])
            console.log("meetingToken", meetingData['meetingToken']);
            console.log("[Meeting]: Created", meetingData)
            this.otum = `${location.href}?otum=${meetingData.otum}`
            res(meetingObj);
          }

          //  this.rtc.verifyMeetingToken(meetingData['meetingToken'], async cb => {

          // let isInitiated: any = await meetingObj.initMeeting();
          // if (isInitiated == true) {
          // }
          // else {
          //   rej("Unable to initiate meeting");
          // }
          //    });
        });
        //  }
        // else {
        //   console.log("user not avaialble");
        //   rej("user not available");
        // }
      });
    });
  }


  // not used
  createUser() {
    return new Promise(async (res, rej) => {
      this.apiService.createUser("testuser").subscribe((data: any) => {
        res(data.userObject.userObj);
      });
    });
  }

  async joinMeetingSetup(otum) {
    return new Promise<Meeting>(async (res, rej) => {
      this.rtc.waitForConnection().subscribe(async (connectData) => {
        console.log("+++++ called", connectData)

        if (connectData == 'connected' || connectData == 'reconnected') {
          this.appContext.rtcServerConnected = true;
        } else {
          this.appContext.rtcServerConnected = false;
        }

        if (connectData == 'reconnected' || connectData == 'disconnected') {
          return;
        }
        
        let meetingObj = new Meeting(this.inject);
        let stream = await this.media.getMedia(true, 'withVideo')
        //  if (this.appContext.currentUser) {
        //  let userUUID = this.appContext.currentUser.userUUID
        //  this.selfUserUUID = userUUID
        this.apiService.meetingCheck(otum).subscribe(async (checkdata: any) => {
          let user = checkdata['user'];
          let userUUID = user['userUUID'];
          let cmeeting = checkdata['ongoing'];
          console.log("this user, meeting onging ..", user, cmeeting);

          //  console.log("verified..")
          let isJoinedMeeting = meetingObj.joinMeeting(checkdata['meetingToken'], user, cmeeting) 
          if (isJoinedMeeting) {
            res(meetingObj);
          }
          else {
            rej(meetingObj);
          }

        });
        //  }
      });
    });

  }
}
