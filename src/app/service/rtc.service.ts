import { Injectable } from '@angular/core';
import { io } from 'socket.io-client';
import { Observable, Subject, of, BehaviorSubject } from 'rxjs';
import { Utility } from 'src/assets/util';
import { LoggerService } from './logger/logger.service'

@Injectable()
export class RtcService {
  private url;
  private socket;

  connected = false;
  gotSocketIDTrigger;
  firstTimeConnect = false;

  public test = new Subject();
  connectedObs = new Subject();
  reconnectedObs = new Subject();
  disconnectedObs = new Subject();
  waitForConnectionTrigger = new Subject();

  constructor(private logger: LoggerService) {
  }

  init(token) {
    console.log(token);

    const utility = new Utility();
    this.url = utility.getRTCSocketURL('rtc');

    this.socket = io(this.url, {
      query: { token, device: 'web' },
    });

    this.socket.iceCandidateObservers = {};
    this.socket.sdpObservers = {};
    this.socket.screenshareiceCandidateObservers = {};
    this.socket.screensharesdpObservers = {};
    this.socket.removeParticipantObs = {};
    this.socket.addMeetingPeerObservers = {};
    this.socket.userStateChangeObs = {};
    this.socket.hostChangeStateObs = {};
    this.socket.leaveMeetingObs = {};
    this.socket.endMeetingObs = {};
    this.socket.meetingMessageObs = {};
    this.socket.peerStatus = {};
    this.socket.hostChangeObs = {};

    this.socket.on('disconnect', (msg) => {
      console.log('RTC Socket disconnect called', msg, this.firstTimeConnect);
      // if(this.connected == true)
      this.waitForConnectionTrigger.next('disconnected');
      this.disconnectedObs.next(true);
      this.connected = false;
      this.logger.info(
        "Service",
        `RTC disconnect`,
        { connected: this.connected  }
      );
    });

    this.socket.on('reconnecting', () => {
      console.log('RTC Socket Reconnecting .... ');
      this.disconnectedObs.next(true);
      this.connected = false;
      this.logger.info(
        "Service",
        `RTC reconnecting`,
        { connected: this.connected  }
      );
    });

    this.socket.on('reconnect_error', (e) => {
      console.log('RTC Socket Reconnect ERROR !');
      this.connected = false;
      this.logger.info(
        "Service",
        `RTC Socket Reconnect ERROR!`,
        { connected: this.connected, error: e.message }
      );
    });

    this.socket.on('reconnect_failed', (e) => {
      this.connected = false;
      console.log('RTC Socket Reconnect FAILED !!!!!');
      this.logger.info(
        "Service",
        `RTC Socket Reconnect FAILED!`,
        { connected: this.connected, error: e.message }
      );
    });

    this.socket.on('connect', () => {
      console.log('RTC Socket Connected');
      this.connected = true;
      if (this.firstTimeConnect) {
        this.waitForConnectionTrigger.next('reconnected');
        this.reconnectedObs.next(true);
      } else {
        this.firstTimeConnect = true;
        this.waitForConnectionTrigger.next('connected');
        this.connectedObs.next(true);
      }

      this.logger.info(
        "Service",
        `RTC Socket connected`,
        { connected: this.connected }
      );
    });

    this.socket.on('error', (data) => {
      console.log('RTC Socket error connection .... ', data);
      this.logger.info(
        "Service",
        `RTC Socket error connection`,
        { connected: this.connected }
      );
    });

    this.socket.on('newConnectionOpened', (data) => {
      this.logger.info(
        "Service",
        `New session detected in another window.`,
        { connected: this.connected, data }
      );
      if (document.querySelector('.new-session')) {
        document.querySelector('.new-session').classList.add('show');
      }
    });

  }

  waitUntilConnected() {
    if (this.connected == true) { return of(); }
    return this.connectedObs;
  }

  sendPeerStatus(data) {
    this.socket.emit('peerStatus', data);
  }
  
  verifyConnections(data) {
    this.socket.emit('verifyConnections', data);
  }

