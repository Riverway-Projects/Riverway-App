import { Injectable } from "@angular/core";
import { Router } from "@angular/router";

import * as Bowser from "bowser";
import { Observable } from "rxjs";
import { BehaviorSubject } from "rxjs";
import { NzMessageService } from "ng-zorro-antd/message";
import * as _ from "lodash";
import { RtcService } from "./rtc.service";
import { LoggerService } from "./../service/logger/logger.service";
import { NzNotificationService } from "ng-zorro-antd/notification";
import { Platform } from "@angular/cdk/platform";
import * as moment from "moment";
import { MessageService } from "primeng/api";
import { environment } from "src/environments/environment";
import { Meeting } from "../controller/meeting";
import { MeetingDialogComponent } from "../meeting-dialog/meeting-dialog.component";
import { TourService } from "ngx-ui-tour-ngx-bootstrap";
import { tour } from "../tour";
import { JPeer } from "../controller/janus/jpeer";
import { PeertoPeerManager } from "../controller/peertopeermanager";
import { SelfUser } from "../controller/selfuser";

@Injectable({
  providedIn: "root",
})
export class ContextService {
  rtcServerConnected = false;
  joinNotify = new Audio();
  peermanager: PeertoPeerManager;
  meetingCheckData: any;
  servers: any = {
    iceTransportPolicy: "all",
    rtcpMuxPolicy: "negotiate",
    iceServers: [
      {
        urls: environment.iceServers,
        username: environment.iceUser,
        credential: environment.icePassword,
      },
    ],
  };

  totalChats: number = 0;
  individualChats: number = 0;
  isMobile = false;
  sidebar = false;
  logs: any = [];
  logsInterval;
  token = "";
  newEvent = {
    username: "",
    roomname: "",
  };
  currentUser = null;
  eventData = null;
  userToken = "";
  socketToken = null;
  displayPicture = null;
  jpeer: JPeer = null;

  showLoader = false;
  isOnline = false;

  allUsersObj: any = {};
  joiningLogs: any = {};

  sidebarActive: Boolean = true;

  eventList: [];
  enumeratedDevices: any = {};

  // behaviors
  scheduleMeetingTrigger = new BehaviorSubject("");
  globalChatTrigger = new BehaviorSubject("");
  sidebarEvents = new BehaviorSubject("");
  showParticipantWindow = new BehaviorSubject("");
  createJoinMeetingDialog = new BehaviorSubject({});
  createMeetingDialogTrigger = new BehaviorSubject("");
  getUsersTrigger = new BehaviorSubject("");
  getMeetingsTrigger = new BehaviorSubject("");
  restartMeetingTrigger = new BehaviorSubject("");
  groupEditTrigger = new BehaviorSubject("");
  groupDeleteTrigger = new BehaviorSubject("");
  restartMeetingDialog = new BehaviorSubject("");
  checkTrigger = new BehaviorSubject("");
  verifyEmailTrigger = new BehaviorSubject("");
  tipScreenTrigger = new BehaviorSubject("");
  toggleAVPending = false;

  // tracker related observables
  currentlocation = new BehaviorSubject<any>(null);
  stopEmitLocation = new BehaviorSubject<string>("");

  hmark = {};
  iotadmin = false;
  selfUserCurLoc;
  lastandroidUpdatedTime: any;
  showMeetingInvite = false;
  inviteMeetingDetails: any = null;

  // current selected user (friend)
  currentSelectedUser = null;
  cWindow: any = window;
  showDebugWindow: any = false;

  meetingJoinee = null;
  meetingData;
  meetingHost = {
    userName: "",
    topic: "",
  };
  meetings: any = {
    ref: null,
    participants: {},
    localStream: null,
    localVideo: null,
    screenShareStream: null,
    drawingStream: null,
    screenSharePeers: {},
    drawingBoardPeers: {},
  };

  screenshareStream: null | any = {};
  screensharePeerObj: any = {};
  screenshareEl = null;

  meetingsList = {};
  hostedMeetingsList = {};
  joinedMeetingsList = {};
  scheduledMeetingsList = [];
  currentMeeting: any;
  currentMeetingFacade: Meeting;
  currentMeetingDialog: MeetingDialogComponent;
  currentActiveMeeting: any;

