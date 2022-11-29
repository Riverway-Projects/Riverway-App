import { Injector } from "@angular/core";
import { ApiService } from "../service/api.service";
import { LoggerService } from "../service/logger/logger.service";
import { ContextService } from "../service/context.service";
import { ErrorService } from "../service/error.service";
import { RtcService } from "../service/rtc.service";
import { Subject } from "rxjs";
import { Participant } from "./participant";
import { environment } from "src/environments/environment";
const cWindow: any = window;

export class PeerConnection {
  private connection: any;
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
  retrySDPTimeout;
  userUUID;
  userName = "";
  offer: any; // should create offer
  answer: any; // should create offer
  peerID: any; //
  audioSender: any; //
  videoSender: any; //
  subscribers = [];
  makingOffer = false;
  ignoreOffer = false;
  makeSuperior = null;
  pendingICECandidates = [];
  isICERestart = false;
  isScreenShareNego = false;
  participantRef: Participant;
  participant: any = {};
  negotiationTimes = 0;
  generatedICE = []; // all the ICE generated
  iceErrorInterval = null

  constructor(userUUID, private inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.logger = inject.get(LoggerService);
    this.error = inject.get(ErrorService);
    this.logger = inject.get(LoggerService);
    this.userUUID = userUUID;
    console.log(
      `[peerConnection][${this.userUUID}] Created new peerconnection.js object for ${this.userUUID}`
    );
    this.participantRef?.connectionLogs.push(
      `Create new peerconnection object`
    );
  }

  hasRelayCandidates = (listOfCandidates) => {
    return listOfCandidates.find((candidate) => candidate.type === "relay");
  };

  hasNatOrRelayCandidates = (listOfCandidates) => {
    return listOfCandidates.find(
      (candidate) => candidate.type === "srflx" || candidate.type === "relay"
    );
  };

  async handleICE(data) {
    var ice_candidate = data.ice_candidate;

    if (ice_candidate.candidate) {
      if (
        this.connection &&
        this.connection.remoteDescription &&
        this.connection.remoteDescription.type
      ) {
        this.addIceCandidate(ice_candidate);
      } else {
        this.participantRef.connectionLogs.push(`Add pending ICE`);
        this.pendingICECandidates.push(ice_candidate);
      }
    }
  }

  async handleSDP(data) {
    try {
      var remote_description = data.session_description;
      this.logger.info(
        "Facade",
        `Got ${remote_description.type == "offer" ? "Offer" : "Answer"} from ${
          this.userName
        }`,
        {
          ...this.getConnectionStates(),
          session_description: data.session_description,
        },
        this.appContext.currentMeeting?.meetingUUID
      );
      this.participantRef.connectionLogs.push(
        `Got SDP - ${remote_description.type}`
      );

      console.log(
        `[peerConnection][${this.userUUID}] Got ${
          remote_description.type == "offer" ? "Offer" : "Answer"
        } from ${this.userName}`
      );

      const offerCollision =
        remote_description.type == "offer" &&
        (this.makingOffer || this.connection.signalingState != "stable");
      this.ignoreOffer = !this.makeSuperior && offerCollision;

      if (this.ignoreOffer) {
        return;
      }

      if (offerCollision) {
        console.log(
          `[peerConnection][${this.userUUID}] Offer collision - ${this.userUUID} - ${data.userUUID}`
        );
        this.participantRef.connectionLogs.push(`Offer collision`);
        await Promise.all([
          this.connection.setLocalDescription({ type: "rollback" }),
          this.connection.setRemoteDescription(remote_description),
        ]);

        this.pendingICECandidates.forEach((candidate) => {
          this.addIceCandidate(candidate);
        });
        this.pendingICECandidates = [];
      } else {
        await this.connection.setRemoteDescription(remote_description);
        this.participantRef.connectionLogs.push(`Remote desc set`);

        this.pendingICECandidates.forEach((candidate) => {
          console.log(
            `[peerConnection][${this.userUUID}] PROCESSING PENDING ICE`,
            candidate
          );
          this.addIceCandidate(candidate);
        });
        this.pendingICECandidates = [];
      }
      if (remote_description.type == "offer") {
        this.answer = await this.connection.createAnswer();
        this.participantRef.connectionLogs.push("Created answer");
        if (this.connection.signalingState != "stable") {
          await this.connection.setLocalDescription(this.answer);
          this.participantRef.connectionLogs.push(`Local answer desc set`);
        }
        this.sendSDP();
        console.log(
          `[peerConnection][${this.userUUID}] Created and Sending answer to ${this.userName}`
        );
        this.logger.info(
          "Facade",
          `Created and Sending answer to ${this.userName}`,
          {
            ...this.getConnectionStates(),
            offer: this.offer,
            answer: this.answer,
          },
          this.appContext.currentMeeting?.meetingUUID
        );
      }
    } catch (e) {
      console.log(`[peerConnection][${this.userUUID}] SDP error`, e);
      this.participantRef.connectionLogs.push("SDP error");
      // console.error("Angular exception handler inside handleSDP() in peerconnection.ts Facade", e);
    }
  }