  peerStatusListener(userUUID) {
    if (this.socket.peerStatus[userUUID]) {
      return this.socket.peerStatus[userUUID];
    }

    const sub = new Subject();
    this.socket.peerStatus[userUUID] = sub;
    console.log('[RTC_SERVICE] peerStatus listener added ', userUUID);
    this.socket.on('peerStatus', (data) => {
      if (data.userUUID === userUUID && this.socket.peerStatus[data.userUUID]) {
        this.socket.peerStatus[data.userUUID].next(data);
      }
    });
    return sub;
  }

  meetingICECandidateListener(userUUID) {
    if (this.socket.iceCandidateObservers[userUUID]) {
      return this.socket.iceCandidateObservers[userUUID];
    }

    const sub = new Subject();
    this.socket.iceCandidateObservers[userUUID] = sub;
    console.log('[RTC_SERVICE] meetingIceCandidate listener added ', userUUID);
    this.socket.on('meetingIceCandidate', (data) => {
      if (data.userUUID === userUUID && this.socket.iceCandidateObservers[data.userUUID]) {
        console.log('[RTC_SERVICE] got meetingIceCandidate', data.userUUID);
        this.socket.iceCandidateObservers[data.userUUID].next(data);
      }
    });

    return sub;
  }

  meetingSDPListener(userUUID) {
    if (this.socket.sdpObservers[userUUID]) {
      return this.socket.sdpObservers[userUUID];
    }

    const sub = new Subject();
    this.socket.sdpObservers[userUUID] = sub;
    console.log('[RTC_SERVICE] meetingSDPListener listener added ', userUUID);
    this.socket.on('meetingSDP', (data) => {
      if (userUUID === data.userUUID && this.socket.sdpObservers[data.userUUID]) {
        console.log('[RTC_SERVICE] meetingSDPListener listener got ', userUUID, data);
        this.socket.sdpObservers[data.userUUID].next(data);
      }
    });

    return sub;
  }

  screenshareICECandidateListener(userUUID) {
    if (this.socket.screenshareiceCandidateObservers[userUUID]) {
      return this.socket.screenshareiceCandidateObservers[userUUID];
    }

    const sub = new Subject();
    this.socket.screenshareiceCandidateObservers[userUUID] = sub;
    console.log('[RTC_SERVICE] screenshareIceCandidate listener added ', userUUID);
    this.socket.on('screenshareIceCandidate', (data) => {
      if (data.userUUID === userUUID && this.socket.screenshareiceCandidateObservers[data.userUUID]) {
        console.log('[RTC_SERVICE] got screenshareIceCandidate', data.userUUID);
        this.socket.screenshareiceCandidateObservers[data.userUUID].next(data);
      }
    });

    return sub;
  }

  screenshareSDPListener(userUUID) {
    if (this.socket.screensharesdpObservers[userUUID]) {
      return this.socket.screensharesdpObservers[userUUID];
    }

    const sub = new Subject();
    this.socket.screensharesdpObservers[userUUID] = sub;
    console.log('[RTC_SERVICE] screenshareSDP listener added ', userUUID);
    this.socket.on('screenshareSDP', (data) => {
      if (userUUID === data.userUUID && this.socket.screensharesdpObservers[data.userUUID]) {
        console.log('[RTC_SERVICE] screenshareSDP listener got ', userUUID, data);
        this.socket.screensharesdpObservers[data.userUUID].next(data);
      }
    });

    return sub;
  }

  leaveMeetingListener(userUUID) {
    if (this.socket.leaveMeetingObs[userUUID]) {
      return this.socket.leaveMeetingObs[userUUID];
    }

    const sub = new Subject();
    this.socket.leaveMeetingObs[userUUID] = sub;
    console.log('[RTC_SERVICE] leaveMeeting listener added ', userUUID);
    this.socket.on('leaveMeeting', (data) => {
      console.log('[RTC_SERVICE] leaveMeeting listener got ', data.userUUID, userUUID);
      if (userUUID === data.userUUID && this.socket.leaveMeetingObs[data.userUUID]) {
        this.socket.leaveMeetingObs[data.userUUID].next(data);
      }
    });

    return sub;
  }

