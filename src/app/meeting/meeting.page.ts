import { Component, ViewContainerRef, ViewChild } from '@angular/core';
import { Injector, } from '@angular/core';
import { ApiService } from '../service/api.service';
import { ContextService } from "../service/context.service";
import { RtcService } from '../service/rtc.service';
import { PeerConnection } from '../facade/peerconnection';
import { ActivatedRoute } from '@angular/router';
import { LocalmediaService } from '../service/localmedia.service';
import { Meeting } from '../facade/meeting';

@Component({
  selector: 'app-meeting',
  templateUrl: 'meeting.page.html',
  styleUrls: ['meeting.page.scss']
})

export class MeetingPage {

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
  meetingUUID = ''
  showJoin = false;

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
        this.joinMeeting(params.otum, params.meetingUUID);
      } else {
        this.startMeetingNew();
      }
  });
  }

  async startMeetingNew() {
    let m = new Meeting(this.inject);
    let stream = await this.media.getMedia();
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = stream;

    this.apiService.createUser("testuser").subscribe((data: any) => {
      let userUUID = data.userObject.userObj.userUUID
      this.apiService.createMeeting("mymeeting").subscribe((meeting: any) => {
        this.apiService.meetingCheck().subscribe(checkdata => {
          let user = checkdata['user'];
          let cmeeting = checkdata['usermeetings'][0];
          let otmu = checkdata['otum'];
          this.meetingUUID = meeting.meetingData.meetingUUID
          this.otum = `${location.href}?otum=${meeting.otum}&meetingUUID=${this.meetingUUID}`
          this.rtc.init(checkdata['token'], meeting.meetingData.meetingUUID);
          this.rtc.waitForConnection().subscribe((data) => {
            m.initMeeting(user, cmeeting);
            this.rtc.addMeetingPeerListener(userUUID).subscribe((addpeerdata) => {
              //initiate peer connection to the new user.
              let pc = new PeerConnection(userUUID, this.inject);
              pc.addTracks(stream);
              pc.connect(true);
              console.log("+++ PERR", pc)
              pc.trackObservable.subscribe((track) => {
                console.log("Track Received..");
                this.showVideo(addpeerdata.id, track);
              });
            });
          });
        });
      });
    });
  }

  async joinMeeting(otum, meetingUUID) {
    let m = new Meeting(this.inject);
    let stream = await this.media.getMedia()
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = stream;
    this.showJoin = true;

    this.apiService.createUser("testuser").subscribe((userObj: any) => {
      let userUUID = userObj.userObject.userObj.userUUID
        //    this.apiService.createMeeting("mymeeting").subscribe(meeting => {
        // this.apiService.meetingCheck(otum).subscribe(checkdata => {
          // let user = checkdata['user'];
          // let cmeeting = checkdata['ongoing'];
          // //  let otmu = checkdata['otum'];
          // console.log("+++s", checkdata)
          this.rtc.init(userObj.userObject.userObj.token, meetingUUID);
          this.rtc.waitForConnection().subscribe((data) => {
            // m.joinMeeting(stream, user, cmeeting);
            this.rtc.addMeetingPeerListener(userUUID).subscribe((addpeerdata) => {
              //initiate peer connection to the new user.
              let pc = new PeerConnection(userUUID, this.inject);
              pc.addTracks(stream);
              pc.connect(false);
              console.log("+++ PERR", pc)
              pc.trackObservable.subscribe((track) => {
                console.log("Track Received..", track);
                this.showVideo(addpeerdata['userUUID'], track);
              });
            });
          });
        // });
      });
  }
  
  startTheMeeting() {
    this.rtc.startTheMeeting('')
  }

  joinToMeeting() {
    this.rtc.joinToMeeting('')
  }

  showVideo(userUUID, remoteStream) {
    console.log("showing video..", userUUID, remoteStream, this.videoElements);
    if (this.videoElements[userUUID] == undefined) {
      let remoteVideo = document.createElement('video');
      remoteVideo.autoplay = true;
      remoteVideo.width = 240;
      remoteVideo.muted = true
      let div = document.createElement('div');
      div.innerHTML = userUUID;
      // this.videos.appendChild(div);
      remoteVideo.srcObject = remoteStream.streams[0];
      remoteVideo.play()
      document.querySelector("#videos").appendChild(remoteVideo);
      this.videoElements[userUUID] = remoteVideo;
    }
    console.log("after video added ", this.videoElements);
  }
}
