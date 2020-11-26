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
  joinNotify = new Audio();
  servers = {
    iceServers: [
      {
        urls: "turn:18.220.153.122:3478",
        // urls: [
        //   "stun:stun.l.google.com:19302",
        //   "stun:stun1.l.google.com:19302",
        //   "stun:stun2.l.google.com:19302",
        //   "stun:stun3.l.google.com:19302",
        //   "stun:stun4.l.google.com:19302",
        // ],
        username: "riverway",
        credential: "Apollo13",
      },
    ],
    configuration: {
      offerToReceiveAudio: true,
      offerToReceiveVideo: true
    },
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

  eventCreatorDetail: any = {};
  otu: "";
  allUsersObj: any = {};
  usersWithPeerID = {};
  messagesHistory: any = {};
  groupMessagesHistory: any = [];
  currentActivePath;
  currentActivePathIndex;
  filteredEvents = [];

  sidebarActive = true;

  eventList: [];

  // behaviors
  joinEventTrigger = new BehaviorSubject("");
  changeRouteTrigger = new BehaviorSubject("");
  scheduleMeetingTrigger = new BehaviorSubject("");
  globalChatTrigger = new BehaviorSubject("");
  sidebarEvents = new BehaviorSubject("");
  createJoinMeetingDialog = new BehaviorSubject({});
  createMeetingDialogTrigger = new BehaviorSubject("");
  getUsersTrigger = new BehaviorSubject("");
  getMeetingsTrigger = new BehaviorSubject("");
  showNotification = new BehaviorSubject("");
  restartMeetingTrigger = new BehaviorSubject("");
  meetingInviteTrigger = new BehaviorSubject("");
  restartMeetingDialog = new BehaviorSubject("");
  checkTrigger = new BehaviorSubject("");
  verifyEmailTrigger = new BehaviorSubject("");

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

  meetingsList = {};
  hostedMeetingsList = {};
  joinedMeetingsList = {};
  ongoingMeetingsList = {};
  scheduledMeetingsList = {};
  currentActiveMeeting: any;

  showJoinButton = false;
  meetingDialogsContainer;
  meetingType;
  participantsSpeakings = []
  participantSpeakingTrigger;
  participantsSpeaking = Observable.create((observer) => {
    this.participantSpeakingTrigger = observer;
  });

  meetingDialogs = {};
  meetingDialogsArray = [];
  isMeetingsAvail = false;
  ongoingMeetingsCount = 0;
  previousMeetingsCount = 0;

  meetingsArray = [];
  recentMeetings = [];
  ongoingMeetings = [];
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

  // isScreenSharingSupported = DetectWebRTC.isScreenCapturingSupported;

  userAVDevices = {};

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

  setup_local_media(callback: any, status, callmode) {
    if (this.singleConnection.localStream != null) {
      if (callback) callback();
      return;
    }

    let video = this.singleConnection.localVideo.nativeElement;

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      video.muted = true;
      let audio_constraint = {
        sampleRate: 48000,
        channelCount: 2,
        volume: 1.0,
        echoCancellation: true,
        autoGainControl: true,
      };

      let constraints = {
        audio: { ...audio_constraint },
        video: {
          width: { min: 400, ideal: 1080 },
          height: { min: 640, ideal: 1920 },
          frameRate: 30,
        },
      };

      navigator.mediaDevices
        .getUserMedia(constraints)
        .then((stream) => {
          this.singleConnection.localStream = stream;

          if (callmode == "audio") {
            stream.getVideoTracks()[0].enabled = false;
          } else {
            this.singleConnection.enabledVideo = true;
          }

          stream
            .getTracks()
            .forEach((track) =>
              this.singleConnection.peer_connection.addTrack(track, stream)
            );

          video.srcObject = stream;
          if (status == "accept") {
            this.rtc.callAccept({
              callStatus: "accept",
              callMode: callmode,
              call: "",
            });
          } else if (status == "makeCall") {
            if (this.callingDialogRef.componentInstance) {
              this.callingDialogRef.componentInstance.status = "Ringing . . .";
              this.rtc.makeCall(
                this.currentSelectedUser["userUUID"],
                callmode,
                "single"
              );
            }
          }
        })
        .catch((er) => {
          console.log(er);
        });
    }
  }

  setup_local_media_group(callback: any, status, callmode) {
    if (this.groupConnections.localStream != null) {
      if (callback) callback();
      return;
    }

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      let audio_constraint = {
        sampleRate: 48000,
        channelCount: 2,
        volume: 1.0,
        echoCancellation: true,
        autoGainControl: true,
      };

      let constraints = {
        audio: { ...audio_constraint },
        video: {
          width: { min: 640, ideal: 1920 },
          height: { min: 400, ideal: 1080 },
        },
      };

      navigator.mediaDevices
        .getUserMedia(constraints)
        .then((stream) => {
          if (callmode == "audio") {
            stream.getVideoTracks()[0].enabled = false;
          } else {
            this.groupConnections.enabledVideo = true;
          }

          this.groupConnections.localVideo.srcObject = stream;
          this.groupConnections.localVideo.muted = true;
          this.groupConnections.localStream = stream;

          Object.keys(this.allUsersObj).map(userUUID => {
            this.createGroupPeer(this.allUsersObj[userUUID], userUUID);
          })

          if (status == "accept") {
            if (callmode == "audio") {
              this.rtc.groupCallAccept({
                roomname: this.eventData["eventUUID"],
                callerId: this.currentUser["userUUID"],
              });
            } else {
              this.rtc.groupCallAccept({
                roomname: this.eventData["eventUUID"],
                callerId: this.currentUser["userUUID"],
              });
            }
          }

          if (status == "join") {
            this.rtc.joinGroup({ channel: this.eventData["eventUUID"] });
          }

          if (status == "makeCall") {
            if (callmode == "audio") {
              this.rtc.makeCall(this.eventData["eventUUID"], "audio", "Group");
            } else {
              this.rtc.makeCall(this.eventData["eventUUID"], "video", "Group");
            }
          }
        })
        .catch((e) => {
          console.log("+++ error", e.message, e);
        });
    }
  }

  getIndexOfUser(userUUID) {
  }

  logoutUser() {
    if (this.currentActiveMeeting)
      this.currentActiveMeeting.disconnectUser();
    location.reload();
  }

  resetSingleConnection() {
    if (this.singleConnection && this.singleConnection.peer_connection) {
      this.singleConnection.peer_connection.ontrack = null;
      this.singleConnection.peer_connection.oniceconnectionstatechange = null;
      this.singleConnection.peer_connection.onsignalingstatechange = null;
      this.singleConnection.peer_connection.onicegatheringstatechange = null;
      this.singleConnection.peer_connection.onnegotiationneeded = null;
      this.singleConnection.peer_connection.close();
      this.singleConnection.peer_connection = null;
    }

    if (this.singleConnection && this.singleConnection.localStream) {
      this.singleConnection.localStream
        .getTracks()
        .forEach((track) => track.stop());
    }

    this.singleConnection = {
      audioOnGoing: false,
      videoOnGoing: false,
      peer_connection: new RTCPeerConnection(this.servers),
      localVideo: null,
      remoteVideo: null,
      localStream: null,
      enabledVideo: false,
      enabledMic: true,
    };

    this.callerDetails = null;
  }

  resetGroupConnection(self, to, remove, peer_id, showAll) {
    let connections = this.groupConnections.connections;
    let otherVideoElements = this.groupConnections.videoElements;

    if (self) {
      if (this.groupConnections.localStream)
        this.groupConnections.localStream
          .getTracks()
          .forEach((stream) => stream.stop());

      Object.keys(connections).map((userID) => {
        if (connections[userID] && connections[userID].peer_connection) {
          this.groupConnections.connections[
            userID
          ].peer_connection.ontrack = null;
          this.groupConnections.connections[
            userID
          ].peer_connection.oniceconnectionstatechange = null;
          this.groupConnections.connections[
            userID
          ].peer_connection.onsignalingstatechange = null;
          this.groupConnections.connections[
            userID
          ].peer_connection.onicegatheringstatechange = null;
          this.groupConnections.connections[
            userID
          ].peer_connection.onnegotiationneeded = null;
          this.groupConnections.connections[userID].peer_connection.close();
          this.groupConnections.connections[
            userID
          ].peer_connection = new RTCPeerConnection(this.servers);
        }
      });

      Object.keys(otherVideoElements).map((userUUID) => {
        let videoElement = otherVideoElements[userUUID].querySelector("video");
        if (videoElement && videoElement.srcObject) {
          let stream = videoElement.srcObject;
          let tracks = stream.getTracks();
          tracks.forEach(function (track) {
            track.stop();
          });
          videoElement.srcObject = null;
          videoElement.parentNode.removeChild(videoElement);
          delete this.groupConnections.videoElements[userUUID];
        }
      });

      this.groupConnections.localStream = null;
      this.groupCallerDetails = null;
      this.groupConnections.localVideo = null;
      this.groupConnections.localStream = null;
      this.groupCallOngoing = false;
      this.groupCallJoin = false;

      this.route.navigate(["/group"]);
    } else {
      let videoElement = otherVideoElements[to].querySelector("video");
      if (videoElement && videoElement.srcObject) {
        let tracks = videoElement.srcObject.getTracks();
        tracks.forEach(function (track) {
          track.stop();
        });
        videoElement.srcObject = null;
        videoElement.parentNode.parentNode.removeChild(videoElement.parentNode);
        delete this.groupConnections.videoElements[to];
      }

      if (connections[to] && connections[to].peer_connection) {
        this.groupConnections.connections[to].peer_connection.ontrack = null;
        this.groupConnections.connections[
          to
        ].peer_connection.oniceconnectionstatechange = null;
        this.groupConnections.connections[
          to
        ].peer_connection.onsignalingstatechange = null;
        this.groupConnections.connections[
          to
        ].peer_connection.onicegatheringstatechange = null;
        this.groupConnections.connections[
          to
        ].peer_connection.onnegotiationneeded = null;
        this.groupConnections.connections[to].peer_connection.close();
        this.groupConnections.connections[
          to
        ].peer_connection = new RTCPeerConnection(this.servers);
      }

      delete connections[to];
    }
  }

  createVideoParentElement(name, userID, callMode, isSelf = false) {
    var parent = document.createElement("div");
    parent.className = `parent_video_group ${callMode}-${userID.split("User:")[1]
      }`;

    var namebar = document.createElement("div");
    namebar.innerHTML = name;
    namebar.className = "namebar_group";

    var controls = document.createElement("div");
    controls.className = "controls_group";

    var microphoneMute = document.createElement("i");
    microphoneMute.title = "Mute audio";
    microphoneMute.className = `fa fa-microphone-slash`;
    // microphoneMute.addEventListener('click', e => {
    //   this.rtcService.muteGroupMic({ userUUID: userID })
    // });

    var videoMute = document.createElement("i");
    videoMute.title = "Turn off video";
    videoMute.className = `fa fa-video-slash`;
    // videoMute.addEventListener('click', e => {
    //   this.rtcService.muteGroupVideo({ userUUID: userID })
    //   videoMute.className += ' group_muted_control';
    // });

    var disconnect = document.createElement("i");
    disconnect.title = "Disconnect this user";
    disconnect.className = `fa fa-unlink`;
    // disconnect.addEventListener('click', e => {
    //   this.rtcService.disconectUserFromGroup({ userUUID: userID, mode: callMode })
    // });

    controls.append(microphoneMute);
    if (callMode == "video") controls.append(videoMute);
    controls.append(disconnect);

    parent.append(namebar);
    if (!isSelf) parent.append(controls);

    return parent;
  }

  createVideoElement() {
    var videoTag = document.createElement("video");
    videoTag.id = "video";
    videoTag.setAttribute("width", "30%");
    videoTag.setAttribute("height", "30%");
    videoTag.autoplay = true;
    videoTag.loop = true;
    videoTag.setAttribute("playsinline", "");
    return videoTag;
  }

  getUserIndexByUserUUID(userUUID) {
    // for (let i = 0; i < this.allUsers.length; i++) {
    //   if (this.allUsers[i].userUUID === userUUID) {
    //     return i;
    //   }
    // }
  }

  getCurrentSelectedUserIndex() {
    // for (let i = 0; i < this.allUsers.length; i++) {
    //   if (this.allUsers[i].userUUID === this.currentSelectedUser.userUUID) {
    //     return i;
    //   }
    // }
    return 0;
  }

  copyOTUtoClip(api) {
    api.generateOneTimeURL().subscribe((otu: any) => {
      let dummy = document.createElement("input");
      document.body.appendChild(dummy);
      let link = otu.OneTimeURL.replace(/\/app\?/, "?").replace(
        /staging3/g,
        "falcon"
      );
      dummy.value = link;
      dummy.select();
      document.execCommand("copy");
      document.body.removeChild(dummy);
    });
  }

  createGroupPeer(data, userUUID) {
    this.groupConnections.connections[userUUID] = {
      user: data,
      peer_connection: new RTCPeerConnection(this.servers),
    };

    this.groupConnections.localStream
      .getTracks()
      .forEach((track) =>
        this.groupConnections.connections[userUUID].peer_connection.addTrack(
          track,
          this.groupConnections.localStream
        )
      );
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

  stopStream(stream) {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
  }

  removeUserFromEvent(userUUID) {
    // debugger;
    delete this.allUsersObj[userUUID];
  }

  showToast(level, summary, detail) {
  }

  parseURL(url) {
    let currentPath = "";
    let userIndex = null;
    if (this.route.url.indexOf("/group") >= 0) {
      currentPath = "group";
      userIndex = null;
    } else if (this.route.url.indexOf("/chat") >= 0) {
      let splitted = this.route.url.split("/");
      currentPath = "ind";
      userIndex = splitted[2];
    } else {
      userIndex = null;
      currentPath = this.route.url;
    }

    return { currentPath, userIndex };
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
          this.logger[obj && obj.logLevel ? obj.logLevel : 'info'](obj.status, obj.message, obj.obj);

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
    } catch (e) {

    }
  }
}