  endMeetingListener(userUUID) {
    if (this.socket.endMeetingObs[userUUID]) {
      return this.socket.endMeetingObs[userUUID];
    }

    const sub = new Subject();
    this.socket.endMeetingObs[userUUID] = sub;
    console.log('[RTC_SERVICE] endMeeting listener added ', userUUID);
    this.socket.on('endMeeting', (data) => {
      console.log('[RTC_SERVICE] endMeeting listener got ', data.userUUID, userUUID);
      if (userUUID === data.userUUID && this.socket.endMeetingObs[data.userUUID]) {
        this.socket.endMeetingObs[data.userUUID].next(data);
      }
    });

    return sub;
  }

  hostChangeListener(userUUID) {
    if (this.socket.hostChangeObs[userUUID]) {
      return this.socket.hostChangeObs[userUUID];
    }

    const sub = new Subject();
    this.socket.hostChangeObs[userUUID] = sub;
    console.log('[RTC_SERVICE] hostChange listener added ', userUUID);
    this.socket.on('hostChange', (data) => {
      console.log('[RTC_SERVICE] hostChange listener got ', data.userUUID, userUUID);
      if (userUUID === data.userUUID && this.socket.hostChangeObs[data.userUUID]) {
        this.socket.hostChangeObs[data.userUUID].next(data);
      }
    });

    return sub;
  }

  removeParticipant(userUUID, kind = 'block') {
    this.socket.emit('removeParticipant', { userUUID, kind });
  }

  removeParticipantListener() {
    return Observable.create((observer) => {
      this.socket.on('removeParticipant', (data, cb) => {
        observer.next(data);
      });
    });
  }

  notAllowedToJoinListener() {
    return Observable.create((observer) => {
      this.socket.on('notAllowedToJoin', (data, cb) => {
        observer.next(data);
      });
    });
  }

  // No host
  noHostInMeetingListener() {
    return Observable.create((observer) => {
      this.socket.on('noHostInMeeting', (data, cb) => {
        observer.next(data);
      });
    });
  }

  addMeetingPeerListener = () => {
    return Observable.create((observer) => {
      this.socket.on('addMeetingPeer', (meetingData, cb) => {
        console.log('Meeting peer received');
        observer.next({ meetingData, cb });
      });
    });
  }

  startConnectionListener = () => {
    return Observable.create((observer) => {
      this.socket.on('startConnection', (meetingData, cb) => {
        console.log('startConnection');
        observer.next(meetingData);
        cb();
      });
    });
  }

  verifyMeetingTokenListener = () => {
    return Observable.create((observer) => {
      this.socket.on('verifyToken', (meetingData, cb) => {
        console.log('verifyToken');
        observer.next(meetingData);
      });
    });
  }

  newConnectionOpened = () => {
    return Observable.create((observer) => {
      this.socket.on('newConnectionOpened', (meetingData, cb) => {
        console.log('newConnectionOpened');
        observer.next(meetingData);
      });
    });
  }

  activeUsersListener = () => {
    return Observable.create((observer) => {
      this.socket.on('activeUsers', (data, cb) => {
        observer.next(data);
      });
    });
  }

  verifyMeetingToken = (meetingToken, reVerify, cb) => {
    this.socket.emit('verifyMeetingToken', {
      meetingToken,
      reVerify
    }, cb);
  }

  retryConnection = (userUUID, cb) => {
    this.socket.emit('retryConnection', {
      userUUID
    }, cb);
  }

  sendConnectionStatus = (data, cb) => {
    this.socket.emit('connectionStatus', data, cb);
  }

  userStateChangeObsListener(userUUID) {
    if (this.socket.userStateChangeObs[userUUID]) {
      return this.socket.userStateChangeObs[userUUID];
    }

    const sub = new Subject();
    this.socket.userStateChangeObs[userUUID] = sub;
    console.log('[RTC_SERVICE] userStateChangeObsListener listener added ', userUUID);
    this.socket.on('userStateChange', (data) => {
      if (userUUID === data.userUUID && this.socket.userStateChangeObs[data.userUUID]) {
        this.socket.userStateChangeObs[data.userUUID].next(data);
      }
    });

    return sub;
  }

  userStateChange(data, cb) {
    this.socket.emit('userStateChange', data, cb);
  }

