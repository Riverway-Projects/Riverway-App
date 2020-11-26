import { Component, ViewContainerRef, ViewChild } from '@angular/core';
import { Injector } from '@angular/core';
import { ApiService } from '../service/api.service';
import { ContextService } from "../service/context.service";
import { RtcService } from '../service/rtc.service';
import { PeerConnection } from '../facade/peerconnection';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';
import {LocalmediaService} from '../service/localmedia.service';
import {Meeting} from '../facade/meeting';
@Component({
  selector: 'app-meeting',
  templateUrl: 'meeting.page.html',
  styleUrls: ['meeting.page.scss']
})

export class MeetingPage {

  @ViewChild("user1") user1VideoEl;
  videos:any;
  localVideoUI:any;
  videoElements = [];

  apiService: ApiService;
  appContext: ContextService;
  rtc: RtcService;
  pc: any;
  route:any;
  media:any;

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
    this.startMeetingNew();
  }

startMeetingNew() {
  let m = new Meeting(this.inject);
  this.media.getMedia().subscribe(stream => {
  this.apiService.createUser("testuser").subscribe(data => {
      this.apiService.createMeeting("mymeeting").subscribe(meeting => {
      this.apiService.meetingCheck().subscribe(checkdata => {
        let user = checkdata['user'];
        let cmeeting = checkdata['usermeetings'][0];
        let otmu = checkdata['otum'];
        this.rtc.init(checkdata['token']);
        this.rtc.waitForConnection().subscribe((data) => {
          m.initMeeting(user,cmeeting);
          this.rtc.addMeetingPeerListener().subscribe((addpeerdata) => {
            //initiate peer connection to the new user.
            let pc = new PeerConnection(user['userUUID'],this.inject);
            pc.addTracks(stream);
            pc.connect();
            pc.trackObservable().subscribe((track) => {
              console.log("Track Received..");
              this.showVideo(addpeerdata.id,track);

            });
          });
        });
      });
    });

  });
  });
}

joinMeeting(otum) {
let m = new Meeting(this.inject);
  this.media.getMedia().subscribe(stream => {
  this.apiService.createUser("testuser").subscribe(data => {
  //    this.apiService.createMeeting("mymeeting").subscribe(meeting => {
      this.apiService.meetingCheck(otum).subscribe(checkdata => {
        let user = checkdata['user'];
        let cmeeting = checkdata['ongoing'];
      //  let otmu = checkdata['otum'];
        this.rtc.init(checkdata['token']);
        this.rtc.waitForConnection().subscribe((data) => {
          m.joinMeeting(stream,user,cmeeting);
          this.rtc.addMeetingPeerListener().subscribe((addpeerdata) => {
            //initiate peer connection to the new user.
            let pc = new PeerConnection(user['userUUID'],this.inject);
            pc.addTracks(stream);
            pc.connect();
            pc.trackObservable().subscribe((track) => {
              console.log("Track Received..");
              this.showVideo(addpeerdata['id'],track);

            });
          });
        });
      });
    });

  });
}

showVideo(userId,remoteStream) {
   console.log("showing video..",userId,remoteStream,this.videoElements);
   if(this.videoElements[userId] == undefined) {
     let remoteVideo = document.createElement('video');
      remoteVideo.autoplay = true;
      remoteVideo.width=240;
      this.videoElements[userId] = remoteVideo;
      let div = document.createElement('div');
      div.innerHTML = userId;
      this.videos.appendChild(div);
      this.videos.appendChild(remoteVideo);
      remoteVideo.srcObject = remoteStream;
   }
   console.log("after video added ",this.videoElements);
}

  // test() {
  //
  //   navigator.mediaDevices.getUserMedia({ audio: true, video: true }).then(async (stream: MediaStream) => {
  //     this.pc.addTracks(stream)
  //     this.user1VideoEl.nativeElement.srcObject = stream
  //     this.user1VideoEl.muted = true;
  //   });
  // }

}
