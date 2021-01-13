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
import { MockPeer } from './mockpeer';
import { PeertoPeerManager } from './peertopeermanager';
import * as moment from 'moment';
import { ErrorService } from './../service/error.service';
import { Host } from './host'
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
  started;
  requestor;
  awaitConfirmation = false;
  isConfirmUnmute = false;
  participantsSpeakings = [];
  token;
};

export class Meeting {
  // Concept: Update State in this object and inform GUI
  //  meeting:MeetingState;
  apiService: ApiService;
  appContext: ContextService;
  error: ErrorService;
  rtc: RtcService;
  logger: LoggerService;
  waitInterval;
  meetingDetailsInteval = null;
  subscribers = [];
  localStream;
  localVideo;
  screenSharedBy: any = {};
  meetingUsersList;
  meetingData: any;
  host;
  approveRequestObs = new Subject();
  joinReqObservable = new Subject();
  meetingJoiningObs = new Subject();
  meetingPeerObs = new Subject();
  endMeetingObs = new Subject();
  peermanager: any;
  connectionActive = new Subject();
  newMeetingObs = new Subject();
  joinMeetingObs = new Subject();
  restartMeetingObs = new Subject();
  addMeetingPeerObs = new Subject();
  newUserJoinedObs = new Subject();
  selfUser: any;
  meeting: any;
  otum: any;
  otumObs = new Subject();
  stateChange = new Subject();

  constructor(private inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    //  this.participant = new Participant(inject);
    this.logger = inject.get(LoggerService);
    this.error = inject.get(ErrorService);

    if (this.appContext.peermanager == undefined)
      this.appContext.peermanager = new MockPeer(inject);
    //   this.appContext.peermanager = new PeertoPeerManager(this.inject);
    //  this.peermanager = new Backendpeer(inject);
    this.meeting = new MeetingState();
    this.meeting.participants = {};
  }

  createMeeting(meetingTopic, selfUser) {
    return new Promise((resolve, reject) => {
      this.apiService.createMeeting(meetingTopic).subscribe((data: any) => {
        if (data.meetingData && data.meetingData['meetingUUID']) {
          this.meeting.meetingUUID = data.meetingData['meetingUUID']
          this.meeting.meetingTopic = data.meetingData['meetingName'];
          this.meeting.createdby = data.meetingData['createdby'];
          this.meeting.token = data['meetingToken'];
          this.selfUser = new SelfUser(selfUser, this.meeting.meetingUUID, this.inject);
          this.selfUser.setasHost();
          this.host = new Host(this.inject, this);
          this.rtc.verifyMeetingToken(this.meeting.token, async cb => {
            console.log("verifying token complete .. now joining..", cb)
            this.meeting.participants[selfUser['userUUID']] = this.selfUser;
            this.stateChange.next(this.getJSON());
            resolve(data);
          });
          // need to error case for verify token ..
        } else {
          reject("Couldn't create meeting.")
        }
      });
    })
  }

  getSelfUser() {
    return this.selfUser;
  }

  getHost() {
    return this.host;
  }

  startMeeting(meetingData, selfUser) {
    this.meetingData = meetingData;
    return new Promise((resolve, reject) => {
      this.selfUser = new SelfUser(selfUser, this.meeting.meetingUUID, this.inject);
      this.selfUser.setasHost();
      this.host = new Host(this.inject, this);
      console.log("host ..", this.host);
      //  this.apiService.createMeeting(meetingTopic).subscribe((data: any) => {
      if (meetingData && meetingData['meetingUUID']) {
        this.meeting.meetingUUID = meetingData['meetingUUID']
        this.meeting.meetingTopic = meetingData['meetingName'];
        this.meeting.createdby = meetingData['createdby'];
        this.meeting.participants[selfUser['userUUID']] = this.selfUser;
        this.apiService.getMeetingToken(this.meeting.meetingUUID).subscribe((tdata: any) => {
          this.meeting.token = tdata['meetingToken'];
          this.rtc.verifyMeetingToken(this.meeting.token, async cb => {
            console.log('verifying token complete .. now joining..', cb);
            this.meeting.participants[selfUser['userUUID']] = this.selfUser;
            this.stateChange.next(this.getJSON());

            this.apiService.getAllUsersForMeeting(meetingData['meetingUUID']).subscribe((meetingDetails: any) => {
              if (meetingDetails.status === 'success') {
                console.log("++++ meeting deatils", meetingDetails)
                let usersList = meetingDetails.usersdata;
                usersList.filter(userObj => userObj.userUUID != selfUser.userUUID).map(async userObj => {
                  console.log("++++ user deatils", userObj)
                  var userUUID = userObj.userUUID
                  meetingData.joinee = userUUID;
                  let p: any = await this.addParticipant(Object.assign({}, meetingData), this.localStream);
                  console.log("+ requesting offer : ", userUUID)
                  this.rtc.requestForOffer(userUUID);
                  console.log("add participant.", p)
                  this.meetingPeerObs.next(p);
                  this.stateChange.next(this.getJSON());
                })
              }
            })

            resolve(this.meeting);
          });
        });
        // need to add error case for gettoken and verify token ..
      } else {
        reject("Couldn't create meeting.")
      }
      //    });
    })
  }

