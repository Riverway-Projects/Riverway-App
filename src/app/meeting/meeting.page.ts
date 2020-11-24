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
  @ViewChild("user2") user2VideoEl;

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

//    console.log("++ pc", this.pc);

    // this.pc.iceObservable.subscribe(iceCandidate => {
    //   this.rtc.sendMeetingICE(null, iceCandidate, null, null);
    // })

    // this.pc.trackObservable.subscribe(track => {
    //   console.log("+++ got track user1", track);
    //
    // })


  }

  ngOnInit() {
    this.startMeetingNew();
  //  this.rtc.init()

    // this.rtc.waitForConnection().subscribe(() => {
    //   console.log("rtc connected ..");
    //   this.pc = new PeerConnection("User:12345", this.inject)
    //
    // })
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
          this.rtc.addMeetingPeerListener().subscribe((data) => {
            //initiate peer connection to the new user.
            let pc = new PeerConnection(user['userUUID'],this.inject);
            pc.addTracks(stream);
            pc.connect();
            pc.trackObservable().subscribe((track) => {
              console.log("Track Received..");
              this.user2VideoEl.nativeElement.srcObject = track.streams[0]
              this.user2VideoEl.nativeElement.autoplay = true;
              this.user2VideoEl.nativeElement.playsInline = true;
              this.user2VideoEl.nativeElement.muted = true;

            });
          });
        });
      });
    });

  });
  });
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