  showJoinButton = false;
  meetingDialogsContainer;
  meetingType;
  participantsSpeakings = [];
  participantSpeakingTrigger;
  participantsSpeaking = Observable.create((observer) => {
    this.participantSpeakingTrigger = observer;
  });

  meetingDialogs = {};
  isMeetingsAvail = false;
  ongoingMeetingsCount = 0;
  previousMeetingsCount = 0;

  meetingsArray = [];
  recentMeetings = [];
  ongoingMeetings = [];
  hostedMeetings = [];
  meetingDialogsArray = [];
  newlyCreatedMeetings = [];
  scheduledMeetingsArray = [];

  isSceenShare = false;
  screenShareContainer;

  backend_peer: any;
  connectionClient: any;
  videos: any;
  localVideo: any;
  localStream: MediaStream | null;
  userIDTrackMap: any;
  areUsersSpeaking: Boolean = false;
  // selectedSpeakerType= "Active";
  headerComponent;
  userAVDevices = {};
  currentSelectedDevice: any = {
    mic: {
      deviceId: "default",
      label: "",
    },
    speaker: {
      deviceId: "default",
      label: "",
    },
    video: {
      deviceId: "default",
      label: "",
    },
  };
  allDeviceStreams: any = {};
  soundMeterObjs: any = {};

  selfUserRef: SelfUser;
  isShowScreenShare: Boolean = false;
  debugWindowRef = null;
  isActiveInMeeting = false;
  noTokenLogger = null;
  environment = environment.environment;
  debugParticipantCard = false;
  bandwidths = {
    auto: {
      bandwidth: 1000,
      width: 640,
      height: 480,
      frameRate: 30,
    },
    high: {
      bandwidth: 700,
      width: 480,
      height: 360,
      frameRate: 25,
    },
    mid: {
      bandwidth: 500,
      width: 320,
      height: 240,
      frameRate: 20,
    },
    low: {
      bandwidth: 200,
      width: 256,
      height: 144,
      frameRate: 15,
    },
    vlow: {
      bandwidth: 100,
      width: 160,
      height: 120,
      frameRate: 10,
    },
  };
  maxBandwidth = 1000;
  currentBandwidth = "auto";
  initialScreenBandWidth = 2000;
  reducePerUserBandwidth = 20; // initial bandwidth will be reduced by this percent for every new user

  audioCtx = null;
  audioLevelCtx = null;
  recorderDestination = null;
  audioCtxNodes = {};
  avConstraints = {
    video: {
      width: {
        max: 640,
      },
      height: {
        max: 480,
      },
      frameRate: {
        max: 30,
      },
    },
  };

  screenShareConstraints = {
    video: {
      width: 1280,
      height: 720,
    },
    audio: false,
  };

  retryPeers = {};
  showGlobalLoader = false;
  globalLoaderMsg: any = {};
  audioMeters = {};
  doorBellSound: any;
  skippedTour = [];
  editScheduleMeetingObj = null;
  isServer = true;
  avSelected = { videoKind: "withoutVideo", audioKind: false };
  globalABAudio: any;
  globalSS: any;

  constructor(
    private rtc: RtcService,
    private route: Router,
    private logger: LoggerService,
    private message: NzMessageService,
    private platform: Platform,
    private notification: NzNotificationService,
    public tourService: TourService,
    private primeMsgService: MessageService // @Inject(RollbarService) private rollbar: Rollbar
  ) {
    // this.singleConnection.peer_connection = new RTCPeerConnection(this.servers);
    this.joinNotify.src = "assets/audio/doorbell.mp3";
    this.joinNotify.load();
    this.cWindow.appContext = this;
    this.skippedTour = localStorage.getItem("skipTour")?.split(",") || [];
  }

  createMeetingPeer(userUUID, stream) {
    let peer: any = new RTCPeerConnection(this.servers);
    peer.userUUID = userUUID;

    if (stream) {
      stream.getTracks().forEach((track) => {
        let sender = peer.addTrack(track, stream);
        if (track.kind == "audio") {
          peer.audioSender = sender;
        } else if (track.kind == "video") {
          peer.videoSender = sender;
        }
      });

      return peer;
    }
  }

