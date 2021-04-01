import { Injector } from '@angular/core';
import { ApiService } from '../service/api.service';
import { LoggerService } from '../service/logger/logger.service';
import { ContextService } from "../service/context.service";
import { ErrorService } from "../service/error.service";
import { RtcService } from '../service/rtc.service';
import { Observable, Subject } from 'rxjs';

export class PeerConnection {
  private connection: any
  apiService: ApiService;
  appContext: ContextService;
  error: ErrorService;
  rtc: RtcService;
  logger: LoggerService;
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
  makingOffer = false
  ignoreOffer = false;
  makeSuperior = null;
  pendingICECandidates = [];

  constructor(userUUID, private inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.logger = inject.get(LoggerService);
    this.error = inject.get(ErrorService);
    this.logger = inject.get(LoggerService);
    this.userUUID = userUUID;
  }

  createConnection(makeSuperior) {
    return new Promise((resolve, reject) => {
      this.makeSuperior = makeSuperior
      console.log("++++ start createConnection peer conecct", this.makeSuperior, this.connection, this.userUUID)
      this.appContext.addLogsToUI(`Create connection ${this.makeSuperior} ${this.userUUID}`)

      this.connection = new RTCPeerConnection(this.appContext.servers);
      this.createObservers();

      resolve('done')
    })
  }

  async handleICE(data) {
    var ice_candidate = data.ice_candidate;
    this.logger.info("Facade", "Got ICE Candiate", { userUUID: this.userUUID, type: 'webRTCCoreEvent', connectionState: this.connection.connectionState, iceGatheringState: this.connection.iceGatheringState, signalingState: this.connection.signalingState, iceConnectionState: this.connection.iceConnectionState, ice_candidate }, this.appContext.currentMeeting.meetingUUID);

    if (ice_candidate.candidate) {
      if (this.connection && this.connection.remoteDescription && this.connection.remoteDescription.type) {
        this.appContext.addLogsToUI(`Remote Desc Avaialble ${this.userUUID}`)
        this.addIceCandidate(ice_candidate)
      } else {
        this.appContext.addLogsToUI(`Processing Pending ICE ${this.userUUID}`)
        this.pendingICECandidates.push(ice_candidate)
      }
    }
  }

  async handleSDP(data) {
    try {
      this.logger.info("Facade", "Got SDP", { userUUID: this.userUUID, type: 'webRTCCoreEvent', connectionState: this.connection.connectionState, iceGatheringState: this.connection.iceGatheringState, signalingState: this.connection.signalingState, iceConnectionState: this.connection.iceConnectionState, session_description: data.session_description }, this.appContext.currentMeeting.meetingUUID);
      var remote_description = data.session_description;
      console.log("+++ got sdp ", this.connection, this.userUUID, data)
      this.appContext.addLogsToUI(`SDP: ${remote_description.type} ${this.userUUID}`)

      // if (remote_description.type == "offer" && this.connection.signalingState != "stable") {
      //   if (!makeSuperior) return;
      //   await Promise.all([
      //     this.connection.setLocalDescription({ type: "rollback" }),
      //     this.setRemoteDescription(remote_description)
      //   ]);
      // } else {
      //   this.setRemoteDescription(remote_description);
      // }

      // if (remote_description.type == "offer") {
      //   await this.createAnswer(remote_descripti on);
      //   this.rtc.sendMeetingSDP(this.userUUID, this.answer);
      // }

      const offerCollision = remote_description.type == "offer" && (this.makingOffer || this.connection.signalingState != "stable");
      this.ignoreOffer = !this.makeSuperior && offerCollision;

      console.log("++++ connect peer conecct offerCollision", offerCollision, this.makeSuperior)

      console.log("+++ IGNORE", this.ignoreOffer, offerCollision)
      if (this.ignoreOffer) {
        return;
      }
      if (offerCollision) {
        await Promise.all([
          this.connection.setLocalDescription({ type: "rollback" }),
          this.connection.setRemoteDescription(remote_description)
        ]);

        this.appContext.addLogsToUI(`Rollback Peer: ${this.userUUID}`)

        this.pendingICECandidates.forEach(candidate => {
          this.addIceCandidate(candidate)
        })
        this.pendingICECandidates = []
      } else {
        await this.connection.setRemoteDescription(remote_description);

        this.pendingICECandidates.forEach(candidate => {
          console.log("+++ PROCESSING PENDING ICE")
          this.addIceCandidate(candidate)
        })
        this.pendingICECandidates = []
      }
      if (remote_description.type == "offer") {
        this.appContext.addLogsToUI(`Creating Answer: ${this.userUUID}`)
        let answer = await this.connection.createAnswer();
        await this.connection.setLocalDescription(answer);
        this.logger.info("Facade", "Create answer", { userUUID: this.userUUID, type: 'webRTCCoreEvent', connectionState: this.connection.connectionState, iceGatheringState: this.connection.iceGatheringState, signalingState: this.connection.signalingState, iceConnectionState: this.connection.iceConnectionState, offer: this.offer, answer: answer }, this.appContext.currentMeeting.meetingUUID);
        this.rtc.sendMeetingSDP(this.userUUID, this.connection.localDescription);
      }

    } catch (e) {
      console.error("Angular exception handler inside handleSDP() in peerconnection.ts Facade", e);
    }
  }