  sendSDP(shouldNegotiate = false) {
    if (this.retrySDPTimeout) clearInterval(this.retrySDPTimeout);

    this.rtc.sendMeetingSDP(
      this.userUUID,
      this.connection.localDescription,
      shouldNegotiate,
      (data) => {
        if (data && data === "usernotfound") {
          this.retrySDPTimeout = setTimeout(() => {
            this.sendSDP();
            this.participantRef.connectionLogs.push("Retrying send SDP");
          }, 2000);
        } else {
          this.participantRef.connectionLogs.push(
            "SDP sent - " + this.connection.localDescription.type
          );
        }
      }
    );
  }

  handleLeave(data) {
    if (this.disconnectObservable && !this.disconnectObservable.closed) {
      this.disconnectObservable.next(data);
    }

    this.participantRef.connectionLogs.push("User left");
    this.appContext.removeJoiningLog(this.userUUID);
    this.rtc.sendConnectionStatus(
      { userUUID: this.userUUID, status: "notConnected" },
      (data) => {}
    );
    this.participantRef.meetingFacade.connectedUsers =
      this.participantRef.meetingFacade.connectedUsers.filter(
        (u) => u !== this.userUUID
      );
    this.logger.info(
      "Facade",
      `${this.userName} left/ reloaded the window.`,
      { ...this.getConnectionStates(), ...data },
      this.appContext.currentMeeting?.meetingUUID
    );
    console.log(
      `[peerConnection][${this.userUUID}] handleLeave ${this.userName}`,
      data
    );

    if (this.appContext.audioCtxNodes[this.userUUID]) {
      this.appContext.audioCtxNodes[this.userUUID].disconnect();
    }
  }

  createObservers() {
    this.trackObservable = new Subject();
    this.connectObservable = new Subject();
    this.disconnectObservable = new Subject();
    this.retryObservable = new Subject();
    this.screenshareObservable = new Subject();

    console.log(
      `[peerConnection][${this.userUUID}] Observers created for ${this.userName}`
    );
    this.participantRef.connectionLogs.push("creating observers");
  }

  createConnection(makeSuperior, participantRef) {
    this.participantRef = participantRef;
    this.participant = participantRef.participant;
    this.userName = this.participant.userName || this.userUUID;

    return new Promise((resolve, reject) => {
      this.makeSuperior = makeSuperior;
      this.connection = new RTCPeerConnection(this.appContext.servers);
      this.connection.connectionID =
        Math.floor(Math.random() * (100 - 0 + 1)) + 0;
      console.log(
        `[peerConnection][${this.userUUID}] Created new RTCPeerConnection for ${this.userName}, superior: ${makeSuperior}`,
        this.connection,
        this.participantRef
      );
      this.logger.info(
        "Facade",
        `Create peer connection of ${this.userName}`,
        { ...this.getConnectionStates(), server: this.appContext.servers },
        this.appContext.currentMeeting?.meetingUUID
      );
      this.participantRef.connectionLogs.push("create connection");
      this.createObservers();
      resolve("done");
    });
  }

