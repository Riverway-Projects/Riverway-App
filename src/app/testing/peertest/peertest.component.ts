import { Component, OnInit } from '@angular/core';
import { ViewContainerRef, ViewChild } from '@angular/core';
import { Injector, } from '@angular/core';
import { ApiService } from '../../service/api.service';
import { ContextService } from "../../service/context.service";
import { RtcService } from '../../service/rtc.service';
import { PeerConnection } from '../../controller/peerconnection';
import { ActivatedRoute } from '@angular/router';
import { LocalmediaService } from '../../service/localmedia.service';
import { Meeting } from '../../controller/meeting';
import { Participant } from '../../controller/participant';
import { TestSetup } from '../testsetup';

@Component({
  selector: 'app-peertest',
  templateUrl: './peertest.component.html',
  styleUrls: ['./peertest.component.scss'],
})
export class PeertestComponent implements OnInit {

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
  peers = {}

  constructor(public inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.route = inject.get(ActivatedRoute);
    this.media = inject.get(LocalmediaService);
  }

  ngOnInit() {
    this.videos = document.createElement('div');
    this.videos.className = 'grid';
    document.body.appendChild(this.videos);

    this.route.queryParams.subscribe(params => {
      if (params.otum) {
        this.joinMeeting(params.otum);
      } else {
        this.startMeetingNew();
      }
    });


  }

  async startMeetingNew() {

    let test = new TestSetup(this.inject);
    //let meetingc: Meeting;
    let stream = this.appContext.localStream = await this.media.getMedia(true, 'withVideo');
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = stream;
    let meetingObj = await test.startMeetingSetup();
    console.log("+++ meet", meetingObj)

    console.log("started meeting", meetingObj);
    meetingObj.getOtum().subscribe((otum) => {
      console.log("received otum in meetintest..", otum);
      this.otum = `${location.href}?otum=${otum}`;
    });

    meetingObj.stateChange.subscribe((data) => {
      console.log("Stage Change Triggered ..", data);
    })

    if (this.appContext.currentUser) {
      let userUUID = this.appContext.currentUser.userUUID
      this.selfUserUUID = userUUID

      if (meetingObj) {
        this.rtc.addMeetingPeerListener().subscribe((addPeerData) => {
          console.log("+++++ peers", this.peers)
          this.peers[addPeerData.joinee] = new PeerConnection(addPeerData.joinee, this.inject);
          this.peers[addPeerData.joinee].addTracks(stream);
          this.peers[addPeerData.joinee].connect(addPeerData.makeSuperior);
          console.log("+++ PERR", this.peers[addPeerData.joinee])
          this.peers[addPeerData.joinee].trackObservable.subscribe((track) => {
            console.log("Track Received..");
            this.showVideo(this.peers[addPeerData.joinee], track);
          });
        })
      }
    }
  }

  async joinMeeting(otum) {
    let test = new TestSetup(this.inject);
    //let meetingc: Meeting;
    let stream = this.appContext.localStream = await this.media.getMedia(true, 'withVideo');
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = stream;
    let meetingObj = await test.joinMeetingSetup(otum);

    if (this.appContext.currentUser) {
      let userUUID = this.appContext.currentUser.userUUID
      this.selfUserUUID = userUUID

      if (meetingObj) {
        this.rtc.addMeetingPeerListener().subscribe((addPeerData) => {
          console.log("+++++ peers", this.peers)
          this.peers[addPeerData.joinee] = new PeerConnection(addPeerData.joinee, this.inject);
          this.peers[addPeerData.joinee].addTracks(stream);
          this.peers[addPeerData.joinee].connect(addPeerData.makeSuperior);
          console.log("+++ PERR", this.peers[addPeerData.joinee])
          this.peers[addPeerData.joinee].trackObservable.subscribe((track) => {
            console.log("Track Received..");
            this.showVideo(this.peers[addPeerData.joinee], track);
          });
        })

      }
    }
  }

  startTheMeeting() {
    // this.rtc.startTheMeeting('')
  }

  joinToMeeting() {
    // this.rtc.joinToMeeting('')
  }

  showVideo(peerObj, remoteStream) {
    console.log("showing video..", peerObj, remoteStream, this.videoElements);
    if (this.videoElements[peerObj.userUUID] == undefined) {
      let remoteVideo = document.createElement('video');
      let parentEl = document.createElement('div');
      parentEl.innerText = peerObj.userUUID
      parentEl.className = 'video-el';
      remoteVideo.autoplay = true;
      remoteVideo.width = 240;
      console.log("+++ element", remoteVideo, remoteStream)
      remoteVideo.srcObject = remoteStream.streams[0];
      parentEl.appendChild(remoteVideo);
      document.querySelector("#videos").appendChild(parentEl);
      this.videoElements[peerObj.userUUID] = remoteVideo;
    } else {
      this.videoElements[peerObj.userUUID].srcObject = remoteStream.streams[0];
    }
    console.log("after video added ", this.videoElements);
  }


}
