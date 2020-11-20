import { Component, ViewContainerRef, ViewChild } from '@angular/core';
import { Injector } from '@angular/core';
import { ApiService } from '../service/api.service';
import { ContextService } from "../service/context.service";
import { RtcService } from '../service/rtc.service';
import { PeerConnection } from '../facade/peerconnection';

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

  constructor(public inject: Injector) {
    this.apiService = inject.get(ApiService); 
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.pc = new PeerConnection("User:12345", this.inject)
    console.log("++ pc", this.pc);

    this.pc.iceObservable.subscribe(iceCandidate => {
      this.rtc.sendMeetingICE(null, iceCandidate, null, null);
    })

    this.pc.trackObservable.subscribe(track => {
      console.log("+++ got track user1", track);
      this.user2VideoEl.nativeElement.srcObject = track.streams[0]
      this.user2VideoEl.nativeElement.autoplay = true;
      this.user2VideoEl.nativeElement.playsInline = true;
      this.user2VideoEl.nativeElement.muted = true;
    })

  }

  ngOnInit() {
    this.rtc.waitForConnection().subscribe(() => {

      this.rtc.meetingICECandidateListener().subscribe((data) => {
        var ice_candidate = data.ice_candidate;
        if (ice_candidate.candidate) {
          this.pc.addIceCandidate(ice_candidate)
        }
      })
  
      this.rtc.meetingSDPListener().subscribe(async (data) => {
        var remote_description = data.session_description;
        
        if (remote_description.type == "offer") {
          await this.pc.createAnswer(remote_description);
          this.rtc.sendMeetingSDP(null, this.pc.answer);
        } else {
          this.pc.setRemoteDescription(remote_description);
        }
      })
    })
  }
  
  test() {

    navigator.mediaDevices.getUserMedia({ audio: true, video: true }).then(async (stream: MediaStream) => {
      this.pc.addTracks(stream)
      this.user1VideoEl.nativeElement.srcObject = stream
      this.user1VideoEl.muted = true;
    });
  }

}
