import { Participant } from "./participant";
import { SelfUser } from "./selfuser";
import { of } from 'rxjs';
import { ApiService } from '../service/api.service';
import { RtcService } from '../service/rtc.service';
import { LoggerService } from '../service/logger/logger.service';
import { ContextService } from "../service/context.service";
import { Injector } from '@angular/core';
import { tap, map } from 'rxjs/operators';
import { Observable, BehaviorSubject, Subject } from 'rxjs';
import { Peermanager } from './peermanager';
import { Backendpeer } from './backendpeer';
import * as moment from 'moment';

class MeetingState {
  meetingUUID: string;
  meetingTopic: string;
  meetingCreatedTS;
  createdby;
  link: string;
  participants;
  isScreenSharing: boolean;
  isWhiteBoardSharing: boolean;
  screenSharedBy: string;
  requestsList: any[];
  host;
  started;
  requestor;
  awaitConfirmation = false;
  isConfirmUnmute = false;

  participantsSpeakings = [];

  constructor() {
    //  this.meetingUUID = meetingId;
  }
  assign(json: any) {
    Object.assign(this, json);
  }
  toJSON() {
    let json = {}
    let keys = Object.keys(this);
    keys.forEach((key) => {
      if (this[key] !== "function") {
        json[key] = this[key];
      }
    });
    return json;
  }
};

export class Meeting {
  // Concept: Update State in this object and inform GUI
  //  meeting:MeetingState;
  apiService: ApiService;
  appContext: ContextService;
  rtc: RtcService;
  logger: LoggerService;
  waitInterval;
  meetingDetailsInteval = null;
  subscribers = [];
  localStream;
  localVideo;
  screenSharedBy: any = {};
  meetingUsersList;

  joinReqObservable = new Subject();
  meetingJoiningObs = new Subject();
  meetingPeerObs = new Subject();
  endMeetingObs = new Subject();
  peermanager: any;
  connectionActive = new Subject();
  newMeetingObs = new Subject();
  joinMeetingObs = new Subject();
  restartMeetingObs = new Subject();
  selfUser: any;
  meeting: any;


  constructor(private inject: Injector) {

    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    //  this.participant = new Participant(inject);
    this.logger = inject.get(LoggerService);

    this.peermanager = new Backendpeer(inject);
    this.meeting = new MeetingState();
    this.meeting.participants = Array();


  }

  startMeeting(meetingTopic, stream, selfUser) {

    let self = this.selfUser = new SelfUser(selfUser, this.inject, this.peermanager);
    self.getStream("video").subscribe(stream => {
      this.apiService.createMeeting(meetingTopic).subscribe(data => {
        let meetingData = data['meetingData'];
        this.appContext.sendLogs('info', 1000, 'Created Meeting', { component: 'meeting-dialog', method: 'createMeeting', data: meetingData });
        this.meeting.meetingCreatedTS = moment(parseInt(meetingData.meetingCreatedTS)).format('MMM D YYYY, h:mm A')
        //      this.initMeeting(selfUser,localStream,meetingData);
        this.rtc.initMeeting({ meetingData, meetingUUID: meetingData.meetingUUID });
        this.newMeetingObs.next(data);
      });
    });

    return this.newMeetingObs;
  }

  startMeetingObj(meetingObj, stream, selfUser) {

    let self = this.selfUser = new SelfUser(selfUser, this.inject, this.peermanager);
    self.getStream("video").subscribe(stream => {
      // this.apiService.createMeeting(meetingTopic).subscribe(data => {
      //   let meetingData = data['meetingData'];
      //     this.appContext.sendLogs('info', 1000, 'Created Meeting', { component: 'meeting-dialog', method: 'createMeeting', data: meetingData });
      //   this.meeting.meetingCreatedTS = moment(parseInt(meetingData.meetingCreatedTS)).format('MMM D YYYY, h:mm A')
      //      this.initMeeting(selfUser,localStream,meetingData);
      this.rtc.initMeeting({ meetingObj, meetingUUID: meetingObj.meetingUUID });
      //     this.newMeetingObs.next(meetingObj);
    });
    // });
    return of(meetingObj);
  }

  getSelfUser() {
    return this.selfUser;
  }

