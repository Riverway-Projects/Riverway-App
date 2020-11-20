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

  constructor(public inject: Injector) {
    this.apiService = inject.get(ApiService); 
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
  }
  
  test() {
    let user1Peer = new PeerConnection("User:12345", this.inject)
    let user2Peer = new PeerConnection("User:11422", this.inject)

    navigator.mediaDevices.getUserMedia({ audio: true, video: true }).then(async (stream: MediaStream) => {
      user1Peer.addTracks(stream)
      this.user1VideoEl.nativeElement.srcObject = stream
      // await user1Peer.createOffer()
      console.log("+++ ", this.user1VideoEl)

      user1Peer.offerObserver.subscribe(async (offer) => {
        await user2Peer.createAnswer(user1Peer.offer);
        user1Peer.setRemoteDescription(user2Peer.answer)
      });

      user1Peer.iceObservable.subscribe(iceCandidate => {
        console.log("++++ ice user1", iceCandidate)
        user2Peer.addIceCandidate(iceCandidate);
      })

      user2Peer.iceObservable.subscribe(iceCandidate => {
        console.log("++++ ice user2", iceCandidate)
        user1Peer.addIceCandidate(iceCandidate);
      })

      user1Peer.trackObservable.subscribe(track => {
        console.log("+++ got track user1", track);
      })

      user2Peer.trackObservable.subscribe(track => {
        console.log("+++ got track user2", track);
        this.user2VideoEl.nativeElement.srcObject = track.streams[0]
      })
    });

    console.log(user1Peer, user2Peer, "++++")
  }

}
