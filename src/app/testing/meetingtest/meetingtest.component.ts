import {
  Component,
  OnInit,
  ViewContainerRef,
  ViewChild,
  ElementRef,
} from "@angular/core";
import { Meeting } from "../../controller/meeting";
import { Injector } from "@angular/core";
import { ApiService } from "../../service/api.service";
import { ContextService } from "../../service/context.service";
import { RtcService } from "../../service/rtc.service";
import { ActivatedRoute } from "@angular/router";
import { LocalmediaService } from "../../service/localmedia.service";
import { ErrorService } from "../../service/error.service";
import { Participant } from "../../controller/participant";
import { TestSetup } from "../testsetup";
import { PeertoPeerManager } from "../../controller/peertopeermanager";
import _ from "lodash";
@Component({
  selector: "app-meetingtest",
  templateUrl: "./meetingtest.component.html",
  styleUrls: ["./meetingtest.component.scss"],
})
export class MeetingtestComponent implements OnInit {
  @ViewChild("user1") user1VideoEl;
  @ViewChild("screenEl") screenEl;
  @ViewChild("userChatSelected") userChatSelected: ElementRef;
  @ViewChild("messageInp") messageInp: ElementRef;

  videos: any;
  localVideoUI: any;
  videoElements = {};

  apiService: ApiService;
  appContext: ContextService;
  rtc: RtcService;
  error: ErrorService;
  pc: any;
  route: any;
  media: any;
  otum = "";
  showJoin = false;
  selfUserUUID = "";
  meetingObj: any;
  isJoining = false;
  otumNum: any;
  showLogs = false;
  isAudioActive = false;
  started = false;
  username = "newuser";
  messageList = [];
  subscribers = [];
  isDisableScreenShare = false;

  constructor(public inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.route = inject.get(ActivatedRoute);
    this.media = inject.get(LocalmediaService);
    this.error = inject.get(ErrorService);
  }

  toggleLogs() {
    this.showLogs = !this.showLogs;
  }

  ngOnInit() {
    console.log("Meeting Test ......");
    this.appContext.peermanager = new PeertoPeerManager(this.inject); // Force override .. take control in testing script
    this.videos = document.createElement("div");
    this.videos.className = "grid";
    document.body.appendChild(this.videos);

    this.route.queryParams.subscribe((params) => {
      if (params.otum) {
        this.isJoining = true;
        this.otumNum = params.otum;
        if (!this.appContext.currentUser) {
          this.apiService.createUser(this.username).subscribe((userData) => {
            location.reload();
          });
        }
        this.joinMeeting()

      } else {
        this.isJoining = false;
        this.startMeeting()
      }
    });

    this.rtc.waitForConnection().subscribe((data) => {
      if (data === "connected") {
        this.appContext.rtcServerConnected = true;
        console.log("Rtc Connected ..");
      } else {
        console.log("Rtc disconnected ..");
        this.appContext.rtcServerConnected = false;
      }
    });
  }