  handleLeave(data) {
    this.disconnectObservable.next(data);
  }

  createObservers() {
    this.trackObservable = new Subject();
    this.connectObservable = new Subject();
    this.disconnectObservable = new Subject();
    this.retryObservable = new Subject();
  }

  async startConnection() {

    if (!this.connection)
      return;

    console.log("++++ start startConnection peer conecct", this.makeSuperior, this.connection, this.userUUID)

    this.addTracks(this.appContext.localStream)

    if (!this.makingOffer && this.makeSuperior) {
      this.makingOffer = true;
      const offer = await this.connection.createOffer();
      if (this.connection.signalingState != "stable") return;
      await this.connection.setLocalDescription(offer);
      this.rtc.sendMeetingSDP(this.userUUID, this.connection.localDescription);
      this.logger.info("Facade", "Create offer", { userUUID: this.userUUID, type: 'webRTCCoreEvent', connectionState: this.connection.connectionState, iceGatheringState: this.connection.iceGatheringState, signalingState: this.connection.signalingState, iceConnectionState: this.connection.iceConnectionState, offer: offer }, this.appContext.currentMeeting.meetingUUID);
      this.makingOffer = false
    }

    // this.connection.onnegotiationneeded = async (event) => {
    //   console.log("++ onnegotiationneeded")
    //   if (!this.makingOffer && this.connection.connectionState == "connected") {
    //     const offer = await this.connection.createOffer();
    //     await this.connection.setLocalDescription(offer);
    //     console.log("++ creating offer")
    //     this.rtc.sendMeetingSDP(this.userUUID, this.connection.localDescription);
    //   }
    // }

    this.connection.onsignalingstatechange = (event) => {
      // console.log("$$$$$$$$$ onsignalingstatechange", this.connection.iceConnectionState)
      this.logger.info("Facade", "signallingState", { userUUID: this.userUUID, type: 'webRTCCoreEvent', state: this.connection.signalingState, connectionState: this.connection.connectionState, iceGatheringState: this.connection.iceGatheringState, signalingState: this.connection.signalingState, iceConnectionState: this.connection.iceConnectionState }, this.appContext.currentMeeting.meetingUUID);
    }

    this.connection.onicegatheringstatechange = (event) => {
      // console.log("$$$$$$$$$ onicegatheringstatechange", event)
      this.logger.info("Facade", "ICEGatheringState", { userUUID: this.userUUID, type: 'webRTCCoreEvent', state: this.connection.iceGatheringState, connectionState: this.connection.connectionState, iceGatheringState: this.connection.iceGatheringState, signalingState: this.connection.signalingState, iceConnectionState: this.connection.iceConnectionState }, this.appContext.currentMeeting.meetingUUID);
    }

    this.connection.oniceconnectionstatechange = (event) => {
      if (document.querySelector(`#user-${this.userUUID.replace(":", "")} .icestate`))
        document.querySelector(`#user-${this.userUUID.replace(":", "")} .icestate`).innerHTML = "ICE State: " + this.connection.iceConnectionState

      this.appContext.addLogsToUI(`ICE State: ${this.userUUID} ${this.connection.iceConnectionState}`, true)

      this.logger.info("Facade", "ICEConnectionState", { userUUID: this.userUUID, type: 'webRTCCoreEvent', state: this.connection.iceConnectionState, connectionState: this.connection.connectionState, iceGatheringState: this.connection.iceGatheringState, signalingState: this.connection.signalingState, iceConnectionState: this.connection.iceConnectionState }, this.appContext.currentMeeting.meetingUUID);

      if (this.connection.iceConnectionState == 'failed')
        this.connection.restartIce()
      // console.log("$$$$$$$$$ oniceconnectionstatechange", this.connection.iceConnectionState)
    }
    this.connection.onicecandidateerror = (event) => {
      console.log("$$$$$$$/$$ onicecandidateerror", event)
      this.logger.info("Facade", "ICECandidateError", { userUUID: this.userUUID, type: 'webRTCCoreEvent', error: event, connectionState: this.connection.connectionState, iceGatheringState: this.connection.iceGatheringState, signalingState: this.connection.signalingState, iceConnectionState: this.connection.iceConnectionState }, this.appContext.currentMeeting.meetingUUID);
    }

    this.connection.onconnectionstatechange = (event) => {
      if (document.querySelector(`#user-${this.userUUID.replace(":", "")} .connectionstate`))
        document.querySelector(`#user-${this.userUUID.replace(":", "")} .connectionstate`).innerHTML = "Conn State: " + this.connection.connectionState
      this.appContext.addLogsToUI(`Connection State: ${this.userUUID} ${this.connection.connectionState}`, true)
      this.logger.info("Facade", "ConnectionState", { userUUID: this.userUUID, type: 'webRTCCoreEvent', state: this.connection.connectionState, connectionState: this.connection.connectionState, iceGatheringState: this.connection.iceGatheringState, signalingState: this.connection.signalingState, iceConnectionState: this.connection.iceConnectionState }, this.appContext.currentMeeting.meetingUUID);

      switch (this.connection.connectionState) {
        case "connected":
          this.connectObservable.next("connected");
          break;
        case "failed":
          this.connection.restartIce()
          break;
        case "closed":
          // this.disconnectObservable.next({ type: 'p2pClosed' });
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
      this.logger.info("Facade", "onTrack Peerconnection.ts", { userUUID: this.userUUID, type: 'webRTCCoreEvent', kind: event.track.kind, connectionState: this.connection.connectionState, iceGatheringState: this.connection.iceGatheringState, signalingState: this.connection.signalingState, iceConnectionState: this.connection.iceConnectionState }, this.appContext.currentMeeting.meetingUUID);
      this.trackObservable.next(event);
      console.log("+= GOT TRACK", this.userUUID)
      this.appContext.addLogsToUI(`On track (peerconnection.ts): ${this.userUUID}`)
    };
  }

  async createOffer() {
    return new Promise(async (resolve, reject) => {
      this.offer = await this.connection.createOffer();
      await this.connection.setLocalDescription(this.offer);
      if (this.offer) {
        this.logger.info("Facade", "Create offer", { userUUID: this.userUUID, type: 'webRTCCoreEvent' }, this.appContext.currentMeeting.meetingUUID);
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
          this.logger.error("Facade", "Angular exception handler inside createAnswer() in peerconnection.ts Facade", e.message);
          console.error("++Error ", this.connection, e.message)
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
    try {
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
    } catch (e) {
      this.logger.error("Facade", "Angular exception handler inside addTracks() in peerconnection.ts Facade", e.message);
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
      this.logger.error("Facade", "Angular exception handler inside setRemoteDescription() in peerconnection.ts Facade", e.message);
      console.error("++Error ", this.connection, e.message)
    }
  }

  async addIceCandidate(ice_candidate) {
    if (ice_candidate.candidate) {
      try {
        await this.connection.addIceCandidate(new RTCIceCandidate(ice_candidate))
      } catch (e) {
        // this.error.showErrorMessage(e.message);
        if (!this.ignoreOffer)
          this.logger.error("Facade", "Angular exception handler inside addIceCandidate() in peerconnection.ts Facade", e.message);
        console.error("++Error ", e)
      }
    }
  }

  createNewConnection() {
    this.connection = new RTCPeerConnection(this.appContext.servers);
    this.createObservers()
    console.log("++++ connect peer createNewConnection", this.connection)
  }

  getAudioSender() {
    let sender = this.connection.getSenders().filter(sender => sender.track && sender.track.kind == 'audio')[0]
    if (sender) {
      return sender;
    }
  }

  getVideoSender() {
    let sender = this.connection.getSenders().filter(sender => sender.track && sender.track.kind == 'video')[0]
    if (sender) {
      return sender;
    }
  }

  reset() {
    try {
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

        // if (this.videoSender) {
        //   //  video.srcObject.getTracks().forEach(t => t.stop());
        //   // this.videoSender.stop();
        // }
        // if (this.audioSender) {
        // this.audioSender.stop();
        // }/

        this.trackObservable.unsubscribe();
        this.connectObservable.unsubscribe();
        this.disconnectObservable.unsubscribe();
        this.retryObservable.unsubscribe();

        this.subscribers.map(sub => sub.unsubscribe())
      }
    } catch (e) {
      this.logger.error("Facade", "Angular exception handler inside reset() in peerconnection.ts Facade", e.message);
    }
  }
}
