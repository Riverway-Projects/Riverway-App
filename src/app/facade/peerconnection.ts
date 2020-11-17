import {Injector} from '@angular/core';
import {ApiService} from '../service/api.service';
import { ContextService } from "../service/context.service";
import {RtcService} from '../service/rtc.service';
import {Observable,Subject} from 'rxjs';
export class PeerConnection {
  apiService: ApiService;
  appContext:ContextService;
  rtc:RtcService;

  connectObservable:any;
  disconnectObservable:any;
  retryObservable:any;
  trackObservable:any;
ata = {};
retryInterval;
toUserUUID;
offer:boolean; // should create offer
peerid:any; //


constructor(private inject:Injector) {
  this.apiService = inject.get(ApiService);
  this.appContext = inject.get(ContextService);
  this.rtc = inject.get(RtcService);

}
createObservers(userUUID) {

  this.trackObservable = new Subject();
  this.connectObservable = new Subject();
  this.disconnectObservable = new Subject();
  this.retryObservable = new Subject();

}

   async connect(toUserUUID,stream,offer,peerid) {
     this.peerid = peerid;
     this.toUserUUID = toUserUUID;
     this.createObservers(toUserUUID);
     let peer = this.createMeetingPeer(toUserUUID,stream);
     peer.onnegotiationneeded = async (event) => {
       if (peer.connectionState !== 'new') {
         const offer = await peer.createOffer();
         await peer.setLocalDescription(offer);
         this.rtc.sendMeetingSDP(this.peerid, offer);
       }
     }

     peer.onsignalingstatechange = function (event) {
        console.log("$$$$$$$$$ onsignalingstatechange", peer.iceConnectionState)
     }
     peer.onicegatheringstatechange = function (event) {
        console.log("$$$$$$$$$ onicegatheringstatechange", event)
     }
     peer.oniceconnectionstatechange = function (event) {
        console.log("$$$$$$$$$ oniceconnectionstatechange", peer.iceConnectionState)
     }
     peer.onicecandidateerror = function (event) {
        console.log("$$$$$$$/$$ onicecandidateerror", event)
     }

     peer.onconnectionstatechange = (event) => {

       switch (peer.connectionState) {
         case "connected":
           this.connectObservable.next("connected");
           if (this.retryInterval) {
             clearTimeout(this.retryInterval);
             delete this.retryInterval;
           }
           break;
         case "disconnected":
         case "failed":
         case "closed":
         this.retryObservable.next("retry");
           if (this.retryInterval) {
             clearTimeout(this.retryInterval);
             delete this.retryInterval;
           }
        this.retryInterval = setTimeout(() => {
             // dummy peer
             if (peer.connectionState !== 'connected') {
               this.disconnectObservable.next("disconnected");
             } else {
               this.connectObservable.next("connected");
             }
          }, 60000);
           break;
       }
     }

     peer.onicecandidate = function (event) {
       if (event.candidate) {
         this.rtc.sendMeetingICE(this.peerid, event, this.toUserUUID);
       }
     }.bind(this);

     peer.ontrack = (event: any) => {
       console.log("$$$$$ ontrack", event);
       this.trackObservable.next(event);
       //this.handleOntrack(event, meetingData, this.appContext.participants[meetingData.to]);

     };

     if (this.offer) {
       const offer = await peer.createOffer();
       if (peer.signalingState != "stable") return;
       await peer.setLocalDescription(offer);
       this.rtc.sendMeetingSDP(this.peerid, offer);
     }
 }





 addIceCandidate(ice_candidate) {
   // var ice_candidate = data.ice_candidate;
   //
   // if (ice_candidate.candidate) {
   //   peer
   //     .addIceCandidate(new RTCIceCandidate(ice_candidate))
   //     .then((e) => { })
   //     .catch((e) => { });
   // }
 }

  createMeetingPeer(userUUID, stream) {
    let peer:any = new RTCPeerConnection(this.appContext.servers);
    peer.userUUID = userUUID;

    if (stream) {
      stream
        .getTracks()
        .forEach((track) => {
          let sender = peer.addTrack(track, stream)
          if (track.kind == 'audio') {
            peer.audioSender = sender;
          } else if (track.kind == 'video') {
            peer.videoSender = sender;
          }
        }
      );
      console.log("returning peer..",peer);
      return peer;
    }
  }

}