  resetMeetingPeer(peer, video?) {
    if (peer) {
      peer.ontrack = null;
      peer.oniceconnectionstatechange = null;
      peer.onsignalingstatechange = null;
      peer.onicegatheringstatechange = null;
      peer.onnegotiationneeded = null;
      peer.onconnectionstatechange = null;
      peer.onicecandidate = null;
      peer.close();

      if (video && video.srcObject) {
        video.srcObject.getTracks().forEach((t) => t.stop());
        video = null;
      }
    }
  }

  resetLocalMeeting() {}

  stopLocalStream() {
    if (this.localStream && this.localStream.getTracks().length > 0)
      this.localStream.getTracks().forEach((track) => track.stop());
  }

  removeUserFromEvent(userUUID) {
    // debugger;
    delete this.allUsersObj[userUUID];
  }

  showToast(level, summary, detail) {}

  sendLogs(logLevel = "info", status, message, obj) {
    // this.logger[logLevel ? logLevel : 'info'](status, message, obj);
    this.logs.push({ logLevel, status, message, obj });
    this.clearLogs();
  }

  clearLogs() {
    clearInterval(this.logsInterval);
    this.logsInterval = setInterval(() => {
      if (this.logger.connected) {
        let obj = this.logs.shift();
        if (obj)
          this.logger[obj && obj.logLevel ? obj.logLevel : "info"](
            obj.message,
            obj.obj
          );

        if (this.logs.length == 0) {
          clearInterval(this.logsInterval);
        }
      }
    }, 1000);
  }

  showSnackBar(type, message, duration, key?) {
    this.message[type](message, {
      nzDuration: duration,
      key: key,
    });
  }

  showJoiningLog(userName) {
    let messagID = this.message.loading(`${userName} is joining`, {
      nzDuration: 0,
    }).messageId;
    this.joiningLogs[userName] = messagID;
  }

  removeJoiningLog(userName) {
    if (this.joiningLogs[userName])
      this.message.remove(this.joiningLogs[userName]);
  }

  sendRollbar(message, data) {
    // Needs the rollbar object from the constructor.
    // this.rollbar.info(message, data);
  }

  parseUAgent() {
    return Bowser.getParser(window.navigator.userAgent);
  }

  getBrowser() {
    return this.parseUAgent().parseBrowser();
  }

  getOS() {
    return this.parseUAgent().parseOS();
  }

  getPeerConnection() {
    return {
      peer_connection: new RTCPeerConnection(this.servers),
    };
  }

  logoutUser() {
    if (this.currentActiveMeeting) this.currentActiveMeeting.disconnectUser();
    location.reload();
  }

  addTracksToPeer(peer, stream) {
    let senders = [];
    stream.getTracks().forEach((track) => {
      let sender = peer.addTrack(track, stream);
      senders.push(sender);
    });
    return senders;
  }

  addVideoTracksToPeer(peer, stream) {
    let senders = [];
    stream.getVideoTracks().forEach((track) => {
      let sender = peer.addTrack(track, stream);
      senders.push(sender);
    });
    return senders;
  }

  createSharePeer(displayStream, data, userUUID, kind) {
    console.log(
      "++++ CREATING SHARE PEER",
      displayStream,
      data,
      userUUID,
      kind,
      this.meetings.screenSharePeers
    );
    if (kind == "screen") {
      if (displayStream) {
        this.meetings.screenSharePeers[userUUID] = this.getPeerConnection();
        this.meetings.screenSharePeers[userUUID].peer_connection["userUUID"] =
          userUUID;
        this.addTracksToPeer(
          this.meetings.screenSharePeers[userUUID].peer_connection,
          displayStream
        );
      } else {
        this.meetings.screenSharePeers[userUUID] = this.getPeerConnection();
        this.meetings.screenSharePeers[userUUID].peer_connection["userUUID"] =
          userUUID;
      }
    } else if (kind == "drawing") {
      if (displayStream) {
        this.meetings.drawingBoardPeers[userUUID] = this.getPeerConnection();
        this.meetings.drawingBoardPeers[userUUID].peer_connection["userUUID"] =
          userUUID;
        this.addTracksToPeer(
          this.meetings.drawingBoardPeers[userUUID].peer_connection,
          displayStream
        );
      } else {
        this.meetings.drawingBoardPeers[userUUID] = this.getPeerConnection();
        this.meetings.drawingBoardPeers[userUUID].peer_connection["userUUID"] =
          userUUID;
      }
    }
  }

