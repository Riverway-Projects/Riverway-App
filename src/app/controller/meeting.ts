import { Participant } from "./participant";
import { SelfUser } from "./selfuser";
import { of } from 'rxjs';
import { ApiService } from '../service/api.service';
import { RtcService } from '../service/rtc.service';
import { LoggerService } from '../service/logger/logger.service';
import { ContextService } from "../service/context.service";
import { LocalmediaService } from "../service/localmedia.service";
import { Injector } from '@angular/core';
import { tap, map } from 'rxjs/operators';
import { Observable, BehaviorSubject, Subject } from 'rxjs';
import { Peermanager } from './peermanager';
import { Backendpeer } from './backendpeer';
import { MockPeer } from './mockpeer';
import { PeertoPeerManager } from './peertopeermanager';
import { ErrorService } from './../service/error.service';
import { Host } from './host'
import { SoundMeter } from "./../portal/soundmeter"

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

  waitInterval; Mee
  meetingDetailsInteval = null;
  subscribers = [];
  localStream;
  localVideo;
  screenSharedBy: any = {};
  meetingUsersList;
  media: any;
  meetingData: any;
  host;

  requestQueueListObs = new Subject();
  joinReqObservable = new Subject();
  meetingJoiningObs = new Subject();
  meetingPeerObs = new Subject();
  endMeetingObs = new Subject();
  leaveMeetingObs = new Subject();
  connectionActive = new Subject();
  newMeetingObs = new Subject();
  joinMeetingObs = new Subject();
  restartMeetingObs = new Subject();
  addMeetingPeerObs = new Subject();
  newUserJoinedObs = new Subject();
  approvalStatusObs = new Subject();
  verifyMeetinTokenObs = new Subject();
  newGlobalMessageObs = new Subject();
  deleteMessageListener = new Subject();
  otumObs = new Subject();
  stateChange = new Subject();

  peermanager: any;
  selfUser: any = {};
  meeting: any;
  otum: any;
  isFirstTime: Boolean = true;
  receivedPeerRq = {}
  approveList = [];
  connectionCheckInterval = null
  screenShareStream = null

  constructor(private inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.media = inject.get(LocalmediaService);
    //  this.participant = new Participant(inject);
    this.logger = inject.get(LoggerService);
    this.error = inject.get(ErrorService);

    if (this.appContext.peermanager == undefined)
      this.appContext.peermanager = new MockPeer(inject);
    //   this.appContext.peermanager = new PeertoPeerManager(this.inject);
    //  this.peermanager = new Backendpeer(inject);
    this.meeting = new MeetingState();
    this.meeting.participants = {};
    this.meeting.gotPeers = {};
    this.meeting.retryPeers = {};
    this.receivedPeerRq = {}
    this.approveList = [];

    navigator.mediaDevices.ondevicechange = (event) => {
      this.getEnumeratedDevices()
    }

    this.getEnumeratedDevices()

    this.rtc.verifyMeetingTokenListener().subscribe((data) => {
      this.apiService.getMeetingToken(this.meeting.meetingUUID).subscribe(async (tdata: any) => {
        console.log("sending verify token")
        this.verifyMeetingToken(tdata['meetingToken'], null, true)
      });
    })

    this.subscribers.push(this.rtc.newConnectionOpened().subscribe((data) => {
      if (this.connectionCheckInterval) {
        clearInterval(this.connectionCheckInterval);
      }

      this.subscribers.map(sub => sub && sub.unsubscribe());
      this.appContext.peermanager = null;
      this.appContext.localStream.getTracks().forEach(track => track.stop());
      this.meeting.participants = {};
      this.meeting.gotPeers = {};
      this.meeting.retryPeers = {};
      this.meeting = null

      if (document.querySelector("#videos"))
        document.querySelector("#videos").innerHTML = '';

      if (document.querySelector('.new-session')) {
        document.querySelector('.new-session').classList.add('show')
      }
    }))

    this.subscribers.push(this.rtc.activeUsersListener().subscribe((data) => {
      console.log("Active users: ", data.activeUsers)
      this.appContext.addLogsToUI(`Active Users : ${data.activeUsers.toString()}`)

      // data.activeUsers.map(userUUID => {

      //   if (!this.meeting.participants[userUUID])
      //     return;

      //   console.log("+++ RETRY FLOW:INIT FLOW", userUUID, this.meeting.participants[userUUID] && this.meeting.participants[userUUID].peermanager.peers[userUUID] && this.meeting.participants[userUUID].peermanager.peers[userUUID].connection)

      //   if (this.meeting.participants[userUUID] && this.meeting.participants[userUUID].peermanager.peers[userUUID] && this.meeting.participants[userUUID].peermanager.peers[userUUID].connection) {
      //     if (
      //       this.meeting.participants[userUUID].peermanager.peers[userUUID].connection.connectionState !== 'connected' ||
      //       this.meeting.participants[userUUID].peermanager.peers[userUUID].connection.iceConnectionState !== 'connected'
      //     ) {

      //       if (this.meeting.retryPeers[userUUID].retryInitiated) {

      //         // console.log("+++ RETRY FLOW: RETRY INIT ALREADY", this.meeting.participants[userUUID])
      //         this.appContext.addLogsToUI(`Retry Already initited : ${userUUID}`, true)

      //         if (document.querySelector(`#user-${userUUID.replace(":", "")} .state`))
      //           document.querySelector(`#user-${userUUID.replace(":", "")} .state`).innerHTML = "Peer Status: Retrying (" + this.meeting.retryPeers[userUUID].retryCount + ")"

      //         if (((Date.now() - this.meeting.retryPeers[userUUID].retryInitiatedAt) / 1000) > 20) {
      //           this.appContext.addLogsToUI(`Last retry started 20s ago: ${userUUID}`, true)
      //           // console.log("+++ RETRY FLOW: Last retry started 20s ago", this.meeting.participants[userUUID])
      //           if (document.querySelector(`#user-${userUUID.replace(":", "")} .state`))
      //             document.querySelector(`#user-${userUUID.replace(":", "")} .state`).innerHTML = "Peer Status: Retrying again"
      //           this.meeting.retryPeers[userUUID].retryInitiated = false;
      //         }
      //       }

      //       if (!this.meeting.retryPeers[userUUID].retryInitiated && this.meeting.retryPeers[userUUID].retryCount < 11) {
      //         this.appContext.addLogsToUI(`Retrying : ${userUUID}`, true)
      //         this.logger.info("Facade", `Retrying to connect : ${userUUID}.`, { ...this.meeting.retryPeers[userUUID] }, this.meeting.meetingUUID);
      //         // console.log("+++ RETRY FLOW: Last retry again", this.meeting.participants[userUUID])
      //         this.meeting.retryPeers[userUUID].retryInitiated = true;
      //         this.meeting.retryPeers[userUUID].retryInitiatedAt = Date.now();
      //         this.meeting.retryPeers[userUUID].retryCount++;
      //         this.meeting.participants[userUUID].retry(d => {
      //           console.log("++++ connection retry sucess", this.meeting.participants[userUUID])
      //         })
      //       }
      //     }

      //     if (this.meeting.participants[userUUID].peermanager.peers[userUUID].connection.connectionState == 'connected' &&
      //       this.meeting.participants[userUUID].peermanager.peers[userUUID].connection.iceConnectionState == 'connected') {
      //       // console.log("+++ RETRY FLOW: connected", this.meeting.participants[userUUID])
      //       this.meeting.retryPeers[userUUID].retryInitiated = false;
      //       this.meeting.retryPeers[userUUID].retryCount = 0;
      //       this.appContext.addLogsToUI(`Connected (meeting.ts) : ${userUUID}`)
      //     }
      //   } else {
      //     if (this.meeting.participants[userUUID] && (!this.meeting.retryPeers[userUUID].retryInitiated || this.meeting.retryPeers[userUUID].retryCount < 11)) {
      //       this.appContext.addLogsToUI(`Peer object not Available : ${userUUID}`)
      //       this.appContext.addLogsToUI(`Retrying : ${userUUID}`, true)

      //       // console.log("+++ RETRY FLOW: not available", this.meeting.participants[userUUID], this.meeting.retryPeers, this.meeting.retryPeers[userUUID], userUUID)
      //       if (document.querySelector(`#user-${userUUID.replace(":", "")} .state`))
      //         document.querySelector(`#user-${userUUID.replace(":", "")} .state`).innerHTML = "Peer Status: Retrying (" + 0 + ")"

      //       this.logger.info("Facade", `Retrying to connect : ${userUUID}.`, { ...this.meeting.retryPeers[userUUID] }, this.meeting.meetingUUID);
      //       this.meeting.retryPeers[userUUID].retryInitiated = true;
      //       this.meeting.retryPeers[userUUID].retryInitiatedAt = Date.now();
      //       this.meeting.retryPeers[userUUID].retryCount = 0;
      //       this.meeting.participants[userUUID].retry(d => {
      //         console.log("++++ connection retry sucess")
      //       })
      //     }
      //   }
      // })
    }))

    this.connectionCheckInterval = setInterval(() => {
      for (let userUUID in this.appContext.peermanager.peers) {
        var pco = this.appContext.peermanager.peers[userUUID];
        var pc = pco.connection
        var participantObj = this.meeting.participants[userUUID]

        try {
          if (pc) {
            if (participantObj) {
              participantObj.iceConnectionState = pc.iceConnectionState
              participantObj.connectionState = pc.connectionState
              participantObj.signalingState = pc.signalingState
              participantObj.iceGatheringState = pc.iceGatheringState

              if(participantObj.stats) {
                participantObj.stats.timestamp = new Date().toLocaleString()
                participantObj.stats.iceConnectionState = pc.iceConnectionState
                participantObj.stats.connectionState = pc.connectionState

                if (pc.connectionState == 'connected' && pc.iceConnectionState == 'connected') {
                  participantObj.stats.state = "Connected"
                } else {
                  participantObj.stats.state = "Not connected"
                }

                participantObj.stats.signalingState = pc.signalingState
                participantObj.stats.iceGatheringState = pc.iceGatheringState
              }
            }

            if (document.querySelector(`#user-${userUUID.replace(":", "")} .timestamp`)) {
              document.querySelector(`#user-${userUUID.replace(":", "")} .timestamp`).innerHTML = new Date().toLocaleString()
            }

            if (document.querySelector(`#user-${userUUID.replace(":", "")} .icestate`)) {
              document.querySelector(`#user-${userUUID.replace(":", "")} .icestate`).innerHTML = "ICE State: " + pc.iceConnectionState
            }

            if (document.querySelector(`#user-${userUUID.replace(":", "")} .connectionstate`)) {
              document.querySelector(`#user-${userUUID.replace(":", "")} .connectionstate`).innerHTML = "Conn State: " + pc.connectionState
            }

            if (pc.connectionState == 'connected' && pc.iceConnectionState == 'connected') {
              if (document.querySelector(`#user-${userUUID.replace(":", "")} .state`)) {
                document.querySelector(`#user-${userUUID.replace(":", "")} .state`).innerHTML = "Peer Status: Connected"
              }
            } else {
              if (document.querySelector(`#user-${userUUID.replace(":", "")} .state`)) {
                document.querySelector(`#user-${userUUID.replace(":", "")} .state`).innerHTML = "Peer Status: Not connected"
              }
            }

            if (document.querySelector(`#user-${userUUID.replace(":", "")} .signallingstate`)) {
              document.querySelector(`#user-${userUUID.replace(":", "")} .signallingstate`).innerHTML = "Signal State: " + pc.signalingState
            }

            if (document.querySelector(`#user-${userUUID.replace(":", "")} .icegatherstate`)) {
              document.querySelector(`#user-${userUUID.replace(":", "")} .icegatherstate`).innerHTML = "ICE Gather St: " + pc.iceGatheringState
            }

            pc.getStats().then(repo => {
              repo.forEach(report => {
                if (report.type === 'outbound-rtp' && report.mediaType === 'audio') {
                  if(participantObj && participantObj.stats) participantObj.stats.asent = report.bytesSent / 1000
                  if (document.querySelector(`#user-${userUUID.replace(":", "")} .asent`)) {
                    document.querySelector(`#user-${userUUID.replace(":", "")} .asent`).innerHTML = `Audio Sent: ${report.bytesSent / 1000} KB `
                  }
                }
                if (report.type === 'outbound-rtp' && report.mediaType === 'video') {
                  if(participantObj && participantObj.stats) participantObj.stats.vsent = report.bytesSent / 1000
                  if (document.querySelector(`#user-${userUUID.replace(":", "")} .vsent`)) {
                    document.querySelector(`#user-${userUUID.replace(":", "")} .vsent`).innerHTML = `Video Sent: ${report.bytesSent / 1000} KB `
                  }
                }
                if (report.type === 'inbound-rtp' && report.mediaType === 'audio') {
                  if(participantObj && participantObj.stats) participantObj.stats.areceived = report.bytesReceived / 1000
                  if (document.querySelector(`#user-${userUUID.replace(":", "")} .areceived`)) {
                    document.querySelector(`#user-${userUUID.replace(":", "")} .areceived`).innerHTML = `Audio Received: ${report.bytesReceived / 1000} KB `
                  }
                }
                if (report.type === 'inbound-rtp' && report.mediaType === 'video') {
                  if(participantObj && participantObj.stats) participantObj.stats.vreceived = report.bytesReceived / 1000
                  if (document.querySelector(`#user-${userUUID.replace(":", "")} .vreceived`)) {
                    document.querySelector(`#user-${userUUID.replace(":", "")} .vreceived`).innerHTML = `Video Received: ${report.bytesReceived / 1000} KB `
                  }
                }
              })
            })
          } else {

            if (participantObj && participantObj.stats) {
              participantObj.iceConnectionState = false
              participantObj.connectionState = false
              participantObj.signalingState = false
              participantObj.iceGatheringState = false
              participantObj.stats.timestamp = new Date().toLocaleString()
              participantObj.stats.iceGatheringState = "Not connected"
              participantObj.stats.signalingState = "Not connected"
              participantObj.stats.connectionState = "Not connected"
              participantObj.stats.asent = '0'
              participantObj.stats.iceConnectionState = "Not connected"
              participantObj.stats.state = 'Not connected'
              participantObj.stats.areceived = '0'
            }

            if (document.querySelector(`#user-${userUUID.replace(":", "")} .timestamp`)) {
              document.querySelector(`#user-${userUUID.replace(":", "")} .timestamp`).innerHTML = new Date().toLocaleString()
            }

            if (document.querySelector(`#user-${userUUID.replace(":", "")} .icestate`)) {
              document.querySelector(`#user-${userUUID.replace(":", "")} .icestate`).innerHTML = "ICE State: Not connected"
            }

            if (document.querySelector(`#user-${userUUID.replace(":", "")} .icegatherstate`)) {
              document.querySelector(`#user-${userUUID.replace(":", "")} .icegatherstate`).innerHTML = "ICE Gather: Not connected"
            }

            if (document.querySelector(`#user-${userUUID.replace(":", "")} .connectionstate`)) {
              document.querySelector(`#user-${userUUID.replace(":", "")} .connectionstate`).innerHTML = "Conn State: Not connected"
            }

            if (document.querySelector(`#user-${userUUID.replace(":", "")} .signallingstate`)) {
              document.querySelector(`#user-${userUUID.replace(":", "")} .signallingstate`).innerHTML = "Signal State: Not connected"
            }

            if (document.querySelector(`#user-${userUUID.replace(":", "")} .asent`)) {
              document.querySelector(`#user-${userUUID.replace(":", "")} .asent`).innerHTML = `Audio Sent: 0 KB `
            }

            if (document.querySelector(`#user-${userUUID.replace(":", "")} .areceived`)) {
              document.querySelector(`#user-${userUUID.replace(":", "")} .areceived`).innerHTML = `Audio Received: 0 KB `
            }

            if (document.querySelector(`#user-${userUUID.replace(":", "")} .state`)) {
              document.querySelector(`#user-${userUUID.replace(":", "")} .state`).innerHTML = "Peer Status: Not connected"
            }
          }
        } catch (e) {
          console.log("Eerror: ", e.message)
        }
      }
    }, 1000)
  }

  createMeeting(meetingTopic, selfUser) {
    return new Promise((resolve, reject) => {
      this.apiService.createMeeting(meetingTopic).subscribe((data: any) => {
        if (data.meetingData && data.meetingData['meetingUUID']) {
          this.appContext.currentMeeting = data.meetingData;
          this.meeting.meetingUUID = data.meetingData['meetingUUID']
          this.meeting.meetingTopic = data.meetingData['meetingName'];
          this.meeting.createdby = data.meetingData['createdby'];
          this.meeting.token = data['meetingToken'];
          this.selfUser = new SelfUser(selfUser, this.meeting.meetingUUID, this.inject);
          this.selfUser.setasHost();
          this.host = new Host(this.inject, this);
          this.logger.info("Facade", "create meeting", data, this.meeting.meetingUUID);
          this.verifyMeetingToken(this.meeting.token, resolve, false)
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
    this.appContext.currentMeeting = meetingData;
    return new Promise((resolve, reject) => {
      this.selfUser = new SelfUser(selfUser, this.meeting.meetingUUID, this.inject);
      this.selfUser.setasHost();

      const soundMeter = new SoundMeter(new AudioContext());
      soundMeter.connectToSource(this.appContext.localStream, function (e) {
        if (e) {
          alert(e);
          return;
        }
      });
      this.selfUser.soundMeter = soundMeter
      this.host = new Host(this.inject, this);
      console.log("host ..", this.host);
      //  this.apiService.createMeeting(meetingTopic).subscribe((data: any) => {
      if (meetingData && meetingData['meetingUUID']) {
        this.meeting.meetingUUID = meetingData['meetingUUID']
        this.meeting.meetingTopic = meetingData['meetingName'];
        this.meeting.createdby = meetingData['createdby'];
        this.meeting.participants[selfUser['userUUID']] = this.selfUser;
        this.apiService.getMeetingToken(this.meeting.meetingUUID).subscribe(async (tdata: any) => {
          this.meeting.token = tdata['meetingToken'];
          // await this.createPeerObjects(selfUser, meetingData, []);
          console.log("sending verify token")
          this.selfUser.participant.state = {
            micActive: this.appContext.localStream && this.appContext.localStream.getAudioTracks()[0] ? this.appContext.localStream.getAudioTracks()[0].enabled : false,
            videoActive: this.appContext.localStream && this.appContext.localStream.getVideoTracks()[0] ? this.appContext.localStream.getVideoTracks()[0].enabled : false
          };

          this.apiService.updateUserMeetingState(this.meeting.meetingUUID, this.selfUser.participant).subscribe((data) => {
            this.verifyMeetingToken(this.meeting.token, resolve, false)
          });

        });
        // need to add error case for gettoken and verify token ..
      } else {
        reject("Couldn't create meeting.")
      }
      //    });
    })
  }

  verifyMeetingToken(token, resolve?, reVerify = false) {
    this.rtc.verifyMeetingToken(token, reVerify, async cb => {
      console.log('verifying token complete .. now joining..', cb);
      this.appContext.addLogsToUI(`Verify Token Complete`)
      this.meeting.participants[this.selfUser['userUUID']] = this.selfUser;
      this.stateChange.next(this.getJSON());
      this.verifyMeetinTokenObs.next(cb)
      this.logger.info("Facade", `Meeting token verification complete.`, this.selfUser.participant, this.meeting.meetingUUID);
      if (resolve)
        resolve(this.meeting);
    });
  }

  async initMeeting() {
    console.log("initmeeting ..", this.meeting);
    return new Promise((resolve, reject) => {
      this.apiService.updateMeetingDetails({ meetingUUID: this.meeting.meetingUUID, initiated: true })
        .subscribe((data: any) => {
          if (data.status == 'success') {
            // this.rtc.startTheMeeting({ meetingUUID: this.meeting.meetingUUID }, function (startedData) {
            //   console.log("[RTC] Meeting inititated.. true..");
            // })
            resolve(true)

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
    this.appContext.currentMeeting = meetingData;
    return new Promise((res, rej) => {
      this.selfUser = new SelfUser(selfUser, this.meeting.meetingUUID, this.inject);
      const soundMeter = new SoundMeter(new AudioContext());
      soundMeter.connectToSource(this.appContext.localStream, function (e) {
        if (e) {
          alert(e);
          return;
        }
      });
      this.selfUser.soundMeter = soundMeter
      this.apiService.joinMeeting(meetingData['meetingUUID']).subscribe(async (joinedData: any) => {
        if (joinedData.status == 'success') {
          // await this.createPeerObjects(selfUser, meetingData, joinedData.users);
          console.log("sending verify token ++++ ", this.selfUser)
          this.selfUser.participant.state = {
            micActive: this.appContext.localStream && this.appContext.localStream.getAudioTracks()[0] ? this.appContext.localStream.getAudioTracks()[0].enabled : false,
            videoActive: this.appContext.localStream && this.appContext.localStream.getVideoTracks()[0] ? this.appContext.localStream.getVideoTracks()[0].enabled : false
          };

          this.logger.info("Facade", `Join meeting ${this.meeting.meetingUUID}`, this.selfUser.participant, this.meeting.meetingUUID);
          this.apiService.updateUserMeetingState(this.meeting.meetingUUID, this.selfUser.participant).subscribe((data) => {
            this.verifyMeetingToken(meetingToken, res);
          });
        } else {
          rej("Couldn't join meeting.")
        }
      });
    })
  }

  // async createPeerObjects(selfUser, meetingData, usersList) {
  //   return new Promise((resolve, reject) => {
  //     console.log("++++ users list", usersList)
  //     usersList.filter(userObj => userObj.userUUID != selfUser.userUUID).map(async userObj => {
  //       console.log("++++ getAllUsersForMeeting user deatils", userObj)
  //       var userUUID = userObj.userUUID
  //       meetingData.joinee = userUUID;
  //       let p: any = await this.addParticipant(Object.assign({}, meetingData), this.localStream);
  //       console.log("+ requesting offer : ", userUUID)
  //       console.log("add participant.", p)
  //       this.meetingPeerObs.next(p);
  //       this.stateChange.next(this.getJSON());
  //     })

  //     resolve(true)
  //   })
  // }

  approveRequest(userUUID, status) {
    let confirm = {
      userUUID: userUUID,
      status: status,
      meetingUUID: this.meeting.meetingUUID
    };
    this.approveList = this.approveList.filter(o => o.userUUID != userUUID);
    this.logger.info("Facade", `Host ${status} => ${userUUID}`, { cstatus: status, userUUID, currentList: this.approveList }, this.meeting.meetingUUID);
    this.rtc.confirmJoinMeeting(confirm);
  }

  endMeeting() {
    // this.subscribers.map(sub => sub.unsubscribe());
    // this.subscribers = [];
    // this.endMeetingObs.next();
    // this.meeting.participants.forEach(p => {
    //   p.disconnect();
    // });
  }

  leaveMeeting() {
    this.subscribers = [];

    this.apiService.leaveMeeting(this.meeting.meetingUUID).subscribe(data => {
      this.rtc.leaveMeeting()
      this.logger.info("Facade", "Leave meeting called", {}, this.meeting.meetingUUID);
      this.subscribers.map(sub => sub.unsubscribe());
      this.appContext.stopLocalStream();
      this.stopScreenShare();
      this.leaveMeetingObs.next();
    })
  }

  addParticipant(meetingData, localStream) {
    return new Promise((res, rej) => {
      let participantObj: Participant;

      this.apiService.getUserMeetingState(meetingData.joinee, this.meeting.meetingUUID).subscribe(async (userObj: any) => {

        if (userObj.user != undefined && meetingData.joinee) {
          console.log("fetched user Details..", userObj)
          //  let userDetails = { userUUID: meetingData.joinee, userName: userObj.user.userName };
          let userDetails = userObj['user'];

          participantObj = new Participant(Object.assign({}, userDetails), this.meeting.meetingUUID, this.inject);
          this.meeting.participants[meetingData.joinee] = participantObj;
          this.meeting.retryPeers[meetingData.joinee] = this.meeting.retryPeers[meetingData.joinee] ? { ...this.meeting.retryPeers[meetingData.joinee] } : {}
          console.log("+++ RETRY FLOW: NEw peer", meetingData.joinee)

          this.participantStateChange(participantObj);
          await participantObj.connect(meetingData, this.meeting.meetingUUID);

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
      this.logger.info("Facade", "On disconnect", meetingData, this.meeting.meetingUUID);
    });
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


  requestQueueListListener() {
    this.subscribers.push(this.rtc.requestQueueListListener().subscribe((data) => {
      if (this.meeting.meetingUUID == data['meetingUUID']) {
        console.log("...........user ..", data);
        if (!this.isFirstTime) {
          new Audio('assets/audio/doorbell.mp3').play();
        }
        this.isFirstTime = false;
        this.approveList = data.requestQueueWithNames;
        this.requestQueueListObs.next(data);
      }
    }))
    return this.requestQueueListObs;
  }

  approvalStatusListener() {
    this.subscribers.push(this.rtc.approvalStatusListener().subscribe((data) => {
      this.logger.info("Facade", `approval status - ${data.cstatus}`, data, this.meeting.meetingUUID);
      this.approvalStatusObs.next(data);
    }))
    return this.approvalStatusObs;
  }

  makeJoinRequest(cb, meetingUUID?: string) {
    this.logger.info("Facade", `Making join request to ${this.meeting.meetingUUID}`, {}, this.meeting.meetingUUID);
    this.rtc.makeJoinRequest(meetingUUID ? meetingUUID : this.meeting.meetingUUID, cb);
  }

  cancelJoinMeetingReq() {
    this.logger.info("Facade", "Cancel join meeting request", {}, this.meeting.meetingUUID);
    this.rtc.cancelJoinMeetingReq(this.meeting.meetingUUID);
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
    this.subscribers.push(this.rtc.addMeetingPeerListener().subscribe(async ({ meetingData, cb }) => {
      console.log(`[WEBRTC] Add Peer`);

      if (this.receivedPeerRq[meetingData.joinee]) {
        console.log("Already Received Peer request from ", meetingData.joinee)
        console.log(`[WEBRTC] Already Add Peer`);
        this.logger.info("Facade", `Already Received Peer request for ${meetingData.joinee}`, meetingData, this.meeting.meetingUUID);
        // this.receivedPeerRq[meetingData.joinee] = false;
        cb();
        return;
      }

      // this.appContext.removeJoiningLog(meetingData.joinee);
      // this.appContext.showJoiningLog(meetingData.joinee);
      // if (meetingData.retrying && !meetingData.makeSuperior) {
      //   this.logger.info("Facade", `Retry - Ignoring add meeting peer - ${meetingData.joinee}`, meetingData, this.meeting.meetingUUID);
      //   return
      // }

      this.logger.info("Facade", `addMeetingPeer listener for ${meetingData.joinee} - ${meetingData.retrying ? 'Retry' : 'Normal'}`, meetingData, this.meeting.meetingUUID);
      this.receivedPeerRq[meetingData.joinee] = true;

      if (this.meeting.participants[meetingData.joinee]) {
        this.meeting.participants[meetingData.joinee].reset();
        delete this.meeting.participants[meetingData.joinee];
      }

      await this.addParticipant(Object.assign({}, meetingData), this.localStream);
      this.logger.info("Facade", `Participant Object created - ${meetingData.joinee}`, meetingData, this.meeting.meetingUUID);

      console.log("particcipants ==", this.meeting.participants);
      this.meeting.participants[meetingData.joinee].startConnection(meetingData, meetingData.meetingUUID)
      this.stateChange.next(this.getJSON());
      this.meetingPeerObs.next(this.meeting.participants[meetingData.joinee]);
      this.receivedPeerRq[meetingData.joinee] = false;
      this.meeting.participants[meetingData.joinee].isSuperior = meetingData.makeSuperior

      if (cb) {
        cb();
        this.logger.info("Facade", `Acknowledging Peer - ${meetingData.joinee}`, meetingData, this.meeting.meetingUUID);
      }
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

  renameMeetingTitle(meetingName: string) {
    // Code here
  }

  renameMeetingTitleListen() {
    // Code here
  }

  renameParticipant(renameUUID: string, rename: string) {
    // Code here
  }

  getChatHistory(ID, isGroup = false) {
    if (isGroup) {
      return this.apiService.getGroupChatHistory(ID)
    } else {
      return this.apiService.getChatHistory(ID)
    }
  }

  sendMessage(data) {
    this.rtc.sendMeetingMessage({ everyone: data.ID === 'global' ? true : false, to: data.ID === 'global' ? this.meeting.meetingUUID : data.ID, ...data })
  }

  deleteChatMessage(data) {
    this.rtc.deleteChatMessage(data);
  }

  deleteMessageListen() {
    this.subscribers.push(this.rtc.deleteMessageListen().subscribe((messageData) => {
      this.deleteMessageListener.next(messageData);
    }))
    return this.deleteMessageListener;
  }

  newGlobalMessageListner() {
    this.subscribers.push(this.rtc.newGlobalMessageListner().subscribe((data) => {
      this.newGlobalMessageObs.next(data);
    }))
    return this.newGlobalMessageObs;
  }

  getEnumeratedDevices() {
    navigator.mediaDevices.enumerateDevices().then((devices) => {
      this.appContext.enumeratedDevices = {}

      for (let i = 0; i < devices.length; i++) {
        if (!this.appContext.enumeratedDevices[devices[i].kind])
          this.appContext.enumeratedDevices[devices[i].kind] = []
        this.appContext.enumeratedDevices[devices[i].kind].push(devices[i])
      }

      this.handleIO('audioinput', 'default');
      document.querySelectorAll("#videos video").forEach((v: any) => {
        if (v.setSinkId)
          v.setSinkId('default')
      })

      console.log("+++ enumerateDevices", this.appContext.enumeratedDevices)
    }).catch(e => {
      console.error("== got error enumerateDevices devices", e)
      this.logger.error("Facade", "Angular exception handler inside getEnumeratedDevices() in meeting.ts fascade", e);
    });
  }

  async startScreenshare() {
    if (this.screenShareStream) {
      this.stopScreenShare();
      return;
    }

    try {
      this.screenShareStream = await this.media.getDisplayMedia();
      console.log("+++ STREAM", this.screenShareStream)

      this.screenShareStream.addEventListener('ended', () => {
        this.stopScreenShare();
      }, false);
      this.screenShareStream.addEventListener('inactive', () => {
        this.stopScreenShare();
      }, false);


      if (this.appContext.peermanager && this.appContext.peermanager.peers) {
        Object.keys(this.appContext.peermanager.peers).map(async userUUID => {
          let pc = this.appContext.peermanager.peers[userUUID];
          pc.isScreenShareNego = true;
          pc.addTracks(this.screenShareStream);
        });
      }

    } catch (err) {
      console.error("Error: " + err);
    }
  }

  attachScreen(participant) {
    if (this.screenShareStream && participant) {

      if (this.appContext.peermanager && this.appContext.peermanager.peers && this.appContext.peermanager.peers[participant.userUUID]) {
        let pc = this.appContext.peermanager.peers[participant.userUUID].connection;
        console.log("+++PART",)

        let isScreenShareExists = false;
        pc.getSenders().forEach(sender => {
          if (sender.track && sender.track.kind == 'video') {
            isScreenShareExists = true;
            console.log("+++PART exist")

          }
        });

        if (!isScreenShareExists) {
          console.log("+++PART adding")
          this.appContext.peermanager.peers[participant.userUUID].isScreenShareNego = true;
          this.appContext.peermanager.peers[participant.userUUID].addTracks(this.screenShareStream);
        }
      }
      return;
    }
  }

  stopScreenShare() {
    if (this.screenShareStream) {
      this.screenShareStream.getTracks().forEach(track => track.stop());

      if (this.appContext.peermanager && this.appContext.peermanager.peers) {
        Object.keys(this.appContext.peermanager.peers).map(async userUUID => {
          let pc = this.appContext.peermanager.peers[userUUID];
          pc.isScreenShareNego = true;
          pc.connection.getSenders().forEach(sender => {
            if (sender.track && sender.track.kind == 'video') {
              pc.connection.removeTrack(sender);
            }
          })
        });
      }
      this.screenShareStream = null;
    }
    this.appContext.screenshareStream = null;
  }

  async handleIO(type, deviceId) {
    if (type == 'audioinput') {
      let stream = await this.media.getStreamByID(deviceId, null)
      let newAudioTrack = stream.getAudioTracks()[0];

      if (this.selfUser && this.appContext.localStream && this.appContext.localStream.getAudioTracks()[0]) {
        newAudioTrack.enabled = this.selfUser.participant.state.micActive;
      }

      const soundMeter = new SoundMeter(new AudioContext());
      soundMeter.connectToSource(stream, (e) => {
        if (e) {
          alert(e);
          return;
        }
        this.appContext.localStream = stream;
        this.selfUser.soundMeter = soundMeter
      });

      if (newAudioTrack && this.appContext.peermanager && this.appContext.peermanager.peers) {
        Object.keys(this.appContext.peermanager.peers).map(async userUUID => {
          let pc = this.appContext.peermanager.peers[userUUID].connection;

          if (pc) {
            let sender = pc.getSenders().filter(sender => sender.track && sender.track.kind == 'audio')[0]
            if (sender) {
              try {
                await sender.replaceTrack(newAudioTrack)
                console.log("++ +TRACK  REPLACED", userUUID, newAudioTrack)
                this.logger.info("Facade", `[WEBRTC] Track replaced for ${userUUID}`, newAudioTrack, this.meeting.meetingUUID);

              } catch (e) {
                console.log("++ +TRACK ReplaceERROR ", userUUID, newAudioTrack)
                this.logger.info("Facade", `[WEBRTC] Track replace error for ${userUUID}`, newAudioTrack, this.meeting.meetingUUID);
              }

            }
          }

          console.log("+++ PEER CONNECTION", pc)
        })
      }

      console.log("+++ audioinput", deviceId, stream)
    } else if (type == 'videoinput') {
      let stream = await this.media.getStreamByID(null, deviceId)
      let newVideoTrack = stream.getVideoTracks()[0];

      if (newVideoTrack) {
        Object.keys(this.appContext.peermanager.peers).map(userUUID => {
          let pc = this.appContext.peermanager.peers[userUUID].connection;

          if (pc) {
            let sender = pc.getSenders().filter(sender => sender.track && sender.track.kind == 'video')[0]
            if (sender) {
              sender.replaceTrack(newVideoTrack)
            }
          }

          console.log("+++ PEER CONNECTION", pc)
        })
      }

      console.log("+++ audioinput", deviceId, stream)
      console.log("+++ videoinput", deviceId)
    }
  }

  renameUser(name) {
    this.selfUser.renameUser(name)
  }

  updateMeetingName(meetingName) {
    if (this.appContext.currentUser.userUUID === this.meetingData.createdby) {
      if (meetingName && meetingName.trim().length > 0) {
        this.apiService.updateMeetingDetails({ meetingUUID: this.getMeetingUUID(), meetingName, meetingTopic: meetingName }).subscribe((data) => {
          this.meeting.meetingName = meetingName;
          this.meeting.meetingTopic = meetingName;
          this.rtc.userStateChange({ type: 'meeting-update', data: { meetingUUID: this.getMeetingUUID(), meetingName, meetingTopic: meetingName } }, function () { })
        });
      }
    }
  }
}