  async initMeeting(selfUser, meetingData) {
    console.log("initmeeting ..", meetingData, selfUser);
    this.meeting.meetingUUID = meetingData['meetingUUID']
    this.meeting.meetingTopic = meetingData['meetingName'];
    this.meeting.createdby = selfUser['userUUID'];
    this.apiService.updateMeetingDetails({ meetingUUID: this.meeting.meetingUUID, initiated: true })
      .subscribe(data => {
      console.log("Meeting inititated .. true..")
      })

    let userObj = Object.assign({}, selfUser, { cardRef: null })
    let object = Object.assign({}, { user: JSON.stringify(userObj) }, {
      display: this.meeting.display,
      userUUID: selfUser.userUUID,
      awaitConfirmation: this.meeting.awaitConfirmation,
      meetingTopic: this.meeting.meetingTopic,
      meetingUUID: this.meeting.meetingUUID,
      initiated: this.meeting.initiated,
      meetingCreatedTS: this.meeting.meetingCreatedTS,
      requestsList: this.meeting.requestsList,
      isMaximised: this.meeting.isMaximised,
      retryJoinBtn: this.meeting.retryJoinBtn,
      timestamp: Date.now(),
      timeSent: new Date().toLocaleString(),
      participants: Object.keys(this.meeting.participants).length === 0 ? "[]" : JSON.stringify(Object.keys(this.meeting.participants))
    });
    this.rtc.sendStatus(object);
    console.log("Sent status to rtc server..",object);

    //  }, 700)
    this.meeting.participants[selfUser['userUUID']] = this.selfUser;
    //  this.selfUser.connect();
  //  await this.peermanager.connect(selfUser['userUUID'], this.meeting.meetingUUID, this.selfUser.localStream);

  }

  restartMeeting(stream, selfUser, meetingId) {
    console.log("Restart Meeting ...")
    this.rtc.sendmeetingRestart(meetingId);
    let self = this.selfUser = new SelfUser(selfUser, this.inject, this.peermanager);
    self.getStreamObs().subscribe(stream => {
      console.log("got stream from camera")
      this.restartMeetingObs.next("join");
    });
    self.getStream("video");
    return this.restartMeetingObs;
  }


  joinMeeting(stream, selfUser, meetingData) {
    console.log("join meeting", selfUser, meetingData);
    let self = this.selfUser = new SelfUser(selfUser, this.inject, this.peermanager);
    if (stream != undefined) {
      this.selfUser.setStream(stream);
      setTimeout(() => {
        this.joinMeetingObs.next("join");
      }, 500)
    } else {
      self.getStreamObs().subscribe(stream => {
        console.log("got stream from camera")
        this.joinMeetingObs.next("join");
      });
      self.getStream("video");
    }
    return this.joinMeetingObs;
  }

  approveRequest(userUUID, status) {
    let confirm = {
      userUUID: userUUID,
      status: status,
      meetingUUID: this.meeting.meetingUUID,
      callType: "video"
    };
    console.log("confirm message .. ", confirm);
    this.rtc.confirmJoinMeeting(confirm);
  }

  endMeeting() {
    this.subscribers.map(sub => sub.unsubscribe());
    this.subscribers = [];
    this.endMeetingObs.next();
    this.meeting.participants.forEach(p => {
      p.disconnect();
    });
  }

  addParticipant(meetingData, localStream) {
    let p = this.meeting.participants[meetingData.to];
    if (p != undefined) {
      p.reset();
    }
    else {
      let userDetails = { userUUID: meetingData.to };
      p = new Participant(userDetails, this.inject, this.peermanager);
      this.meeting.participants[meetingData.to] = p;
    }
    console.log("before connect .. ", this.selfUser.localStream);
    p.connect(this.meeting.meetingUUID, meetingData, this.selfUser.localStream);
    //  console.log("participants ... ",this.meeting.participants);
  }

  onTrack(meetingData) {
    console.log("meeting data on track", meetingData);
    if (this.meeting.participants[meetingData.to] == undefined) {
      console.log("To user undefined");
      return;
    }
    console.log("subscribing  track ..", meetingData);
    this.meeting.participants[meetingData.to].onTrack(meetingData).subscribe((data: any) => {
      console.log("Received track ..", meetingData);
    })
    return this.meeting.participants[meetingData.to].trackObservable;
  }