  hostChangeStateObsListener(userUUID) {
    if (this.socket.hostChangeStateObs[userUUID]) {
      return this.socket.hostChangeStateObs[userUUID];
    }

    const sub = new Subject();
    this.socket.hostChangeStateObs[userUUID] = sub;
    console.log('[RTC_SERVICE] hostChangeStateObsListener listener added ', userUUID);
    this.socket.on('hostChangeState', (data) => {
      if (userUUID === data.userUUID && this.socket.hostChangeStateObs[data.userUUID]) {
        this.socket.hostChangeStateObs[data.userUUID].next(data);
      }
    });

    return sub;
  }

  hostChangeState(data, cb) {
    this.socket.emit('hostChangeState', data, cb);
  }

  sendStateChangeToUser(data, cb) {
    this.socket.emit('sendtouser', data, cb);
  }

  startTheMeeting = (meetingUUID, cb) => {
    this.socket.emit('startTheMeeting', {
      meetingUUID
    }, cb);
  }

  joinToMeeting = (meetingUUID) => {
    this.socket.emit('joinToMeeting', {
      meetingUUID
    });
  }

  waitForConnection() {
    return Observable.create((observer) => {
      this.waitForConnectionTrigger = observer;

      if (this.connected) {
        observer.next('connected');
      } else {
        observer.next('disconnected');
      }
    });
  }


  userAdded = () => {
    return Observable.create(observer => {
      this.socket.on('userAdded', message => {
        observer.next(message);
      });
    });
  }

  // CONFERENCE RELATED CODE
  // initiating Join meeting request
  makeJoinRequest(meetingUUID, cb = null) {
    this.socket.emit('makeJoinRequest', { meetingUUID }, cb);
  }

  checkIfApproved(eventUUID) {
    this.socket.emit('checkIfApproved', {
      meetingUUID: eventUUID,
    });
  }

  // user listening
  approvalStatusListener() {
    return Observable.create((observer) => {
      this.socket.on('approvalStatus', (data) => {
        console.log('received approval Status');
        observer.next(data);
      });
    });
  }

  // host listening
  requestQueueListListener() {
    return Observable.create((observer) => {
      this.socket.on('requestQueueList', (data) => {
        observer.next(data);
      });
    });
  }

  confirmJoinMeeting(data) {
    this.socket.emit('confirmJoinMeeting', data);
  }

  initMeeting(data) {
    this.socket.emit('initMeeting', data);
  }

  meetingJoiningStatusListener = () => {
    return Observable.create((observer) => {
      this.socket.on('meetingJoiningStatus', (data) => {
        observer.next(data);
      });
    });
  }

  startMeeting(data) {
    this.socket.emit('startMeeting', {
      callStatus: data.callStatus,
      meetingUUID: data.meetingUUID,
    });
  }

  sendmeetingRestart(meetingData) {
    this.socket.emit('restartMeeting', meetingData);
  }

  meetingRestartListener() {
    return Observable.create((observer) => {
      this.socket.on('meetingRestarted', (message) => {
        observer.next(message);
      });
    });
  }

  sendMeetingICE(userUUID, event, data, type = 'media') {
    this.socket.emit('sendMeetingICE', {
      userUUID,
      ice_candidate: {
        sdpMLineIndex: event.sdpMLineIndex,
        candidate: event.candidate,
      },
    });
  }

  sendMeetingSDP(userUUID, sdp, shouldNegotiate, cb) {
    this.socket.emit('sendMeetingSDP', {
      userUUID,
      session_description: sdp,
      shouldNegotiate
    }, cb);
  }

  sendScreenShareICE(userUUID, event) {
    this.socket.emit('sendScreenShareICE', {
      userUUID,
      ice_candidate: {
        sdpMLineIndex: event.sdpMLineIndex,
        candidate: event.candidate,
      },
    });
  }

  sendScreenShareSDP(userUUID, sdp) {
    this.socket.emit('sendScreenShareSDP', {
      userUUID,
      session_description: sdp,
    });
  }

  requestForOffer() {
    this.socket.emit('requestForOffer');
  }

  // leaveMeeting(data) {
  //   this.socket.emit("partUserFromMeeting", {
  //     meetingUUID: data.meetingUUID,
  //   });
  // }

