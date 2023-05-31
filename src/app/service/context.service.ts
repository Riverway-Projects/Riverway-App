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
import { Participant } from "src/app/controller/participant";
import { Meeting } from "../controller/meeting";
import { MeetingDialogComponent } from "../meeting-dialog/meeting-dialog.component";

@Injectable({
  providedIn: "root",
})
export class ContextService {
  rtcServerConnected = false;
  joinNotify = new Audio();
  peermanager: any;
  meetingCheckData: any;
  servers = {
    iceServers: [
      {
        urls: [
          "turn:turn.riverway.in:3478",
          "turn:turn.riverway.in:5349",
          "stun:stun.riverway.in:3478",
          "stun:stun.riverway.in:5349",
        ],
        username: "riverway",
        credential: "Apollo13",
      },
    ],
  };

  totalChats: number = 0;
  groupChats: number = 0;
  meetingChats: number = 0;
  individualChats: number = 0;
  currentDeviceFinger = null;
  currentSocketID = null;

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

  diffLayout = true;
  showLoader = false;
  callingDialogRef;
  incomingDialogRef;

  isOnline = false;

  // otu: "";
  joinEventLink: string;

  allUsersObj: any = {};
  allUsers: any = [];
  usersWithPeerID: any = {};
  messagesHistory: any = {};
  eventCreatorDetail: any = {};
  groupMessagesHistory: any = [];
  currentActivePath;
  currentActivePathIndex;
  filteredEvents = [];
  joiningLogs: any = {};

  sidebarActive: Boolean = true;

  eventList: [];
  enumeratedDevices: any = {};

  // behaviors
  joinEventTrigger = new BehaviorSubject("");
  changeRouteTrigger = new BehaviorSubject("");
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

  // one to one call details
  singleConnection = {
    audioOnGoing: false,
    videoOnGoing: false,
    peer_connection: null,
    localVideo: null,
    remoteVideo: null,
    localStream: null,
    enabledMic: true,
    enabledVideo: false,
  };

  // group call details
  groupConnections = {
    localVideo: null,
    localStream: null,
    audioOnGoing: false,
    videoOnGoing: false,
    connections: {},
    elementsContainer: {},
    videoElements: {},
    enabledVideo: false,
  };

  groupCallOngoing = false; // to indicate ongoing group call
  groupCallJoin = false; // flag to show join button in current selected.ts component
  disconnectedGroupCall = false; // when a user disconnects group call - to poll whether there's ongoing call

  // caller in case of one to one
  callerDetails: any;

  groupCallerDetails: any;

  // meeting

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

  screenshareStream = null;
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
  localStream: any;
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

  selfUserRef: any = {};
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
  audioMeters = {};

