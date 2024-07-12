import { Participant } from "./participant";
import { ChangeDetectorRef, Self } from "@angular/core";
import { SelfUser } from "./selfuser";
import { of } from "rxjs";
import { ApiService } from "../service/api.service";
import { RtcService } from "../service/rtc.service";
import { LoggerService } from "../service/logger/logger.service";
import { ContextService } from "../service/context.service";
import { CommonService } from "../service/common.service";
import { LocalmediaService } from "../service/localmedia.service";
import { Injector } from "@angular/core";
import { Subject } from "rxjs";
import { ScreenSharePeerConnection } from "./screensharepeerconnection";
import { ErrorService } from "./../service/error.service";
import { Host } from "./host";
import * as Bowser from "bowser";
import { PeerConnection } from "./peerconnection";
import { PeertoPeerManager } from "./peertopeermanager";
import { JanusService } from "./../service/janus.service";

class MeetingIF {
  meetingUUID: string;
  meetingName: string;
  meetingCreatedTS;
  createdby;
  cohost;
  meetingOTUM;
  meetingEnded;
  createbyName;
  isOnlyScreen;
  meetingToken;
  restartedTime;
  participants;
}

export class Meeting {
  // Concept: Update State in this object and inform GUI
  meeting: MeetingIF;
  apiService: ApiService;
  appContext: ContextService;
  error: ErrorService;
  rtc: RtcService;
  logger: LoggerService;
  common: CommonService;

  waitInterval;
  meetingDetailsInteval = null;
  subscribers = [];
  subscribersObj = {};
  localStream;
  localVideo;
  screenSharedBy: any = {};
  meetingUsersList;
  media: any;
  host;

  requestQueueListObs = new Subject();
  joinReqObservable = new Subject();
  meetingJoiningObs = new Subject();
  meetingPeerObs = new Subject();
  endMeetingObs = new Subject();
  leaveMeetingObs = new Subject(); // self
  newUserJoinedObs = new Subject();
  approvalStatusObs = new Subject();
  newGlobalMessageObs = new Subject();
  deleteMessageListener = new Subject();
  removePartUI = new Subject();
  stateChange = new Subject();
  newJanusPublisherObs = new Subject();

  peermanager: PeertoPeerManager;
  selfUser: SelfUser;
  otum: any;
  receivedPeerRq = {};
  approveList = [];
  connectionCheckInterval = null;
  screenShareStarted = null;
  screenSharePeers = {};
  onDeviceChangeCalled = false;
  cwindow: any = window;
  peerStatusSentCount = 0;
  screenShareStream = null;
  janusApi: JanusService;
  cd;
  participants: any = {};