  async startMeeting() {
    let test = new TestSetup(this.inject);
    //let meetingc: Meeting;
    await this.media.getMedia(this.isAudioActive, "withoutVideo");
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = this.appContext.localStream;

    if (this.appContext.currentUser) {
      let userUUID = this.appContext.currentUser.userUUID;
      this.selfUserUUID = userUUID.replace(":", "");

      this.meetingObj = await test.startMeetingSetup();
      console.log("++++++++ MMOF", this.meetingObj);

      console.log("started meeting", this.meetingObj);
      this.started = true;
      this.meetingObj.getOtum().subscribe((otum) => {
        console.log("received otum in meetintest..", otum);
        this.otum = `${location.href}?otum=${otum}`;
      });

      this.meetingObj.newUserJoinedListener().subscribe((userData: any) => {
        console.log("++ got new user", userData);
      });

      this.meetingObj.newGlobalMessageListner().subscribe((data) => {
        if (
          this.userChatSelected.nativeElement.value == "global" &&
          data.everyone
        ) {
          this.messageList.push(data);
        }
      });

      this.meetingObj
        .addMeetingPeerListener()
        .subscribe((participant: Participant) => {
          console.log("++++ add meeting peer", participant);

          this.appContext.addLogsToUI(
            `Got meeting peer (meetingtest.comp): ${participant.userUUID}`,
            true
          );
          participant.subscribers.push(
            participant.onTrack().subscribe((rstream) => {
              this.appContext.addLogsToUI(
                `Got track (meetingtest.comp): ${participant.userUUID}`
              );
              console.log("+++= got track", rstream, participant);

              // participant.speech = hark(rstream.streams[0], { threshold: -60 });
              // participant.speech.on("speaking", () => {
              //   console.log(`${participant.userUUID} is speaking... `);
              // });
              // participant.speech.on("stopped_speaking", () => {
              //   console.log(`${participant.userUUID} stopped speaking... `);
              // });

              this.showVideo(participant, rstream);
            })
          );

          participant.subscribers.push(
            participant.userStateChangeObsListener().subscribe((data: any) => {
              console.log("++ got in test", data);

              if (data.type == "name-change") {
                this.updateUserData(data);
                return;
              }

              if (data.type == "meeting-update") {
                this.updateMeetingData(data);
                return;
              }

              this.updateAVState(data);
            })
          );

          participant.subscribers.push(
            participant.onDisConnect().subscribe((data: any) => {
              // data.type: disconnect, leave, p2pClosed
              // disconnect: socket.io generated when connection is broken/refreshed/network issue
              // leave: when uuser leaves explicitly
              // p2pClosed: generated by peerConnection object when p2p connection failed or disconnected.
              this.error.showErrorMessage(
                `${data.type}: ${participant.userUUID}`
              );
              console.log("+++ disconnected", data, participant);
              participant.reset();

              this.appContext.addLogsToUI(
                `Disconnected (meetingtest.comp): ${data.type} ${participant.userUUID}`,
                true
              );

              if (data.type == "leave") {
                participant.videoEl.remove();
                if (this.videoElements[participant.userUUID])
                  delete this.videoElements[participant.userUUID];
              }
              participant.subscribers.map((sub) => sub && sub.unsubscribe());
            })
          );

          participant.subscribers.push(
            participant.onConnect().subscribe((data: any) => {
              console.log("+++ USER CONNECTED", data, participant);
              this.appContext.addLogsToUI(
                `User Connected(meetingtest.comp): ${participant.userUUID}`,
                true
              );
              this.updateAVState(participant.participant);
              this.showVideo(participant, null);
              this.meetingObj.attachScreen(participant);
            })
          );

          participant.subscribers.push(
            participant.newMessageListen().subscribe((data: any) => {
              if (this.userChatSelected.nativeElement.value == data.from) {
                this.messageList.push(data);
              }
              console.log("+++ GOT NEW MESSGE", data, participant);
            })
          );

          participant.subscribers.push(
            participant.onScreenShare().subscribe((stream: any) => {
              console.log("+++ GOT SCREEN SHARE", stream);
              if (stream) {
                this.screenEl.nativeElement.srcObject = stream[0];
                this.isDisableScreenShare = true;
              } else {
                this.screenEl.nativeElement.srcObject = null;
                this.isDisableScreenShare = false;
              }
            })
          );
        });

      this.meetingObj.leaveMeetingObs.subscribe((e) => {
        window.location.reload();
      });

      this.meetingObj.requestQueueListListener().subscribe((data) => {
        console.log("...........user ..", data);
      });

      this.meetingObj.stateChange.subscribe((data) => {
        console.log("Stage Change Triggered ..", data);
      });
    } else {
      this.apiService.createUser(this.username).subscribe((userData) => {
        location.reload();
      });
    }
  }

  approveUser(userUUID, status) {
    this.meetingObj.approveRequest(userUUID, status);
  }