  playNotification(tone?) {
    try {
      let joinNotify = new Audio();
      joinNotify.src = tone ? tone : "assets/audio/doorbell.mp3";
      joinNotify.load();
      joinNotify.play();
    } catch (err) {
      this.logger.error(
        "Facade",
        "Unhandled exception inside playNotification( ) in context.service.ts",
        {
          currentUser: this.currentUser,
          meetingDetails: this.currentMeeting,
          error: err,
        }
      );
    }
  }

  addToUIRTCTest(event, data) {
    let div = document.createElement("div");
    div.className = "message";

    let span = document.createElement("span");
    span.className = "eventName";
    span.innerText = event;
    div.appendChild(span);

    let p = document.createElement("p");
    p.className = "body";
    p.innerText = JSON.stringify(data);
    div.appendChild(p);

    document.getElementById("rtcMessages").appendChild(div);
  }

  generateInvite(data: any, encode = true) {
    const { meetingName, scheduleMeetStart, scheduleMeetEnd, otum, meeting } =
      data;
    let meetingLink = `${document.location.origin}/joinconference?otum=${otum}`;

    let conferenceTopic = _.capitalize(meetingName);
    let shareLinkTemplate = `${
      this.currentUser.userName
    } is inviting you to join ${conferenceTopic}.\n\nDate: ${moment(
      scheduleMeetStart
    )
      .tz(meeting.tz_label)
      .format("ll")} (${meeting.tz_abbr})${meeting.tz_ext}\nTime: ${moment(
      scheduleMeetStart
    )
      .tz(meeting.tz_label)
      .format("h:mm a")} - ${moment(scheduleMeetEnd)
      .tz(meeting.tz_label)
      .format(
        "h:mm a"
      )}\n\nJoin using link: ${meetingLink}\nJoin using Conference Code: ${otum}`;

    let timezone = `\nUTC:${this.getHumanTime(
      scheduleMeetStart,
      "UTC"
    )} to ${this.getHumanTime(scheduleMeetEnd, "UTC")}${
      encode ? "<br>" : "\n"
    }IST: ${this.getHumanTime(
      scheduleMeetStart,
      "Asia/Calcutta"
    )} to ${this.getHumanTime(scheduleMeetEnd, "Asia/Calcutta")}${
      encode ? "<br>" : "\n"
    }EST: ${this.getHumanTime(scheduleMeetStart, "EST")} to ${this.getHumanTime(
      scheduleMeetEnd,
      "EST"
    )}`;

    shareLinkTemplate = shareLinkTemplate + "\n" + timezone;

    if (encode) return encodeURIComponent(shareLinkTemplate);
    else return shareLinkTemplate;
  }

  getHumanTime(time, tz) {
    return moment(time).tz(tz).format("DD MMM YYYY h:mm a");
  }

  showNotification(data?: any, cb?: any) {
    if (!data) this.notification.remove();

    this.notification
      .create(data.type || "info", data.title, data.body, {
        nzDuration: data.duration,
        nzPlacement: data.placement || "topRight",
      })
      .onClick.subscribe(cb);
  }

  showMessageNotification(data?: any, cb?: any) {
    this.primeMsgService.add({
      key: "message",
      data: {
        timestamp: data.timestamp,
        duration: data.duration,
        msgId: data.msgId,
        messageData: data.messageData,
      },
      severity: data.type || "info",
      summary: data.title,
      detail: data.body,
      life: data.duration,
      styleClass: "custom-message",
      contentStyleClass: `custom-message-content ${data.msgId}`,
    });

    return data.msgId;
  }

