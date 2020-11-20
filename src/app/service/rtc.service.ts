import { Injectable } from "@angular/core";
import * as io from "socket.io-client";
import { Observable, Subject } from "rxjs";
import { Utility } from "src/assets/util";
import { environment } from './../../environments/environment';

@Injectable()
export class RtcService {
  private url;
  private socket: io;
  connected = false;
  waitForConnectionTrigger = new Subject();
  gotSocketIDTrigger;

  constructor() {
  }

  init(userID, meetingID) {
    let utility = new Utility();
    this.url = utility.getRTCSocketURL("rtc");

    let query:any = {}
    if (meetingID) {
      query.meetingID = meetingID;
    }

    if (userID) {
      query.userID = userID;
    }

    this.socket = io(this.url, {
      query
    });

    this.socket.newChatMessageObserver = {};
    this.socket.callRequestObserver = {};
    this.socket.callRequestObserverCM = {};
    this.socket.callAcceptObserver = {};
    this.socket.addPeerObserver = {};
    this.socket.userNotWillingNowToAttendCallObserver = {};
    this.socket.sessionDescriptionObserver = {};
    this.socket.acknowledgementObserver = {};
    this.socket.hangupObserver = {};
    this.socket.removePeerObserver = {};
    this.socket.removePeerListenGroup = {};
    this.socket.userBusyObserver = {};
    this.socket.Observer = {};
    this.socket.callholdObserver = {};
    this.socket.callunholdObserver = {};
    this.socket.triggerholdObserver = {};
    this.socket.groupSessionDescriptionListen = {};
    this.socket.groupAddPeerListen = {};
    this.socket.listenOnlineStatus = {};

    this.socket.on("connect", () => {
      console.log("RTC Socket Connected");
      this.connected = true;
      this.getUpdatedUsersList();
      this.waitForConnectionTrigger.next("connected");
    });

    this.socket.on("socketid_user", (data) => {
      // this.gotSocketIDTrigger.next(data);
    });

    this.socket.on("disconnect", (msg) => {
      console.log("RTC Socket disconnect called", msg);
      this.waitForConnectionTrigger.next("disconnected");
    });

    this.socket.on("reconnecting", () => {
      console.log("RTC Socket Reconnecting .... ");
    });

    this.socket.on("reconnect_error", () => {
      console.log("RTC Socket Reconnect ERROR !");
    });

    this.socket.on("reconnect_failed", () => {
      console.log("RTC Socket Reconnect FAILED !!!!!");
    });

    this.socket.on("version", (data) => {
      if (sessionStorage.getItem('version')) {
        return;
      }

      if (environment.version !== data.version) {
        location.reload(true);
        sessionStorage.setItem('version', 'true')
      }
    });
  }

  waitForConnection() {
    return Observable.create((observer) => {
      this.waitForConnectionTrigger = observer;
    });
  }

  userAdded = () => {
    return Observable.create(observer => {
      this.socket.on("UserAdded", message => {
        observer.next(message);
      });
    });
  };

  getSocketID() {
    return Observable.create((observer) => {
      this.gotSocketIDTrigger = observer;
    });
  }

  checkOnGoingCall(eventUUID) {
    // this.socket.emit("checkongoingcall", { eventUUID: eventUUID });
  }

  onGoingCallListen() {
    return Observable.create((observer) => {
      this.socket.on("callongoing", (data) => {
        observer.next(data);
      });
    });
  }

  // startPollingOnlineStatus(eventUUID) {
  //   setInterval(() => {
  //     this.socket.emit("active_status", { room: eventUUID })
  //   }, 5000)
  // }

  chatSendMessage(receiver, message, chatType, timestamp) {
    // User send message
    var chatObj = {
      to_name: receiver,
      msg: message,
      MsgType: chatType,
      ack_timestamp: timestamp,
    };
    this.socket.emit("send_message", chatObj);
  }

  listenForUsersList = () => {
    return Observable.create((observer) => {
      this.socket.on("users_list", (data) => {
        observer.next(data);
      });
    });
  };

  getUpdatedUsersList() {
    this.socket.emit("get_users_list");
  }

