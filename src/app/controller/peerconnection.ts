import { Injector } from '@angular/core';
import { ApiService } from '../service/api.service';
import { ContextService } from "../service/context.service";
import { ErrorService } from "../service/error.service";
import { RtcService } from '../service/rtc.service';
import { Observable, Subject } from 'rxjs';

export class PeerConnection {
  private connection: RTCPeerConnection
  apiService: ApiService;
  appContext: ContextService;
  error: ErrorService;
  rtc: RtcService;
  connectObservable: any = null;
  disconnectObservable: any = null;
  retryObservable: any = null;
  trackObservable: any = null;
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
  subscribers = []

  constructor(userUUID, private inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.error = inject.get(ErrorService);
    this.connection = new RTCPeerConnection(this.appContext.servers);
    this.createObservers();

    this.userUUID = userUUID;
  }

  createObservers() {
    this.trackObservable = new Subject();
    this.connectObservable = new Subject();
    this.disconnectObservable = new Subject();
    this.retryObservable = new Subject();
  }

  async connect(makeSuperior) {
    console.log("++++ connect peer conecct", makeSuperior, this.connection, this.userUUID)
    // this.connection.onnegotiationneeded = async (event) => {
    //   this.offer = await this.connection.createOffer();
    //   console.log("++ Offer created")
    //   if (this.connection.signalingState != "stable") return;
    //   await this.connection.setLocalDescription(this.offer);
    //   console.log("++ local desc set")
    //   this.rtc.sendMeetingSDP(this.userUUID, this.offer);
    //   // this.offerObserver.next(this.offer)
    // }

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
          this.disconnectObservable.next({ type: 'p2pClosed' });
          this.retryObservable.next("retry");
          break;
      }
    }

    this.connection.onicecandidate = (event: any) => {
      if (event.candidate) {
        // console.log("+++++++++ GEN ICE", event.candidate)
        // this.rtc.sendMeetingICE(this.peerID, event, this.userUUID);
        //this.iceObservable.next(event)
        this.rtc.sendMeetingICE(this.userUUID, event.candidate, null, null);
      }
    }

    this.connection.ontrack = (event: any) => {
      this.trackObservable.next(event);
    };

    if (makeSuperior) {
      try {
        const offer = await this.connection.createOffer();
        if (this.connection.signalingState != "stable") return;
        await this.connection.setLocalDescription(offer);
        console.log("+++ SENDSDP offer")
        this.rtc.sendMeetingSDP(this.userUUID, offer);
      } catch (e) {
        this.error.showErrorMessage(e.message);
        console.log("++Error ", this.connection, e.message)
      }
    }

    this.subscribers.push(this.rtc.meetingICECandidateListener(this.userUUID).subscribe((data) => {
      var ice_candidate = data.ice_candidate;
      console.log("+++++++++++ CIDE", ice_candidate)
      if (ice_candidate.candidate) {
        this.addIceCandidate(ice_candidate)
      }
    }))

    this.subscribers.push(this.rtc.meetingSDPListener(this.userUUID).subscribe(async (data: any) => {
      var remote_description = data.session_description;
      console.log("+++ got sdp ", this.connection, this.userUUID, data)
      if (remote_description.type == "offer" && this.connection.signalingState != "stable") {
        if (!makeSuperior) return;
        await Promise.all([
          this.connection.setLocalDescription({ type: "rollback" }),
          this.setRemoteDescription(remote_description)
        ]);
      } else {
        this.setRemoteDescription(remote_description);
      }

      if (remote_description.type == "offer") {
        await this.createAnswer(remote_description);
        this.rtc.sendMeetingSDP(this.userUUID, this.answer);
      }
    }))

    this.subscribers.push(this.rtc.leaveMeetingListener(this.userUUID).subscribe(async (data: any) => {
      this.disconnectObservable.next(data);
    }))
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
        try {
          await this.connection.setLocalDescription(this.answer);
        } catch (e) {
          this.error.showErrorMessage(e.message);
          console.log("++Error ", this.connection, e.message)
        }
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
          console.log("+++ added tracks ", this.connection, this.userUUID)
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
    try {
      if (this.connection.signalingState != "stable")
        console.log("+++ remote desc set", this.connection, this.userUUID)
      await this.connection.setRemoteDescription(desc);
    } catch (e) {
      this.error.showErrorMessage(e.message);
      console.log("++Error ", this.connection, e.message)
    }
  }

  async addIceCandidate(ice_candidate) {
    if (ice_candidate.candidate) {

      try {
        await this.connection.addIceCandidate(new RTCIceCandidate(ice_candidate))
      } catch (e) {
        this.error.showErrorMessage(e.message);
        console.log("++Error ", e.message)
      }
    }
  }

  createNewConnection() {
    this.connection = new RTCPeerConnection(this.appContext.servers);
    this.createObservers()
    console.log("++++ connect peer createNewConnection", this.connection)
  }

  reset() {
    if (this.connection) {
      this.connection.ontrack = null;
      this.connection.oniceconnectionstatechange = null;
      this.connection.onsignalingstatechange = null;
      this.connection.onicegatheringstatechange = null;
      this.connection.onnegotiationneeded = null;
      this.connection.onconnectionstatechange = null;
      this.connection.onicecandidate = null;
      this.connection.close();
      this.connection = null

      if (this.videoSender) {
        //  video.srcObject.getTracks().forEach(t => t.stop());
        // this.videoSender.stop();
      }
      if (this.audioSender) {
        //  video.srcObject.getTracks().forEach(t => t.stop());
        // this.audioSender.stop();
      }

      this.trackObservable.unsubscribe();
      this.connectObservable.unsubscribe();
      this.disconnectObservable.unsubscribe();
      this.retryObservable.unsubscribe();

      this.subscribers.map(sub => sub.unsubscribe())
    }
  }
}
