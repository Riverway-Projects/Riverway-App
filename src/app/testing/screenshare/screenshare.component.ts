import { Component, OnInit, ViewContainerRef, ViewChild } from '@angular/core';
import { Meeting } from '../../controller/meeting';
import { Injector, } from '@angular/core';
import { ApiService } from '../../service/api.service';
import { ContextService } from "../../service/context.service";
import { RtcService } from '../../service/rtc.service';
import { ActivatedRoute } from '@angular/router';
import { LocalmediaService } from '../../service/localmedia.service';
import { Participant } from '../../controller/participant';
import { TestSetup } from '../testsetup';
import { PeertoPeerManager } from '../../controller/peertopeermanager';
import { MockPeer } from '../../controller/mockpeer';
import {ScreenSharer} from '../../controller/screensharer';
import {ShareReceiver} from '../../controller/sharereceiver';
import _ from 'lodash'

@Component({
  selector: 'app-screenshare',
  templateUrl: './screenshare.component.html',
  styleUrls: ['./screenshare.component.scss'],
})
export class ScreenshareComponent implements OnInit {


  @ViewChild("user1") user1VideoEl;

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
  selfUserUUID = ''
  meetingObj: any;

  constructor(public inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.route = inject.get(ActivatedRoute);
    this.media = inject.get(LocalmediaService);

  }

  ngOnInit() {
    console.log("ScreenShare Test ......")
    this.appContext.peermanager = new MockPeer(this.inject);// Force override .. take control in testing script
    this.videos = document.createElement('div');
    this.videos.className = 'grid';
    document.body.appendChild(this.videos);

    this.route.queryParams.subscribe(params => {
      if (params.otum) {
        this.joinMeeting(params.otum);
      } else {
        this.startMeeting();
      }
    });

    this.rtc.waitForConnection().subscribe((data) => {
      if (data === 'connected') {
        this.appContext.rtcServerConnected = true;
        console.log("Rtc Connected ..");
      } else {
        console.log("Rtc disconnected ..");
        this.appContext.rtcServerConnected = false;
      }
    })
  }

  async startMeeting() {

    let test = new TestSetup(this.inject);
    //let meetingc: Meeting;
    let stream = this.appContext.localStream = await this.media.getDisplayMedia();
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = stream;

    if (this.appContext.currentUser) {
      let userUUID = this.appContext.currentUser.userUUID
      this.selfUserUUID = userUUID.replace(":", "");

      this.meetingObj = await test.startMeetingSetup();

      console.log("started meeting", this.meetingObj);
      this.meetingObj.getOtum().subscribe((otum) => {
        console.log("received otum in meetintest..", otum);
        this.otum = `${location.href}?otum=${otum}`;
      });
      this.meetingObj.addMeetingPeerListener().subscribe((participant: Participant) => {
        console.log("received addmeeting peer",participant);
        // let share = new ScreenSharer(this.inject,this.meetingObj);
        // share.connect(this.appContext.localStream);
      });
      // let share = new ScreenSharer(this.inject,this.meetingObj);
      // share.connect(this.appContext.localStream);

    }
  }

  connect() {
    let share = new ScreenSharer(this.inject,this.meetingObj);
    share.connect(this.appContext.localStream);
  }

  async joinMeeting(otum) {
    let test = new TestSetup(this.inject);
    //let meetingc: Meeting;
  //  let stream = this.appContext.localStream = await this.media.getDisplayMedia();
  //  this.user1VideoEl.nativeElement.muted = true;
  //  this.user1VideoEl.nativeElement.srcObject = stream;

    if (this.appContext.currentUser) {
      let userUUID = this.appContext.currentUser.userUUID
      this.selfUserUUID = userUUID.replace(":", "");
console.log("join meeting setup..");
      this.meetingObj = await test.joinMeetingSetup(otum);
      console.log("join Meeting setup complete..");
      this.meetingObj.addMeetingPeerListener().subscribe((participant: Participant) => {
      //  console.log("received addmeeting peer",participant);

      });
      this.rtc.screenShareListener().subscribe((data) =>  {
        console.log("recieved screenshare data..");
        let sharereceive = new ShareReceiver(this.inject,this.meetingObj);
        sharereceive.connect(userUUID);
        sharereceive.onTrack().subscribe((rstream) => {
          console.log("remote stream ..", rstream)
          this.showVideo(rstream);
        });
      });
    }
  }

  showVideo( remoteStream) {


    console.log("showing video..",  remoteStream, this.videoElements);
    let remoteVideo = document.createElement('video');
      remoteVideo.autoplay = true;
      remoteVideo.width = 480;
      console.log("+++ element", remoteVideo, remoteStream)
      remoteVideo.srcObject = remoteStream.streams ? remoteStream.streams[0] : remoteStream;
    document.body.appendChild(remoteVideo);
  }

  toggleAV(type) {
    this.meetingObj.selfUser.toggleAV(type)
  }



}