  constructor(private meetingData, private inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.cd = inject.get(ChangeDetectorRef);

    this.rtc = inject.get(RtcService);
    this.rtc.init(this.appContext.userToken);

    this.rtc.connection.subscribe((data) => {
      if (this.selfUser?.isOnline) {
        this.selfUser.isOnline = this.rtc.connected;
      }

      if (data === "disconnected") {
        this.appContext.showSnackBar(
          "warning",
          `Lost connection with server. Please check your Internet/Router.`,
          2000
        );
      }
      if (data === "connected" || data === "reconnected") {
        this.appContext.showSnackBar(
          "success",
          `Connected with server.`,
          2000,
          "rtc-connect"
        );

        // this.fireVerifyConnection((janusData) => {
        //   console.log("Janus: ", janusData);
        // });
        // this.retryJanus();
        this.rtc.joinSocketRoom(meetingData.meetingUUID);
      }
    });

    this.media = inject.get(LocalmediaService);
    //  this.participant = new Participant(inject);
    this.logger = inject.get(LoggerService);
    this.error = inject.get(ErrorService);
    this.common = inject.get(CommonService);
    this.janusApi = inject.get(JanusService);
    this.appContext.isActiveInMeeting = true;

    this.appContext.peermanager = new PeertoPeerManager(this.inject);
    this.meeting = new MeetingIF();
    this.receivedPeerRq = {};
    this.approveList = [];
    this.appContext.currentMeetingFacade = this;
    this.cwindow.meet = this;

    this.meeting = this.meetingData;
    this.meeting.meetingOTUM = this.meetingData.meetingOTUM;
    this.logger.setMeeting(this.meetingData);
    this.appContext.currentMeeting = this.meetingData;

    navigator.mediaDevices.ondevicechange = (event) => {
      if (!this.onDeviceChangeCalled) {
        this.getEnumeratedDevices(true);
        this.onDeviceChangeCalled = true;
      }
    };

    this.getEnumeratedDevices(false);

    this.common.requestListObs.subscribe((data) => {
      if (data == "request") {
        this.common.requestListObs.next(this.approveList);
      }
    });

    this.common.approveRequestObs.subscribe((data: any) => {
      if (data.userUUID) {
        this.approveRequest(data.userUUID, data.status);
      }
    });

    this.subscribers.push(
      this.rtc.newConnectionOpened().subscribe((data) => {
        if (this.connectionCheckInterval) {
          clearInterval(this.connectionCheckInterval);
        }

        this.subscribers.map((sub) => sub && sub.unsubscribe());
        this.appContext.peermanager = null;
        this.appContext.localStream
          .getTracks()
          .forEach((track) => track.stop());
        this.participants = {};
        this.meeting = null;

        if (document.querySelector("#videos"))
          document.querySelector("#videos").innerHTML = "";

        if (document.querySelector(".new-session")) {
          document.querySelector(".new-session").classList.add("show");
        }
      })
    );

    this.subscribers.push(
      this.rtc.pongListener().subscribe((data) => {
        let currentTime = Date.now();
        Object.keys(data).map((userUUID) => {
          var difference = Math.abs(
            (data[userUUID].timestamp - currentTime) / 1000
          );
          // console.log("pong response", userUUID, difference, data, this.participants[userUUID]);

          if (this.participants[userUUID]) {
            // console.log("User obj is available", userUUID, difference, data, this.participants[userUUID])
            if (difference > 30) {
              this.participants[userUUID].isOnline = false;
            } else {
              if (this.rtc.connected) {
                this.participants[userUUID].isOnline = true;
              } else {
                this.participants[userUUID].isOnline = false;
              }
            }
          }
        });
      })
    );

    this.subscribers.push(
      this.rtc.removeParticipantListener().subscribe(async (data1) => {
        if (data1.leave) {
          let userData = { ...this.selfUser.participant, isBlocked: true };
          // this.apiService
          //   .updateUserMeetingState(this.meeting.meetingUUID, userData)
          //   .subscribe((data) => {
          //     this.appContext.showSnackBar(
          //       "error",
          //       `Host banned you from the Conference.`,
          //       5000
          //     );
          //     // this.common.leaveMeetingObs.next(data1);
          //   });
        }
      })
    );

    this.subscribers.push(
      this.rtc.notAllowedToJoinListener().subscribe(async (data) => {
        this.appContext.showSnackBar(
          "error",
          `Not allowed to join. Host banned you from the Conference.`,
          5000
        );
        this.common.nextMessageAwait.next({
          main: "Banned",
          sub: "Host has removed you from this meeting.",
          isBanned: true,
        });
      })
    );

    this.subscribers.push(
      this.rtc.noHostInMeetingListener().subscribe(async (data) => {
        this.appContext.showSnackBar(
          "error",
          `Host is currently unavailable in the meeting.`,
          5000
        );
        this.common.nextMessageAwait.next({
          main: "Host Unavailable!",
          sub: "Host is currently unavailable in the meeting. Try joining again in sometime.",
          noHost: true,
        });
      })
    );

    this.subscribers.push(
      this.rtc.screenShareListener().subscribe(async ({ data, cb }) => {
        if (this.appContext.isServer) {
          const { roomId, started, userUUID, meetingUUID, get } = data;

          // when a SS is started by someone.
          // get is true when someone is already sharing.
          if (started || get) {
            console.log(
              `[janus][screenshare][meeting] ${userUUID} Started screenshare. Room ID: ${roomId}`
            );
            await this.appContext.peermanager.setupScreenshare();
            await this.appContext.peermanager.joinJRoom(
              "screen",
              Number(roomId)
            );
          } else {
            console.log(
              `[janus][screenshare][meeting] ${userUUID} Stopped screenshare.`
            );
            // when ss stopped.
            this.appContext.screenshareStream = {};
            this.appContext.currentMeetingDialog.showScreenshareStarted = false;
            this.appContext.peermanager.stopSubscriberScreenshare();
          }

          return;
        }

        if (data.isJoinee && data.isStop) {
          this.appContext.screenshareStream?.stream
            ?.getTracks()
            .forEach((t) => t.stop());
          this.appContext.screenshareStream = null;

          for (let userUUID in this.screenSharePeers) {
            this.screenSharePeers[userUUID]?.reset();
            this.screenSharePeers[userUUID] = null;
            delete this.screenSharePeers[userUUID];
          }

          this.appContext.isShowScreenShare = false;
          this.appContext.currentMeetingDialog.showScreenshareStarted = false;

          console.log(
            `[screenSharePeer][meeting.ts] screenShare stopping`,
            data,
            this.screenSharePeers
          );
          this.logger.info(
            "Facade",
            `Screenshare stopping`,
            data,
            this.meeting.meetingUUID
          );
          return;
        }

        // who is sharing
        if (!data.isJoinee && !data.isConfirmation) {
          if (
            this.appContext.peermanager &&
            this.appContext.peermanager.peers
          ) {
            if (this.screenSharePeers[data.userUUID]) {
              this.screenSharePeers[data.userUUID]?.reset();
              this.screenSharePeers[data.userUUID] = null;
              delete this.screenSharePeers[data.userUUID];
            }

            this.screenSharePeers[data.userUUID] =
              new ScreenSharePeerConnection(data.userUUID, true, this.inject);
            this.screenSharePeers[data.userUUID].addTracks(
              this.screenShareStream
            );
          }
          this.logger.info(
            "Facade",
            `Screenshare started and created peers`,
            data,
            this.meeting.meetingUUID
          );
          console.log(
            `[screenSharePeer][meeting.ts] screenShare host created peers`,
            data,
            this.screenSharePeers
          );
        }

        // when receiver is ready to receive.
        if (data.isJoinee && !data.isConfirmation) {
          if (this.screenSharePeers[data.userUUID]) {
            this.screenSharePeers[data.userUUID]?.reset();
            this.screenSharePeers[data.userUUID] = null;
            delete this.screenSharePeers[data.userUUID];
          }

          this.screenSharePeers[data.userUUID] = new ScreenSharePeerConnection(
            data.userUUID,
            false,
            this.inject
          );
          this.screenSharePeers[data.userUUID].trackObservable.subscribe(
            (track) => {
              this.appContext.screenshareStream = {
                stream: track.streams[0],
                user: this.participants[data.userUUID],
              };
              this.common.screenShareStream.next("get");
              this.appContext.currentMeetingDialog.showScreenshareStarted =
                true;
            }
          );
          this.logger.info(
            "Facade",
            `Screenshare receiver is ready - ${this.selfUser.userName}`,
            data,
            this.meeting.meetingUUID
          );
          console.log(
            `[screenSharePeer][meeting.ts] screenShare receiver ready`,
            data,
            this.screenSharePeers
          );
        }

        // initial confirmation to check if receiver is ready. & receiver will confirm by invoking cb
        if (data.isJoinee && data.isConfirmation && cb) {
          console.log(
            `[screenSharePeer][meeting.ts] screenShare Acknowledging`,
            data,
            this.screenSharePeers
          );
          this.appContext.showSnackBar(
            "success",
            `Acknowledging screenshare`,
            1000
          );
          this.logger.info(
            "Facade",
            `Screenshare ack screenshare - ${this.selfUser.userName}`,
            data,
            this.meeting.meetingUUID
          );
          cb();
        }
      })
    );

    this.subscribers.push(
      this.rtc.waveHandListener().subscribe(async (data) => {
        const { wave, userUUID } = data;
        let participantObj = this.participants[userUUID];

        if (participantObj) {
          participantObj.hasRisenHand = wave;

          if (wave) {
            new Audio("assets/audio/hand.mp3").play();
          }
        }
      })
    );

    this.subscribers.push(
      this.rtc.requestQueueListListener().subscribe((data) => {
        if (this.meeting.meetingUUID == data["meetingUUID"]) {
          if (data.requestQueueWithNames?.length == 0) return;
          this.approveList = data.requestQueueWithNames;
          this.requestQueueListObs.next(data);
          this.common.requestListObs.next(this.approveList);
          this.appContext.doorBellSound.play().catch((e) => {
            this.logger.error("Facade", "Error playing doorbell", {
              error: e.message,
            });
          });
        }
      })
    );

    this.subscribers.push(
      this.rtc.approvalStatusListener().subscribe((data) => {
        this.logger.info(
          "Facade",
          `approval status - ${data.cstatus}`,
          data,
          this.meeting.meetingUUID
        );

        if (data.cstatus == "approved") {
          this.rtc.getScreenShare();

          const { videoKind } = this.appContext.avSelected;

          // join Janus meeting
          this.appContext.peermanager.joinJRoom(
            videoKind == "withVideo" ? "av" : "ab",
            this.meeting.meetingOTUM
          );
        } else if (data.cstatus == "not-approved") {
          this.common.nextMessageAwait.next({
            main: "Awaiting Confirmation",
            sub: "Please wait while the host approves your request.",
          });
        }
        this.approvalStatusObs.next(data);
      })
    );

    const adjustBandwidth = (noOfPeers) => {
      // if (this.screenShareStream) {
      //   for (let userUUID in this.screenSharePeers) {
      //     let pco = this.screenSharePeers[userUUID];
      //     pco.setBandwidth(noOfPeers);
      //   }
      // }
    };

    setInterval(() => {
      this.sendPeerStatus();
      if (this.rtc.connected) {
        this.rtc.sendPing({ timestamp: Date.now() });
      }

      if (this.appContext.peermanager?.peers) {
        let peers = this.appContext.peermanager.peers;
        let noOfPeers = Object.keys(peers).length;

        // check failed connections every 10 seconds
        if (this.peerStatusSentCount % 2 === 0) {
          this.fireVerifyConnection(this.janusResponseHandle.bind(this));

          // clean up
          Object.keys(peers).map(async (userUUID) => {
            let pc = this.appContext.peermanager.peers[userUUID];
            let connection = pc.connection;

            if (
              ["failed", "closed"].includes(connection.connectionState) &&
              !this.meeting.participants[userUUID].isOnline
            ) {
              pc.reset();
              this.meeting.participants[userUUID]?.leaveObservable.next({
                type: "cleanup",
                message: "User is offline.",
              });
            }
          });
        }

        adjustBandwidth(noOfPeers);
      }

      if (this.peerStatusSentCount % 12 === 0) {
        // check connection every 60 seconds
        // this.fireVerifyConnection();
      }

      this.peerStatusSentCount++;
    }, 5000);
  }