  newUser(meetingData) {
    this.peermanager.newUser.subscribe((data) => {
      if (data == null) return;
      console.log("new user received in meeting ..", data);
      let p = this.addParticipant({ to: data }, this.localStream);
    });
    return this.peermanager.newUser;
  }

  onConnect(meetingData) {
    let userObj = this.appContext.allUsersObj[meetingData.to];
    this.meeting.participants[meetingData.to].onConnect(meetingData).subscribe((event: any) => {
      this.rtc.sendOnCall({ meetingUUID: this.meeting.meetingUUID });
      if (userObj && !userObj.connectionActive) {

      }
    })
    return this.meeting.participants[meetingData.to].connectObservable;
  }

  onDisConnect(meetingData) {
    this.meeting.participants[meetingData.to].onDisConnect(meetingData).subscribe((event: any) => {
      this.rtc.removeOnCall({ meetingUUID: this.meeting.meetingUUID })
    })
    return this.meeting.participants[meetingData.to].disconnectObservable;
  }

  onRetry(meetingData) {
    this.meeting.participants[meetingData.to].onRetry(meetingData).subscribe((event: any) => {

    })
    return this.meeting.participants[meetingData.to].retryObservable
  }


  joinReqListener() {
    this.subscribers.push(this.rtc.joinReqListener().subscribe((data) => {
      console.log("Join REq Listener ...", data);
      if (data['requestQueue'].length == 0) {
        return;
        //  this.joinReqObservable.next([]);
      }
      let user = data['requestQueue'][0].split("_#_")[0];
      console.log("...........user ..", user);
      this.joinReqObservable.next(user);
    }))

    return this.joinReqObservable;
  }

  meetingJoiningStatus() {
    this.subscribers.push(this.rtc.meetingJoiningStatusListener().subscribe((data) => {
      this.meeting.awaitConfirmation = false;
      if (this.waitInterval)
        clearTimeout(this.waitInterval);
      this.meetingJoiningObs.next(data);
    }))
    return this.meetingJoiningObs;
  }

  getUsers(meetingUUID?) {
    return this.apiService[meetingUUID ? 'getAllUsersForMeeting' : 'getAllUsers'](meetingUUID || this.appContext.eventData.eventUUID)
      .pipe(tap(users => {
        this.meetingUsersList = users[meetingUUID ? "usersdata" : "usersData"];
      }).bind(this));
  }


  addMeetingPeerListener() {
    this.subscribers.push(this.rtc.addMeetingPeerListener().subscribe(async (meetingData) => {
      console.log("Added meeting peer listener.....", meetingData);
      let p = this.addParticipant(meetingData, this.localStream);
      console.log("particcipants ==", this.meeting.participants);
      this.meetingPeerObs.next(meetingData);
    }));
    return this.meetingPeerObs;
  }

  removePeer() {

  }


  approvalStatusListener() {
    this.subscribers.push(this.rtc.approvalStatusListener().subscribe((data) => {
      console.log("approval status received ... ", data);
    }));
  }
  meetingNotAvailableListner() { }
  hostNotAvailableListner() { }
  newMeetingMessageListner() { }

  getJSON() {
    let pdata = [];
    this.meeting.participants.forEach(p => {
      pdata[p.getUUID()] = p.getJSON();
    });
    return pdata;
  }

  mute(type, userUUID) {
    this.rtc.mutedAV({ type: type, who: userUUID, status: false, meetingUUID: this.meeting.meetingUUID, host: true, isSelf: false });
    this.meeting.muted = false
    console.log("muted::" + userUUID);
  }

  unmute(type, userUUID) {
    //this.rtc.mutedAV({ type: type, who: this.selfUser.getUUID(), status:false, meetingUUID: this.meeting.meetingUUID, host: false, isSelf: true });
    console.log("unmuted::" + userUUID);
  }

  getParticipant(user) {
    return this.meeting.participants[user];
  }




  mutedAVListner() {
    this.rtc.mutedAVListner().subscribe((data) => {
      console.log("REcevied muted Listener .. ", data);
      let p = this.meeting.participants[data['who']]
      p.mute();
    });
  }

}