  async startConnection() {
    if (!this.connection) {
      console.log(
        `[peerConnection][${this.userUUID}] Connection not available`
      );
      this.logger.info(
        "Facade",
        `Connection not available of ${this.userName}`,
        { ...this.getConnectionStates() },
        this.appContext.currentMeeting?.meetingUUID
      );
      return;
    }

    this.participantRef.connectionLogs.push("start connecting");
    console.log(
      `[peerConnection][${this.userUUID}] Attaching all webrtc events of ${this.userName}.`,
      this.connection
    );

    // Negotitation
    this.connection.onnegotiationneeded = (event) => {
      this.negotiationTimes++;
      this.participantRef.connectionLogs.push("negotiation started");
      console.log(
        `[peerConnection][${this.userUUID}] Negotiation - ${this.userName} - ${this.connection.iceGatheringState}`,
        this.connection
      );
      this.logger.info(
        "Facade",
        `Negotiation needed for ${this.userName}, ${this.negotiationTimes} negotiated`,
        { ...this.getConnectionStates() },
        this.appContext.currentMeeting?.meetingUUID
      );
      this.pendingICECandidates = [];
      this.generatedICE = []
      this.createOffer();
    };

    // Signal state
    this.connection.onsignalingstatechange = (event) => {
      this.participantRef.connectionLogs.push(
        `signal state - ${this.connection.signalingState}`
      );
      this.logger.info(
        "Facade",
        `signallingState of ${this.userName} is ${this.connection.signalingState}`,
        { ...this.getConnectionStates() },
        this.appContext.currentMeeting?.meetingUUID
      );
      this.participantRef.signalingState = this.connection.signalingState;
    };

    // Ice gathering state
    this.connection.onicegatheringstatechange = (event) => {
      this.participantRef.connectionLogs.push(
        `ice gather state - ${this.connection.iceGatheringState}`
      );
      this.participantRef.iceGatheringState = this.connection.iceGatheringState;
      this.participantRef.currentConnectionState = "gathering ice...";

      this.logger.info(
        "Facade",
        `ICEGatheringState of ${this.userName} is ${this.connection.iceGatheringState}`,
        { ...this.getConnectionStates() },
        this.appContext.currentMeeting?.meetingUUID
      );

      if (this.connection.iceGatheringState == "complete") {
        console.log(
          `[peerConnection][${this.userUUID}] ICE Gather State - ${this.userName} - ${this.connection.iceGatheringState}`
        );
        this.participantRef.currentConnectionState =
          "gathering ice complete...";
      }
    };

    // ICE connection state
    this.connection.oniceconnectionstatechange = (event) => {
      console.log(
        `[peerConnection][${this.userUUID}] ICE state - ${this.userName} - ${this.connection.iceConnectionState}`
      );
      this.logger.info(
        "Facade",
        `ICEConnectionState ${this.userName} is ${this.connection.iceConnectionState}`,
        { ...this.getConnectionStates() },
        this.appContext.currentMeeting?.meetingUUID
      );
      this.participantRef.iceConnectionState =
        this.connection.iceConnectionState;

      this.participantRef.currentConnectionState =
        "ice connection - " + this.connection.iceConnectionState + "...";
      this.participantRef.connectionLogs.push(
        "ice connection - " + this.connection.iceConnectionState
      );

      if (
        this.connection.iceConnectionState === "disconnected" ||
        this.connection.iceConnectionState === "closed" ||
        this.connection.iceConnectionState === "failed"
      ) {
        this.logger.info(
          "Facade",
          `Restarting ICE of ${this.userName}`,
          { ...this.getConnectionStates() },
          this.appContext.currentMeeting?.meetingUUID
        );
        this.connection.restartIce();
      }
    };

    // ICE candidate error
    this.connection.onicecandidateerror = (event) => {
      this.participantRef.connectionLogs.push("ice error - " + event.errorText);
      console.log(
        `[peerConnection][${this.userUUID}] ICE Error of ${this.userName} - ${event.errorText}(${event.errorCode}) - Host: ${event.hostCandidate} - URL: ${event.url} `,
        event
      );

      if(environment.environment !== 'local') {
        if(this.iceErrorInterval) {
          clearTimeout(this.iceErrorInterval);
        }
  
        this.participantRef.currentConnectionState = "Connection may be unstable";
        this.iceErrorInterval = setTimeout(() => {
          this.participantRef.currentConnectionState = ""
        }, 10000);
      }
      
      // this.participantRef.connectionLogs.push(`ice error - ${event.errorText}(${event.errorCode}) - Host: ${event.hostCandidate} - URL: ${event.url}`)
      this.logger.info(
        "Facade",
        `ICE Error of ${this.userName} - ${event.errorText}(${event.errorCode}) - Host: ${event.hostCandidate} - URL: ${event.url} `,
        {
          ...this.getConnectionStates(),
          errorEvent: event,
          errorMsg: event.message,
          errorCode: event.errorCode,
          errorText: event.errorText,
        },
        this.appContext.currentMeeting?.meetingUUID
      );
    };

    // Connection state
    this.connection.onconnectionstatechange = (event) => {
      this.logger.info(
        "Facade",
        `ConnectionState of ${this.userName} is ${this.connection.connectionState}`,
        { ...this.getConnectionStates() },
        this.appContext.currentMeeting?.meetingUUID
      );
      this.participantRef.connectionState = this.connection.connectionState;
      console.log(
        `[peerConnection][${this.userUUID}] connection state - ${this.userName} - ${this.connection.connectionState}`
      );
      this.participantRef.connectionLogs.push(
        "connection state - " + this.connection.iceConnectionState
      );
      switch (this.connection.connectionState) {
        case "connected":
          if (this.connectObservable && !this.connectObservable.closed) {
            this.connectObservable.next("connected");
          }
          this.rtc.sendConnectionStatus(
            { userUUID: this.userUUID, status: "connected" },
            (data) => {}
          );
          this.appContext.removeJoiningLog(this.userUUID);
          if (
            this.participantRef.meetingFacade.connectedUsers.indexOf(
              this.userUUID
            ) == -1
          ) {
            this.participantRef.meetingFacade.connectedUsers.push(
              this.userUUID
            );
          }

          this.participantRef.currentConnectionState = "connected!";
          this.logger.info(
            "Facade",
            `Connection logs of ${this.appContext.currentUser.userName} <==> ${this.userName}`,
            {
              ...this.getConnectionStates(),
              negotiations: this.negotiationTimes,
              logs: this.participantRef.connectionLogs,
            },
            this.appContext.currentMeeting?.meetingUUID
          );
          // this.setBandwidth(cWindow.bandwidth);
          cWindow.setBandwidth = this.setBandwidth.bind(this);
          break;
        case "failed":
          this.rtc.sendConnectionStatus(
            { userUUID: this.userUUID, status: "failed" },
            (data) => {}
          );
        case "closed":
          this.participantRef.currentConnectionState =
            "peer connection " + this.connection.iceConnectionState + "...";
          this.rtc.sendConnectionStatus(
            { userUUID: this.userUUID, status: "closed" },
            (data) => {}
          );
          this.participantRef.meetingFacade.connectedUsers =
            this.participantRef.meetingFacade.connectedUsers.filter(
              (u) => u !== this.userUUID
            );
          this.connection.restartIce();
          this.retryObservable.next("retry");
          break;
      }
    };

    // ICE candidate
    this.connection.onicecandidate = (event: any) => {

      if (event.candidate) {
        this.generatedICE.push(event.candidate);
        this.participantRef.currentConnectionState = "generating ice";
        this.participantRef.connectionLogs.push("generating ice and sending");

        this.logger.info(
          "Facade",
          `Generating ICE for ${this.userName} - ${event.candidate.type}`,
          { ...this.getConnectionStates(), candidate: event.candidate },
          this.appContext.currentMeeting?.meetingUUID
        );

        this.rtc.sendMeetingICE(this.userUUID, event.candidate, null, null);
      } else {
        if(!this.hasNatOrRelayCandidates(this.generatedICE)) {
          this.logger.info(
            "Facade",
            `No relay or srflx candidates - ${this.userName} - connection may not happen`,
            { ...this.getConnectionStates(), candidates: this.generatedICE },
            this.appContext.currentMeeting?.meetingUUID
          );


          if(environment.environment !== 'local') {
            this.appContext.showNotification({
              title: `Unable to reach servers`,
              body: `Connection with <b>${this.userName}</b> could be unstable.
              Please try changing network or retry after sometime or leave a feedback in the menu.`,
              duration: 10000,
              type: "error",
              placement: "bottomLeft",
            });
          }
        }

        // if(!this.hasRelayCandidates(this.generatedICE)) {
        //   console.log('[peerConnection2] GENERATE2 no relay candidates');
        // }

        this.generatedICE = []
      }
    };

    // On track
    this.connection.ontrack = (event: any) => {
      console.log(
        `[peerConnection][${this.userUUID}] ontrack - ${this.userName}`,
        event
      );
      this.participantRef.connectionLogs.push("ontrack - " + event.track.kind);
      // if (event.track.kind == 'video') {
      //   this.logger.info("Facade", `Got Screenshare from ${this.userName}`, { ...this.getConnectionStates() }, this.appContext.currentMeeting?.meetingUUID);
      //   event.streams[0].onremovetrack = (e) => {
      //     if (e.track.kind == 'video') {
      //       // screensharing video removed;
      //       this.logger.info("Facade", `${this.userName} ended screenshare`, { ...this.getConnectionStates() }, this.appContext.currentMeeting?.meetingUUID);

      //       if (this.screenshareObservable && !this.screenshareObservable.closed) {
      //         this.screenshareObservable.next(null);
      //       }

      //     }
      //   }
      //   if (this.screenshareObservable && !this.screenshareObservable.closed) {
      //     this.screenshareObservable.next(event.streams);
      //   }
      //   return;
      // }

      this.logger.info(
        "Facade",
        `onTrack Peerconnection.ts - ${this.userName} - ${event.track.kind}`,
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
            readyState: event.track.readyState,
          },
          settings: event.track.getSettings(),
          // cap/abilities: event.track.getCapabilities()
        },
        this.appContext.currentMeeting?.meetingUUID
      );
      if (this.trackObservable && !this.trackObservable.closed) {
        this.trackObservable.next(event);
      }

