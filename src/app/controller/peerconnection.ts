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
  // pendingICECandidates = [];
  isICERestart = false;
  isScreenShareNego = false;
  participantRef: Participant;
  participant: any = {};
  negotiationTimes = 0;
  generatedICE = []; // all the ICE generated
  receivedICE = [];
  addedICE = [];
  iceErrorInterval = null;
  dataChannel = null;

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

    this.logger.info("Facade", `Create new peerconnection object`, {
      ...this.getConnectionStates(),
      candidates: this.generatedICE,
    });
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

    this.receivedICE.push(ice_candidate);
    if (ice_candidate.candidate) {
      // if (
      //   this.connection &&
      //   this.connection.remoteDescription &&
      //   this.connection.remoteDescription.type
      // ) {
      this.addIceCandidate(ice_candidate);
      // } else {
      //   this.participantRef.connectionLogs.push(`Add pending ICE`);
      //   this.pendingICECandidates.push(ice_candidate);
      // }
    }
  }

  async handleSDP(data) {
    try {
      var remote_description = data.session_description;
      this.logger.info(
        "Facade",
        `Got SDP - ${
          remote_description.type == "offer" ? "Offer" : "Answer"
        } from ${this.userName}`,
        {
          ...this.getConnectionStates(),
          session_description: data.session_description,
        }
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

        // this.pendingICECandidates.forEach((candidate) => {
        //   this.addIceCandidate(candidate);
        // });
        // this.pendingICECandidates = [];
      } else {
        await this.connection.setRemoteDescription(remote_description);
        this.participantRef.connectionLogs.push(`Remote desc set`);

        // this.pendingICECandidates.forEach((candidate) => {
        //   console.log(
        //     `[peerConnection][${this.userUUID}] PROCESSING PENDING ICE`,
        //     candidate
        //   );
        //   this.addIceCandidate(candidate);
        // });
        // this.pendingICECandidates = [];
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
          }
        );
      }
    } catch (e) {
      console.log(`[peerConnection][${this.userUUID}] SDP error`, e);
      this.participantRef.connectionLogs.push("SDP error");
      console.error(
        "Angular exception handler inside handleSDP() in peerconnection.ts Facade"
      );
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
          this.logger.info(
            "Facade",
            `User not found to send SDP - ${this.userName}`,
            {
              ...this.getConnectionStates(),
            }
          );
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

  sendData(data) {
    if (this.dataChannel && this.dataChannel.readyState == 'open') this.dataChannel.send(JSON.stringify(data));
  }

  handleLeave(data = {}) {
    if (this.disconnectObservable && !this.disconnectObservable.closed) {
      this.disconnectObservable.next(data);
    }

    this.participantRef.connectionLogs.push("User left");
    this.appContext.removeJoiningLog(this.userUUID);
    this.rtc.sendConnectionStatus(
      { userUUID: this.userUUID, status: "notConnected" },
      (data) => {}
    );
    this.logger.info("Facade", `${this.userName} left/ reloaded the window.`, {
      ...this.getConnectionStates(),
      ...data,
    });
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
    this.participantRef.isUnmuteCalled = false;

    return new Promise((resolve, reject) => {
      this.makeSuperior = makeSuperior;
      this.connection = new RTCPeerConnection(this.appContext.servers);
      this.participantRef.isUnmuteCalled = false;
      this.connection.connectionID =
        Math.floor(Math.random() * (100 - 0 + 1)) + 0;
      this.participantRef.connectionLogs = [];
      this.participantRef.connectionLogs.push(
        "Connection ID: " + this.connection.connectionID
      );
      console.log(
        `[peerConnection][${this.userUUID}] Created new RTCPeerConnection for ${this.userName}, superior: ${makeSuperior}`,
        this.connection,
        this.participantRef
      );
      this.logger.info("Facade", `Create peer connection of ${this.userName}`, {
        ...this.getConnectionStates(),
        server: this.appContext.servers,
      });
      this.participantRef.connectionLogs.push("create connection");
      this.participantRef.connection = this.connection;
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
        { ...this.getConnectionStates() }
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
        { ...this.getConnectionStates() }
      );
      // this.pendingICECandidates = [];
      this.generatedICE = [];
      this.createOffer();
    };

    // Signal state
    this.connection.onsignalingstatechange = (event) => {
      this.participantRef.connectionLogs.push(
        `signal state - ${this.connection.signalingState}`
      );
      // this.logger.info(
      //   "Facade",
      //   `signallingState of ${this.userName} is ${this.connection.signalingState}`,
      //   { ...this.getConnectionStates() }
      // );
      this.participantRef.signalingState = this.connection.signalingState;

      if (this.connection.sctp && this.connection.sctp.onstatechange == null) {
        this.connection.sctp.onstatechange = (event) => {
          if (event.target.state == "connected") {
            this.logger.info(
              "Facade",
              `Transport of ${this.userName} is ${event.target.state}`,
              {
                ...this.getConnectionStates(),
                iceTransport: {
                  gatheringState:
                    event.target.transport?.iceTransport?.gatheringState,
                  state: event.target.transport?.iceTransport?.state,
                  selectedPair:
                    typeof event.target.transport?.iceTransport
                      ?.getSelectedCandidatePair == "function"
                      ? event.target.transport?.iceTransport?.getSelectedCandidatePair()
                      : {},
                },
                isUnmuteCalled: this.participantRef.isUnmuteCalled,
              }
            );
          } else if (event.target.state == "closed") {
            this.logger.info(
              "Facade",
              `Transport of ${this.userName} is ${event.target.state}`,
              {
                ...this.getConnectionStates(),
                isUnmuteCalled: this.participantRef.isUnmuteCalled,
              }
            );
          }
        };
      }
    };

    // Ice gathering state
    this.connection.onicegatheringstatechange = (event) => {
      this.participantRef.connectionLogs.push(
        `ice gather state - ${this.connection.iceGatheringState}`
      );
      this.participantRef.iceGatheringState = this.connection.iceGatheringState;
      // this.participantRef.currentConnectionState = "gathering ice...";

      // this.logger.info(
      //   "Facade",
      //   `ICEGatheringState of ${this.userName} is ${this.connection.iceGatheringState}`,
      //   { ...this.getConnectionStates() }
      // );

      if (this.connection.iceGatheringState == "complete") {
        console.log(
          `[peerConnection][${this.userUUID}] ICE Gather State - ${this.userName} - ${this.connection.iceGatheringState}`
        );
        this.logger.info(
          "Facade",
          `ICEGatheringState of ${this.userName} is ${this.connection.iceGatheringState} - ${this.generatedICE.length}`,
          {
            ...this.getConnectionStates(),
            candidates: this.generatedICE,
            total: this.generatedICE.length,
            received: this.receivedICE,
            addedICE: this.addedICE,
          }
        );
        // this.participantRef.currentConnectionState = "gathering ice complete...";
      }
    };

    // ICE connection state
    this.connection.oniceconnectionstatechange = (event) => {
      console.log(
        `[peerConnection][${this.userUUID}] ICE state - ${this.userName} - ${this.connection.iceConnectionState}`
      );
      // this.logger.info(
      //   "Facade",
      //   `ICEConnectionState ${this.userName} is ${this.connection.iceConnectionState}`,
      //   { ...this.getConnectionStates() }
      // );
      this.participantRef.iceConnectionState =
        this.connection.iceConnectionState;

      // this.participantRef.currentConnectionState =
      //   "ice connection - " + this.connection.iceConnectionState + "...";
      this.participantRef.connectionLogs.push(
        "ice connection - " + this.connection.iceConnectionState
      );

      if (
        this.connection.iceConnectionState === "disconnected" ||
        this.connection.iceConnectionState === "closed" ||
        this.connection.iceConnectionState === "failed"
      ) {
        this.logger.info("Facade", `Restarting ICE of ${this.userName}`, {
          ...this.getConnectionStates(),
        });
        this.reset();
      }
    };

    // ICE candidate error
    this.connection.onicecandidateerror = (event) => {
      this.participantRef.connectionLogs.push("ice error - " + event.errorText);

      if (environment.environment !== "local") {
        if (this.iceErrorInterval) {
          clearTimeout(this.iceErrorInterval);
        }
      }

      if (event.errorCode != 701) {
        this.logger.error(
          "Facade",
          `ICE Error of ${this.userName} - ${event.errorText}(${event.errorCode}) - Host: ${event.hostCandidate} - URL: ${event.url} `,
          {
            ...this.getConnectionStates(),
            errorEvent: event,
            errorMsg: event.message,
            errorCode: event.errorCode,
            errorText: event.errorText,
          }
        );
      }
    };

    // Connection state
    this.connection.onconnectionstatechange = (event) => {
      this.logger.info(
        "Facade",
        `ConnectionState of ${this.userName} is ${this.connection.connectionState}`,
        { ...this.getConnectionStates() }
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

          // this.participantRef.currentConnectionState = "connected!";
          this.logger.info(
            "Facade",
            `Connection logs of ${this.appContext.currentUser.userName} <==> ${this.userName}`,
            {
              ...this.getConnectionStates(),
              negotiations: this.negotiationTimes,
              logs: this.participantRef.connectionLogs,
            }
          );

          if(!this.appContext.currentMeetingDialog.isShowMeetingAdvisoryCalled) {
            if(this.appContext.currentMeetingFacade.getPlatformDetails().platform_type == 'mobile' || this.appContext.currentMeetingFacade.getPlatformDetails().platform_type == 'tablet') {
              if(this.appContext.currentMeeting.isOnlyScreen == 'true') { // audio only meeting
                if(Object.keys(this.appContext.peermanager.peers).length >= 6) {
                  this.appContext.currentMeetingDialog.showMeetingAdvisory = true;
                  this.appContext.currentMeetingDialog.showMeetingAdvisoryMsg = "For a stable connection, it is recommended to switch to a desktop. Connecting with multiple users on a phone may result in connection issues.";
                  this.appContext.currentMeetingDialog.isShowMeetingAdvisoryCalled = true;
                }
              } else {
                if(Object.keys(this.appContext.peermanager.peers).length >= 3) { // video only meeting
                  this.appContext.currentMeetingDialog.showMeetingAdvisoryMsg = "For a stable connection, it is recommended to switch to a desktop. Connecting with multiple users on a phone may result in connection issues.";
                  this.appContext.currentMeetingDialog.showMeetingAdvisory = true;
                  this.appContext.currentMeetingDialog.isShowMeetingAdvisoryCalled = true;
                }
              }
            } else { //desktop  
              if(this.appContext.currentMeeting.isOnlyScreen == 'true') { // audio only meeting
                if(Object.keys(this.appContext.peermanager.peers).length >= 10) {
                  this.appContext.currentMeetingDialog.showMeetingAdvisoryMsg = "Due to the increased number of users in the meeting, you may encounter connection issues.";
                  this.appContext.currentMeetingDialog.showMeetingAdvisory = true;
                  this.appContext.currentMeetingDialog.isShowMeetingAdvisoryCalled = true;
                  
                }
              } else {
                if(Object.keys(this.appContext.peermanager.peers).length >= 6) { // video only meeting
                  this.appContext.currentMeetingDialog.isShowMeetingAdvisoryCalled = true;
                  this.appContext.currentMeetingDialog.showMeetingAdvisoryMsg = "Due to the increased number of users in the meeting, you may encounter connection issues.";
                  this.appContext.currentMeetingDialog.showMeetingAdvisory = true;
                }
              }         
            }
          }

          // this.setBandwidth(cWindow.bandwidth);
          // cWindow.setBandwidth = this.setBandwidth.bind(this);
          cWindow.setBandwidthNew = this.setBandwidthNew.bind(this);
          this.setBandwidthNew(this.appContext.currentBandwidth);
          this.participantRef.resetRetry();
          delete this.appContext.retryPeers[this.userUUID];
          break;
        case "failed":
          this.rtc.sendConnectionStatus(
            { userUUID: this.userUUID, status: "failed" },
            (data) => {}
          );
        case "closed":
          this.rtc.sendConnectionStatus(
            { userUUID: this.userUUID, status: "closed" },
            (data) => {}
          );

          this.logger.info(
            "Facade",
            `Connection logs of ${this.appContext.currentUser.userName} <==> ${this.userName}`,
            {
              ...this.getConnectionStates(),
              negotiations: this.negotiationTimes,
              logs: this.participantRef.connectionLogs,
            }
          );

          this.reset();
          break;
      }
    };

    // ICE candidate
    this.connection.onicecandidate = (event: any) => {
      if (event.candidate) {
        this.generatedICE.push(event.candidate);
        // this.participantRef.currentConnectionState = "generating ice";
        this.participantRef.connectionLogs.push("generating ice and sending");

        // this.logger.info(
        //   "Facade",
        //   `Generating ICE for ${this.userName} - ${event.candidate.type}`,
        //   { ...this.getConnectionStates(), candidate: event.candidate }
        // );

        this.rtc.sendMeetingICE(this.userUUID, event.candidate, null, null);
      } else {
        if (!this.hasNatOrRelayCandidates(this.generatedICE)) {
          this.logger.info(
            "Facade",
            `No relay or srflx candidates - ${this.userName} - connection may not happen`,
            { ...this.getConnectionStates(), candidates: this.generatedICE },
            this.appContext.currentMeeting?.meetingUUID
          );

          if (environment.environment !== "local") {
            // this.appContext.showNotification({
            //   title: `Unable to reach servers`,
            //   body: `Connection with <b>${this.userName}</b> could be unstable.
            //   Please try changing network or retry after sometime or leave a feedback in the menu.`,
            //   duration: 10000,
            //   type: "error",
            //   placement: "bottomLeft",
            // });
          }
        }

        // if(!this.hasRelayCandidates(this.generatedICE)) {
        //   console.log('[peerConnection2] GENERATE2 no relay candidates');
        // }

        this.generatedICE = [];
      }
    };

    // On track
    this.connection.ontrack = (event: any) => {
      console.log(
        `[peerConnection][${this.userUUID}] ontrack - ${this.userName}`,
        event
      );
      this.participantRef.connectionLogs.push("ontrack - " + event.track.kind);

      this.logger.info("Facade", `On track`, {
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
        settings: event.track?.getSettings(),
      });
      if (this.trackObservable && !this.trackObservable.closed) {
        this.trackObservable.next(event);
      }

      // event.streams[0].onactive = (e) => {
      //   this.logger.info("Facade", `Stream active - ${this.userUUID} - ${event.track.kind}`, {}, this.appContext.currentMeeting?.meetingUUID);
      //   console.log(e);
      // };

      event.streams[0].onactive = (e) => {
        console.log(e);
      };
      event.streams[0].onaddtrack = (e) => {
        console.log(e);
      };
      event.streams[0].oninactive = (e) => {
        this.logger.info("Facade", `Stream is inactive of ${this.userName}`, {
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
        });
      };
      event.streams[0].onremovetrack = (e) => {
        alert("onremovetrack");
        console.log(e);
      };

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
            settings: e.target?.getSettings(),
            // capabilities: e.target.getCapabilities()
          }
        );
        // this.appContext.showSnackBar('error', `Track Ended - ${this.userUUID} - ${e.target.kind}`, 4000);
      };

      event.track.onmute = (e) => {
        this.participantRef.isUnmuteCalled = false;
        console.log(
          `[peerConnection][${this.userUUID}] ${e.target.kind} of ${this.userName} Stopped flowing`,
          event
        );
        this.participantRef.connectionLogs.push(
          "Stopped flowing - " + e.target.kind
        );
        // this.logger.info(
        //   "Facade",
        //   `Stopped flowing - ${this.userName} - ${e.target.kind}`,
        //   {
        //     ...this.getConnectionStates(),
        //     kind: e.target.kind,
        //     track: {
        //       contentHint: e.target.contentHint,
        //       enabled: e.target.enabled,
        //       id: e.target.id,
        //       kind: e.target.kind,
        //       label: e.target.label,
        //       muted: e.target.muted,
        //       readyState: e.target.readyState,
        //     },
        //     settings: e.target?.getSettings(),
        //     // capabilities: e.target.getCapabilities()
        //   }
        // );
        // this.appContext.showSnackBar('error', `Track Ended - ${this.userUUID} - ${e.target.kind}`, 4000);
      };

      event.track.onunmute = (e) => {
        this.participantRef.isUnmuteCalled = true;
        console.log(
          `[peerConnection][${this.userUUID}] ${e.target.kind} of ${this.userName} Started flowing`,
          event
        );
        this.participantRef.connectionLogs.push(
          "Started to flow - " + e.target.kind
        );
        // this.logger.info(
        //   "Facade",
        //   `Started to flow - ${this.userName} - ${e.target.kind}`,
        //   {
        //     ...this.getConnectionStates(),
        //     kind: e.target.kind,
        //     track: {
        //       contentHint: e.target.contentHint,
        //       enabled: e.target.enabled,
        //       id: e.target.id,
        //       kind: e.target.kind,
        //       label: e.target.label,
        //       muted: e.target.muted,
        //       readyState: e.target.readyState,
        //     },
        //     settings: e.target?.getSettings(),
        //   }
        // );
      };
    };

    this.connection.ondatachannel = (event) => {
      this.dataChannel = event.channel;

      this.dataChannel.addEventListener("open", (event) => {
        console.log("[Datachannel] datachannel opened :", event.data);
      });

      this.dataChannel.addEventListener("message", (event) => {
        // console.log("[Datachannel] Received message:", event.data);
        let parsed = JSON.parse(event.data);
        this.participantRef.soundMeter = Number(parsed.audioLevel);
      });

      this.dataChannel.addEventListener("close", () => {
        console.log("[Datachannel] Data channel closed");
      });

      this.dataChannel.addEventListener("error", (error) => {
        // console.error("[Datachannel] Data channel error:", error);
      });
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
          { ...this.getConnectionStates(), offer: offer }
        );
        this.makingOffer = false;
        this.isScreenShareNego = false;

        if (!this.dataChannel) {
          this.dataChannel = this.connection.createDataChannel(
            "myDataChannel",
            {
              ordered: true, // not guaranteed to arrive in order
              maxPacketLifeTime: 3000, // maximum lifespan of a packet
            }
          );

          // Set up event listeners
          this.dataChannel.addEventListener("open", () => {
            console.log("[Datachannel] Data channel opened");
          });

          this.dataChannel.addEventListener("message", (event) => {
            // console.log("[Datachannel] Received message:", event.data);
            let parsed = JSON.parse(event.data);
            this.participantRef.soundMeter = Number(parsed.audioLevel);
          });

          this.dataChannel.addEventListener("close", () => {
            console.log("[Datachannel] Data channel closed");
          });

          this.dataChannel.addEventListener("error", (error) => {
            // console.error("[Datachannel] Data channel error:", error);
          });
        }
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
        { e: e.message }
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
        // this.logger.info(
        //   "Facade",
        //   `Got ICE from ${this.userName} - ${split[4]}:${split[5]} - ${split[7]}`,
        //   { ...this.getConnectionStates(), ice_candidate }
        // );
        this.addedICE.push(ice_candidate);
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
        this.handleLeave();

        this.connection.ontrack = null;
        this.connection.oniceconnectionstatechange = null;
        this.connection.onsignalingstatechange = null;
        this.connection.onicegatheringstatechange = null;
        this.connection.onnegotiationneeded = null;
        this.connection.onconnectionstatechange = null;
        this.connection.onicecandidate = null;
        this.connection.close();

        console.log(
          `[peerConnection][${this.userUUID}] Resetting peer connection of ${this.userName}`,
          this.participantRef,
          this.connection
        );

        this.logger.info(
          "Facade",
          `Resetting peer connection of ${this.userName}`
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
      // this.pendingICECandidates = [];
      this.isICERestart = false;
      this.isScreenShareNego = false;
      this.participantRef.iceConnectionState = false;
      this.participantRef.connectionState = false;
      this.participantRef.signalingState = false;
      this.participantRef.iceGatheringState = false;
      this.dataChannel = null;
      this.participantRef.connectionLogs.push("connection is reset");
    } catch (e) {
      this.logger.error(
        "Facade",
        `Peer connection reset error - ${this.userName}`
      );
    }
  }

  getConnectionStates(type = "webRTCCoreEvent") {
    if (!this.connection) {
      return {
        of: this.userUUID,
        type: type,
        superior: this.makeSuperior,
        component: "peerconnection",
        rtcConnected: this.rtc.connected,
        connectionID: this.connection?.connectionID,
      };
    }

    return {
      of: this.userUUID,
      type: type,
      connectionState: this.connection.connectionState,
      iceGatheringState: this.connection.iceGatheringState,
      signalingState: this.connection.signalingState,
      iceConnectionState: this.connection.iceConnectionState,
      superior: this.makeSuperior,
      component: "peerconnection",
      rtcConnected: this.rtc.connected,
      connectionID: this.connection.connectionID,
    };
  }

  // getBandwidth(noOfPeers) {
  //   let bw = this.appContext.initialBandWidth;

  //   for (let i = 0; i < noOfPeers; i++) {
  //     bw = bw - bw * (20 / 100);
  //   }

  //   return bw;
  // }

  // setBandwidth(noOfPeers = 1) {
  //   try {
  //     let sender = this.getVideoSender();

  //     if (!sender) return;

  //     const parameters = sender.getParameters();
  //     if (!parameters.encodings) {
  //       parameters.encodings = [{}];
  //     }

  //     let currentBandwidth = parameters.encodings[0].maxBitrate;
  //     let newBandwidth;

  //     if (noOfPeers == 1) {
  //       newBandwidth = "unlimited";
  //     } else if (noOfPeers > 1) {
  //       newBandwidth = this.getBandwidth(noOfPeers);
  //     }

  //     if (
  //       (newBandwidth == "unlimited" && !parameters.encodings[0].maxBitrate) ||
  //       currentBandwidth == newBandwidth * 1000
  //     )
  //       return;

  //     if (newBandwidth === "unlimited") {
  //       delete parameters.encodings[0].maxBitrate;
  //     } else {
  //       parameters.encodings[0].maxBitrate = newBandwidth * 1000;
  //     }

  //     sender
  //       .setParameters(parameters)
  //       .then(() => {
  //         console.log(
  //           "resize Bandwidth set: ",
  //           newBandwidth,
  //           sender.getParameters()
  //         );
  //       })
  //       .catch((e) => console.error(e));
  //   } catch (e) {
  //     console.error(e);
  //   }
  // }

  async replaceVideoTrack(track) {
    let sender = this.getVideoSender();
    if (sender) {
      try {
        await sender.replaceTrack(track);
        this.logger.info("Facade", `Video input changed for ${this.userName}`, {
          deviceId: track.id,
          label: track.label,
        });
      } catch (e) {
        this.logger.error(
          "Facade",
          `Audio input change error ${this.userName}`,
          {
            deviceId: track.id,
            label: track.label,
          }
        );
      }
    }
  }

  setBandwidthNew(bandwidth, useExact = false) {
    try {
      let sender = this.getVideoSender();

      if (!sender) return;

      const parameters = sender.getParameters();
      if (!parameters.encodings) {
        parameters.encodings = [{}];
      }

      if (bandwidth === "auto") {
        parameters.encodings[0].maxBitrate =
          this.appContext.maxBandwidth * 1000;
          parameters.encodings[0].scaleResolutionDownBy = 2;
      } else {
        parameters.encodings[0].maxBitrate = useExact ? bandwidth * 1000: 
          this.appContext.bandwidths[bandwidth].bandwidth * 1000;
      }

      sender
        .setParameters(parameters)
        .then(() => {
          console.log("resize Bandwidth set: ", sender.getParameters());
        })
        .catch((e) => {
          this.logger.error("Facade", `Video quality change failed.`, {
            ...this.getConnectionStates(),
            errorMsg: e.message,
            e,
            parameters,
          });
        });
    } catch (e) {
      console.error(e);
    }
  }
}