  formatOtum(otum: string = "") {
    return Array.from(otum).reduce(
      (a: string, i, id) =>
        id + 4 <= otum.length && id != 0 && id % 3 == 0 ? a + " " + i : a + i,
      ""
    );
  }

  removeTokenFromMeetingData(meeting) {
    return { ...meeting, meetingToken: undefined };
  }

  checkTURNServer(timeout = 5000) {
    return new Promise(async (resolve, reject) => {
      setTimeout(function () {
        if (promiseResolved) return;
        resolve(false);
        promiseResolved = true;
      }, timeout || 5000);

      let promiseResolved = false;
      let myPeerConnection = window.RTCPeerConnection;
      let pc = new myPeerConnection({
        iceServers: [...this.servers.iceServers],
      });
      pc.createDataChannel(""); //create a bogus data channel
      let sdp = await pc.createOffer();
      if (sdp.sdp.indexOf("typ relay") > -1) {
        // sometimes sdp contains the ice candidates...
        promiseResolved = true;
        resolve(true);
      }
      pc.setLocalDescription(sdp);
      pc.onicecandidate = function (ice) {
        //listen for candidate events
        if (
          promiseResolved ||
          !ice ||
          !ice.candidate ||
          !ice.candidate.candidate ||
          !(ice.candidate.candidate.indexOf("typ relay") > -1)
        )
          return;
        promiseResolved = true;
        resolve(true);
      };
    });
  }

  addEventToGoogleCalendar(data) {
    const urlParts = [];
    const regex = /(-|:|(\.\d{3}))/g;
    urlParts.push(
      "https://calendar.google.com/calendar/render?action=TEMPLATE"
    );
    urlParts.push("text=" + encodeURIComponent(data.meetingName));
    urlParts.push(
      "dates=" +
        encodeURIComponent(data.startTime) +
        "%2F" +
        encodeURIComponent(data.endTime)
    );
    urlParts.push("details=" + data.details);
    urlParts.push("ctz=" + data.ctz);
    this.openUrl(urlParts.join("&"));
  }

  openUrl(url, target = "_blank") {
    if (this.secureUrl(url)) {
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      window.open(url, target).focus();
    }
  }

  secureUrl(url, throwError = true) {
    if (
      url.match(
        /((\.\.\/)|(\.\.\\)|(%2e%2e%2f)|(%252e%252e%252f)|(%2e%2e\/)|(%252e%252e\/)|(\.\.%2f)|(\.\.%252f)|(%2e%2e%5c)|(%252e%252e%255c)|(%2e%2e\\)|(%252e%252e\\)|(\.\.%5c)|(\.\.%255c)|(\.\.%c0%af)|(\.\.%25c0%25af)|(\.\.%c1%9c)|(\.\.%25c1%259c))/gi
      )
    ) {
      if (throwError) {
        console.error(
          "Seems like the generated URL includes at least one security issue and got blocked. Please check the calendar button parameters!"
        );
      }
      return false;
    } else {
      return true;
    }
  }

  addGlobalMsg(msg, sub, kind) {
    this.globalLoaderMsg.msg = msg;
    this.globalLoaderMsg.sub = sub;
    this.globalLoaderMsg.kind = kind;
  }

  initTour(page, start = false) {
    if (!environment.enableTour) {
      return;
    }

    if (this.skippedTour.includes(page)) {
      return;
    }

    let ss = this.tourService.initialize(tour[page], {
      delayAfterNavigation: 300,
      endBtnTitle: "Skip Tour",
    });

    if (start) {
      this.tourService.start();
    }
  }

  skipTour(page = null) {
    if (!environment.enableTour) {
      return;
    }

    let currentStep: any = this.tourService.currentStep;
    if (!this.skippedTour.includes(page || currentStep.page)) {
      this.skippedTour.push(page || currentStep.page);
    }

    localStorage.setItem("skipTour", this.skippedTour.toString());
  }

  checkAndEndTour(page_i = null) {
    if (!environment.enableTour) {
      return;
    }

    if (this.tourService.currentStep) {
      const currentStep: any = this.tourService.currentStep;
      const { page } = currentStep;

      if (page == page_i) {
        this.tourService.end();
      }
    }
  }
}