  async joinMeeting() {
    let otum = this.otumNum;
    let test = new TestSetup(this.inject);
    //let meetingc: Meeting;

    await this.media.getMedia(this.isAudioActive, "withoutVideo");
    this.user1VideoEl.nativeElement.muted = true;
    this.user1VideoEl.nativeElement.srcObject = this.appContext.localStream;

    let userUUID = this.appContext.currentUser.userUUID;
    this.selfUserUUID = userUUID.replace(":", "");

    this.meetingObj = await test.joinMeetingSetup(otum);
    console.log("++++++++ MMOF", this.meetingObj);
    this.started = true;

    this.subscribers.push(
      this.meetingObj.verifyMeetinTokenObs.subscribe((data) => {
        if (data.status) {
          this.meetingObj.makeJoinRequest((data) => {
            console.log("+++ MAKE JOIN", data);
          });
        }
      })
    );

    this.meetingObj.newUserJoinedListener().subscribe((userData: any) => {
      console.log("++ got new user", userData);
    });

    this.subscribers.push(
      this.meetingObj.leaveMeetingObs.subscribe((e) => {
        window.location.reload();
      })
    );

    this.meetingObj.approvalStatusListener().subscribe((data) => {
      console.log("[WEBRTC] Approval Status");
      this.meetingObj.newGlobalMessageListner().subscribe((data) => {
        if (
          this.userChatSelected.nativeElement.value == "global" &&
          data.everyone
        ) {
          this.messageList.push(data);
        }
      });

      this.meetingObj
        .addMeetingPeerListener()
        .subscribe((participant: Participant) => {
          this.appContext.addLogsToUI(
            `Got meeting peer (meetingtest.comp): ${participant.userUUID}`,
            true
          );

          console.log("++++ add meeting peer", participant);
          participant.subscribers.push(
            participant.onTrack().subscribe((rstream) => {
              console.log("+++= got track", rstream);
              this.appContext.addLogsToUI(
                `Got track (meetingtest.comp): ${participant.userUUID}`
              );

              // participant.speech = hark(rstream.streams[0], {
              //   threshold: -60,
              // });
              // participant.speech.on("speaking", () => {
              //   console.log(`${participant.userUUID} is speaking... `);
              // });
              // participant.speech.on("stopped_speaking", () => {
              //   console.log(`${participant.userUUID} stopped speaking... `);
              // });

              this.showVideo(participant, rstream);
            })
          );

          participant.subscribers.push(
            participant.userStateChangeObsListener().subscribe((data: any) => {
              console.log("++ got in test", data);
              if (data.type == "name-change") {
                this.updateUserData(data);
                return;
              }

              if (data.type == "meeting-update") {
                this.updateMeetingData(data);
                return;
              }

              this.updateAVState(data);
            })
          );

          participant.subscribers.push(
            participant.onDisConnect().subscribe((data: any) => {
              // data.type: disconnect, leave, p2pClosed
              // disconnect: socket.io generated when connection is broken/refreshed/network issue
              // leave: when uuser leaves explicitly
              // p2pClosed: generated by peerConnection object when p2p connection failed or disconnected.
              this.error.showErrorMessage(
                `${data.type}: ${participant.userUUID}`
              );
              participant.reset();

              this.appContext.addLogsToUI(
                `Disconnected (meetingtest.comp): ${data.type} ${participant.userUUID}`,
                true
              );

              console.log("+++ disconnected", data, participant);

              if (data.type == "leave") {
                participant.videoEl.remove();
                if (this.videoElements[participant.userUUID])
                  delete this.videoElements[participant.userUUID];
              }
              participant.subscribers.map((sub) => sub && sub.unsubscribe());
            })
          );

          participant.subscribers.push(
            participant.onConnect().subscribe((data: any) => {
              console.log("+++ USER CONNECTED", data, participant);
              this.appContext.addLogsToUI(
                `User Connected(meetingtest.comp): ${participant.userUUID}`,
                true
              );
              this.updateAVState(participant.participant);
              this.showVideo(participant, null);
              this.meetingObj.attachScreen(participant);
            })
          );

          participant.subscribers.push(
            participant.newMessageListen().subscribe((data: any) => {
              if (this.userChatSelected.nativeElement.value == data.from) {
                this.messageList.push(data);
              }
              console.log("+++ GOT NEW MESSGE", data, participant);
            })
          );

          participant.subscribers.push(
            participant.onScreenShare().subscribe((stream: any) => {
              console.log("+++ GOT SCREEN SHARE", stream);
              if (stream) {
                this.screenEl.nativeElement.srcObject = stream[0];
                this.isDisableScreenShare = true;
              } else {
                this.screenEl.nativeElement.srcObject = null;
                this.isDisableScreenShare = false;
              }
            })
          );
        });
    });
  }