  async retryJanus() {
    if (this.appContext.isServer) {
      if (!this.appContext.peermanager.jPeer?.jHandle?.isConnected()) {
        console.log("[debug] retry, session disconnected, retrying");
        await this.appContext.peermanager.jPeer.setupJanus();
        await this.appContext.peermanager.jPeer.setupAudioBridge();
        this.appContext.peermanager.jPeer.joinRoom(
          "ab",
          Number(this.meeting.meetingOTUM)
        );
      } else {
        console.log(
          "[debug] retry, session connected",
          this.appContext.peermanager.jPeer?.jHandle.getSessionId()
        );
      }
    }
  }

  newJanusPublisherListener() {
    this.rtc.newJanusPublisherListener().subscribe(async (data) => {
      console.log("+[debug] comes", data);
      const { userUUID, isPublishing, jUserId, jUserPvtId } = data;
      if (isPublishing) {
        this.appContext.peermanager.attachVideoRoomAsSubscriber(
          userUUID,
          this.meeting.meetingOTUM,
          jUserPvtId,
          jUserId
        );
      } else {
        this.appContext.peermanager.detachVideoRoomAsSubscriber(userUUID);
      }
    });

    return this.newJanusPublisherObs;
  }

  // only for server mode.
  newUserJoinedListener() {
    this.subscribers.push(
      this.rtc.userJoinedListener().subscribe(async (data) => {
        if (!this.appContext.isServer) {
          return;
        }

        this.newUserJoinedObs.next(data);
      })
    );

    return this.newUserJoinedObs;
  }

  getConnectedUsers() {
    let connectedUsers = [];
    let connectingUsers = [];
    let failedOrClosed = [];

    if (this.appContext.isServer) {
      return { isServer: true };
    }

    if (this.appContext.peermanager && this.appContext.peermanager.peers) {
      Object.keys(this.appContext.peermanager.peers).map(async (userUUID) => {
        let pc = this.appContext.peermanager.peers[userUUID];
        let connection = pc.connection;

        if (["connecting"].includes(connection.connectionState)) {
          connectingUsers.push(userUUID);
        }

        if (connection.connectionState == "connected") {
          connectedUsers.push(userUUID);
        }

        if (
          ["disconnected", "failed", "closed"].includes(
            connection.connectionState
          )
        ) {
          // failedOrClosed.push(userUUID);
          // pc.reset();
        }
      });

      return {
        connectedUsers,
        connectingUsers,
        failedOrClosed,
        isServer: false,
      };
    }
  }

  fireVerifyConnection(cb = null) {
    this.rtc.verifyConnections(
      { ...this.getConnectedUsers(), meetingOTUM: this.meeting.meetingOTUM },
      cb
    );
  }

  janusResponseHandle(roomDetails) {
    const {
      response: { room, participants },
    } = roomDetails;
    if (room == this.meeting.meetingOTUM) {
      if (participants.length > 0) {
        participants.map(async (janusParticipant) => {
          const userUUID = janusParticipant.display;
          if (!this.participants[userUUID]) {
            await this.addParticipant({ userUUID }); // create WebRTC peer connection object and setup.
            console.log("+++ creating card", userUUID);
            // this.meetingPeerObs.next(participantObj); // create card UI
          }
        });
      }
      console.log("+++PAROER", participants);
    }
  }

  sendPeerStatus() {
    if (!this.selfUser) return;
    this.rtc.sendPeerStatus({
      micState: !this.appContext.peermanager?.isAudioMuted(),
      videoState: !this.appContext.peermanager?.isVideoMuted(),
      userName: this.selfUser.userName,
      waving: this.selfUser.isWavingHand,
    });
  }

  // createMeeting(meetingName, selfUser) {
  //   return new Promise((resolve, reject) => {
  //     this.apiService.createMeeting(meetingName).subscribe((data: any) => {
  //       if (data.meetingData && data.meetingData["meetingUUID"]) {
  //         let meetingObj = { ...data.meetingData };
  //         this.meeting.meetingUUID = data.meetingData["meetingUUID"];
  //         this.meeting.meetingName = data.meetingData["meetingName"];
  //         this.meeting.createdby = data.meetingData["createdby"];
  //         this.meeting.token = data["meetingToken"];
  //         this.meeting.otum = Number(data.meetingData.meetingOTUM);
  //         meetingObj.token = data["meetingToken"];
  //         this.appContext.currentMeeting = meetingObj;

  //         this.selfUser = new SelfUser(
  //           selfUser,
  //           this.meeting.meetingUUID,
  //           this.inject,
  //           this
  //         );
  //         this.selfUser.setasHost();
  //         this.host = new Host(this.inject, this);
  //         this.logger.info(
  //           "Facade",
  //           "create meeting",
  //           data,
  //           this.meeting.meetingUUID
  //         );

  //         this.janusApi.checkIfRoomExists(this.meeting.otum).then((data) => {
  //           console.log("++++ GOT ROOM", data);
  //         });

  //         // this.verifyMeetingToken(this.meeting.token, resolve);
  //         // need to error case for verify token ..
  //       } else {
  //         reject("Couldn't create meeting.");
  //       }
  //     });
  //   });
  // }

