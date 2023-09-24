import { ChangeDetectorRef } from "@angular/core";
import { LocalmediaService } from "../service/localmedia.service";
import { ApiService } from "../service/api.service";
import { ContextService } from "../service/context.service";
import { LoggerService } from "../service/logger/logger.service";
import { CommonService } from "../service/common.service";
import { Injector } from "@angular/core";
import { Subject } from "rxjs";
// import { Peermanager } from './peermanager';
import { RtcService } from "../service/rtc.service";
import { Meeting } from "./meeting";
import { PeerConnection } from "./peerconnection";

export class Participant {
  participant: any = {};
  apiService: ApiService;
  appContext: ContextService;
  logger: LoggerService;
  peermanager: any;
  rtc: RtcService;
  common: CommonService;
  userUUID: any;
  userName: any;
  // displayPicture: any;
  media: any;
  userStateChangeObs = new Subject();
  meetingUUID: any;
  subscribers = [];
  videoEl: HTMLElement;
  retryInitiated = false;
  retryCount = 0;
  retryInitiatedAt = 0;
  iceConnectionState = false;
  connectionState = false;
  signalingState = false;
  isSuperior = null;
  iceGatheringState = false;
  newMessageObs = new Subject();
  fullView = false;
  onMeetingEnd = new Subject();
  leaveObservable  = new Subject();
  stats: any = {};
  speech: any = {};
  soundMeter: any = 0;
  meetingFacade: Meeting;
  isOnline: Boolean = false;
  cardRef: any = {};
  currentConnectionState: string = "connecting...";
  connectionLogs = [];
  isUnmuteCalled = false;
  connection: PeerConnection;
  audioLevel = null;
  cd = null;
  isWavingHand = false;
  hasRisenHand = false;
  vStream: MediaStream;
  aStream: MediaStream;

  constructor(userDetails, meetingUUID, inject: Injector, meetingFacade) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.logger = inject.get(LoggerService);
    this.rtc = inject.get(RtcService);
    this.media = inject.get(LocalmediaService);
    this.common = inject.get(CommonService);
    this.cd = inject.get(ChangeDetectorRef);

    this.participant = userDetails;
    this.meetingUUID = meetingUUID;
    this.peermanager = this.appContext.peermanager;
    this.userUUID = this.participant["userUUID"];
    this.userName = this.participant["userName"];
    this.meetingFacade = meetingFacade;

    console.log(
      `[peerConnection][${this.userUUID}] Creating new participant.ts object for ${userDetails.userName}`,
      this
    );

    if (this.participant.state == undefined) this.participant.state = {};

    this.subscribers.push(
      this.rtc.meetingICECandidateListener(this.userUUID).subscribe((data) => {
        this.peermanager.handleICE(this.userUUID, data);
      })
    );

    this.subscribers.push(
      this.rtc
        .meetingSDPListener(this.userUUID)
        .subscribe(async (data: any) => {
          this.peermanager.handleSDP(this.userUUID, data);
        })
    );

    this.subscribers.push(
      this.rtc
        .leaveMeetingListener(this.userUUID)
        .subscribe(async (data: any) => {
          this.connectionLogs.push("leave meeting");
          if (this.appContext.retryPeers[this.userUUID])
            delete this.appContext.retryPeers[this.userUUID];

          if (this.appContext.audioCtxNodes[this.userUUID]) {
            this.appContext.audioCtxNodes[this.userUUID].disconnect();
          }

          this.rtc.sendConnectionStatus(
            { userUUID: this.userUUID, status: "notConnected" },
            (data) => {}
          );

          this.connectionLogs.push("User left");
          this.appContext.removeJoiningLog(this.userUUID);

          this.leaveObservable.next("");
          this.reset();
        })
    );

    this.subscribers.push(
      this.rtc
        .endMeetingListener(this.userUUID)
        .subscribe(async (data: any) => {
          this.connectionLogs.push("end meeting");
          this.onMeetingEnd.next(data);
        })
    );

    this.subscribers.push(
      this.rtc
        .newMeetingMessageListner(this.userUUID)
        .subscribe(async (data: any) => {
          this.connectionLogs.push("new message");
          this.newMessageObs.next(data);
        })
    );

    this.subscribers.push(
      this.rtc
        .hostChangeListener(this.userUUID)
        .subscribe(async (data: any) => {
          this.meetingFacade.meeting.createdby = this.userUUID;
          this.meetingFacade.meetingData.createdby = this.userUUID;
          this.appContext.showSnackBar(
            "success",
            "You are the host now.",
            2000
          );
        })
    );

