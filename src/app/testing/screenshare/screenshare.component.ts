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
  @ViewChild("testdiv") testDiv;

  showtestdiv = false;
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
    meetingc: any;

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
      if(params.div) {
        this.showtestdiv = true;
        console.log(this.showtestdiv);
        return;
      }
      if (params.media) {
        console.log("calling media test..")
        this.mediaTest();
        return;
      }
      if (params.otum) {
        this.joinMeeting(params.otum);
      } else {
        this.startMeeting();
      }

    });


  }

  async mediaTest() {
   await this.getMedia();

  }

  async startMeeting() {

    let test = new TestSetup(this.inject);
    this.meetingc = <Meeting>await test.startMeetingSetup();
    console.log("meetingc ....", this.meetingc.meeting);
    this.meetingc.getOtum().subscribe((otum) => {
      this.otum = `${location.href}?otum=${otum}`;
      console.log("=sadf", this.otum);
    });


      this.meetingc.addMeetingPeerListener().subscribe((participant: Participant) => {
        console.log("received addmeeting peer",participant);

      });



  }

  async connect() {
    let stream = await this.media.getDisplayMedia();
    let share = new ScreenSharer(this.inject,this.meetingc);
    share.connect(stream);
  }

  async joinMeeting(otum) {
    let test = new TestSetup(this.inject);
    this.meetingc = await test.joinMeetingSetup(otum);
    let meetingcs = <Meeting>this.meetingc['meeting'];
    let participants = this.meetingc['participants'];


      this.meetingc.addMeetingPeerListener().subscribe((participant: Participant) => {
      //  console.log("received addmeeting peer",participant);

      });
      this.rtc.screenShareListener().subscribe((data) =>  {
        console.log("recieved screenshare data..",data);
        let userUUID = data['userUUID'];
        let sharereceive = new ShareReceiver(this.inject,this.meetingc);
        sharereceive.connect(userUUID);
        sharereceive.onTrack().subscribe((rstream) => {
          console.log("remote stream ..", rstream)
          this.showVideo(rstream);
        });
      });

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


getMedia() {
  return new Promise(async (res, rej) => {
  var video = document.createElement('video');
video.style.width = '200px';
video.style.height =  '300px';
video.setAttribute('autoplay', '');
video.setAttribute('muted', '');
video.setAttribute('playsinline', '');
  var facingMode = "user";
var constraints = {
  audio: false,
  video: {
   facingMode: facingMode
  }
}
console.log("getting media..")
//I don't usually like to overwrite publicly accessible variables, but that's just me
//var getUserMedia = navigator.getUserMedia || navigator.webkitGetUserMedia || navigator.mozGetUserMedia;

  navigator.mediaDevices.getUserMedia(constraints).then(async (stream: MediaStream) => {
  video.srcObject = stream;
  this.otum = "Hello, got media on this device";
  document.body.appendChild(video);
  console.log("got media ....")
  res(stream);
}).catch(error => {
this.otum = error;
});

});
}


}