  newMessageListen = () => {
    return Observable.create((observer) => {
      this.socket.on("new_message", (data) => {
        observer.next(data);
      });
    });
  };

  senderMessageListen = () => {
    return Observable.create((observer) => {
      this.socket.on("sendermsg", (data) => {
        observer.next(data);
      });
    });
  };

  listenForUsernames() {
    return Observable.create((observer) => {
      this.socket.on("usernames", (data) => {
        observer.next(data);
      });
    });
  }

  makeCall(userId: string, callMode: string, callType: string) {
    this.socket.emit("makeCall", {
      to: userId,
      callMode: callMode,
      callType: callType,
    });
  }

  callRequestListen = () => {
    return Observable.create((observer) => {
      this.socket.on("callrequest", (message) => {
        observer.next(message);
      });
    });
  };

  callAccept(callData) {
    this.socket.emit("callAccept", {
      callStatus: callData.callStatus,
      nick: callData.nick,
      callType: "single",
      callMode: callData.callMode,
      call: callData["call"],
    });
  }

  stopRingingSenderListen = () => {
    return Observable.create((observer) => {
      this.socket.on("stopRingingSender", (message) => {
        observer.next(message);
      });
    });
  };

  addPeerListen = () => {
    return Observable.create((observer) => {
      this.socket.on("addPeer", (message) => {
        observer.next(message);
      });
    });
  };

  relayICECandidate(peerId, event, data) {
    this.socket.emit("relayICECandidate", {
      peer_id: peerId,
      ice_candidate: {
        sdpMLineIndex: event.candidate.sdpMLineIndex,
        candidate: event.candidate.candidate,
      },
      data,
    });
  }

  relaySessionDescription(peerId, localDescription) {
    this.socket.emit("relaySessionDescription", {
      peer_id: peerId,
      session_description: localDescription,
    });
  }

  sessionDescriptionListen = () => {
    return Observable.create((observer) => {
      this.socket.on("sessionDescription", (message) => {
        observer.next(message);
      });
    });
  };

  disconnectCallSingle(personToDisconnect, callmode) {
    this.socket.emit("part", { name: personToDisconnect, PartType: callmode });
  }

  removePeerListen = () => {
    return Observable.create((observer) => {
      this.socket.on("removePeer", (message) => {
        observer.next(message);
      });
    });
  };

  listenForICECandidate = () => {
    return Observable.create((observer) => {
      this.socket.on("iceCandidate", (message) => {
        observer.next(message);
      });
    });
  };

  hangupListen = () => {
    return Observable.create((observer) => {
      this.socket.on("hangup", (message) => {
        observer.next(message);
      });
    });
  };

  userNotWillingNowToAttendCall = () => {
    return Observable.create((observer) => {
      this.socket.on("userNotWillingNowToAttendCall", (message) => {
        observer.next(message);
      });
    });
  };

  // GROUP
  groupCallAccept(callData) {
    this.socket.emit("callAccept", {
      callStatus: "accept",
      roomName: callData.roomname,
      callerId: callData.callerId,
      type: "audio",
      callType: "Group",
    });
  }

  groupCallListen = () => {
    return Observable.create((observer) => {
      this.socket.on("groupcallrequest", (callRequestData) => {
        observer.next(callRequestData);
      });
    });
  };

  groupAddPeerListen = () => {
    return Observable.create((observer) => {
      this.socket.on("groupaddPeer", (callRequestData) => {
        observer.next(callRequestData);
      });
    });
  };

  disconnectMediaGroup(roomName, callmode) {
    this.socket.emit("part", { channel: roomName, PartType: callmode });
  }

  listenInitiatorLeaveGroup = () => {
    return Observable.create((observer) => {
      this.socket.on("leave", (data) => {
        observer.next(data);
      });
    });
  };

  listenShowAllGroup = () => {
    return Observable.create((observer) => {
      this.socket.on("show_all", (data) => {
        observer.next(data);
      });
    });
  };