    this.subscribers.push(
      this.rtc
        .peerStatusListener(this.userUUID)
        .subscribe(async (data: any) => {
          const { waving } = data;

          if (
            data.audioStatus &&
            this.participant.state?.micActive != data.audioStatus &&
            typeof this.participant.state == "object"
          ) {
            this.participant.state.micActive = data.audioStatus;
          }

          if (
            data.videoStatus &&
            this.participant.state?.videoActive != data.videoStatus &&
            typeof this.participant.state == "object"
          ) {
            this.participant.state.videoActive = data.videoStatus;
          }

          if (data.userName && this.participant.userName != data.userName) {
            // this.participant.userName = data.userName
          }

          if (waving) {
            const participantObj =
              this.meetingFacade.meeting?.participants[this.userUUID] || {};
            participantObj.hasRisenHand = waving;
          }
        })
    );

    this.subscribers.push(
      this.rtc
        .hostChangeStateObsListener(this.userUUID)
        .subscribe(async (hostChangeData) => {
          if (hostChangeData.type == "toggle-av") {
            if (hostChangeData.toggleType == "audio") {
              if (!this.meetingFacade.selfUser.participant.state.micActive)
                this.common.hostWantsTounMuteObs.next({
                  ...hostChangeData,
                  state: this.meetingFacade.selfUser.participant.state,
                  fromRTC: true,
                });
              else
                this.meetingFacade.selfUser.toggleAV(hostChangeData.toggleType);
            } else if (hostChangeData.toggleType == "video") {
              if (!this.meetingFacade.selfUser.participant.state.videoActive)
                this.common.hostWantsTounMuteObs.next({
                  ...hostChangeData,
                  state: this.meetingFacade.selfUser.participant.state,
                  fromRTC: true,
                });
              else
                this.meetingFacade.selfUser.toggleAV(hostChangeData.toggleType);
            }
            return;
          }
        })
    );

