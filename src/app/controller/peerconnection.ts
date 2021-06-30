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
  screenshareObservable: any = null;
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
  isICERestart = false;
  isScreenShareNego = false;

  constructor(userUUID, private inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.logger = inject.get(LoggerService);
    this.error = inject.get(ErrorService);
    this.logger = inject.get(LoggerService);
    this.userUUID = userUUID;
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

      console.log(`[WEBRTC] Got ${remote_description.type == 'offer' ? 'Offer' : 'Answer'} from ${data.userUUID}`);

      const offerCollision = remote_description.type == "offer" && (this.makingOffer || this.connection.signalingState != "stable");
      this.ignoreOffer = !this.makeSuperior && offerCollision;

      if (this.ignoreOffer) {
        return;
      }

      if (offerCollision) {
        console.log(`[WEBRTC] Offer collision - ${this.userUUID} - ${data.userUUID}`);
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
        this.answer = await this.connection.createAnswer();
        if (this.connection.signalingState != "stable") {
          await this.connection.setLocalDescription(this.answer);
        }
        this.rtc.sendMeetingSDP(this.userUUID, this.connection.localDescription);
        console.log(`[WEBRTC] Created and Sending answer to ${this.userUUID}`);
        this.logger.info("Facade", `Created and Sending answer to ${this.userUUID}`, { ...this.getConnectionStates(), offer: this.offer, answer: this.answer }, this.appContext.currentMeeting?.meetingUUID);
      }

    } catch (e) {
      console.log(`[WEBRTC] SDP error`, e);
      // console.error("Angular exception handler inside handleSDP() in peerconnection.ts Facade", e);
    }
  }

  handleLeave(data) {
    this.disconnectObservable.next(data);
    this.appContext.removeJoiningLog(this.userUUID);
    this.logger.info("Facade", `${this.userUUID} left/ reloaded the window.`, { ...this.getConnectionStates(), ...data }, this.appContext.currentMeeting?.meetingUUID);
  }

  createObservers() {
    this.trackObservable = new Subject();
    this.connectObservable = new Subject();
    this.disconnectObservable = new Subject();
    this.retryObservable = new Subject();
    this.screenshareObservable = new Subject();

    console.log(`[WEBRTC] Observers created`);
  }

  createConnection(makeSuperior) {
    return new Promise((resolve, reject) => {
      this.makeSuperior = makeSuperior
      console.log(`[WEBRTC] Create Connection, superior: ${makeSuperior}`);
      this.connection = new RTCPeerConnection(this.appContext.servers);
      this.connection.connectionID = Math.floor(Math.random() * (100 - 0 + 1)) + 0;
      this.logger.info("Facade", `Create peer connection of ${this.userUUID}`, { ...this.getConnectionStates(), server: this.appContext.servers }, this.appContext.currentMeeting?.meetingUUID);
      this.createObservers();
      resolve('done')
    })
  }

  async startConnection() {
    if (!this.connection) {
      console.log(`[WEBRTC] Connection not available`);
      this.logger.info("Facade", `Connection not available of ${this.userUUID}`, { ...this.getConnectionStates() }, this.appContext.currentMeeting?.meetingUUID);
      return;
    }

    console.log(`[WEBRTC] startConnection`, this.makeSuperior, this.connection, this.userUUID);

    this.connection.onnegotiationneeded = (event) => {
      // if (this.isICERestart) {
      console.log(`[WEBRTC] Negotiation - ${this.userUUID} - ${this.connection.iceGatheringState}`, this.connection);
      this.createOffer();
      //   this.isICERestart = false;
      // }
    }

    this.connection.onsignalingstatechange = (event) => {
      // console.log("$$$$$$$$$ onsignalingstatechange", this.connection.iceConnectionState)
      this.logger.info("Facade", `signallingState of ${this.userUUID} is ${this.connection.signalingState}`, { ...this.getConnectionStates() }, this.appContext.currentMeeting?.meetingUUID);
    }

    this.connection.onicegatheringstatechange = (event) => {
      // console.log("$$$$$$$$$ onicegatheringstatechange", event)
      console.log(`[WEBRTC] ICE Gather State - ${this.userUUID} - ${this.connection.iceGatheringState}`);
      this.logger.info("Facade", `ICEGatheringState of ${this.userUUID} is ${this.connection.iceGatheringState}`, { ...this.getConnectionStates() }, this.appContext.currentMeeting?.meetingUUID);

      // if (this.connection.iceGatheringState == 'complete') {
      //   if (this.connection.connectionState !== 'connected') {
      //     if (document.querySelector(`#user-${this.userUUID.replace(":", "")} .icestate`))
      //       document.querySelector(`#user-${this.userUUID.replace(":", "")} .icestate`).innerHTML = "ICE State: Restarting Negotitation"
      //     // this.connection.restartIce();
      //   }
      // }
    }

    this.connection.oniceconnectionstatechange = (event) => {
      console.log(`[WEBRTC] ICE state - ${this.userUUID} - ${this.connection.iceConnectionState}`);
      if (document.querySelector(`#user-${this.userUUID.replace(":", "")} .icestate`))
        document.querySelector(`#user-${this.userUUID.replace(":", "")} .icestate`).innerHTML = "ICE State: " + this.connection.iceConnectionState

      this.logger.info("Facade", `ICEConnectionState ${this.userUUID} is ${this.connection.iceConnectionState}`, { ...this.getConnectionStates() }, this.appContext.currentMeeting?.meetingUUID);

      if (this.connection.iceConnectionState === "disconnected" ||
        this.connection.iceConnectionState === "closed" ||
        this.connection.iceConnectionState === "failed") {
        if (document.querySelector(`#user-${this.userUUID.replace(":", "")} .icestate`))
          document.querySelector(`#user-${this.userUUID.replace(":", "")} .icestate`).innerHTML = "ICE State: Restarting Negotitation"
        this.connection.restartIce()
      }
    }

    this.connection.onicecandidateerror = (event) => {
      console.log(`[WEBRTC] ICE Error of ${this.userUUID} - ${event.errorText}(${event.errorCode}) - Host: ${event.hostCandidate} - URL: ${event.url} `, event);

      console.log("$$$$$$$/$$ onicecandidateerror", event)
      this.logger.info("Facade", `ICE Error of ${this.userUUID} - ${event.errorText}(${event.errorCode}) - Host: ${event.hostCandidate} - URL: ${event.url} `, { ...this.getConnectionStates(), errorEvent: event, errorMsg: event.message, errorCode: event.errorCode, errorText: event.errorText }, this.appContext.currentMeeting?.meetingUUID);
    }

    this.connection.onconnectionstatechange = (event) => {
      if (document.querySelector(`#user-${this.userUUID.replace(":", "")} .connectionstate`))
        document.querySelector(`#user-${this.userUUID.replace(":", "")} .connectionstate`).innerHTML = "Conn State: " + this.connection.connectionState
      this.logger.info("Facade", `ConnectionState of ${this.userUUID} is ${this.connection.connectionState}`, { ...this.getConnectionStates() }, this.appContext.currentMeeting?.meetingUUID);

      console.log(`[WEBRTC] connection state - ${this.userUUID} - ${this.connection.connectionState}`);

      switch (this.connection.connectionState) {
        case "connected":
          this.connectObservable.next("connected");
          this.rtc.sendConnectionStatus({ userUUID: this.userUUID, status: 'connected' }, data => {});
          this.appContext.removeJoiningLog(this.userUUID);
          break;
        case "failed":
          this.rtc.sendConnectionStatus({ userUUID: this.userUUID, status: 'failed' }, data => {});
        case "closed":
          this.rtc.sendConnectionStatus({ userUUID: this.userUUID, status: 'closed' }, data => {});
          this.connection.restartIce()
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
      console.log(`[WEBRTC] ontrack - ${this.userUUID}`, event);

      if (event.track.kind == 'video') {
        event.streams[0].onremovetrack = (e) => {
          if (e.track.kind == 'video') {
            // screensharing video removed;
            this.screenshareObservable.next(null);
          }
        }
        this.screenshareObservable.next(event.streams);
        return;
      }

      this.logger.info("Facade", `onTrack Peerconnection.ts - ${this.userUUID} - ${event.track.kind}`,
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
          capabilities: event.track.getCapabilities()
        },
        this.appContext.currentMeeting?.meetingUUID);
      this.trackObservable.next(event);

      // event.streams[0].onactive = (e) => {
      //   this.logger.info("Facade", `Stream active - ${this.userUUID} - ${event.track.kind}`, {}, this.appContext.currentMeeting?.meetingUUID);
      //   console.log(e);
      // };

      // event.streams[0].onaddtrack = (e) => { alert('onaddtrack'); console.log(e); }
      // event.streams[0].oninactive = (e) => { alert('oninactive'); console.log(e); }
      // event.streams[0].onremovetrack = (e) => { alert('onremovetrack'); console.log(e); }

      event.track.onended = (e) => {
        console.log(`[WEBRTC] ${e.target.kind} ended`, event);
        this.logger.info("Facade", `Track Ended - ${this.userUUID} - ${e.target.kind}`, {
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
          capabilities: e.target.getCapabilities()
        }, this.appContext.currentMeeting?.meetingUUID);
        // this.appContext.showSnackBar('error', `Track Ended - ${this.userUUID} - ${e.target.kind}`, 4000);
      };

      event.track.onmute = (e) => {
        console.log(`[WEBRTC] ${e.target.kind} Stopped flowing`, event);
        this.logger.info("Facade", `Stopped flowing - ${this.userUUID} - ${e.target.kind}`, {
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
          capabilities: e.target.getCapabilities()
        }, this.appContext.currentMeeting?.meetingUUID);
        // this.appContext.showSnackBar('error', `Track Ended - ${this.userUUID} - ${e.target.kind}`, 4000);
      };

      event.track.onunmute = (e) => {
        console.log(`[WEBRTC] ${e.target.kind} Started flowing`, event);
        this.logger.info("Facade", `Started to flow - ${this.userUUID} - ${e.target.kind}`, {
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
          capabilities: e.target.getCapabilities()
        }, this.appContext.currentMeeting?.meetingUUID);
        // this.appContext.showSnackBar('error', `Track Ended - ${this.userUUID} - ${e.target.kind}`, 4000);
      };

      console.log("+++ GOT TRACK", event)
    };

    if(this.appContext.localStream) {
      console.log(`[WEBRTC] Local Stream Exists`, this.appContext.localStream, this.appContext.localStream.getTracks());
      this.addTracks(this.appContext.localStream)
    } else {
      console.log(`[WEBRTC] Local Stream Not available`);
    }
    // this.createOffer();
  }

  async createOffer() {
    try {

      console.log(`[WEBRTC] Create Offer Status ==> makingOffer: ${this.makingOffer}, makeSuperior: ${this.makeSuperior}, isScreenShareNego: ${this.isScreenShareNego} => ${this.userUUID}`);

      if (!this.makingOffer && this.makeSuperior || this.isScreenShareNego) {
        this.makingOffer = true;
        console.log(`[WEBRTC] Trying to create offer`);
        const offer = await this.connection.createOffer();
        if (this.connection.signalingState != "stable") {
          console.log(`[WEBRTC] Signalling state is not stable. Not sending offer to ${this.userUUID}`);
          return;
        }

        await this.connection.setLocalDescription(offer);
        this.rtc.sendMeetingSDP(this.userUUID, this.connection.localDescription);
        console.log(`[WEBRTC] Created offer for ${this.userUUID}`);
        this.logger.info("Facade", `Created and Sending offer to ${this.userUUID}`, { ...this.getConnectionStates(), offer: offer }, this.appContext.currentMeeting?.meetingUUID);
        this.makingOffer = false
        this.isScreenShareNego = false;
      } else {
        console.log(`[WEBRTC] Offer Can't be created ==> makingOffer: ${this.makingOffer}, makeSuperior: ${this.makeSuperior}, isScreenShareNego: ${this.isScreenShareNego} => ${this.userUUID}`);
      }
    } catch (e) {
      console.log("Error: ", e);
      this.logger.error("Facade", `Angular exception handler inside startConnection() in peerconnection.ts - ${this.userUUID}`, e.message);
    }
  }

  addTracks(stream) {
    try {
      if (stream) {
        stream
          .getTracks()
          .forEach((track) => {
            let sender = this.connection.addTrack(track, stream)
            this.logger.info("Facade", `Added local track to ${this.userUUID} - ${track.kind}`, { ...this.getConnectionStates() }, this.appContext.currentMeeting?.meetingUUID);
            if (track.kind == 'audio') {
              this.audioSender = sender;
            } else if (track.kind == 'video') {
              this.videoSender = sender;
            }
          }
          );
      }
    } catch (e) {
      this.logger.error("Facade", `Angular exception handler inside addTracks() in peerconnection.ts Facade - ${this.userUUID}`, e.message);
    }
  }

  async addIceCandidate(ice_candidate) {
    if (ice_candidate.candidate) {
      try {
        var split = ice_candidate.candidate.split(" ")
        // split[2] = 'tcp'
        // ice_candidate.candidate = split.join(" ")
        this.logger.info("Facade", `Got ICE from ${this.userUUID} - ${split[4]}:${split[5]} - ${split[7]}`, { ...this.getConnectionStates(), ice_candidate }, this.appContext.currentMeeting?.meetingUUID);
        console.log(`[WEBRTC] Adding ICE - ${this.userUUID} - ${split[4]}:${split[5]} - ${split[7]}`, split);
        await this.connection.addIceCandidate(new RTCIceCandidate(ice_candidate))
      } catch (e) {
        // this.error.showErrorMessage(e.message);
        if (!this.ignoreOffer)
          this.logger.error("Facade", `Angular exception handler inside addIceCandidate() in peerconnection.ts Facade - ${this.userUUID}`, e.message);
        console.error("++Error ", e)
      }
    }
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
        // this.connection = null
        console.log(`[WEBRTC] RESET `, this.connection);

        this.logger.info("Facade", `Resetting peer connection of ${this.userUUID}`, {}, this.appContext.currentMeeting?.meetingUUID);

        this.trackObservable.unsubscribe();
        this.connectObservable.unsubscribe();
        this.disconnectObservable.unsubscribe();
        this.retryObservable.unsubscribe();

        this.subscribers.map(sub => sub.unsubscribe())
      }

      this.makingOffer = false
      this.ignoreOffer = false;
      this.makeSuperior = null;
      this.pendingICECandidates = [];
      this.isICERestart = false;
      this.isScreenShareNego = false;

    } catch (e) {
      this.logger.error("Facade", `Angular exception handler inside reset() in peerconnection.ts Facade - ${this.userUUID}`, e.message);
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
}
