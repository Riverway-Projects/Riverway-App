import { Injector } from '@angular/core';
import { ApiService } from '../service/api.service';
import { LoggerService } from '../service/logger/logger.service';
import { ContextService } from "../service/context.service";
import { ErrorService } from "../service/error.service";
import { RtcService } from '../service/rtc.service';
import { Observable, Subject } from 'rxjs';

export class ScreenSharePeerConnection {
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
  screenshareObservable: any = null;
  iceObservable: any;
  offerObserver: any;
  data = {};
  retryInterval;
  userUUID;
  userName = ''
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
  isICERestart = false;
  isScreenShareNego = false;
  iceCandidates = [];

  constructor(userUUID, isSuperior, private inject?: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.logger = inject.get(LoggerService);
    this.error = inject.get(ErrorService);
    this.logger = inject.get(LoggerService);
    this.userUUID = userUUID;
    console.log(`[screenSharePeer][${this.userUUID}] Created new screenshare.js object for ${this.userUUID}`);
    this.makeSuperior = isSuperior
    this.connection = new RTCPeerConnection(this.appContext.servers);
    this.createObservers();
    this.prepareConnection();

    this.subscribers.push(this.rtc.screenshareICECandidateListener(this.userUUID).subscribe((data) => {
      console.log(`[screenSharePeer][WEBRTC] Screen ICE Handler`, data, this.userUUID);
      this.handleICE(data);
    }))

    this.subscribers.push(this.rtc.screenshareSDPListener(this.userUUID).subscribe(async (data: any) => {
      console.log(`[screenSharePeer][WEBRTC] Screen SDP Handler`, data, this.userUUID);
      this.handleSDP(data);
    }))

    console.log("[screenSharePeer] +++++ screenshare peers", this)
  }

