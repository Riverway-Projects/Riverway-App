import { Component, OnInit } from '@angular/core';
import {  ViewContainerRef, ViewChild } from '@angular/core';
import { Injector, } from '@angular/core';
import { ApiService } from '../../service/api.service';
import { ContextService } from "../../service/context.service";
import { RtcService } from '../../service/rtc.service';
import { PeerConnection } from '../../controller/peerconnection';
import { ActivatedRoute } from '@angular/router';
import { LocalmediaService } from '../../service/localmedia.service';
import { Meeting } from '../../controller/meeting';
import { Participant } from '../../controller/participant';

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
        if(params.otum) {
          this.joinMeeting(params.otum);
        } else {
          this.startMeetingNew(); 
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

  async startMeetingNew() {
    let meetingObj = new Meeting(this.inject);
    let stream = await this.media.getMedia(true, 'withVideo');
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
          this.rtc.addMeetingPeerListener().subscribe((addPeerData) => {
            console.log("+++++ peers", this.peers)
            this.peers[addPeerData.joinee] = new PeerConnection(addPeerData.joinee, this.inject);
            this.peers[addPeerData.joinee].addTracks(stream);
            this.peers[addPeerData.joinee].connect(addPeerData.makeSuperior);
            console.log("+++ PERR", this.peers[addPeerData.joinee])
            this.peers[addPeerData.joinee].trackObservable.subscribe((track) => {
              console.log("Track Received..");
              this.showVideo(addPeerData.joinee, track);
            });
          })
          // meetingObj.addMeetingPeerListener().subscribe((participant: Participant) => {
            // participant.onTrack().subscribe((rstream) => {
            //   this.showVideo(participant.getUUID(), rstream);
            // });
          // });
        }
      })
    }
  }

  async joinMeeting(otum) {
    let meetingObj = new Meeting(this.inject);
    let stream = await this.media.getMedia(true, 'withVideo')
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = stream;
    this.showJoin = true;

    if (this.appContext.currentUser) {
      let userUUID = this.appContext.currentUser.userUUID
      this.selfUserUUID = userUUID
      this.apiService.meetingCheck(otum).subscribe(async (checkdata: any) => {

        let user = checkdata['user'];
        let cmeeting = checkdata['ongoing'];

        this.rtc.verifyMeetingToken(checkdata['meetingToken'], async cb => {
          let isJoinedMeeting = await meetingObj.joinMeeting(checkdata.meetingToken, user, cmeeting)
          if (isJoinedMeeting) {
            // meetingObj.addMeetingPeerListener().subscribe((participant: Participant) => {
            //   participant.onTrack().subscribe((rstream) => {
            //     this.showVideo(participant.getUUID(), rstream);
            //   });
            // });

            this.rtc.addMeetingPeerListener().subscribe((addPeerData) => {
              console.log("+++++ peers", this.peers)
              this.peers[addPeerData.joinee] = new PeerConnection(addPeerData.joinee, this.inject);
              this.peers[addPeerData.joinee].addTracks(stream);
              this.peers[addPeerData.joinee].connect(addPeerData.makeSuperior);
              console.log("+++ PERR", this.peers[addPeerData.joinee])
              this.peers[addPeerData.joinee].trackObservable.subscribe((track) => {
                console.log("Track Received..");
                this.showVideo(addPeerData.joinee, track);
              });
            })

          }
        });
      })
    }
  }

  startTheMeeting() {
    // this.rtc.startTheMeeting('')
  }

  joinToMeeting() {
    // this.rtc.joinToMeeting('')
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
      console.log("+++ element", remoteVideo, remoteStream)
      remoteVideo.srcObject = remoteStream.streams[0];
      remoteVideo.play()
      parentEl.appendChild(remoteVideo);
      document.querySelector("#videos").appendChild(parentEl);
      this.videoElements[userUUID] = remoteVideo;
    } else {
      this.videoElements[userUUID].srcObject = remoteStream.streams[0];
    }
    console.log("after video added ", this.videoElements);
  }


}