  // called from meeting-dialog.component.ts
  async joinMeeting() {
    const isHost =
      this.meeting.createdby === this.appContext.currentUser.userUUID;
    const endTime =
      this.meeting.meetingEnded == "true" ? Date.now() : undefined;

    if (isHost && this.appContext.isServer) {
      const resp = await this.janusApi.checkIfRoomExists(
        "ab",
        Number(this.meeting.meetingOTUM)
      );
      const { response } = resp.data;
      if (!response.exists) {
        await this.janusApi.createRoom(
          "ab",
          Number(this.meeting.meetingOTUM),
          this.meeting.meetingName,
          this.meeting.meetingUUID
        );
        await this.janusApi.createRoom(
          "vr",
          Number(this.meeting.meetingOTUM),
          this.meeting.meetingName,
          this.meeting.meetingUUID
        );
      }
    }

    sessionStorage.setItem("joinTime", Date.now().toString());
    sessionStorage.setItem("activeMeeting", this.meeting.meetingUUID);

    this.apiService
      .updateMeetingDetails({
        meetingUUID: this.meeting.meetingUUID,
        leftMeeting: false,
        meetingEnded: false,
        restartedTime: endTime || undefined,
      })
      .subscribe((data) => {
        this.appContext.currentMeeting.restartedTime = endTime || undefined;
      });

    return new Promise(async (res, rej) => {
      this.selfUser = new SelfUser(
        this.appContext.currentUser,
        this.meeting.meetingUUID,
        this.inject,
        this
      );

      this.apiService
        .joinMeeting(this.meeting.meetingUUID)
        .subscribe(async (joinedData: any) => {
          if (joinedData.status == "success") {
            this.logger.info(
              "Facade",
              `Join meeting successful as ${isHost ? "host" : "participant"}`
            );

            // create and setup janus
            if (this.appContext.isServer) {
              await this.setupServerFlow();
            } else {
              await this.setupP2PFlow();
              if (this.meeting.isOnlyScreen == "true") {
                this.appContext.showSnackBar(
                  "success",
                  `This is Screenshare only meeting. Video will be disabled.`,
                  5000
                );
              } else {
                this.appContext.showSnackBar(
                  "success",
                  `This is Video only meeting. Screenshare will be disabled.`,
                  5000
                );
              }
            }

            this.participants[this.selfUser.userUUID] = this.selfUser;

            res("joined");
            // this.verifyMeetingToken(meetingToken, res);
          } else {
            this.appContext.showSnackBar(
              "error",
              `Couldn't join meeting.`,
              5000
            );
            rej("Couldn't join meeting.");
          }
        });
    });
  }

  async setupServerFlow() {
    return new Promise(async (resolve, reject) => {
      await this.appContext.peermanager.createPeer();
      this.createJanusSubscribers();
      resolve("done");
    });
  }

  async destroyServerFlow() {
    return new Promise(async (resolve, reject) => {
      await this.appContext.peermanager.hangupServerFull();
      resolve("done");
    });
  }

  async setupP2PFlow() {
    return new Promise(async (resolve, reject) => {
      await this.appContext.peermanager.setupLocalMedia();

      resolve("done");
    });
  }

  createJanusSubscribers() {
    if (!this.appContext.isServer) {
      return;
    }

    console.log(
      "[debug] adding subs",
      this.appContext.peermanager.onJanusJoined()
    );
    // triggers when the user has started publishing video.
    this.appContext.peermanager.onJanusJoined().subscribe((data: any) => {
      let { isPublishing, jUserId, jUserPvtId } = data;
      console.log("[debug] video publishing started.", jUserId);
      this.appContext.currentUser["janus_isPublishing"] = isPublishing;
      this.appContext.currentUser["janus_jUserId"] = jUserId;
      this.appContext.currentUser["janus_jUserPvtId"] = jUserPvtId;

      this.rtc.newJanusPublisher({
        userUUID: this.appContext.currentUser.userUUID,
        isPublishing,
        jUserId,
        jUserPvtId,
      });

      this.apiService
        .updateUserDetails({
          ...this.appContext.currentUser,
        })
        .subscribe((resp) => {});
    });
  }

  getSelfUser() {
    return this.selfUser;
  }

  getHost() {
    return this.host;
  }

  // verifyMeetingToken(token, resolve?) {
  //   this.rtc.verifyMeetingToken(token, async (cb) => {
  //     this.logger.info(
  //       "Facade",
  //       `Meeting token verification complete.`,
  //       this.selfUser.participant,
  //       this.meeting.meetingUUID
  //     );

  //     if (this.appContext.currentUser.userUUID === this.meetingData.createdby) {
  //       this.rtc.getScreenShare();
  //     }

  //     if (resolve) resolve(this.meeting);
  //   });
  // }

  uploadImage(imageUrl, cb) {
    const img: any = new Image();
    img.src = imageUrl;
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0, img.width, img.height);
      const base64 = canvas.toDataURL("image/jpeg", 0.2);

