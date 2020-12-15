import { Component, OnInit, ViewContainerRef, ViewChild } from '@angular/core';
import { Meeting } from '../../controller/meeting';
import { Injector, } from '@angular/core';
import { ApiService } from '../../service/api.service';
import { ContextService } from "../../service/context.service";
import { RtcService } from '../../service/rtc.service';
import { ActivatedRoute } from '@angular/router';
import { LocalmediaService } from '../../service/localmedia.service';
import { Participant } from '../../controller/participant';
import {TestSetup} from '../testsetup';
import {PeertoPeerManager} from '../../controller/peertopeermanager';
import {MockPeer} from '../../controller/mockpeer'

@Component({
  selector: 'app-meetingtest',
  templateUrl: './meetingtest.component.html',
  styleUrls: ['./meetingtest.component.scss'],
})
export class MeetingtestComponent implements OnInit {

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

  constructor(public inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.route = inject.get(ActivatedRoute);
    this.media = inject.get(LocalmediaService);

  }

  ngOnInit() {
    console.log("Meeting Test ......")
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
    let stream = this.appContext.localStream = await this.media.getMedia(true, 'withVideo');
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = stream;
    let meetingObj =  await test.startMeetingSetup();

    console.log("started meeting",meetingObj);
    meetingObj.getOtum().subscribe((otum)=> {
      console.log("received otum in meetintest..",otum);
       this.otum = `${location.href}?otum=${otum}`;
    });
    meetingObj.addMeetingPeerListener().subscribe((participant: Participant) => {
      participant.onTrack().subscribe((rstream) => {
        this.showVideo(participant.getUUID(), rstream);
      });
    });
    meetingObj.stateChange.subscribe((data)=> {
      console.log("Stage Change Triggered ..",data);
    })
  }

  async joinMeeting(otum) {
    let test = new TestSetup(this.inject);
    //let meetingc: Meeting;
    let stream = this.appContext.localStream = await this.media.getMedia(true, 'withVideo');
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = stream;
    let meetingObj =  await test.joinMeetingSetup(otum);
    meetingObj.addMeetingPeerListener().subscribe((participant: Participant) => {
      participant.onTrack().subscribe((rstream) => {
        this.showVideo(participant.getUUID(), rstream);
      });
    });
  }

  async startMeeting_candeletethis() {
    let meetingObj = new Meeting(this.inject);
    let stream = this.appContext.localStream = await this.media.getMedia(true, 'withVideo');
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = stream;

    if (this.appContext.currentUser) {
      let userUUID = this.appContext.currentUser.userUUID
      this.selfUserUUID = userUUID

      let meetingData: any = await meetingObj.createMeeting('mymeeting', this.appContext.currentUser)

      this.rtc.verifyMeetingToken(meetingData['meetingToken'], async cb => {
        console.log("meetingToken", meetingData['meetingToken']);
        let isInitiated: any = await meetingObj.initMeeting();
        console.log("[Meeting]: Created", meetingData)
        this.otum = `${location.href}?otum=${meetingData.otum}`

        if (isInitiated) {
          meetingObj.addMeetingPeerListener().subscribe((participant: Participant) => {
            participant.onTrack().subscribe((rstream) => {
              this.showVideo(participant.getUUID(), rstream);
            });
          });
        }
      })
    }
  }

  async joinMeeting_candeletethis(otum) {
    let meetingObj = new Meeting(this.inject);
    let stream = this.appContext.localStream = await this.media.getMedia(true, 'withVideo')
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = stream;
    this.showJoin = true;
    console.log("current user...",this.appContext.currentUser);
    if (this.appContext.currentUser) {
      let userUUID = this.appContext.currentUser.userUUID
      this.selfUserUUID = userUUID
      this.apiService.meetingCheck(otum).subscribe(async (checkdata: any) => {

        let user = checkdata['user'];
        let cmeeting = checkdata['ongoing'];

        this.rtc.verifyMeetingToken(checkdata['meetingToken'], async cb => {
          let isJoinedMeeting = await meetingObj.joinMeeting(checkdata.meetingToken, user, cmeeting)
          if (isJoinedMeeting) {
            meetingObj.addMeetingPeerListener().subscribe((participant: Participant) => {
              participant.onTrack().subscribe((rstream) => {
                this.showVideo(participant.getUUID(), rstream);
              });
            });
          }
        });
      })
    }
  }

  showVideo(userUUID, remoteStream) {
    console.log("showing video..", userUUID, remoteStream, this.videoElements);
    if (this.videoElements[userUUID] == undefined) {
      let remoteVideo = document.createElement('video');
      let parentEl = document.createElement('div');
      parentEl.innerText = userUUID
      parentEl.className = 'video-el';
      remoteVideo.autoplay = true;
      remoteVideo.width = 240;
      remoteVideo.muted = true
      let div = document.createElement('div');
      div.innerHTML = userUUID;
      remoteVideo.srcObject = remoteStream;
      remoteVideo.play()
      console.log("+++ element", remoteVideo, remoteStream)
      parentEl.appendChild(remoteVideo);
      document.querySelector("#videos").appendChild(parentEl);
      this.videoElements[userUUID] = remoteVideo;
    } else {
      this.videoElements[userUUID].srcObject = remoteStream;
    }
    console.log("after video added ", this.videoElements);
  }

}
