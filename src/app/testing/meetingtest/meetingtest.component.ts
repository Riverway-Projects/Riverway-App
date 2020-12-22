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
import { MockPeer } from '../../controller/mockpeer'
import _ from 'lodash'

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
  meetingObj: any;

  constructor(public inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.route = inject.get(ActivatedRoute);
    this.media = inject.get(LocalmediaService);

  }

  ngOnInit() {
    console.log("Meeting Test ......")
    this.appContext.peermanager = new PeertoPeerManager(this.inject);// Force override .. take control in testing script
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

    if (this.appContext.currentUser) {
      let userUUID = this.appContext.currentUser.userUUID
      this.selfUserUUID = userUUID.replace(":", "");

      this.meetingObj = await test.startMeetingSetup();

      console.log("started meeting", this.meetingObj);
      this.meetingObj.getOtum().subscribe((otum) => {
        console.log("received otum in meetintest..", otum);
        this.otum = `${location.href}?otum=${otum}`;
      });

      this.meetingObj.newUserJoinedListener().subscribe((userData: any) => {
        console.log("++ got new user", userData)
      });

      this.meetingObj.addMeetingPeerListener().subscribe((participant: Participant) => {
        console.log("++++ add meeting peer", participant)
        participant.onTrack().subscribe((rstream) => {
          console.log("+++= sttte", rstream)
          this.showVideo(participant, rstream);
        });
        participant.userStateChangeObsListener().subscribe((data: any) => {
          console.log("++ got in test", data)

          if(data.changes && data.changes.type == 'AVToggle') {
            if(data.changes.sub_type == 'audio') {
              document.querySelector(`#user-${data.userUUID.replace(":", "")} #audio-state`).innerHTML = data.changes.data.state ? 'Audio Active': 'Audio inActive'
            } else {
              document.querySelector(`#user-${data.userUUID.replace(":", "")} #video-state`).innerHTML = data.changes.data.state ? 'Video Active': 'Video inActive'
            }
          }
        })
      });

      this.meetingObj.stateChange.subscribe((data) => {
        console.log("Stage Change Triggered ..", data);
      })
    }
  }

  async joinMeeting(otum) {
    let test = new TestSetup(this.inject);
    //let meetingc: Meeting;
    let stream = this.appContext.localStream = await this.media.getMedia(true, 'withVideo');
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = stream;

    if (this.appContext.currentUser) {
      let userUUID = this.appContext.currentUser.userUUID
      this.selfUserUUID = userUUID.replace(":", "");

      this.meetingObj = await test.joinMeetingSetup(otum);

      this.meetingObj.newUserJoinedListener().subscribe((userData: any) => {
        console.log("++ got new user", userData)
      });

      this.meetingObj.addMeetingPeerListener().subscribe((participant: Participant) => {

        console.log("++++ add meeting peer", participant)
        participant.onTrack().subscribe((rstream) => {
          console.log("+++= sttte", rstream)
          this.showVideo(participant, rstream);
        });

        participant.userStateChangeObsListener().subscribe((data: any) => {
          console.log("++ got in test", data)

          if(data.changes && data.changes.type == 'AVToggle') {
            if(data.changes.sub_type == 'audio') {
              document.querySelector(`#user-${data.userUUID.replace(":", "")} #audio-state`).innerHTML = data.changes.data.state ? 'Audio Active': 'Audio inActive'
            } else {
              document.querySelector(`#user-${data.userUUID.replace(":", "")} #video-state`).innerHTML = data.changes.data.state ? 'Video Active': 'Video inActive'
            }
          }
        })
      });
    }
  }

  showVideo(participant, remoteStream) {
    let userUUID = participant.getUUID();

    console.log("showing video..", participant, remoteStream, this.videoElements);
    if (this.videoElements[userUUID] == undefined) {
      let remoteVideo = document.createElement('video');
      let parentEl = document.createElement('div');
      parentEl.id = "user-" + userUUID.replace(":", "");

      let spanVideo = document.createElement('span');
      spanVideo.id = 'video-state'
      let spanAudio = document.createElement('span');
      spanAudio.id = 'audio-state'

      spanAudio.innerText = participant.participant.micActive ? 'Audio Active': 'Audio Inactive'
      spanVideo.innerText = participant.participant.videoActive ? 'Video Active': 'Video Inactive'

      parentEl.innerText = userUUID
      parentEl.className = 'video-el';
      remoteVideo.autoplay = true;
      remoteVideo.width = 240;
      console.log("+++ element", remoteVideo, remoteStream)
      remoteVideo.srcObject = remoteStream.streams ? remoteStream.streams[0] : remoteStream;
      parentEl.appendChild(remoteVideo);
      parentEl.appendChild(spanAudio);
      parentEl.appendChild(spanVideo);
      document.querySelector("#videos").appendChild(parentEl);
      this.videoElements[userUUID] = remoteVideo;
    } else {
      this.videoElements[userUUID].srcObject = remoteStream.streams ? remoteStream.streams[0] : remoteStream;;
    }
    console.log("after video added ", this.videoElements);
  }

  toggleAV(type) {
    this.meetingObj.selfUser.toggleAV(type)
  }

}