      this.apiService.uploadImage(base64).subscribe({
        next: (data: any) => {
          if (data.status == "success") {
            let userData = {
              imageID: data.imageID,
              imageType: "upload",
            };

            this.apiService.updateUserDetails(userData).subscribe((data) => {
              this.selfUser.participant.profile = imageUrl;
              this.selfUser.sendProfilePicUpdate({
                imageID: userData.imageID,
                imageType: userData.imageType,
              });
              this.appContext.showSnackBar(
                "success",
                `Profile Picture Updated!.`,
                2000
              );
              cb(null, data);
            });
          } else {
            cb(data);
          }
        },
        error: (err) => {
          cb(err);
        },
      });
    };
  }

  deleteProfile(cb) {
    let userData = {
      imageID: "",
      imageType: "",
    };

    this.apiService.updateUserDetails(userData).subscribe((data) => {
      this.selfUser.participant.profile = "";
      this.selfUser.sendProfilePicUpdate({ isDelete: true });
      this.appContext.showSnackBar("error", `Profile Picture Deleted!.`, 2000);
      cb();
    });
  }

  makeHost(userUUID) {
    // this.apiService
    //   .updateMeetingDetails({
    //     meetingUUID: this.meeting.meetingUUID,
    //     createdby: userUUID,
    //   })
    //   .subscribe((data) => {
    //     this.rtc.notifyChangedHost(userUUID);
    //     this.meeting.createdby = userUUID;
    //     this.meetingData.createdby = userUUID;
    //     this.appContext.showSnackBar("success", "Host changed!", 2000);
    //   });
    this.makeCohost(userUUID);
  }

  makeCohost(userUUID) {
    this.apiService
      .updateMeetingDetails({
        meetingUUID: this.meeting.meetingUUID,
        cohost: userUUID,
      })
      .subscribe((data) => {
        this.meeting.cohost = userUUID;
        this.appContext.showSnackBar("success", "Co-Host created!", 2000);
        this.rtc.userStateChange(
          { type: "cohost-created", data: this.meeting.cohost },
          function () {}
        );
      });
  }

  storeDevices(deviceID?) {
    if (this.appContext.localStream) {
      this.appContext.currentSelectedDevice.mic.deviceId = deviceID;
    }
  }

  approveRequest(userUUID, status) {
    let confirm = {
      userUUID: userUUID,
      status: status,
      meetingUUID: this.meeting.meetingUUID,
    };
    this.approveList = this.approveList.filter((o) => o.userUUID != userUUID);
    this.logger.info("Facade", `Host ${status} => ${userUUID}`, {
      cstatus: status,
      userUUID,
      currentList: this.approveList,
    });
    this.common.requestListObs.next(this.approveList);
    this.rtc.confirmJoinMeeting(confirm);
  }

  endMeeting() {
    this.endMeetingObs.next(true);
    this.leaveMeeting(true);
  }

  // called when self user clicks on leave meeting button.
  leaveMeeting(isEnd = false) {
    if (!isEnd) {
      this.rtc.leaveMeeting();
    } else {
      this.rtc.endMeeting();
    }

    this.logger.info("Facade", `${isEnd ? "End" : "Leave"} meeting clicked`);

    this.subscribers.map((sub) => sub.unsubscribe());
    for (let item in this.subscribersObj) {
      if (this.subscribersObj[item]) {
        this.subscribersObj[item].unsubscribe();
      }
    }
    this.appContext.stopLocalStream();
    // this.stopScreenShare();
    if (!isEnd) {
      this.leaveMeetingObs.next(true);
    }

    if (this.appContext.peermanager && this.appContext.peermanager.peers) {
      Object.keys(this.appContext.peermanager.peers).map(async (userUUID) => {
        let pc = this.appContext.peermanager.peers[userUUID];
        pc.reset();
        delete this.appContext.peermanager.peers[userUUID];
        delete this.participants[userUUID];
      });
    }

    this.subscribers = [];

    if (!isEnd) {
      this.apiService
        .leaveMeeting(this.meeting.meetingUUID)
        .subscribe((data) => {});
      this.apiService
        .updateMeetingDetails({
          meetingUUID: this.getMeetingUUID(),
          leftMeeting: true,
        })
        .subscribe((data) => {
          this.updateMeetingsList(true);
        });

      const joinTime = sessionStorage.getItem("joinTime");
      if (joinTime) {
        const startTime = Number(joinTime);
        const endedAt = Date.now();
        const diffInMilliseconds = Math.abs(startTime - endedAt);
        const minutes = Math.floor(diffInMilliseconds / (1000 * 60));
        const seconds = Math.floor(diffInMilliseconds / 1000);

        this.logger.info("Facade", `Participant duration`, {
          seconds,
          minutes,
          startTime,
          endedAt,
          meetingUUID: sessionStorage.getItem("activeMeeting"),
        });
      }
    } else {
      const { restartedTime, meetingCreatedTS } =
        this.appContext.currentMeeting;
      const startTime = Number(restartedTime || meetingCreatedTS);
      const endedAt = Date.now();
      const diffInMilliseconds = Math.abs(startTime - endedAt);
      const minutes = Math.floor(diffInMilliseconds / (1000 * 60));
      const seconds = Math.floor(diffInMilliseconds / 1000);

      this.logger.info("Facade", `Meeting duration`, {
        seconds,
        minutes,
        startTime,
        endedAt,
      });
      this.apiService
        .updateMeetingDetails({
          meetingUUID: this.getMeetingUUID(),
          meetingEnded: true,
          endedAt,
        })
        .subscribe((data) => {
          this.updateMeetingsList(true);
        });
    }

    this.appContext.currentMeeting = null;
    this.appContext.currentMeetingFacade = null;
    this.appContext.isActiveInMeeting = false;
  }

  // meeting state change shall emit changes in participant too. subscribe to all participants.
  // to make UI subscriptions easier, and avoid repeat code in UI.
  participantStateChange(participantObj) {
    participantObj.userStateChangeObs.subscribe((data) => {
      console.log(
        "received user state change ... reemitting as meeting data changed"
      );
      this.stateChange.next(this.getJSON());
    });
  }

  removeUserAndCardAll() {
    Object.keys(this.participants).map((userUUID) => {
      if (this.appContext.currentUser.userUUID != userUUID)
        this.removeUserAndCard(userUUID);
    });
  }

  removeUserAndCard(userUUID) {
    if (userUUID && this.participants[userUUID]) {
      this.participants[userUUID].reset();
      this.participants[userUUID].subscribers.map((s) => s && s.unsubscribe());
      delete this.participants[userUUID];
    }

    if (userUUID && this.appContext.peermanager.peers[userUUID]) {
      delete this.appContext.peermanager.peers[userUUID];
    }

    // check if screenshare is shared by this user.
    if (this.appContext.screenshareStream?.stream) {
      let sSharerID = this.appContext.screenshareStream?.user?.userUUID;
      if (sSharerID.indexOf(userUUID) > -1) {
        this.appContext.screenshareStream = {};
        this.appContext.currentMeetingDialog.showScreenshareStarted = false;
        this.appContext.peermanager.stopSubscriberScreenshare();
      }
    }

    this.removePartUI.next(userUUID);
  }

  cleanUp(userUUID) {
    if (userUUID && this.participants[userUUID]) {
      this.participants[userUUID].reset();
      this.participants[userUUID].subscribers.map((s) => s && s.unsubscribe());
      delete this.participants[userUUID];
    }

    if (userUUID && this.appContext.peermanager.peers[userUUID]) {
      delete this.appContext.peermanager.peers[userUUID];
    }
  }

  fullCleanUp() {
    // this.rtc.leaveMeeting();
    this.subscribers.map((sub) => sub.unsubscribe());
    this.appContext.stopLocalStream();
    // this.stopScreenShare();

    if (this.appContext.peermanager && this.appContext.peermanager.peers) {
      Object.keys(this.appContext.peermanager.peers).map(async (userUUID) => {
        this.participants[userUUID]?.subscribers?.map(
          (s) => s && s.unsubscribe()
        );
        let pc = this.appContext.peermanager.peers[userUUID];
        pc.reset();
        delete this.appContext.peermanager.peers[userUUID];
        delete this.participants[userUUID];
      });
    }

    // this.updateMeetingsList(true);
    this.appContext.isActiveInMeeting = false;
  }

  updateBlockUser(userUUID, kind) {
    if (this.participants[userUUID]) {
      this.participants[userUUID].isBlocked =
        kind == "block" ? "true" : "false";
    }
  }

  getMeetingOTUM() {
    this.meeting.meetingOTUM;
  }

  makeJoinRequest(meetingUUID) {
    this.logger.info("Facade", `Making join request to ${meetingUUID}`);
    this.rtc.makeJoinRequest(meetingUUID);
  }

  cancelJoinMeetingReq() {
    this.logger.info(
      "Facade",
      "Cancel join meeting request",
      {},
      this.meeting.meetingUUID
    );
    this.rtc.cancelJoinMeetingReq(this.meeting.meetingUUID);
  }

  meetingJoiningStatus() {
    this.subscribers.push(
      this.rtc.meetingJoiningStatusListener().subscribe((data) => {
        if (this.waitInterval) clearTimeout(this.waitInterval);
        this.meetingJoiningObs.next(data);
      })
    );
    return this.meetingJoiningObs;
  }

  addMeetingPeerListener() {
    if (this.subscribersObj["addMeetingPeerListener"]) {
      this.subscribersObj["addMeetingPeerListener"].unsubscribe();
    }

    this.subscribersObj["addMeetingPeerListener"] = this.rtc
      .addMeetingPeerListener()
      .subscribe(async ({ meetingData, cb }) => {
        if (this.appContext.isServer) {
          return;
        }
        console.log("addMeetingPeerListener", meetingData);

        let userObj = meetingData.userObj;
        if (meetingData.code == 404) {
          this.receivedPeerRq[meetingData.joinee] = false;
          delete this.receivedPeerRq[meetingData.joinee];
          if (this.participants[meetingData.joinee]) {
            this.participants[meetingData.joinee].reset();
            delete this.participants[meetingData.joinee];
          }

          return;
        }

        // if (this.receivedPeerRq[meetingData.joinee]) {
        // console.log(
        //   "Already Received Peer request from ",
        //   meetingData.joinee
        // );
        // this.logger.info(
        //   "Facade",
        //   `Already Received Peer request for ${
        //     userObj.userName || meetingData.joinee
        //   }`,
        //   { ...meetingData, of: meetingData.joinee }
        // );
        // this.receivedPeerRq[meetingData.joinee] = false;
        // delete this.receivedPeerRq[meetingData.joinee];
        // cb();
        //   return;
        // }

        // if (
        //   this.appContext.peermanager.peers[meetingData.joinee]?.connection
        //     ?.connectionState == "connected"
        // ) {
        //   console.log("User connected", userObj.userName || meetingData.joinee);
        //   this.logger.info(
        //     "Facade",
        //     `User connected already. ${userObj.userName || meetingData.joinee}`,
        //     { ...meetingData, of: meetingData.joinee }
        //   );
        //   return;
        // }

        this.logger.info(
          "Facade",
          `add meeting peer for ${userObj.userName || meetingData.joinee} - ${
            meetingData.retrying ? "Retry" : "Normal"
          }`,
          { ...meetingData, of: meetingData.joinee }
        );
        // this.receivedPeerRq[meetingData.joinee] = true;

        if (this.participants[meetingData.joinee]) {
          console.log("resetting peer", userObj.userName || meetingData.joinee);
          this.participants[meetingData.joinee].reset();
          delete this.participants[meetingData.joinee];
          delete this.appContext.peermanager.peers[meetingData.joinee];
        }

        const participantObj: any = await this.addParticipant(
          userObj,
          meetingData
        ); // create WebRTC peer connection object and setup.
        this.meetingPeerObs.next(participantObj); // create card UI

        if (this.rtc.connected) this.rtc.sendPing({ timestamp: Date.now() });
        this.logger.info(
          "Facade",
          `Participant Object created - ${
            userObj.userName || meetingData.joinee
          }`,
          { ...meetingData, of: meetingData.joinee }
        );

        participantObj.startConnection(meetingData);
        this.stateChange.next(this.getJSON());
        this.receivedPeerRq[meetingData.joinee] = false;
        participantObj.isSuperior = meetingData.makeSuperior;

        if (cb) {
          cb();
        }
      });

    return this.meetingPeerObs;
  }

  addParticipant(userObj, meetingData?, isExisting = false) {
    const { userUUID: joinee } = userObj;

    return new Promise(async (res, rej) => {
      if (this.participants[joinee]) {
        res(this.participants[joinee]);
        return;
      }

      let participantObj: Participant;
      this.apiService
        .getUserDetailsOf(joinee, this.meeting.meetingUUID)
        .subscribe(async (userData: any) => {
          let userObj = userData.data;
          if (userObj != undefined && joinee) {
            participantObj = new Participant(
              userObj,
              this.meeting.meetingUUID,
              this.inject,
              this
            );
            this.participants[joinee] = participantObj;

            if (this.appContext.isServer) {
              this.meetingPeerObs.next(participantObj); // create card UI

              // existing user's jID will be up to date. for newly joining users there will be delay in publishing the video.
              if (isExisting) {
                // check if the user is publishing already, get users JID and private ID
                const { janus_isPublishing, janus_jUserId, janus_jUserPvtId } =
                  userObj;

                if (
                  janus_isPublishing == "true" ||
                  janus_isPublishing == true
                ) {
                  this.appContext.peermanager.attachVideoRoomAsSubscriber(
                    joinee,
                    this.meeting.meetingOTUM,
                    Number(janus_jUserPvtId),
                    Number(janus_jUserId)
                  );
                } else {
                  this.appContext.peermanager.detachVideoRoomAsSubscriber(
                    joinee
                  );
                }
              }
            } else {
              await participantObj.createPeer(meetingData);
            }

            // get image
            const { imageID, imageType } = userObj;
            if (imageID) {
              this.apiService.getImage({ imageID, imageType }).subscribe({
                next: (data: any) => {
                  const {
                    image: { base64 },
                  } = data;
                  if (base64) {
                    participantObj.participant.profile = base64;
                  }
                },
                error: (err) => {
                  console.error("+++GETIM error", err);
                },
              });
            }

            res(participantObj);
          } else {
            this.logger.error("Facade", `User not found`, { userUUID: joinee });
            rej("User not found.");
          }
        });
    });
  }

  // addParticipantNew(userObj) {
  //   return new Promise(async (res, rej) => {
  //     const { userUUID } = userObj;

  //     if (this.participants[userUUID]) {
  //       console.log(
  //         "[debug] user already exists",
  //         this.participants[userUUID]
  //       );
  //       res(this.participants[userUUID]);
  //       return;
  //     }

  //     let participantObj = new Participant(
  //       userObj,
  //       this.meeting.meetingUUID,
  //       this.inject,
  //       this
  //     );

  //     this.participants[userUUID] = participantObj;
  //     console.log(
  //       "[debug] participant facade created",
  //       participantObj,
  //       this.meetingPeerObs.observed
  //     );
  //     this.meetingPeerObs.next(participantObj); // create card UI

  //     // get image
  //     const { imageID, imageType } = userObj;
  //     if (imageID) {
  //       this.apiService.getImage({ imageID, imageType }).subscribe({
  //         next: (data: any) => {
  //           const {
  //             image: { base64 },
  //           } = data;
  //           if (base64) {
  //             participantObj.participant.profile = base64;
  //           }
  //         },
  //         error: (err) => {
  //           console.error("+++GETIM error", err);
  //         },
  //       });
  //     }

  //     res(participantObj);
  //   });
  // }

  removePeer() {}

  meetingNotAvailableListner() {}
  hostNotAvailableListner() {}
  newMeetingMessageListner() {}

  // newUserJoinedListener() {
  //   this.rtc.userAdded().subscribe(async (userData) => {
  //     console.log("userAdded.. ", userData);
  //     this.newUserJoinedObs.next(userData);
  //   });
  //   return this.newUserJoinedObs;
  // }

  getJSON() {
    let pdata = [];
    for (var key in this.participants) {
      let p = this.participants[key];
      pdata[p.getUUID()] = p.getJSON();
    }
    return { meeting: this.meeting, participants: pdata };
  }

  getParticipant(user) {
    return this.participants[user];
  }

  getParticipants() {
    return this.participants;
  }

  getMeetingUUID() {
    return this.meeting.meetingUUID;
  }

  toggleAV(type, userUUID = "self") {
    if (userUUID == "self" || userUUID == this.selfUser.getUUID()) {
      this.selfUser.toggleAV(type);
    } else {
      this.participants[userUUID]?.toggleAV(type);
    }
  }

  setSelfAVState() {
    this.selfUser.setSelfAVState();
  }

  getChatHistory(ID, isGroup = false) {
    if (isGroup) {
      return this.apiService.getGroupChatHistory(ID);
    } else {
      return this.apiService.getChatHistory(ID);
    }
  }

  sendMessage(data) {
    this.rtc.sendMeetingMessage({
      everyone: data.ID === "global" ? true : false,
      to: data.ID === "global" ? this.meeting.meetingUUID : data.ID,
      ...data,
    });
  }

  deleteChatMessage(data) {
    this.rtc.deleteChatMessage(data);
  }

  deleteMessageListen() {
    this.subscribers.push(
      this.rtc.deleteMessageListen().subscribe((messageData) => {
        this.deleteMessageListener.next(messageData);
      })
    );
    return this.deleteMessageListener;
  }

  newGlobalMessageListner() {
    this.subscribers.push(
      this.rtc.newGlobalMessageListner().subscribe((data) => {
        this.newGlobalMessageObs.next(data);
      })
    );
    return this.newGlobalMessageObs;
  }

  getEnumeratedDevices(isNeedChange = false, isComm = true) {
    navigator.mediaDevices
      .enumerateDevices()
      .then(async (devices) => {
        this.appContext.enumeratedDevices = {};

        for (let i = 0; i < devices.length; i++) {
          if (!this.appContext.enumeratedDevices[devices[i]?.kind])
            this.appContext.enumeratedDevices[devices[i].kind] = [];
          this.appContext.enumeratedDevices[devices[i].kind].push(devices[i]);
        }

        if (isNeedChange) {
          if (this.appContext.enumeratedDevices["audioinput"].length) {
            this.handleIO(
              "audioinput",
              this.appContext.enumeratedDevices["audioinput"][0].deviceId
            );
          }

          if (this.appContext.enumeratedDevices["audiooutput"].length) {
            document.querySelectorAll("#videos video").forEach((v: any) => {
              if (v.setSinkId)
                v.setSinkId(
                  this.appContext.enumeratedDevices["audiooutput"][0].deviceId
                );
            });
          }

          this.logger.info("Facade", `IO device added/ removed.`, {
            devices: this.appContext.enumeratedDevices,
          });
        }
        this.onDeviceChangeCalled = false;
      })
      .catch((e) => {
        console.error("== got error enumerateDevices devices", e);
        this.logger.error(
          "Facade",
          "Angular exception handler inside getEnumeratedDevices() in meeting.ts facade",
          { stack: e.stack, error: e.message }
        );
      });
  }

  async startScreenshare() {
    try {
      if (this.appContext.isServer) {
        if (this.screenShareStarted) {
          this.screenShareStarted = false;
          this.rtc.screenShare({ type: "stop" });
          this.appContext.peermanager.stopPubliserScreenshare();
          return;
        }

        await this.appContext.peermanager.setupScreenshare();

        const roomId =
          await this.appContext.peermanager.createScreenshareRoom();
        console.log(
          `[janus][screenshare][meeting] Start screenshare, created room ${roomId}`
        );

        this.appContext.peermanager.onJanusReceiveScreen().subscribe((data) => {
          if (data == "ok") {
            this.screenShareStarted = true;
            this.rtc.screenShare({ type: "start", roomId });
          }
        });

        this.appContext.peermanager.screenshareEnded().subscribe((data) => {
          if (data == "stopped") {
            this.screenShareStarted = false;
            this.rtc.screenShare({ type: "stop", roomId });
            this.appContext.peermanager.stopPubliserScreenshare();
          }
        });
      } else {
        if (this.screenShareStream) {
          this.stopScreenShare();
          return;
        }

        this.screenShareStream = await this.media.getDisplayMedia();
        this.rtc.screenShare({ type: "start", p2p: true });
        let screenShareTrack = this.screenShareStream?.getVideoTracks()[0];

        if (screenShareTrack) {
          let settings = {
            settings: screenShareTrack.getSettings(),
            constraints: screenShareTrack.getConstraints(),
            capabilities: screenShareTrack.getCapabilities(),
          };

          this.logger.info(
            "Facade",
            `Screenshare starting - ${
              this.selfUser.userName || this.selfUser.userUUID
            }`,
            settings,
            this.meeting.meetingUUID
          );

          this.screenShareStream.addEventListener(
            "ended",
            () => {
              this.stopScreenShare();
            },
            false
          );
          this.screenShareStream.addEventListener(
            "inactive",
            () => {
              this.stopScreenShare();
            },
            false
          );
        }
      }
    } catch (err) {
      this.appContext.showSnackBar("error", err.message, 2000);

      this.logger.error(
        "Facade",
        `Error - ${err.message}`,
        this.appContext.screenShareConstraints
      );
    }
  }

  attachScreen(participant) {
    if (this.screenShareStream && participant) {
      if (
        this.appContext.peermanager &&
        this.appContext.peermanager.peers &&
        this.appContext.peermanager.peers[participant.userUUID]
      ) {
        let pc =
          this.appContext.peermanager.peers[participant.userUUID].connection;
        let isScreenShareExists = false;
        pc.getSenders().forEach((sender) => {
          if (sender.track && sender.track.kind == "video") {
            isScreenShareExists = true;
          }
        });
        if (!isScreenShareExists) {
          this.appContext.peermanager.peers[
            participant.userUUID
          ].isScreenShareNego = true;
          this.appContext.peermanager.peers[participant.userUUID].addTracks(
            this.screenShareStream
          );
        }
      }
      return;
    }
  }

  stopScreenShare() {
    if (this.screenShareStream) {
      this.screenShareStream.getTracks().forEach((track) => track.stop());
      this.logger.info(
        "Facade",
        `Screenshare Stopping - ${
          this.selfUser.userName || this.selfUser.userUUID
        }`,
        {},
        this.meeting.meetingUUID
      );
      this.screenShareStream = null;
      this.rtc.screenShare({ type: "stop", p2p: true });
    }

    for (let userUUID in this.screenSharePeers) {
      this.screenSharePeers[userUUID]?.reset();
      this.screenSharePeers[userUUID] = null;
      delete this.screenSharePeers[userUUID];
    }

    this.appContext.screenshareStream = null;
  }

  // stopScreenShare() {
  //   if (this.screenShareStream) {
  //     this.screenShareStream.getTracks().forEach(track => track.stop());
  //     this.logger.info("Facade", `Screenshare Stopping - ${this.selfUser.userName || this.selfUser.userUUID}`, {}, this.meeting.meetingUUID);

  //     if (this.appContext.peermanager && this.appContext.peermanager.peers) {
  //       Object.keys(this.appContext.peermanager.peers).map(async userUUID => {
  //         let pc = this.appContext.peermanager.peers[userUUID];
  //         pc.isScreenShareNego = true;
  //         pc.connection.getSenders().forEach(sender => {
  //           if (sender.track && sender.track.kind == 'video') {
  //             if (pc.connection && pc.connection.connectionState == 'connected')
  //               pc.connection.removeTrack(sender);
  //           }
  //         })
  //       });
  //     }
  //     this.screenShareStream = null;
  //   }
  //   this.appContext.screenshareStream = null;
  // }

  async handleIO(type, deviceId, newRes = null) {
    return;
    return new Promise(async (resolve, reject) => {
      if (type == "audioinput") {
        this.appContext.localStream.getAudioTracks().forEach((track) => {
          track.stop();
          this.appContext.localStream.removeTrack(track);
        });

        let audioStream = null;

        try {
          audioStream = await this.media.getStreamByID(deviceId, null);
        } catch (e) {
          this.logger.error("Facade", "Error in getStreamByID()", {
            error: e.message,
          });
        }

        let newAudioTrack = audioStream.getAudioTracks()[0];
        this.appContext.localStream.addTrack(newAudioTrack);

        if (this.selfUser.uiCardRef.participantVideo?.nativeElement)
          this.selfUser.uiCardRef.participantVideo.nativeElement.srcObject =
            this.appContext.localStream;

        if (this.selfUser) {
          newAudioTrack.enabled = this.selfUser.participant.state.micActive;
        }

        this.selfUser.createAudioMeter(this.appContext.localStream);

        // console.log("Creating audio meter");
        // // this.appContext.createAudioMeter();
        // console.log("created audio meter");
        if (
          newAudioTrack &&
          this.appContext.peermanager &&
          this.appContext.peermanager.peers
        ) {
          Object.keys(this.appContext.peermanager.peers).map(
            async (userUUID) => {
              let pc = this.appContext.peermanager.peers[userUUID].connection;

              if (pc) {
                let sender = pc
                  .getSenders()
                  .filter(
                    (sender) => sender.track && sender.track.kind == "audio"
                  )[0];
                if (sender) {
                  try {
                    await sender.replaceTrack(newAudioTrack);
                    this.logger.info(
                      "Facade",
                      `Audio input changed for ${this.appContext.peermanager.peers[userUUID]?.userName}`,
                      {
                        deviceId: newAudioTrack.id,
                        label: newAudioTrack.label,
                        userUUID,
                        userName:
                          this.appContext.peermanager.peers[userUUID]?.userName,
                      }
                    );
                    resolve("done");
                  } catch (e) {
                    console.log(
                      "+++ TRACK ReplaceERROR ",
                      userUUID,
                      newAudioTrack
                    );
                    this.logger.error(
                      "Facade",
                      `Audio input change error ${userUUID}`,
                      { deviceId: newAudioTrack.id, label: newAudioTrack.label }
                    );
                    reject(e);
                  }
                } else {
                  resolve("done");
                }
              } else {
                resolve("done");
              }
            }
          );
        }
        resolve("done");

        this.storeDevices(deviceId);
        // this.getEnumeratedDevices(false, false);
      } else if (type == "videoinput") {
        let videoStream = null;
        try {
          videoStream = await this.media.getStreamByID(
            null,
            deviceId || "default",
            "true",
            newRes
          );
        } catch (e) {
          this.logger.error("Facade", "Error in getStreamByID()", {
            error: e.message,
          });
        }

        this.appContext.localStream.getVideoTracks().forEach((track) => {
          track.stop();
          this.appContext.localStream.removeTrack(track);
        });

        let newVideoTrack = videoStream.getVideoTracks()[0];
        this.appContext.localStream.addTrack(newVideoTrack);

        if (this.selfUser.uiCardRef.participantVideo?.nativeElement)
          this.selfUser.uiCardRef.participantVideo.nativeElement.srcObject =
            this.appContext.localStream;

        if (this.selfUser) {
          newVideoTrack.enabled = this.selfUser.participant.state.videoActive;
        }

        this.appContext.currentSelectedDevice.video.deviceId = deviceId;
        for (let userUUID in this.appContext.peermanager.peers) {
          let pco: PeerConnection = this.appContext.peermanager.peers[userUUID];
          pco.replaceVideoTrack(newVideoTrack);
        }

        resolve("done");
      }
    });
  }

  renameUser(name) {
    this.selfUser.renameUser(name);
  }

  updateMeetingName(meetingName) {
    if (this.appContext.currentUser.userUUID === this.meeting.createdby) {
      if (meetingName && meetingName.trim().length > 0) {
        this.apiService
          .updateMeetingDetails({
            meetingUUID: this.getMeetingUUID(),
            meetingName,
          })
          .subscribe((data) => {
            this.meeting.meetingName = meetingName;
            this.rtc.userStateChange(
              {
                type: "meeting-update",
                data: meetingName,
              },
              function () {}
            );
          });
      }
    }
  }

  updateMeetingsList(showAll) {
    this.apiService.meetingCheck(this.otum).subscribe((data: any) => {
      if (!showAll)
        this.appContext.recentMeetings = data["allMeetings"]
          .filter((obj) => obj.meetingUUID !== this.meeting.meetingUUID)
          .sort(
            (a, b) => Number(b.meetingCreatedTS) - Number(a.meetingCreatedTS)
          );
      else
        this.appContext.recentMeetings = data["allMeetings"].sort(
          (a, b) => Number(b.meetingCreatedTS) - Number(a.meetingCreatedTS)
        );

      this.appContext.hostedMeetings = this.appContext.recentMeetings
        .filter((obj) => obj.createdby == data["user"]["userUUID"])
        .sort(
          (a, b) => Number(b.meetingCreatedTS) - Number(a.meetingCreatedTS)
        );
      this.appContext.ongoingMeetings = this.appContext.recentMeetings
        .filter((obj) => obj.meetingEnded != "true")
        .sort(
          (a, b) => Number(b.meetingCreatedTS) - Number(a.meetingCreatedTS)
        );
      this.appContext.scheduledMeetingsList = data["allMeetings"]
        .filter((obj) => obj.type == "scheduled")
        .sort(
          (a, b) => Number(b.meetingCreatedTS) - Number(a.meetingCreatedTS)
        );
    });
  }

  getPlatformDetails() {
    const browserObj: any = Bowser.getParser(window.navigator.userAgent);

    return {
      _ua: browserObj["_ua"],
      os_name: browserObj["parsedResult"]["os"]["name"],
      os_version: browserObj["parsedResult"]["os"]["version"],
      platform_vendor: browserObj["parsedResult"]["platform"]["vendor"],
      platform_type: browserObj["parsedResult"]["platform"]["type"],
      engine_name: browserObj["parsedResult"]["engine"]["name"],
      browser_name: browserObj["parsedResult"]["browser"]["name"],
      browser_version: browserObj["parsedResult"]["browser"]["version"],
    };
  }

  // get participant.js object of user by janus ID.
  getPeerByAID(aID) {
    for (let userUUID in this.participants) {
      if (this.participants[userUUID].aID == aID) {
        return this.participants[userUUID];
      }
    }

    return null;
  }

  // get participant.js object of user by janus ID.
  getPeerByVID(vID) {
    for (let userUUID in this.participants) {
      if (this.participants[userUUID].vID == vID) {
        return this.participants[userUUID];
      }
    }

    return null;
  }

  // get participant.js object of user by UserUUID.
  getPeerByUserUUID(userUUID) {
    return this.participants[userUUID] || null;
  }
}