  // endMeeting(data) {
  //   this.socket.emit("endMeeting", {
  //     meetingUUID: data.meetingUUID
  //   });
  // }

  meetingRemovePeerListener() {
    return Observable.create((observer) => {
      this.socket.on('meetingRemovePeer', (data) => {
        observer.next(data);
      });
    });
  }

  meetingRemovePeerDiscListener() {
    return Observable.create((observer) => {
      this.socket.on('meetingRemovePeerDisc', (data) => {
        observer.next(data);
      });
    });
  }

  // endMeetingListener() {
  //   return Observable.create((observer) => {
  //     this.socket.on("endMeeting", (data) => {
  //       observer.next(data);
  //     });
  //   });
  // }

  meetingSelfLeaveListener() {
    return Observable.create((observer) => {
      this.socket.on('meetingSelfLeave', (data) => {
        observer.next(data);
      });
    });
  }

  ringUser(userData) {
    this.socket.emit('ringUser', userData);
  }

  ringListner() {
    return Observable.create((observer) => {
      this.socket.on('newRing', (data) => {
        observer.next(data);
      });
    });
  }

  sendMeetingMessage(meetingData) {
    this.socket.emit('sendMeetingMessage', meetingData);
  }

  // newMeetingMessageListner() {
  //   return Observable.create((observer) => {
  //     this.socket.on("newMeetingMessage", (data) => {
  //       observer.next(data);
  //     });
  //   });
  // }

  newMeetingMessageListner(userUUID) {
    if (this.socket.meetingMessageObs[userUUID]) {
      return this.socket.meetingMessageObs[userUUID];
    }

    const sub = new Subject();
    this.socket.meetingMessageObs[userUUID] = sub;
    console.log('[RTC_SERVICE] newMeetingMessage listener added ', userUUID);
    this.socket.on('newMeetingMessage', (data) => {
      if (data.from === userUUID && this.socket.meetingMessageObs[data.from]) {
        console.log('[RTC_SERVICE] got newMeetingMessage', data.from);
        this.socket.meetingMessageObs[data.from].next(data);
      }
    });

    return sub;
  }


  newGlobalMessageListner() {
    return Observable.create((observer) => {
      this.socket.on('newGlobalMessage', (data) => {
        observer.next(data);
      });
    });
  }

  deleteChatMessage(chatObj) {
    this.socket.emit('delete_message', chatObj);
  }

  deleteMessageListen = () => {
    return Observable.create((observer) => {
      this.socket.on('delete_message', (data) => {
        observer.next(data);
      });
    });
  }

  mutedAV(data) {
    this.socket.emit('mutedAV', data);
  }

  mutedAVListner() {
    return Observable.create((observer) => {
      this.socket.on('mutedAV', (data) => {
        observer.next(data);
      });
    });
  }

  confirmUnmuteListener() {
    return Observable.create((observer) => {
      this.socket.on('confirmUnmute', (data) => {
        observer.next(data);
      });
    });
  }

  confirmUnmute(data) {
    this.socket.emit('confirmUnmute', data);
  }

  cancelJoinMeetingReq(meetingUUID) {
    this.socket.emit('cancelJoinMeetingReq', { meetingUUID });
  }

  meetingNotAvailableListner() {
    return Observable.create((observer) => {
      this.socket.on('meetingNotAvailable', (data) => {
        observer.next(data);
      });
    });
  }

  hostNotAvailableListner() {
    return Observable.create((observer) => {
      this.socket.on('hostNotAvailable', (data) => {
        observer.next(data);
      });
    });
  }

  userNotAvailableListner() {
    return Observable.create((observer) => {
      this.socket.on('userNotAvailable', (data) => {
        observer.next(data);
      });
    });
  }

  getStats() {
    this.socket.emit('getStats');
  }

  statusListener() {
    return Observable.create((observer) => {
      this.socket.on('getStats', (data) => {
        observer.next(data);
      });
    });
  }

  retryAddingPeer(data) {
    this.socket.emit('retryAddingPeer', data);
  }

  sendOnCall(data) {
    this.socket.emit('onCall', data);
  }