  constructor(
    private rtc: RtcService,
    private route: Router,
    private logger: LoggerService,
    private message: NzMessageService,
    private platform: Platform,
    private notification: NzNotificationService,
    private primeMsgService: MessageService // @Inject(RollbarService) private rollbar: Rollbar
  ) {
    this.singleConnection.peer_connection = new RTCPeerConnection(this.servers);
    this.joinNotify.src = "assets/audio/doorbell.mp3";
    this.joinNotify.load();
    this.cWindow.appContext = this;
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

  copyInvite(data: any) {
    try {
      let meetingLink =
        document.location.origin + "/joinconference?otum=" + data.otum;
      let meetingName = data.meetingName;
      let conferenceTopic = _.capitalize(meetingName);
      let shareLinkTemplate = `*${
        this.currentUser.userName
      }* is inviting you to join *${conferenceTopic}*.\n\nDate: ${moment(
        data.scheduleMeetStart
      ).format("ll")}\nTime: ${moment(data.scheduleMeetStart).format(
        "h:mm a"
      )} - ${moment(data.scheduleMeetEnd).format(
        "h:mm a"
      )}\nJoin using link: \n${meetingLink}\n\nJoin using Conference Code: *${
        data.otum
      }*`;

      console.log(
        data.date,
        data.scheduleMeetDate,
        data.start || data.scheduleMeetStart
      );
      let timezone = `\nUTC: ${moment
        .utc(data.scheduleMeetStart)
        .format("DD MMM YYYY h:mm a")} to ${moment
        .utc(data.scheduleMeetEnd)
        .format("h:mm a")}\nIST: ${moment
        .utc(data.scheduleMeetStart)
        .tz("Asia/Calcutta")
        .format("DD MMM YYYY h:mm a")} to ${moment
        .utc(data.scheduleMeetEnd)
        .tz("Asia/Calcutta")
        .format("h:mm a")}\nEST: ${moment
        .utc(data.scheduleMeetStart)
        .tz("America/New_York")
        .format("DD MMM YYYY h:mm a")} to ${moment
        .utc(data.scheduleMeetEnd)
        .tz("America/New_York")
        .format("h:mm a")}`;

      shareLinkTemplate = shareLinkTemplate + "\n" + timezone;

      if (data.kind == "copy-clipboard") {
        let $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(shareLinkTemplate).select();
        document.execCommand("copy");
        $temp.remove();

        this.showSnackBar("success", `Copied To Clipboard`, 2000);
      } else if (data.kind == "iOS") {
        window.open(
          `https://apps.apple.com/us/app/unlimitedmeetings/id1545107625`
        );
      } else if (data.kind == "whatsapp") {
        window.open(
          `https://api.whatsapp.com/send?text=${encodeURIComponent(
            shareLinkTemplate
          )}`
        );
      } else if (data.kind == "twitter") {
        window.open(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(
            shareLinkTemplate
          )}`
        );
      } else if (data.kind == "gmail") {
        if (!this.platform.ANDROID && !this.platform.IOS) {
          window.open(`https://mail.google.com/mail/u/0/?fs=1
          &body=${encodeURIComponent(shareLinkTemplate)}&tf=cm`);
          // &su=*${this.appContext.currentUser.userName}* is inviting you to join *${conferenceTopic}*
        } else if (this.platform.ANDROID || this.platform.IOS) {
          window.open(
            `mailto:?subject=&body=${encodeURIComponent(shareLinkTemplate)}`
          );
        }
      } else if (data.kind == "sms") {
        window.open(`sms:?=&body=${encodeURIComponent(shareLinkTemplate)}`);
      } else if (data.kind == "copy-link") {
        var $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(meetingLink).select();
        document.execCommand("copy");
        $temp.remove();
        this.showSnackBar("success", `Link Copied To Clipboard`, 2000);
      } else if (data.kind == "copy-code") {
        var $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(data.otum).select();
        document.execCommand("copy");
        $temp.remove();
        this.showSnackBar(
          "success",
          `Conference Code Copied To Clipboard`,
          2000
        );
      } else if(data.kind == 'return-template') {
        return encodeURIComponent(shareLinkTemplate);
      }

      this.logger.info(
        "UI",
        `User=>'${this.currentUser.userName}' Shared a invite through ${data.kind} in the meeting => '${data.meetingName}'`,
        {
          meetingData: this.currentMeeting,
          currentUser: this.currentUser,
          shareLinkTemplate: shareLinkTemplate,
        },
        data.meetingUUID
      );
    } catch (error) {
      this.logger.error(
        "UI",
        "Angular exception handler inside shareLink() in meeting-dialog.component",
        error,
        data.meetingUUID
      );
    }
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

  viewSSNotification(data?: any, cb?: any) {
    this.primeMsgService.add({
      key: "viewSS",
      data: {
        userName: data.userName,
      },
      severity: data.type || "info",
      summary: data.title,
      detail: data.body,
      life: data.duration,
      styleClass: "custom-message",
      contentStyleClass: `custom-message-content is sharing screen.To access the shared content, please click on "View".`,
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
        iceServers: [ ...this.servers.iceServers ],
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
    const regex = /(-|:|(\.\d{3}))/g 
    urlParts.push('https://calendar.google.com/calendar/render?action=TEMPLATE');
    urlParts.push('text=' + encodeURIComponent(data.meetingName));
    urlParts.push('dates=' + encodeURIComponent(data.startTime) + '%2F' + encodeURIComponent(data.endTime));
    urlParts.push('details=' + data.details);
    urlParts.push('ctz=' + "UTC");
    this.openUrl(urlParts.join('&'));
  }

  openUrl(url, target = '_blank') {
    if (this.secureUrl(url)) {
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      window.open(url, target).focus();
    }
  }

  secureUrl(url, throwError = true) {
    if (url.match(/((\.\.\/)|(\.\.\\)|(%2e%2e%2f)|(%252e%252e%252f)|(%2e%2e\/)|(%252e%252e\/)|(\.\.%2f)|(\.\.%252f)|(%2e%2e%5c)|(%252e%252e%255c)|(%2e%2e\\)|(%252e%252e\\)|(\.\.%5c)|(\.\.%255c)|(\.\.%c0%af)|(\.\.%25c0%25af)|(\.\.%c1%9c)|(\.\.%25c1%259c))/gi)) {
      if (throwError) {
        console.error('Seems like the generated URL includes at least one security issue and got blocked. Please check the calendar button parameters!');
      }
      return false;
    } else {
      return true;
    }
  }
}
