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

  init(token) {
    console.log(token);
    
    let utility = new Utility();
    this.url = utility.getRTCSocketURL("rtc");

    this.socket = io(this.url, {
      query: { token },
    });

    this.socket.iceCandidateObservers = {};
    this.socket.sdpObservers = {};
    this.socket.addMeetingPeerObservers = {};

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

    return new Promise((resolve, reject) => {
      this.socket.on("connect", () => {
        console.log("RTC Socket Connected");
        this.connected = true;
        this.waitForConnectionTrigger.next("connected");
        resolve({ status: true, message: 'connected' })
      });

      this.socket.on("error", (data) => {
        reject({ status: false, message: data })
        console.log("RTC Socket error connection .... ", data);
      });
    })

  }

  meetingICECandidateListener(userUUID) {
    return Observable.create((observer) => {
      this.socket.iceCandidateObservers[userUUID] = observer;
      console.log("[RTC_SERVICE] meetingIceCandidate listener added ", userUUID)
      this.socket.on("meetingIceCandidate", (data) => {
        if (data.userUUID && this.socket.iceCandidateObservers[data.userUUID]) {
          console.log("[RTC_SERVICE] got meetingIceCandidate", data.userUUID)
          this.socket.iceCandidateObservers[data.userUUID].next(data);
        }
      });
    });
  }

  meetingSDPListener(userUUID) {
    return Observable.create((observer) => {
      this.socket.sdpObservers[userUUID] = observer;
      console.log("[RTC_SERVICE] meetingSDPListener listener added ", userUUID)
      this.socket.on("meetingSDP", (data) => {
        if (data.userUUID && this.socket.sdpObservers[data.userUUID]) {
          console.log("[RTC_SERVICE] got meetingSDPListener", data.userUUID)
          this.socket.sdpObservers[data.userUUID].next(data);
        }
      });
    });
  }

  // addMeetingPeerListener = (userUUID) => {
  //   return Observable.create((observer) => {
  //     this.socket.addMeetingPeerObservers[userUUID] = observer;
  //     console.log("[RTC_SERVICE] addMeetingPeerListener listener added ", userUUID)
  //     this.socket.on("addMeetingPeer", (data) => {
  //       if(data.userUUID && this.socket.addMeetingPeerObservers[data.userUUID]) {
  //         console.log("[RTC_SERVICE] got addMeetingPeerListener", data.userUUID)
  //         this.socket.addMeetingPeerObservers[data.userUUID].next(data);
  //       }
  //     });
  //   });
  // };

  addMeetingPeerListener = () => {
    return Observable.create((observer) => {
      this.socket.on("addMeetingPeer", (data) => {
        console.log("Meeting peer received");
        observer.next(data);
      });
    });
  };

  verifyMeetingToken = (meetingToken, cb) => {
    this.socket.emit("verifyMeetingToken", {
      meetingToken
    }, cb);
  };

  startTheMeeting = (meetingUUID, cb) => {
    this.socket.emit("startTheMeeting", {
      meetingUUID
    }, cb);
  }

  joinToMeeting = (meetingUUID) => {
    this.socket.emit("joinToMeeting", {
      meetingUUID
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

  sendMeetingICE(peerId, event, data, type = 'media') {
    this.socket.emit("sendMeetingICE", {
      peer_id: peerId,
      ice_candidate: {
        sdpMLineIndex: event.sdpMLineIndex,
        candidate: event.candidate,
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

  // joinToMeeting(data) {
  //   this.socket.emit("joinToMeeting", data)
  // }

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