  // callongoing
  // listenOnGoingGroupCall = () => {
  //   return Observable.create(observer => {
  //     this.socket.on("show_all", data => {
  //       observer.next(data);
  //     });
  //   });
  // };

  joinGroup(callData) {
    this.socket.emit("call_join", {
      channel: callData.channel,
    });
  }

  listenOnlineStatus = () => {
    return Observable.create((observer) => {
      this.socket.on("online_status", (data) => {
        observer.next(data);
      });
    });
  };

  // CONFERENCE RELATED CODE

  //initiating Join meeting request
  makeJoinRequest(eventUUID, userObj?) {
    this.socket.emit("makeJoinRequest", {
      to: eventUUID,
      userObj
    });
  }

  checkIfApproved(eventUUID) {
    this.socket.emit("checkIfApproved", {
      meetingUUID: eventUUID,
    });
  }

  approvalStatusListener() {
    return Observable.create((observer) => {
      this.socket.on("approvalStatus", (data) => {
        observer.next(data);
      });
    });
  }

  joinReqListener() {
    return Observable.create((observer) => {
      this.socket.on("joinReqListener", (data) => {
        observer.next(data);
      });
    });
  }

  confirmJoinMeeting(data) {
    this.socket.emit("confirmJoinMeeting", data);
  }

  initMeeting(data) {
    this.socket.emit("initMeeting", data);
  }

  meetingJoiningStatusListener = () => {
    return Observable.create((observer) => {
      this.socket.on("meetingJoiningStatus", (data) => {
        observer.next(data);
      });
    });
  };

  addMeetingPeerListener = () => {
    return Observable.create((observer) => {
      this.socket.on("addMeetingPeer", (callRequestData) => {
        observer.next(callRequestData);
      });
    });
  };

  startMeeting(data) {
    this.socket.emit("startMeeting", {
      callStatus: data.callStatus,
      meetingUUID: data.meetingUUID,
    });
  }

  sendmeetingRestart(meetingData) {
    this.socket.emit("restartMeeting", meetingData);
  }

  meetingRestartListener() {
    return Observable.create((observer) => {
      this.socket.on("meetingRestarted", (message) => {
        observer.next(message);
      });
    });
  }

  meetingICECandidateListener() {
    return Observable.create((observer) => {
      this.socket.on("meetingIceCandidate", (message) => {
        observer.next(message);
      });
    });
  }

  meetingSDPListener() {
    return Observable.create((observer) => {
      this.socket.on("meetingSDP", (message) => {
        observer.next(message);
      });
    });
  }

  sendMeetingICE(peerId, event, data, type = 'media') {
    this.socket.emit("sendMeetingICE", {
      peer_id: peerId,
      ice_candidate: {
        sdpMLineIndex: event.candidate.sdpMLineIndex,
        candidate: event.candidate.candidate,
      },
      data,
      type
    });
  }

  sendMeetingSDP(peerId, localDescription, type = 'media', peerConnectionShouldNegotiate = false) {
    this.socket.emit("sendMeetingSDP", {
      peer_id: peerId,
      session_description: localDescription,
      type,
      peerConnectionShouldNegotiate
    });
  }

  leaveMeeting(data) {
    this.socket.emit("partUserFromMeeting", {
      meetingUUID: data.meetingUUID,
    });
  }

  endMeeting(data) {
    this.socket.emit("endMeeting", {
      meetingUUID: data.meetingUUID
    });
  }

  meetingRemovePeerListener() {
    return Observable.create((observer) => {
      this.socket.on("meetingRemovePeer", (data) => {
        observer.next(data);
      });
    });
  }

  meetingRemovePeerDiscListener() {
    return Observable.create((observer) => {
      this.socket.on("meetingRemovePeerDisc", (data) => {
        observer.next(data);
      });
    });
  }

  endMeetingListener() {
    return Observable.create((observer) => {
      this.socket.on("endMeeting", (data) => {
        observer.next(data);
      });
    });
  }

  meetingSelfLeaveListener() {
    return Observable.create((observer) => {
      this.socket.on("meetingSelfLeave", (data) => {
        observer.next(data);
      });
    });
  }