  leaveMeeting() {
    this.meetingObj.leaveMeeting();
  }

  showVideo(participant, remoteStream) {
    let userUUID = participant.getUUID();

    console.log(
      "showing video..",
      participant,
      remoteStream,
      this.videoElements
    );
    if (this.videoElements[userUUID] == undefined) {
      let remoteVideo = document.createElement("video");
      let parentEl = document.createElement("div");
      parentEl.id = "user-" + userUUID.replace(":", "");

      let userNameTag = document.createElement("span");
      userNameTag.id = "userName";

      let spanVideo = document.createElement("span");
      spanVideo.id = "video-state";
      let spanAudio = document.createElement("span");
      spanAudio.id = "audio-state";

      let divConnectionState = document.createElement("div");
      divConnectionState.className = "connectionstate";

      let divSignalliState = document.createElement("div");
      divSignalliState.className = "signallingstate";

      let divIceGatherState = document.createElement("div");
      divIceGatherState.className = "icegatherstate";

      let divIcestate = document.createElement("div");
      divIcestate.className = "icestate";

      let adivBSent = document.createElement("div");
      adivBSent.className = "asent";

      let adivBReceived = document.createElement("div");
      adivBReceived.className = "areceived";

      let vdivBSent = document.createElement("div");
      vdivBSent.className = "vsent";

      let vdivBReceived = document.createElement("div");
      vdivBReceived.className = "vreceived";

      let timestamp = document.createElement("div");
      timestamp.className = "timestamp";

      let state = document.createElement("div");
      state.className = "state";

      let retry = document.createElement("div");
      retry.className = "retry-btn";
      retry.innerHTML = "Retry";
      retry.style.border = "1px solid black";
      retry.style.padding = "2px";
      retry.style.cursor = "pointer";
      retry.style.width = "50px";
      retry.style.textAlign = "center";
      retry.style.margin = "5px";
      retry.onclick = (e) => {
        participant.retry(ca => {
          this.appContext.showSnackBar('success', `Retrying ${userUUID}`, 2000)
        })
      };

      spanAudio.innerText = participant.participant.micActive
        ? "Mic is active"
        : "Mic is inactive";
      spanVideo.innerText = participant.participant.videoActive
        ? "Video Active"
        : "Video Inactive";

      userNameTag.innerText = `${
        participant.participant ? participant.participant.userName : ""
      } (${userUUID})`;
      parentEl.className = "video-el";
      remoteVideo.autoplay = true;
      remoteVideo.width = 240;
      console.log("+++ element", remoteVideo, remoteStream);
      if (remoteStream) {
        remoteVideo.srcObject = remoteStream.streams
          ? remoteStream.streams[0]
          : remoteStream;
      }
      parentEl.appendChild(userNameTag);
      parentEl.appendChild(remoteVideo);
      parentEl.appendChild(spanAudio);
      parentEl.appendChild(timestamp);
      // parentEl.appendChild(spanVideo);
      parentEl.appendChild(divConnectionState);
      parentEl.appendChild(divSignalliState);
      parentEl.appendChild(divIceGatherState);
      parentEl.appendChild(divIcestate);
      parentEl.appendChild(adivBSent);
      parentEl.appendChild(adivBReceived);
      parentEl.appendChild(vdivBSent);
      parentEl.appendChild(vdivBReceived);
      parentEl.appendChild(state);
      parentEl.appendChild(retry);
      document.querySelector("#videos").appendChild(parentEl);
      participant.videoEl = parentEl;
      this.videoElements[userUUID] = remoteVideo;
    } else {
      if (remoteStream)
        this.videoElements[userUUID].srcObject = remoteStream.streams
          ? remoteStream.streams[0]
          : remoteStream;
    }

    console.log("after video added ", this.videoElements);
  }