  async initMeeting() {
    console.log("initmeeting ..");
    return new Promise((resolve, reject) => {
      this.apiService.updateMeetingDetails({ meetingUUID: this.meeting.meetingUUID, initiated: true })
        .subscribe((data: any) => {
          if (data.status == 'success') {
            this.rtc.startTheMeeting({ meetingUUID: this.meeting.meetingUUID }, function (startedData) {
              console.log("[RTC] Meeting inititated.. true..");
              resolve(true)
            })
          } else {
            reject("Couldn't initiate the meeting")
          }
        })
    })
  }

  restartMeeting(stream, selfUser, meetingId) {
    console.log("Restart Meeting ...")
    this.rtc.sendmeetingRestart(meetingId);
    let self = this.selfUser = new SelfUser(selfUser, this.meeting.meetingUUID, this.inject);
    this.meeting.participants[selfUser['userUUID']] = this.selfUser;
    return of(meetingId);
  }


  joinMeeting(meetingToken, selfUser, meetingData) {
    this.meetingData = meetingData;
    console.log("join meeting", selfUser, meetingData);
    this.meeting.meetingUUID = meetingData['meetingUUID']
    this.meeting.meetingTopic = meetingData['meetingName'];
    return new Promise((res, rej) => {
      this.selfUser = new SelfUser(selfUser, this.meeting.meetingUUID, this.inject);
      console.log("verifying token ..")
      this.rtc.verifyMeetingToken(meetingToken, async cb => {
        console.log("verifying token complete .. now joining..", cb)

        this.apiService.joinMeeting(meetingData['meetingUUID']).subscribe((joinedData: any) => {
          if (joinedData.status == 'success') {
            this.meeting.participants[selfUser['userUUID']] = this.selfUser;
            this.stateChange.next(this.getJSON());
            res(this.meeting.participants)
            console.log("joined meeting", selfUser, meetingData);
            this.apiService.getAllUsersForMeeting(meetingData['meetingUUID']).subscribe((meetingDetails: any) => {
              if (meetingDetails.status === 'success') {
                console.log("++++ meeting deatils", meetingDetails)
                let usersList = meetingDetails.usersdata;
                usersList.filter(userObj => userObj.userUUID != selfUser.userUUID).map(async userObj => {
                  console.log("++++ user deatils", userObj)
                  var userUUID = userObj.userUUID
                  meetingData.joinee = userUUID;
                  let p: any = await this.addParticipant(Object.assign({}, meetingData), this.localStream);
                  console.log("+ requesting offer : ", userUUID)
                  this.rtc.requestForOffer(userUUID);
                  console.log("add participant.", p)
                  this.meetingPeerObs.next(p);
                  this.stateChange.next(this.getJSON());
                })
              }
            })
          } else {
            rej("Couldn't join meeting.")
          }
        });
      });
    })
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
    return new Promise((res, rej) => {
      let participantObj: Participant;


      this.apiService.getUserMeetingState(meetingData.joinee, this.meeting.meetingUUID).subscribe((userObj: any) => {

        if (userObj.user != undefined && meetingData.joinee) {
          console.log("fetched user Details..", userObj)
          //  let userDetails = { userUUID: meetingData.joinee, userName: userObj.user.userName };
          let userDetails = userObj['user'];
          participantObj = new Participant(Object.assign({}, userDetails), this.meeting.meetingUUID, this.inject);
          this.meeting.participants[meetingData.joinee] = participantObj;

          this.participantStateChange(participantObj);
          participantObj.connect(meetingData, this.meeting.meetingUUID);

          res(participantObj);
        } else {
          console.log("User not found: ", meetingData, userObj)
          rej("User not found.")
        }
      });
    })
  }