    this.subscribers.push(  
      this.rtc
        .userStateChangeObsListener(this.userUUID)
        .subscribe(async (userStateData) => {
          this.handleUserStateChange(userStateData);
        })
    );
  }

  createConnection(addPeerData, meetingUUID) {
    return this.peermanager.createConnection(addPeerData, this, meetingUUID);
  }

  startConnection(addPeerData, meetingUUID) { 
    this.peermanager.startConnection(addPeerData, meetingUUID);
    this.peermanager.retryObservable(this.userUUID).subscribe((data) => {
      this.retryCount++;
      this.retryInitiated = true;
    });
  }

  retryJoining() {
    if (this.participant.connectionState == "connected") return;
    // this.currentConnectionState = "retrying...";
    this.retry((response) => {});

    this.retryInitiated = true;
    this.logger.info(
      "Facade",
      `Auto retry connection (${
        this.appContext.retryPeers[this.userUUID]?.count
      }) with ${this.participant.userName}`,
      {}
    );
  }

  resetRetry() {
    this.retryCount = 0;
    this.retryInitiated = false;
  }

  addAnswer(addPeerData) {
    this.peermanager.addAnswer(addPeerData);
  }

  onTrack() {
    return this.peermanager.onTrack(this.userUUID);
  }

  onConnect() {
    return this.peermanager.connectObservable(this.userUUID);
  }

  onMeetingEndObs() {
    return this.onMeetingEnd;
  }

  onScreenShare() {
    return this.peermanager.onScreenShare(this.userUUID);
  }

  retry(cb, isManual = false) {
    if (isManual) {
      // for manual retry, try once for every click.
      this.rtc.retryConnection(this.userUUID, cb);
      this.appContext.retryPeers[this.userUUID] = {
        count: 0,
        message: "Retrying...",
        retrying: true,
        isAuto: false,
        done: false,
      };

      setTimeout(() => {
        if (this.participant.connectionState !== "connected") {
          this.appContext.retryPeers[this.userUUID] = {
            count: 0,
            message: "Retry failed. Try again.",
            retrying: false,
            isAuto: false,
            done: true,
          };
          this.logger.info(
            "Facade",
            `Manual retry failed with ${this.participant.userName}`,
            {}
          );
        }
      }, 10000);
      return;
    }

    // auto 5 tries.
    if (this.appContext.retryPeers[this.userUUID]?.retrying) return;

    if (this.appContext.retryPeers[this.userUUID]?.done) {
      return;
    }

    if (!this.appContext.retryPeers[this.userUUID]) {
      this.appContext.retryPeers[this.userUUID] = {
        count: 0,
        message: "Retrying(1)",
        retrying: true,
        isAuto: true,
        done: false,
      };
    }

    this.rtc.retryConnection(this.userUUID, cb);
    this.appContext.retryPeers[this.userUUID].count++;
    this.appContext.retryPeers[this.userUUID].message = `Retrying(${
      this.appContext.retryPeers[this.userUUID].count
    })`;
    this.retryConnection();
  }

  retryConnection() {
    if (this.participant.connectionState == "connected") return;

    if (this.appContext.retryPeers[this.userUUID]?.count >= 5) {
      this.appContext.retryPeers[this.userUUID] = {
        count: 0,
        message: "Retrying failed",
        retrying: false,
        isAuto: true,
        done: true,
      };
      this.appContext.peermanager.peers[this.userUUID].reset();
      this.logger.info(
        "Facade",
        `Auto retry failed with ${this.participant.userName}`
      );
      return;
    }

    setTimeout(() => {
      if (
        this.participant.connectionState !== "connected" &&
        this.appContext.retryPeers[this.userUUID]
      ) {
        this.rtc.retryConnection(this.userUUID, () => {});
        this.appContext.retryPeers[this.userUUID].count++;
        this.appContext.retryPeers[this.userUUID].message = `Retrying(${
          this.appContext.retryPeers[this.userUUID].count
        })`;
        this.retryConnection();
      }
    }, 10000);
  }

  getUUID() {
    return this.userUUID;
  }

  getJSON() {
    return this.participant;
  }

  newMessageListen() {
    return this.newMessageObs;
  }

  onRename() {
    // Code here
  }

  removeParticipant(kind = "block") {
    // Code here
    this.rtc.removeParticipant(this.userUUID, kind);
    console.log("removeParticipant");
  }

  handleUserStateChange(userStateData) {
    try {
      const {
        changes: { data, type },
        userUUID,
      } = userStateData;

      switch (type) {
        case "av-change":
          const { micActive, videoActive } = data;
          this.participant.state.micActive = micActive;
          this.participant.state.videoActive = videoActive;
          break;

        case "profile-change":
          const { imageID, imageType, isDelete } = data;

          if (isDelete) {
            this.participant.profile = "";
            return;
          }

          // get image
          this.apiService.getImage({ imageID, imageType }).subscribe({
            next: (data: any) => {
              const {
                image: { base64 },
              } = data;
              if (base64) {
                this.participant.profile = base64;
              }
            },
            error: (err) => {
              console.error(err);
            },
          });

          if (userStateData.changes?.data?.profile) {
            this.participant.profile = userStateData.changes?.data?.profile;
          } else {
            this.participant.profile = "";
          }
          break;

        case "name-change":
          this.userName = data || this.userName;
          this.participant.userName = this.userName;
          break;

        case "cohost-created":
          this.appContext.currentMeeting.cohost = userStateData.changes.data;
          break;

        case "meeting-update":
          this.appContext.currentMeeting.meetingName =
            data || this.appContext.currentMeeting.meetingName;
          break;

        default:
          break;
      }
    } catch (e) {
      console.log(e);
    }
  }

  reset() {
    this.peermanager.reset(this.userUUID);
    this.subscribers.map((sub) => sub && sub.unsubscribe());
  }

  makeHost(userUUID) {
    this.meetingFacade.makeHost(userUUID);
  }

  toggleAV(type) {
    // self user can't mute others. host can
    if (
      this.appContext.currentMeeting.createdby ==
      this.meetingFacade.selfUser.userUUID
    ) {
      console.log("[ToggleAV] toggle AV participant", this.userUUID, type);
      // if (type == 'video') {
      //   this.participant.state.videoActive = !this.participant.state.videoActive
      // } else {
      //   this.participant.state.micActive = !this.participant.state.micActive
      // }
      // this.dispatchOutgoing('toggleAV');
      this.rtc.hostChangeState(
        { type: "toggle-av", userUUID: this.userUUID, toggleType: type },
        function () {}
      );
      this.userStateChangeObs.next(this.participant);
    }
  }

  dispatchOutgoing() {
    console.log(this.meetingUUID, this.participant);
  }

  isSelf() {
    return false;
  }

  waveHand() {
    this.logger.info(
      "UI",
      `Clicked on Hand wave icon ${this.participant.userName}`
    );
    this.isWavingHand = !this.isWavingHand;
    this.rtc.waveHand(this.isWavingHand);
  }

  async createAudioMeter(stream) {
    return;
    if (this.appContext.audioMeters[this.userUUID]) {
      this.appContext.audioMeters[this.userUUID].suspend();
      delete this.appContext.audioMeters[this.userUUID];
    }

    const audioContext = new AudioContext();
    audioContext.onstatechange = (event: any) => {};

    await audioContext.audioWorklet.addModule(
      "/assets/meter-worklet-processor.js"
    );
    const node = new AudioWorkletNode(audioContext, "meter-worklet-processor");
    let microphone = audioContext.createMediaStreamSource(stream);

    node.onprocessorerror = (event) => {
      console.error("process error", event);
      this.logger.info("UI", `Onprocessorerror - error creating audio meter`, {
        event: event.target,
      });
    };

    node.port.onmessage = (event) => {
      if (event.data.volume) {
        let audioLevel = event.data.volume;
        this.audioLevel = Number(audioLevel);
        this.cd.detectChanges();
      }
    };

    node.port.onmessageerror = (event) => {
      console.log("+++++ erro event", event);
    };

    this.appContext.audioMeters[this.userUUID] = audioContext;

    microphone.connect(node).connect(audioContext.destination);
  }
}
