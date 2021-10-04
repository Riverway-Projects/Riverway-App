import { Injectable } from "@angular/core";
import { Router } from "@angular/router";

import * as Bowser from "bowser";
import { Observable } from "rxjs";
import { BehaviorSubject } from "rxjs";
// import * as DetectWebRTC from 'detectrtc';
import { NzMessageService } from 'ng-zorro-antd/message';

import { RtcService } from "./rtc.service";
import { LoggerService } from "./../service/logger/logger.service";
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
          "turn:116.203.199.95:3478",
          "turn:116.203.129.198:3478",
          "turn:116.203.180.250:3478",
        ],
        username: "riverway",
        credential: "Apollo13",
      },
    ]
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
  logsUI = [];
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

  diffLayout = true;
  showLoader = false;
  callingDialogRef;
  incomingDialogRef;

  isOnline = false;

  // otu: "";
  joinEventLink: string;

  allUsersObj: any = {};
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
  enumeratedDevices: any = {}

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
  showNotification = new BehaviorSubject("");
  restartMeetingTrigger = new BehaviorSubject("");
  meetingInviteTrigger = new BehaviorSubject("");
  groupEditTrigger = new BehaviorSubject("");
  groupDeleteTrigger = new BehaviorSubject("");
  restartMeetingDialog = new BehaviorSubject("");
  checkTrigger = new BehaviorSubject("");
  verifyEmailTrigger = new BehaviorSubject("");
  tipScreenTrigger = new BehaviorSubject("");
  exitevent = new BehaviorSubject<string>("");

  // tracker related observables
  markerTrigger = new BehaviorSubject<string>("");
  currentlocation = new BehaviorSubject<any>(null);
  stopEmitLocation = new BehaviorSubject<string>("");
  panAllUsers = new BehaviorSubject<string>("");
  userListUpdated = new BehaviorSubject("");
  eventName = new BehaviorSubject<string>("EVENT NAME");
  selfuserupdated =new BehaviorSubject(null);

  hmark = {};
  userDict = {};
  isAndroid = false;
  iotadmin = false;
  selfUserCurLoc;
  lastandroidUpdatedTime: any;
  groupCallCount = 0;
  groupCallMode: any;
  groupCallTimeout:any;

  map;
  mapCenter = [];
  viewUser:any;


  // current selected user (friend)
  currentSelectedUser = null;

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
    drawingBoardPeers: {}
  };

  screenshareStream = null;
  screenshareEl = null;

  meetingsList = {};
  hostedMeetingsList = {};
  joinedMeetingsList = {};
  ongoingMeetingsList = {};
  scheduledMeetingsList = {};
  currentMeeting: any;
  currentActiveMeeting: any;
  mapDirections: any;

  showJoinButton = false;
  meetingDialogsContainer;
  meetingType;
  participantsSpeakings = []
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
      deviceId: 'default',
      label: ''
    },
    speaker: {
      deviceId: 'default',
      label: ''
    }
  }
  allDeviceStreams: any = {}
  soundMeterObjs: any = {}

  selfUserRef: any = {};
  isShowScreenShare: Boolean = true;
  debugWindowRef = null

  constructor(
    private rtc: RtcService,
    private route: Router,
    private logger: LoggerService,
    private message: NzMessageService,
    // @Inject(RollbarService) private rollbar: Rollbar
  ) {
    this.singleConnection.peer_connection = new RTCPeerConnection(this.servers);
    this.joinNotify.src = "assets/audio/doorbell.mp3";
    this.joinNotify.load();
  }

  createMeetingPeer(userUUID, stream) {
    let peer: any = new RTCPeerConnection(this.servers);
    peer.userUUID = userUUID;

    if (stream) {
      stream
        .getTracks()
        .forEach((track) => {
          let sender = peer.addTrack(track, stream)
          if (track.kind == 'audio') {
            peer.audioSender = sender;
          } else if (track.kind == 'video') {
            peer.videoSender = sender;
          }
        }
        );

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
        video.srcObject.getTracks().forEach(t => t.stop());
        video = null;
      }
    }
  }

  resetLocalMeeting() {
  }

  stopLocalStream() {
    if (this.localStream && this.localStream.getTracks().length > 0)
      this.localStream.getTracks().forEach((track) => track.stop());
  }

  removeUserFromEvent(userUUID) {
    // debugger;
    delete this.allUsersObj[userUUID];
  }

  showToast(level, summary, detail) {
  }

  sendLogs(logLevel = 'info', status, message, obj) {
    // this.logger[logLevel ? logLevel : 'info'](status, message, obj);
    this.addLogsToUI(message);
    this.logs.push({ logLevel, status, message, obj });
    this.clearLogs();
  }

  clearLogs() {
    clearInterval(this.logsInterval);
    this.logsInterval = setInterval(() => {
      if (this.logger.connected) {
        let obj = this.logs.shift();
        if (obj)
          this.logger[obj && obj.logLevel ? obj.logLevel : 'info'](obj.message, obj.obj);

        if (this.logs.length == 0) {
          clearInterval(this.logsInterval);
        }
      }
    }, 1000)
  }

  showSnackBar(type, message, duration, key?) {
    this.message[type](message, {
      nzDuration: duration,
      key: key
    });
  }

  showJoiningLog(userName) {
    let messagID = this.message.loading(`${userName} is joining`, { nzDuration: 0 }).messageId;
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

  addLogsToUI(msg = "", highlight = false) {
    if (location.href.indexOf("meet.riverway.in") < 0) {
      this.logsUI.push({ msg: msg.trim(), highlight });
    }
  }

  parseUAgent() {
    return Bowser.getParser(window.navigator.userAgent)
  }

  getBrowser() {
    return this.parseUAgent().parseBrowser();
  }

  getOS() {
    return this.parseUAgent().parseOS();
  }

  getPeerConnection() {
    return {
      peer_connection: new RTCPeerConnection(this.servers)
    }
  }

  logoutUser() {
    if (this.currentActiveMeeting)
      this.currentActiveMeeting.disconnectUser();
    location.reload();
  }

  addTracksToPeer(peer, stream) {
    let senders = [];
    stream.getTracks().forEach(track => {
      let sender = peer.addTrack(track, stream);
      senders.push(sender);
    });
    return senders;
  }

  addVideoTracksToPeer(peer, stream) {
    let senders = [];
    stream.getVideoTracks().forEach(track => {
      let sender = peer.addTrack(track, stream);
      senders.push(sender);
    });
    return senders;
  }

  createSharePeer(displayStream, data, userUUID, kind) {
    console.log("++++ CREATING SHARE PEER", displayStream, data, userUUID, kind, this.meetings.screenSharePeers);
    if (kind == 'screen') {
      if (displayStream) {
        this.meetings.screenSharePeers[userUUID] = this.getPeerConnection();
        this.meetings.screenSharePeers[userUUID].peer_connection['userUUID'] = userUUID;
        this.addTracksToPeer(this.meetings.screenSharePeers[userUUID].peer_connection, displayStream);
      } else {
        this.meetings.screenSharePeers[userUUID] = this.getPeerConnection();
        this.meetings.screenSharePeers[userUUID].peer_connection['userUUID'] = userUUID;
      }
    } else if (kind == 'drawing') {
      if (displayStream) {
        this.meetings.drawingBoardPeers[userUUID] = this.getPeerConnection();
        this.meetings.drawingBoardPeers[userUUID].peer_connection['userUUID'] = userUUID;
        this.addTracksToPeer(this.meetings.drawingBoardPeers[userUUID].peer_connection, displayStream);
      } else {
        this.meetings.drawingBoardPeers[userUUID] = this.getPeerConnection();
        this.meetings.drawingBoardPeers[userUUID].peer_connection['userUUID'] = userUUID;
      }
    }
  }

  playNotification(tone?) {
    try {
      let joinNotify = new Audio();
      joinNotify.src = tone ? tone : 'assets/audio/doorbell.mp3';
      joinNotify.load();
      joinNotify.play();
    } catch (err) {
      this.logger.error("Fascade", "Unhandled exception inside playNotification( ) in context.service.ts",
        { currentUser: this.currentUser, meetingDetails: this.currentMeeting, error: err });
    }
  }

  addToUIRTCTest(event, data) {
    let div = document.createElement('div');
    div.className = 'message';

    let span = document.createElement('span');
    span.className = 'eventName';
    span.innerText = event;
    div.appendChild(span);

    let p = document.createElement('p');
    p.className = 'body';
    p.innerText = JSON.stringify(data);
    div.appendChild(p);

    document.getElementById("rtcMessages").appendChild(div);
  }
}