  // meeting state change shall emit changes in participant too. subscribe to all participants.
  // to make UI subscriptions easier, and avoid repeat code in UI.
  participantStateChange(participantObj) {
    participantObj.userStateChangeObs.subscribe((data) => {
      console.log("received user state change ... reemitting as meeting data changed");
      this.stateChange.next(this.getJSON());

    })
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


  getOtum() {
    console.log("getotum", this.otum);
    if (this.otum != undefined) return of(this.otum);
    console.log("fetching otum..for:", this.meeting.meetingUUID)
    this.apiService.getMeetingOTMU({ meetingUUID: this.meeting.meetingUUID }).subscribe((data) => {
      console.log("Received otum ..", data);
      this.otumObs.next(data['otum']);
      this.otum = data['otum'];
    });
    return this.otumObs;
  }


  approveRequestListener() {
    this.subscribers.push(this.rtc.approveRequestListener().subscribe((data) => {
      console.log("Join REq Listener ...", data);
      if (data['requestQueue'].length == 0) {
        return;
        //  this.approveRequestObs.next([]);
      }
      let user = data['requestQueue'][0].split("_#_")[0];
      console.log("...........user ..", user);
      this.approveRequestObs.next(user);
    }))

    return this.approveRequestObs;
  }

  makeJoinRequest() {
    this.rtc.makeJoinRequest(this.meeting.meetingUUID);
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

  addMeetingPeerListener() {
    this.subscribers.push(this.rtc.addMeetingPeerListener().subscribe(async (meetingData) => {

      console.log("Added meeting peer listener.....", meetingData);
      if (this.meeting.participants[meetingData.joinee]) {
        console.log("+++ participant obj exists", this.meeting.participants[meetingData.joinee])
        this.meeting.participants[meetingData.joinee].reset()
        this.meeting.participants[meetingData.joinee].connect(meetingData, meetingData.meetingUUID)
        this.stateChange.next(this.getJSON());
        this.meetingPeerObs.next(this.meeting.participants[meetingData.joinee]);
      } else {
        await this.addParticipant(Object.assign({}, meetingData), this.localStream);
        console.log("particcipants ==", this.meeting.participants);
      }

      this.stateChange.next(this.getJSON());
      this.meetingPeerObs.next(this.meeting.participants[meetingData.joinee]);
    }));

    return this.meetingPeerObs;
  }

  removePeer() {
  }


  meetingNotAvailableListner() { }
  hostNotAvailableListner() { }
  newMeetingMessageListner() { }

  newUserJoinedListener() {
    this.rtc.userAdded().subscribe(async (userData) => {
      console.log("userAdded.. ", userData);
      this.newUserJoinedObs.next(userData);
    })
    return this.newUserJoinedObs;
  }

  getJSON() {
    let pdata = [];
    //  console.log("participants array length::",this.meeting.participants.length);
    //  this.meeting.participants.forEach(p => {
    for (var key in this.meeting.participants) {
      let p = this.meeting.participants[key];
      pdata[p.getUUID()] = p.getJSON();
      console.log("get json data for participant", p.getUUID(), pdata[p.getUUID()]);
    }
    return { meeting: this.meeting, participants: pdata };
  }

  getParticipant(user) {
    return this.meeting.participants[user];
  }

  getParticipants() {
    return this.meeting.participants;
  }

  getMeetingUUID() {
    return this.meeting.meetingUUID;
  }

  toggleAV(type, userUUID) {
    if (userUUID == this.selfUser.getUUID()) {
      this.selfUser.toggleAV(type);
    }
    else if (this.host) {
      this.host.toggleAV(type, userUUID);
    }
  }

}