      // event.streams[0].onactive = (e) => {
      //   this.logger.info("Facade", `Stream active - ${this.userUUID} - ${event.track.kind}`, {}, this.appContext.currentMeeting?.meetingUUID);
      //   console.log(e);
      // };

      // event.streams[0].onaddtrack = (e) => { alert('onaddtrack'); console.log(e); }
      // event.streams[0].oninactive = (e) => { alert('oninactive'); console.log(e); }
      // event.streams[0].onremovetrack = (e) => { alert('onremovetrack'); console.log(e); }

      event.track.onended = (e) => {
        console.log(
          `[peerConnection][${this.userUUID}] ${e.target.kind} of ${this.userName} ended`,
          event
        );
        this.participantRef.connectionLogs.push(
          "track ended - " + e.target.kind
        );
        this.logger.info(
          "Facade",
          `Track Ended - ${this.userName} - ${e.target.kind}`,
          {
            ...this.getConnectionStates(),
            kind: e.target.kind,
            track: {
              contentHint: e.target.contentHint,
              enabled: e.target.enabled,
              id: e.target.id,
              kind: e.target.kind,
              label: e.target.label,
              muted: e.target.muted,
              readyState: e.target.readyState,
            },
            settings: e.target.getSettings(),
            // capabilities: e.target.getCapabilities()
          },
          this.appContext.currentMeeting?.meetingUUID
        );
        // this.appContext.showSnackBar('error', `Track Ended - ${this.userUUID} - ${e.target.kind}`, 4000);
      };