  toggleAV(type) {
    if (this.meetingObj && this.meetingObj.selfUser)
      this.meetingObj.selfUser.toggleAV(type);
  }

  handleIO(type, deviceId) {
    if (type == "audiooutput") {
      document.querySelectorAll("#videos video").forEach((v: any) => {
        if (v.setSinkId) v.setSinkId(deviceId);
      });
    } else {
      this.meetingObj.handleIO(type, deviceId);
    }
  }

  verifyToken() {
    this.apiService
      .getMeetingToken(this.meetingObj.meeting.meetingUUID)
      .subscribe(async (tdata: any) => {
        console.log("sending verify token");
        this.meetingObj.verifyMeetingToken(tdata["meetingToken"], null, true);
      });
  }

  updateAVState(data) {
    if (data.state) {
      if (
        document.querySelector(
          `#user-${data.userUUID.replace(":", "")} #audio-state`
        )
      )
        document.querySelector(
          `#user-${data.userUUID.replace(":", "")} #audio-state`
        ).innerHTML =
          data.state.micActive.toString() == "true"
            ? "Mic is active"
            : "Mic is inactive";
      if (
        document.querySelector(
          `#user-${data.userUUID.replace(":", "")} #video-state`
        )
      )
        document.querySelector(
          `#user-${data.userUUID.replace(":", "")} #video-state`
        ).innerHTML =
          data.state.videoActive.toString() == "true"
            ? "Video is active"
            : "Video is inctive";
    }
  }

  updateUserData(data) {
    console.log("update data", data);
    if (
      data.state &&
      this.meetingObj.meeting &&
      this.meetingObj.meeting.participants[data.userUUID] &&
      this.meetingObj.meeting.participants[data.userUUID].participant
    ) {
      this.meetingObj.meeting.participants[data.userUUID].participant.userName =
        data.state.userName;

      if (
        document.querySelector(
          `#user-${data.userUUID.replace(":", "")} #userName`
        )
      )
        document.querySelector(
          `#user-${data.userUUID.replace(":", "")} #userName`
        ).innerHTML = `${data.state.userName} (${data.userUUID})`;
    }
  }

  updateMeetingData(data) {
    if (data.state && this.meetingObj.meeting && this.meetingObj.meeting) {
      this.meetingObj.meeting.meetingName = data.state.meetingName;
      this.meetingObj.meeting.meetingTopic = data.state.meetingName;
    }
  }

  getChatHistory(userUUID) {
    if (userUUID == "global") {
      this.meetingObj
        .getChatHistory(this.meetingObj.meeting.meetingUUID, true)
        .subscribe((data) => {
          console.log("+++ CHAT HISTORY", data);
          this.messageList = data.chatHistory.map((e) => JSON.parse(e));
        });
    } else {
      this.meetingObj.getChatHistory(userUUID).subscribe((data) => {
        console.log("+++ CHAT HISTORY", data);
        this.messageList = data.chatHistory.map((e) => JSON.parse(e));
      });
    }
  }

  sendMessage(message, userUUID) {
    if (userUUID == "nil") {
      alert("select user");
      return;
    }

    if (message.trim().length == 0) return;

    this.meetingObj.sendMessage({ message, ID: userUUID });
    this.messageList.push({ message: message, userUUID, everyone: false });
    this.messageInp.nativeElement.value = "";
    this.messageInp.nativeElement.focus();
  }

  screenShare() {
    this.meetingObj.startScreenshare();
  }

  renameParticpant() {
    let name = prompt("Enter name?");
    this.meetingObj.renameUser(name);
  }

  updateMeetingName() {
    if (
      this.appContext.currentUser.userUUID ===
      this.meetingObj.meetingData.createdby
    ) {
      let name = prompt("Enter meeting name?");
      if (name && name.trim().length > 0)
        this.meetingObj.updateMeetingName(name);
    }
  }
}
