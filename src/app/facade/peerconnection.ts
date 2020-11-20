import { Injector } from '@angular/core';
import { ApiService } from '../service/api.service';
import { ContextService } from "../service/context.service";
import { RtcService } from '../service/rtc.service';
import { Observable, Subject } from 'rxjs';
import { off } from 'process';

export class PeerConnection {
  private connection: RTCPeerConnection
  apiService: ApiService;
  appContext: ContextService;
  rtc: RtcService;
  connectObservable: any;
  disconnectObservable: any;
  retryObservable: any;
  trackObservable: any;
  iceObservable: any;
  offerObserver: any;
  data = {};
  retryInterval;
  userUUID;
  offer: any; // should create offer
  answer: any; // should create offer
  peerID: any; //
  audioSender: any; //
  videoSender: any; //

  constructor(userUUID, private inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.connection = new RTCPeerConnection(this.appContext.servers);
    this.connect()
    this.userUUID = userUUID;

    this.createObservers();
  }

  createObservers() {
    this.trackObservable = new Subject();
    this.connectObservable = new Subject();
    this.disconnectObservable = new Subject();
    this.retryObservable = new Subject();
    this.iceObservable = new Subject();
    this.offerObserver = new Subject();
  }

  async connect() {

    this.connection.onnegotiationneeded = async (event) => {
      this.offer = await this.connection.createOffer();
      console.log("++ Offer created")
      if (this.connection.signalingState != "stable") return;
      await this.connection.setLocalDescription(this.offer);
      console.log("++ local desc set")
      // this.rtc.sendMeetingSDP(this.peerID, this.connection.localDescription);
      this.offerObserver.next(this.offer)
    }

    this.connection.onsignalingstatechange = (event) => {
      // console.log("$$$$$$$$$ onsignalingstatechange", this.connection.iceConnectionState)
    }

    this.connection.onicegatheringstatechange = (event) => {
      // console.log("$$$$$$$$$ onicegatheringstatechange", event)
    }

    this.connection.oniceconnectionstatechange = (event) => {
      // console.log("$$$$$$$$$ oniceconnectionstatechange", this.connection.iceConnectionState)
    }
    this.connection.onicecandidateerror = (event) => {
      // console.log("$$$$$$$/$$ onicecandidateerror", event)
    }

    this.connection.onconnectionstatechange = (event) => {
      switch (this.connection.connectionState) {
        case "connected":
          this.connectObservable.next("connected");
          break;
        case "disconnected":
        case "failed":
        case "closed":
          this.disconnectObservable.next("disconnected");
          this.retryObservable.next("retry");
          break;
      }
    }

    this.connection.onicecandidate = (event: any) => {
        if (event.candidate) {
        // this.rtc.sendMeetingICE(this.peerID, event, this.userUUID);
        this.iceObservable.next(event)
      }
    }

    this.connection.ontrack = (event: any) => {
      this.trackObservable.next(event);
    };

    // if (this.offer) {
    //   const offer = await this.connection.createOffer();
    //   if (this.connection.signalingState != "stable") return;
    //   await this.connection.setLocalDescription(offer);
    //   this.rtc.sendMeetingSDP(this.peerID, offer);
    // }
  }

  async createOffer() {
    return new Promise(async (resolve, reject) => {
      this.offer = await this.connection.createOffer();
      await this.connection.setLocalDescription(this.offer);
      if (this.offer) {
        console.log("+++ offer created", this.offer)
        resolve(this.offer)
      } else {
        reject(null)
      }
    })
    // 
  }

  async createAnswer(description) { // remote desc
    var desc = new RTCSessionDescription(description);
    await this.connection.setRemoteDescription(desc);
    if (description.type == "offer") {
      return new Promise(async (resolve, reject) => {
        this.answer = await this.connection.createAnswer();
        await this.connection.setLocalDescription(this.answer);
        if (this.answer) {
          console.log("+++ answer created", this.answer)
          resolve(this.answer)
        } else {
          reject(null)
        }
      })

      // this.rtc.sendMeetingSDP(this.connection_id, answer, data.type);
    }
  }

  addTracks(stream) {
    if (stream) {
      stream
        .getTracks()
        .forEach((track) => {
          let sender = this.connection.addTrack(track, stream)
          if (track.kind == 'audio') {
            this.audioSender = sender;
          } else if (track.kind == 'video') {
            this.videoSender = sender;
          }
        }
        );
    }
  }

  async setRemoteDescription(description) {
    var desc = new RTCSessionDescription(description);
    await this.connection.setRemoteDescription(desc);
  }

  async addIceCandidate(ice_candidate) {
    if (ice_candidate.candidate) {
      await this.connection.addIceCandidate(new RTCIceCandidate(ice_candidate.candidate))
    }
  }
}