  async handleICE(data) {
    var ice_candidate = data.ice_candidate;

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

      var remote_description = data.session_description;
      this.logger.info("Facade", `Got ${remote_description.type == 'offer' ? 'Offer' : 'Answer'} from ${data.userUUID}`, { ...this.getConnectionStates(), session_description: data.session_description }, this.appContext.currentMeeting?.meetingUUID);

      console.log(`[screenSharePeer][${this.userUUID}] Got ${remote_description.type == 'offer' ? 'Offer' : 'Answer'} from ${this.userName}`);

      const offerCollision = remote_description.type == "offer" && (this.makingOffer || this.connection.signalingState != "stable");
      this.ignoreOffer = !this.makeSuperior && offerCollision;

      if (this.ignoreOffer) {
        return;
      }

      if (offerCollision) {
        console.log(`[screenSharePeer][${this.userUUID}] Offer collision - ${this.userUUID} - ${data.userUUID}`);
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
          console.log(`[screenSharePeer][${this.userUUID}] PROCESSING PENDING ICE`, candidate)
          this.addIceCandidate(candidate)
        })
        this.pendingICECandidates = []
      }
      if (remote_description.type == "offer") {
        this.answer = await this.connection.createAnswer();
        if (this.connection.signalingState != "stable") {
          await this.connection.setLocalDescription(this.answer);
        }
        this.rtc.sendScreenShareSDP(this.userUUID, this.connection.localDescription);
        console.log(`[screenSharePeer][${this.userUUID}] Created and Sending answer to ${this.userName}`);
        this.logger.info("Facade", `Created and Sending answer to ${this.userName}`, { ...this.getConnectionStates(), offer: this.offer, answer: this.answer }, this.appContext.currentMeeting?.meetingUUID);
      }

    } catch (e) {
      console.log(`[screenSharePeer][${this.userUUID}] SDP error`, e);
      // console.error("Angular exception handler inside handleSDP() in screensharepeer.js Facade", e);
    }
  }

  handleLeave(data) {
    if (this.disconnectObservable && !this.disconnectObservable.closed) {
      this.disconnectObservable.next(data);
    }
    // this.appContext.removeJoiningLog(this.userUUID);
    // this.rtc.sendConnectionStatus({ userUUID: this.userUUID, status: 'notConnected' }, data => { });
    this.logger.info("Facade", `${this.userName} left/ reloaded the window.`, { ...this.getConnectionStates(), ...data }, this.appContext.currentMeeting?.meetingUUID);
    console.log(`[screenSharePeer][${this.userUUID}] handleLeave ${this.userName}`, data);
  }

  createObservers() {
    this.trackObservable = new Subject();
    this.connectObservable = new Subject();
    this.disconnectObservable = new Subject();
    this.retryObservable = new Subject();
    this.screenshareObservable = new Subject();

    console.log(`[screenSharePeer][${this.userUUID}] Observers created for ${this.userName}`);
  }

  async prepareConnection() {
    if (!this.connection) {
      console.log(`[screenSharePeer][${this.userUUID}] Connection not available`);
      this.logger.info("Facade", `Connection not available of ${this.userName}`, { ...this.getConnectionStates() }, this.appContext.currentMeeting?.meetingUUID);
      return;
    }

    console.log(`[screenSharePeer][${this.userUUID}] Attaching all webrtc events of ${this.userName}.`, this.connection);

    this.connection.onnegotiationneeded = (event) => {
      console.log(`[screenSharePeer][${this.userUUID}] Negotiation - ${this.userName} - ${this.connection.iceGatheringState}`, this.connection);
      this.createOffer();
    }

    this.connection.oniceconnectionstatechange = (event) => {
      console.log(`[screenSharePeer][${this.userUUID}] ICE state - ${this.userName} - ${this.connection.iceConnectionState}`);
      this.logger.info("Facade", `ICEConnectionState ${this.userName} is ${this.connection.iceConnectionState}`, { ...this.getConnectionStates() }, this.appContext.currentMeeting?.meetingUUID);

      if (this.connection.iceConnectionState === "disconnected" ||
        this.connection.iceConnectionState === "closed" ||
        this.connection.iceConnectionState === "failed") {
        if (document.querySelector(`#user-${this.userUUID.replace(":", "")} .icestate`))
          document.querySelector(`#user-${this.userUUID.replace(":", "")} .icestate`).innerHTML = "ICE State: Restarting Negotitation"
        this.connection.restartIce()
      }
    }

    this.connection.onicecandidateerror = (event) => {
      console.log(`[screenSharePeer][${this.userUUID}] ICE Error of ${this.userName} - ${event.errorText}(${event.errorCode}) - Host: ${event.hostCandidate} - URL: ${event.url} `, event);
      this.logger.info("Facade", `ICE Error of ${this.userName} - ${event.errorText}(${event.errorCode}) - Host: ${event.hostCandidate} - URL: ${event.url} `, { ...this.getConnectionStates(), errorEvent: event, errorMsg: event.message, errorCode: event.errorCode, errorText: event.errorText }, this.appContext.currentMeeting?.meetingUUID);
    }

    this.connection.onconnectionstatechange = (event) => {
      this.logger.info("Facade", `ConnectionState of ${this.userName} is ${this.connection.connectionState}`, { ...this.getConnectionStates() }, this.appContext.currentMeeting?.meetingUUID);
      console.log(`[screenSharePeer][${this.userUUID}] connection state - ${this.userName} - ${this.connection.connectionState}`);

      switch (this.connection.connectionState) {
        case "connected":
          if (this.connectObservable && !this.connectObservable.closed) {
            this.connectObservable.next("connected");
          }
          // this.rtc.sendConnectionStatus({ userUUID: this.userUUID, status: 'connected' }, data => { });
          // this.appContext.removeJoiningLog(this.userUUID);
          break;
        case "failed":
        // this.rtc.sendConnectionStatus({ userUUID: this.userUUID, status: 'failed' }, data => { });
        case "closed":
          // this.rtc.sendConnectionStatus({ userUUID: this.userUUID, status: 'closed' }, data => { });
          this.connection.restartIce()
          this.retryObservable.next("retry");
          break;
      }
    }

    this.connection.onicecandidate = (event: any) => {
      if (event.candidate) {
        this.iceCandidates.push(event.candidate)
        this.rtc.sendScreenShareICE(this.userUUID, event.candidate);
      }
    }

    this.connection.ontrack = (event: any) => {
      console.log(`[screenSharePeer][${this.userUUID}] ontrack - ${this.userName}`, event);
      this.logger.info("Facade", `onTrack screensharepeer.js - ${this.userName} - ${event.track.kind}`,
        {
          ...this.getConnectionStates(),
          kind: event.track.kind,
          track: {
            contentHint: event.track.contentHint,
            enabled: event.track.enabled,
            id: event.track.id,
            kind: event.track.kind,
            label: event.track.label,
            muted: event.track.muted,
            readyState: event.track.readyState
          },
          settings: event.track.getSettings(),
          // capabilities: event.track.getCapabilities()
        },
        this.appContext.currentMeeting?.meetingUUID);
      if (this.trackObservable && !this.trackObservable.closed) {
        this.trackObservable.next(event);
      }

      event.track.onended = (e) => {
        console.log(`[screenSharePeer][${this.userUUID}] ${e.target.kind} of ${this.userName} ended`, event);
        this.logger.info("Facade", `Track Ended - ${this.userName} - ${e.target.kind}`, {
          ...this.getConnectionStates(),
          kind: e.target.kind,
          track: {
            contentHint: e.target.contentHint,
            enabled: e.target.enabled,
            id: e.target.id,
            kind: e.target.kind,
            label: e.target.label,
            muted: e.target.muted,
            readyState: e.target.readyState
          },
          settings: e.target.getSettings(),
          // capabilities: e.target.getCapabilities()
        }, this.appContext.currentMeeting?.meetingUUID);
      };

      event.track.onmute = (e) => {
        console.log(`[screenSharePeer][${this.userUUID}] ${e.target.kind} of ${this.userName} Stopped flowing`, event);
        this.logger.info("Facade", `Stopped flowing - ${this.userName} - ${e.target.kind}`, {
          ...this.getConnectionStates(),
          kind: e.target.kind,
          track: {
            contentHint: e.target.contentHint,
            enabled: e.target.enabled,
            id: e.target.id,
            kind: e.target.kind,
            label: e.target.label,
            muted: e.target.muted,
            readyState: e.target.readyState
          },
          settings: e.target.getSettings(),
          // capabilities: e.target.getCapabilities()
        }, this.appContext.currentMeeting?.meetingUUID);
        // this.trackObservable.next('stop')
        // this.appContext.showSnackBar('error', `Track Ended - ${this.userUUID} - ${e.target.kind}`, 4000);
      };

      event.track.onunmute = (e) => {
        console.log(`[screenSharePeer][${this.userUUID}] ${e.target.kind} of ${this.userName} Started flowing`, event);
        this.logger.info("Facade", `Started to flow - ${this.userName} - ${e.target.kind}`, {
          ...this.getConnectionStates(),
          kind: e.target.kind,
          track: {
            contentHint: e.target.contentHint,
            enabled: e.target.enabled,
            id: e.target.id,
            kind: e.target.kind,
            label: e.target.label,
            muted: e.target.muted,
            readyState: e.target.readyState
          },
          settings: e.target.getSettings(),
          // capabilities: e.target.getCapabilities()
        }, this.appContext.currentMeeting?.meetingUUID);
        // this.appContext.showSnackBar('error', `Track Ended - ${this.userUUID} - ${e.target.kind}`, 4000);
      };
    };
  }

  async createOffer() {
    try {

      if (!this.makingOffer && this.makeSuperior || this.isScreenShareNego) {
        this.makingOffer = true;
        console.log(`[screenSharePeer][${this.userUUID}] Trying to create offer`);
        const offer = await this.connection.createOffer();
        if (this.connection.signalingState != "stable") {
          console.log(`[screenSharePeer][${this.userUUID}] Signalling state is not stable. Not sending offer to ${this.userName}`);
          return;
        }

        await this.connection.setLocalDescription(offer);
        this.rtc.sendScreenShareSDP(this.userUUID, this.connection.localDescription);
        console.log(`[screenSharePeer][${this.userUUID}] Created offer for ${this.userName}`);
        this.logger.info("Facade", `Created and Sending offer to ${this.userName}`, { ...this.getConnectionStates(), offer: offer }, this.appContext.currentMeeting?.meetingUUID);
        this.makingOffer = false
        this.isScreenShareNego = false;
      } else {
        if (this.makingOffer) {
          console.log(`[screenSharePeer][${this.userUUID}] Already making offer for ${this.userName}`);
        }

        if (!this.makeSuperior) {
          console.log(`[screenSharePeer][${this.userUUID}] Waiting for answer from ${this.userName}`);
        }
      }
    } catch (e) {
      console.log(`[screenSharePeer][${this.userUUID}] Error: `, e);
      this.logger.error("Facade", `Angular exception handler inside startConnection() in screensharepeer.ts - ${this.userName}`, e.message);
    }
  }

  addTracks(stream) {
    try {
      if (stream) {
        stream
          .getVideoTracks()
          .forEach((track) => {
            this.connection.addTrack(track, stream)
            console.log(`[screenSharePeer][${this.userUUID}] Added local track to ${this.userName} - ${track.kind}`, track);
            this.logger.info("Facade", `Added screenshare track to ${this.userName} - ${track.kind}`, { ...this.getConnectionStates() }, this.appContext.currentMeeting?.meetingUUID);
          }
          );
      }
    } catch (e) {
      this.logger.error("Facade", `Angular exception handler inside addTracks() in screensharepeer.ts Facade - ${this.userName}`, e.message);
    }
  }

  async addIceCandidate(ice_candidate) {
    if (ice_candidate.candidate) {
      try {
        var split = ice_candidate.candidate.split(" ")
        // split[2] = 'tcp'
        // ice_candidate.candidate = split.join(" ")
        this.logger.info("Facade", `Got ICE from ${this.userName} - ${split[4]}:${split[5]} - ${split[7]}`, { ...this.getConnectionStates(), ice_candidate }, this.appContext.currentMeeting?.meetingUUID);
        console.log(`[screenSharePeer][${this.userUUID}] Adding ICE - ${this.userName} - ${split[4]}:${split[5]} - ${split[7]}`, split);
        await this.connection.addIceCandidate(new RTCIceCandidate(ice_candidate))
      } catch (e) {
        // this.error.showErrorMessage(e.message);
        if (!this.ignoreOffer)
          this.logger.error("Facade", `Angular exception handler inside addIceCandidate() in screensharepeer.js Facade - ${this.userName}`, e.message);
        console.error("[screenSharePeer]++Error ", e)
      }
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
        // this.connection = null

        this.logger.info("Facade", `Resetting screenshare peer connection of ${this.userName}`, {}, this.appContext.currentMeeting?.meetingUUID);

        this.trackObservable.unsubscribe();
        this.connectObservable.unsubscribe();
        this.disconnectObservable.unsubscribe();
        this.retryObservable.unsubscribe();
        this.screenshareObservable.unsubscribe();
        this.subscribers.map(sub => sub.unsubscribe())
        console.log(`[screenSharePeer][${this.userUUID}] resetting`, this);
      }

      this.makingOffer = false
      this.ignoreOffer = false;
      this.makeSuperior = null;
      this.pendingICECandidates = [];
      this.isICERestart = false;
      this.isScreenShareNego = false;
    } catch (e) {
      this.logger.error("Facade", `Angular exception handler inside reset() in screensharepeer.js Facade - ${this.userName}`, e.message);
    }
  }

  getConnectionStates(type = 'webRTCCoreEvent') {
    if (!this.connection) {
      return {
        userUUID: this.userUUID,
        type: type,
        superior: this.makeSuperior
      }
    }

    return {
      userUUID: this.userUUID,
      type: type,
      connectionState: this.connection.connectionState,
      iceGatheringState: this.connection.iceGatheringState,
      signalingState: this.connection.signalingState,
      iceConnectionState: this.connection.iceConnectionState,
      superior: this.makeSuperior
    }
  }

  getAllSenders() {
    return this.connection.getSenders();
  }

  getVideoSender() {
    let sender = this.getAllSenders().filter(
      (sender) => sender.track && sender.track.kind == "video"
    )[0];
    if (sender) {
      return sender;
    }
  }

  getBandwidth(noOfPeers) {
    let bw = this.appContext.initialScreenBandWidth;

    for (let i = 0; i < noOfPeers; i++) {
      bw = bw - bw * (10 / 100);
    }

    return bw;
  }

  setBandwidth(noOfPeers = 1) {
    
    try {
      let sender = this.getVideoSender();
      if (!sender) return;
      console.log("[screen]", sender)

      const parameters = sender.getParameters();
      if (!parameters.encodings) {
        parameters.encodings = [{}];
      }

      let currentBandwidth = parameters.encodings[0].maxBitrate;
      let newBandwidth;

      console.log('[screen] bandwidth', currentBandwidth, noOfPeers);

      if (noOfPeers == 1) {
        newBandwidth = "unlimited";
      } else if (noOfPeers > 1) {
        newBandwidth = this.getBandwidth(noOfPeers);
      }

      if (
        (newBandwidth == "unlimited" && !parameters.encodings[0].maxBitrate) ||
        currentBandwidth == newBandwidth * 1000
      )
        return;

      if (newBandwidth === "unlimited") {
        delete parameters.encodings[0].maxBitrate;
      } else {
        parameters.encodings[0].maxBitrate = newBandwidth * 1000;
      }

      sender
        .setParameters(parameters)
        .then(() => {
          console.log("[screen] Bandwidth set: ", newBandwidth, sender.getParameters());
        })
        .catch((e) => console.error(e));
    } catch (e) {
      console.error(e);
    }
  }
}