  removeOnCall(data) {
    this.socket.emit('removeOnCall', data);
  }

  // SHARE Screen/ Board CODE
  initShare(data) {
    this.socket.emit('initShare', data);
  }

  sendShare(data) {
    this.socket.emit('startShare', data);
  }

  sendPing(data) {
    this.socket.emit('ping-c', data);
  }

  pongListener() {
    return Observable.create((observer) => {
      this.socket.on('pong-c', (data) => {
        observer.next(data);
      });
    });
  }

  addSharePeerListener() {
    return Observable.create((observer) => {
      this.socket.on('addSharePeer', (data) => {
        observer.next(data);
      });
    });
  }

  stopShare(data) {
    this.socket.emit('stopShare', data);
  }

  stopSharerListener() {
    return Observable.create((observer) => {
      this.socket.on('stopShare', (data) => {
        observer.next(data);
      });
    });
  }

  sendLogout(data) {
    this.socket.emit('sendLogout', data);
    console.log('++++ SENDING PING', data);
  }

  receivedLogout() {
    return Observable.create((observer) => {
      this.socket.on('receivedLogout', (data) => {
        console.log('++++ RECEIVED PING', data);
        observer.next(data);
      });
    });
  }

  logoutUserNotAvail() {
    return Observable.create((observer) => {
      this.socket.on('logoutUserNotAvail', (data) => {
        console.log('++++ logoutUserNotAvail', data);
        observer.next(data);
      });
    });
  }

  // joinToMeeting(data) {
  //   this.socket.emit("joinToMeeting", data)
  // }

  joinToMeetingListener() {
    return Observable.create((observer) => {
      this.socket.on('joinToMeetingServ', (data) => {
        observer.next(data);
      });
    });
  }

  newMessage(data) {
    console.log('listening to sendNewMessage', data);
    this.socket.emit('newMessage', data);
  }

  newMessageListener() {
    return Observable.create((observer) => {
      this.socket.on('newMessage', (data) => {
        observer.next(data);
      });
    });
  }

  leaveMeeting() {
    console.log('listening to Leave Meeting');
    this.socket.emit('leaveMeeting');
  }

  endMeeting() {
    console.log('End Meeting');
    this.socket.emit('endMeeting');
  }

  screenShare(data) {
    console.log('screen share initated');
    this.socket.emit('screenShare', data);
  }

  screenShareListener() {
    return Observable.create((observer) => {
      this.socket.on('screenShare', (data, cb) => {
        observer.next({ data, cb });
      });
    });
  }

  getScreenShare() {
    this.socket.emit('getScreenShare', { type: 'get' });
  }

  notifyChangedHost(userUUID) {
    this.socket.emit('hostChange', { userUUID });
  }

  personalChat(data) {
    console.log('personal chat');
    this.socket.emit('personalChat', data);
  }

  personalChatListener() {
    return Observable.create((observer) => {
      this.socket.on('personalChat', (data) => {
        observer.next(data);
      });
    });
  }

  disconnect() {
    this.socket.disconnect();
  }

  sendBlob(data) {
    this.socket.emit('blobs', data);
  }

  resetSubs(userUUID) {
    // debugger
    if (this.socket.iceCandidateObservers[userUUID]) {
      this.socket.iceCandidateObservers[userUUID].unsubscribe();
      delete this.socket.iceCandidateObservers[userUUID];
    }
    if (this.socket.sdpObservers[userUUID]) {
      this.socket.sdpObservers[userUUID].unsubscribe();
      delete this.socket.sdpObservers[userUUID];
    }
    if (this.socket.addMeetingPeerObservers[userUUID]) {
      this.socket.addMeetingPeerObservers[userUUID].unsubscribe();
      delete this.socket.addMeetingPeerObservers[userUUID];
    }
    if (this.socket.userStateChangeObs[userUUID]) {
      this.socket.userStateChangeObs[userUUID].unsubscribe();
      delete this.socket.userStateChangeObs[userUUID];
    }
    if (this.socket.leaveMeetingObs[userUUID]) {
      this.socket.leaveMeetingObs[userUUID].unsubscribe();
      delete this.socket.leaveMeetingObs[userUUID];
    }
  }
}
