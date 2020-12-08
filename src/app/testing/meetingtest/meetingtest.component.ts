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

    this.route.queryParams.subscribe(params => {
      if (params.otum) {
        this.joinMeeting(params.otum);
      } else {
        this.startMeeting();
      }
    });

  }

  async startMeeting() {
    let meetingf = new Meeting(this.inject);
    let stream = await this.media.getMedia(true, 'withVideo');
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = stream;

    this.apiService.createUser("testuser").subscribe((data: any) => {
      let userUUID = data.userObject.userObj.userUUID
      this.apiService.createMeeting("mymeeting").subscribe((meeting: any) => {
        this.apiService.meetingCheck().subscribe(checkdata => {
          let user = checkdata['user'];
          let cmeeting = checkdata['usermeetings'][0];
          let otmu = checkdata['otum'];
          this.otum = `${location.href}?otum=${meeting.otum}`
          this.rtc.init(meeting['meetingToken']);
          console.log(checkdata);
          console.log("this user ..", user);
          this.rtc.waitForConnection().subscribe((data) => {
            this.appContext.rtcServerConnected = true;
            console.log("Rtc Connected ..");
            meetingf.startMeetingObj(cmeeting, stream, user);
            meetingf.initMeeting(user, cmeeting);
            meetingf.addMeetingPeerListener().subscribe((participant: Participant) => {
              //initiate peer connection to the new user.
              // This is A.  Trigger for B and Trigger for C.
              console.log("participant ..", participant);
              participant.onTrack().subscribe((rstream) => {
                this.showVideo(participant.getUUID(), rstream); 
              });
            });
          });
        });
      });
    });
  }

  async joinMeeting(otum) {
    let meetingf = new Meeting(this.inject);
    let stream = await this.media.getMedia(true, 'withVideo')
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = stream;
    this.showJoin = true;

    this.apiService.createUser("testuser").subscribe((userObj: any) => {
      let userUUID = userObj.userObject.userObj.userUUID
      //    this.apiService.createMeeting("mymeeting").subscribe(meeting => {
      this.apiService.meetingCheck(otum).subscribe((checkdata: any) => {
        let user = checkdata['user'];
        let userid = user['userUUID'];
        let cmeeting = checkdata['ongoing'];
        let otmu = checkdata['otum'];
        console.log("this user ..", user);
        this.rtc.init(checkdata.meetingToken);
        this.rtc.waitForConnection().subscribe((data) => {
          this.appContext.rtcServerConnected = true;
          // m.joinMeeting(stream, user, cmeeting);
          meetingf.joinMeeting(stream, user, cmeeting).subscribe((participants: Participant[]) => {
            //  meetingf.addMeetingPeerListener().subscribe((participant:Participant) => {
            //initiate peer connection to the new user.
            console.log("Received participant", participants)
            //for each participant subscribe to onTrack();
            // participant.onTrack().subscribe((rstream) => {
            //   this.showVideo(participant.getUUID(), rstream);
            // });
            //  });
          });
        });
      });
    });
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
      // remoteVideo.srcObject = remoteStream.streams[0];
      remoteVideo.srcObject = remoteStream;
      remoteVideo.play()
      console.log("+++ element", remoteVideo, remoteStream)
      document.querySelector("#videos").appendChild(remoteVideo);
      this.videoElements[userUUID] = remoteVideo;
    } else {
      this.videoElements[userUUID].srcObject = remoteStream;
    }
    console.log("after video added ", this.videoElements);
  }

}