      event.track.onmute = (e) => {
        console.log(
          `[peerConnection][${this.userUUID}] ${e.target.kind} of ${this.userName} Stopped flowing`,
          event
        );
        this.participantRef.connectionLogs.push(
          "Stopped flowing - " + e.target.kind
        );
        this.logger.info(
          "Facade",
          `Stopped flowing - ${this.userName} - ${e.target.kind}`,
          {
            ...this.getConnectionStates(),
            kind: e.target.kind,
            track: {
              contentHint: e.target.contentHint,
              enabled: e.target.enabled,
              id: e.target.id,
              kind: e.target.kind,
              label: e.target.label,
              muted: e.target.muted,
              readyState: e.target.readyState,
            },
            settings: e.target.getSettings(),
            // capabilities: e.target.getCapabilities()
          },
          this.appContext.currentMeeting?.meetingUUID
        );
        // this.appContext.showSnackBar('error', `Track Ended - ${this.userUUID} - ${e.target.kind}`, 4000);
      };

      event.track.onunmute = (e) => {
        console.log(
          `[peerConnection][${this.userUUID}] ${e.target.kind} of ${this.userName} Started flowing`,
          event
        );
        this.participantRef.connectionLogs.push(
          "Started to flow - " + e.target.kind
        );
        this.logger.info(
          "Facade",
          `Started to flow - ${this.userName} - ${e.target.kind}`,
          {
            ...this.getConnectionStates(),
            kind: e.target.kind,
            track: {
              contentHint: e.target.contentHint,
              enabled: e.target.enabled,
              id: e.target.id,
              kind: e.target.kind,
              label: e.target.label,
              muted: e.target.muted,
              readyState: e.target.readyState,
            },
            settings: e.target.getSettings(),
            // capabilities: e.target.getCapabilities()
          },
          this.appContext.currentMeeting?.meetingUUID
        );
        // this.appContext.showSnackBar('error', `Track Ended - ${this.userUUID} - ${e.target.kind}`, 4000);
      };
    };

    if (this.appContext.localStream) {
      console.log(
        `[peerConnection][${this.userUUID}] Local Stream Exists for ${this.userName}`,
        this.appContext.localStream,
        this.appContext.localStream.getTracks()
      );
      this.addTracks(this.appContext.localStream);
    } else {
      console.log(
        `[peerConnection][${this.userUUID}] Local Stream Not available for ${this.userName}`
      );
    }
    // this.createOffer();
  }

  async createOffer() {
    try {
      if ((!this.makingOffer && this.makeSuperior) || this.isScreenShareNego) {
        this.makingOffer = true;
        console.log(
          `[peerConnection][${this.userUUID}] Trying to create offer`
        );
        const offer = await this.connection.createOffer();
        this.participantRef.connectionLogs.push("Created offer");
        if (this.connection.signalingState != "stable") {
          this.participantRef.connectionLogs.push("Signal state is not stable");
          console.log(
            `[peerConnection][${this.userUUID}] Signalling state is not stable. Not sending offer to ${this.userName}`
          );
          return;
        }

        await this.connection.setLocalDescription(offer);
        this.sendSDP(true);
        console.log(
          `[peerConnection][${this.userUUID}] Created offer for ${this.userName}`
        );
        this.logger.info(
          "Facade",
          `Created and Sending offer to ${this.userName}`,
          { ...this.getConnectionStates(), offer: offer },
          this.appContext.currentMeeting?.meetingUUID
        );
        this.makingOffer = false;
        this.isScreenShareNego = false;
      } else {
        if (this.makingOffer) {
          console.log(
            `[peerConnection][${this.userUUID}] Already making offer for ${this.userName}`
          );
        }

        if (!this.makeSuperior) {
          this.participantRef.connectionLogs.push("waiting for offer");
          console.log(
            `[peerConnection][${this.userUUID}] Waiting for offer from ${this.userName}`
          );
        }
      }
    } catch (e) {
      console.log(`[peerConnection][${this.userUUID}] Error: `, e);
      this.logger.error(
        "Facade",
        `Angular exception handler inside startConnection() in peerconnection.ts - ${this.userName}`,
        e.message
      );
    }
  }

  addTracks(stream) {
    try {
      if (stream) {
        let tracks =
          this.appContext.currentMeeting?.isOnlyScreen == "true"
            ? stream.getAudioTracks()
            : stream.getTracks();

        tracks.forEach((track) => {
          let sender = this.connection.addTrack(track, stream);
          this.participantRef.connectionLogs.push(
            "adding track - " + track.kind
          );
          console.log(
            `[peerConnection][${this.userUUID}] Added local track to ${this.userName} - ${track.kind}`,
            track
          );
          this.logger.info(
            "Facade",
            `Added local track to ${this.userName} - ${track.kind}`,
            { ...this.getConnectionStates() },
            this.appContext.currentMeeting?.meetingUUID
          );
          if (track.kind == "audio") {
            this.audioSender = sender;
          } else if (track.kind == "video") {
            this.videoSender = sender;
          }
        });
      }
    } catch (e) {
      this.logger.error(
        "Facade",
        `Angular exception handler inside addTracks() in peerconnection.ts Facade - ${this.userName}`,
        e.message
      );
    }
  }

  async addIceCandidate(ice_candidate) {
    if (ice_candidate.candidate) {
      try {
        var split = ice_candidate.candidate.split(" ");
        // split[2] = 'tcp'
        // ice_candidate.candidate = split.join(" ")
        this.participantRef.connectionLogs.push("adding ice");
        this.logger.info(
          "Facade",
          `Got ICE from ${this.userName} - ${split[4]}:${split[5]} - ${split[7]}`,
          { ...this.getConnectionStates(), ice_candidate },
          this.appContext.currentMeeting?.meetingUUID
        );
        console.log(
          `[peerConnection][${this.userUUID}] Adding ICE - ${this.userName} - ${split[4]}:${split[5]} - ${split[7]}`,
          split
        );
        await this.connection.addIceCandidate(
          new RTCIceCandidate(ice_candidate)
        );
      } catch (e) {
        // this.error.showErrorMessage(e.message);
        if (!this.ignoreOffer)
          this.logger.error(
            "Facade",
            `Angular exception handler inside addIceCandidate() in peerconnection.ts Facade - ${this.userName}`,
            e.message
          );
        console.error("++Error ", e);
      }
    }
  }

  getAllSenders() {
    return this.connection.getSenders();
  }

  getAudioSender() {
    let sender = this.getAllSenders().filter(
      (sender) => sender.track && sender.track.kind == "audio"
    )[0];
    if (sender) {
      return sender;
    }
  }

  getVideoSender() {
    let sender = this.getAllSenders().filter(
      (sender) => sender.track && sender.track.kind == "video"
    )[0];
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
        console.log(
          `[peerConnection][${this.userUUID}] Resetting peer connection of ${this.userName}`,
          this.participantRef,
          this.connection
        );

        this.logger.info(
          "Facade",
          `Resetting peer connection of ${this.userName}`,
          {},
          this.appContext.currentMeeting?.meetingUUID
        );

        this.trackObservable.unsubscribe();
        this.connectObservable.unsubscribe();
        this.disconnectObservable.unsubscribe();
        this.retryObservable.unsubscribe();
        this.screenshareObservable.unsubscribe();
        this.subscribers.map((sub) => sub.unsubscribe());
      }

      this.makingOffer = false;
      this.ignoreOffer = false;
      this.makeSuperior = null;
      this.pendingICECandidates = [];
      this.isICERestart = false;
      this.isScreenShareNego = false;
      this.participantRef.iceConnectionState = false;
      this.participantRef.connectionState = false;
      this.participantRef.signalingState = false;
      this.participantRef.iceGatheringState = false;

      this.participantRef.connectionLogs.push("connection is reset");
    } catch (e) {
      this.logger.error(
        "Facade",
        `Angular exception handler inside reset() in peerconnection.ts Facade - ${this.userName}`,
        e.message
      );
    }
  }

  getConnectionStates(type = "webRTCCoreEvent") {
    if (!this.connection) {
      return {
        userUUID: this.userUUID,
        type: type,
        superior: this.makeSuperior,
      };
    }

    return {
      userUUID: this.userUUID,
      type: type,
      connectionState: this.connection.connectionState,
      iceGatheringState: this.connection.iceGatheringState,
      signalingState: this.connection.signalingState,
      iceConnectionState: this.connection.iceConnectionState,
      superior: this.makeSuperior,
    };
  }

  getBandwidth(noOfPeers) {
    let bw = this.appContext.initialBandWidth;

    for (let i = 0; i < noOfPeers; i++) {
      bw = bw - bw * (20 / 100);
    }

    return bw;
  }

  setBandwidth(noOfPeers = 1) {
    try {
      let sender = this.getVideoSender();

      if (!sender) return;

      const parameters = sender.getParameters();
      if (!parameters.encodings) {
        parameters.encodings = [{}];
      }

      let currentBandwidth = parameters.encodings[0].maxBitrate;
      let newBandwidth;

      console.log('bandwidth', currentBandwidth, noOfPeers);
      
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
          console.log("Bandwidth set: ", newBandwidth, sender.getParameters());
        })
        .catch((e) => console.error(e));
    } catch (e) {
      console.error(e);
    }
  }
}
