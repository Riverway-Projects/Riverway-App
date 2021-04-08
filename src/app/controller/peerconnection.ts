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
      this.connection = new RTCPeerConnection(this.appContext.servers);
      this.createObservers();

      resolve('done')
    })
  }

  async handleICE(data) {
    var ice_candidate = data.ice_candidate;
    this.logger.info("Facade", "Got ICE Candiate", { ...this.getConnectionStates(), ice_candidate }, this.appContext.currentMeeting.meetingUUID);

    if (ice_candidate.candidate) {
      if (this.connection && this.connection.remoteDescription && this.connection.remoteDescription.type) {
        this.addIceCandidate(ice_candidate)
      } else {
        this.pendingICECandidates.push(ice_candidate)
      }
    }
  }

  async handleSDP(data) {
    try {
      this.logger.info("Facade", "Got SDP", { ...this.getConnectionStates(), session_description: data.session_description }, this.appContext.currentMeeting.meetingUUID);
      var remote_description = data.session_description;
      console.log("+++ got sdp ", this.connection, this.userUUID, data)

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
        this.answer = await this.connection.createAnswer();
        await this.connection.setLocalDescription(this.answer);
        this.logger.info("Facade", "Create answer", { ...this.getConnectionStates(), offer: this.offer, answer: this.answer }, this.appContext.currentMeeting.meetingUUID);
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
      this.logger.info("Facade", "Create offer", { ...this.getConnectionStates(), offer: offer }, this.appContext.currentMeeting.meetingUUID);
      this.makingOffer = false
    }

    this.connection.onsignalingstatechange = (event) => {
      // console.log("$$$$$$$$$ onsignalingstatechange", this.connection.iceConnectionState)
      this.logger.info("Facade", "signallingState", { ...this.getConnectionStates() }, this.appContext.currentMeeting.meetingUUID);
    }

    this.connection.onicegatheringstatechange = (event) => {
      // console.log("$$$$$$$$$ onicegatheringstatechange", event)
      this.logger.info("Facade", "ICEGatheringState", { ...this.getConnectionStates() }, this.appContext.currentMeeting.meetingUUID);
    }

    this.connection.oniceconnectionstatechange = (event) => {
      if (document.querySelector(`#user-${this.userUUID.replace(":", "")} .icestate`))
        document.querySelector(`#user-${this.userUUID.replace(":", "")} .icestate`).innerHTML = "ICE State: " + this.connection.iceConnectionState

      this.logger.info("Facade", "ICEConnectionState", { ...this.getConnectionStates() }, this.appContext.currentMeeting.meetingUUID);

      if (this.connection.iceConnectionState == 'failed')
        this.connection.restartIce()
    }
    this.connection.onicecandidateerror = (event) => {
      console.log("$$$$$$$/$$ onicecandidateerror", event)
      this.logger.info("Facade", "ICECandidateError", { ...this.getConnectionStates(), error: event, errorMsg: event.message, errorCode: event.errorCode, errorText: event.errorText }, this.appContext.currentMeeting.meetingUUID);
    }

    this.connection.onconnectionstatechange = (event) => {
      if (document.querySelector(`#user-${this.userUUID.replace(":", "")} .connectionstate`))
        document.querySelector(`#user-${this.userUUID.replace(":", "")} .connectionstate`).innerHTML = "Conn State: " + this.connection.connectionState
      this.logger.info("Facade", "ConnectionState", { ...this.getConnectionStates() }, this.appContext.currentMeeting.meetingUUID);

      switch (this.connection.connectionState) {
        case "connected":
          this.connectObservable.next("connected");
          break;
        case "failed":
          this.connection.restartIce()
          break;
        case "closed":
          this.retryObservable.next("retry");
          break;
      }
    }

    this.connection.onicecandidate = (event: any) => {
      if (event.candidate) {
        this.rtc.sendMeetingICE(this.userUUID, event.candidate, null, null);
      }
    }

    this.connection.ontrack = (event: any) => {
      this.logger.info("Facade", "onTrack Peerconnection.ts", { ...this.getConnectionStates(), kind: event.track.kind }, this.appContext.currentMeeting.meetingUUID);
      this.trackObservable.next(event);
      console.log("+= GOT TRACK", this.userUUID)
    };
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

  getConnectionStates(type = 'webRTCCoreEvent') {
    return {
      userUUID: this.userUUID,
      type: type,
      state: this.connection.connectionState,
      connectionState: this.connection.connectionState,
      iceGatheringState: this.connection.iceGatheringState,
      signalingState: this.connection.signalingState,
      iceConnectionState: this.connection.iceConnectionState,
      superior: this.makeSuperior
    }
  }
}
