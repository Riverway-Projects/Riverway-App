import { Component, OnInit, ViewContainerRef, ViewChild } from '@angular/core';
import { Meeting } from '../../controller/meeting';
import { Injector, } from '@angular/core';
import { ApiService } from '../../service/api.service';
import { ContextService } from "../../service/context.service";
import { RtcService } from '../../service/rtc.service';
import { ActivatedRoute } from '@angular/router';
import { LocalmediaService } from '../../service/localmedia.service';
import { Participant } from '../../controller/participant';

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
    this.videos = document.createElement('div');
    this.videos.className = 'grid';
    document.body.appendChild(this.videos);
    
    if(!this.appContext.currentUser)
      return;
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
    let meetingf = new Meeting(this.inject);
    let stream = await this.media.getMedia();
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = stream;

    if (this.appContext.currentUser) {
      let userUUID = this.appContext.currentUser.userUUID
      this.selfUserUUID = userUUID
      this.apiService.createMeeting("mymeeting").subscribe((meeting: any) => {
        this.apiService.meetingCheck().subscribe(checkdata => {
          let user = checkdata['user'];
          let cmeeting = checkdata['usermeetings'][0];
          this.otum = `${location.href}?otum=${meeting.otum}`
          this.rtc.init(meeting['meetingToken']);
          console.log(checkdata);
          console.log("this user ..", user);
          meetingf.startMeetingObj(cmeeting, stream, user);
          meetingf.initMeeting(user, cmeeting);
          meetingf.addMeetingPeerListener().subscribe((participant: Participant) => {
            participant.onTrack().subscribe((rstream) => {
              this.showVideo(participant.getUUID(), rstream);
            });
          });
        });
      });
    }
  }

  async joinMeeting(otum) {
    let meetingf = new Meeting(this.inject);
    let stream = await this.media.getMedia()
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = stream;
    this.showJoin = true;

    if (this.appContext.currentUser) {
      let userUUID = this.appContext.currentUser.userUUID
      this.selfUserUUID = userUUID
      this.apiService.meetingCheck(otum).subscribe((checkdata: any) => {
        let user = checkdata['user'];
        let cmeeting = checkdata['ongoing'];
        console.log("this user ..", user);
        this.rtc.init(checkdata.meetingToken);

        meetingf.joinMeeting(stream, user, cmeeting).subscribe((participants: Participant[]) => {
          meetingf.addMeetingPeerListener().subscribe((participant: Participant) => {
            console.log("Received participant", participants)
            participant.onTrack().subscribe((rstream) => {
              this.showVideo(participant.getUUID(), rstream);
            });
          });
        });
      });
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