  ringUser(userData) {
    this.socket.emit("ringUser", userData);
  }

  ringListner() {
    return Observable.create((observer) => {
      this.socket.on("newRing", (data) => {
        observer.next(data);
      });
    });
  }

  sendMeetingMessage(meetingData) {
    this.socket.emit("sendMeetingMessage", meetingData);
  }

  newMeetingMessageListner() {
    return Observable.create((observer) => {
      this.socket.on("newMeetingMessage", (data) => {
        observer.next(data);
      });
    });
  }

  newGlobalMessageListner() {
    return Observable.create((observer) => {
      this.socket.on("newGlobalMessage", (data) => {
        observer.next(data);
      });
    });
  }

  deleteChatMessage(chatObj) {
    this.socket.emit("delete_message", chatObj);
  }

  deleteMessageListen = () => {
    return Observable.create((observer) => {
      this.socket.on("delete_message", (data) => {
        observer.next(data);
      });
    });
  };

  mutedAV(data) {
    this.socket.emit("mutedAV", data)
  }

  mutedAVListner() {
    return Observable.create((observer) => {
      this.socket.on("mutedAV", (data) => {
        observer.next(data);
      });
    });
  }

  confirmUnmuteListener() {
    return Observable.create((observer) => {
      this.socket.on("confirmUnmute", (data) => {
        observer.next(data);
      });
    });
  }

  confirmUnmute(data) {
    this.socket.emit("confirmUnmute", data)
  }

  cancelJoinMeetingReq(meetingUUID) {
    this.socket.emit("cancelJoinMeetingReq", { meetingUUID: meetingUUID })
  }

  meetingNotAvailableListner() {
    return Observable.create((observer) => {
      this.socket.on("meetingNotAvailable", (data) => {
        observer.next(data);
      });
    });
  }

  hostNotAvailableListner() {
    return Observable.create((observer) => {
      this.socket.on("hostNotAvailable", (data) => {
        observer.next(data);
      });
    });
  }

  sendStatus(statusObj) {
    this.socket.emit("peerStatus", statusObj)
  }

  peerStatusListener() {
    return Observable.create((observer) => {
      this.socket.on("peerStatus", (data) => {
        observer.next(data);
      });
    });
  }

  retryAddingPeer(data) {
    this.socket.emit("retryAddingPeer", data)
  }

  sendOnCall(data) {
    this.socket.emit("onCall", data)
  }

  removeOnCall(data) {
    this.socket.emit("removeOnCall", data)
  }

  // SHARE Screen/ Board CODE
  initShare(data) {
    this.socket.emit("initShare", data);
  }

  sendShare(data) {
    this.socket.emit("startShare", data)
  }

  addSharePeerListener() {
    return Observable.create((observer) => {
      this.socket.on("addSharePeer", (data) => {
        observer.next(data);
      });
    });
  }

  stopShare(data) {
    this.socket.emit("stopShare", data)
  }

  stopSharerListener() {
    return Observable.create((observer) => {
      this.socket.on("stopShare", (data) => {
        observer.next(data);
      });
    });
  }

  sendLogout(data) {
    this.socket.emit("sendLogout", data)
    console.log("++++ SENDING PING", data)
  }

  receivedLogout() {
    return Observable.create((observer) => {
      this.socket.on("receivedLogout", (data) => {
        console.log("++++ RECEIVED PING", data)
        observer.next(data);
      });
    });
  }

  logoutUserNotAvail() {
    return Observable.create((observer) => {
      this.socket.on("logoutUserNotAvail", (data) => {
        console.log("++++ logoutUserNotAvail", data)
        observer.next(data);
      });
    });
  }

  joinToMeeting(data) {
    this.socket.emit("joinToMeeting", data)
  }

  joinToMeetingListener() {
    return Observable.create((observer) => {
      this.socket.on("joinToMeetingServ", (data) => {
        observer.next(data);
      });
    });
  }

  ping() {
    this.socket.emit('ping2', {})
  }

  pongListener() {
    return Observable.create((observer) => {
      this.socket.on("pong2", (data) => {
        observer.next(data);
      });
    });
  }
}
