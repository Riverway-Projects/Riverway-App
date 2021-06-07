import { Component, OnInit, ViewContainerRef, TemplateRef, ViewChild } from "@angular/core";
import { Injector } from "@angular/core";
import { ApiService } from "../service/api.service";
import { ContextService } from "../service/context.service";
import { RtcService } from "../service/rtc.service";
import { ActivatedRoute } from "@angular/router";
import { LocalmediaService } from "../service/localmedia.service";
import { ErrorService } from "../service/error.service";
import { CommonService } from "../service/common.service";
import { TestSetup } from "../testing/testsetup";
import { PeertoPeerManager } from "../controller/peertopeermanager";
import _ from "lodash";
import hark from "hark";
import { SoundMeter } from "./soundmeter"
import { DebugWindowComponent } from './debug-window/debug-window.component';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ScreenshareComponent } from './screenshare/screenshare.component';
@Component({
  selector: "app-portal",
  templateUrl: "./portal.component.html",
  styleUrls: ["./portal.component.scss"],
})
export class PortalComponent implements OnInit {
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
  isIOOpen = false;
  isDebugShown = false;
  common: CommonService;
  screenShareStream = null

  constructor(public inject: Injector, public debugDialog: MatDialog, public screenShareDialog: MatDialog) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.route = inject.get(ActivatedRoute);
    this.media = inject.get(LocalmediaService);
    this.error = inject.get(ErrorService);
    this.common = inject.get(CommonService);
  }

  updateAVControl(type, item) {
    if (type == "mic") {
      item.state.micActive = !item.state.micActive;
    } else {
      item.state.videoActive = !item.state.videoActive;
    }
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
        this.joinMeeting();
      } else {
        this.isJoining = false;
        this.startMeeting();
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

    this.common.screenShareObs.subscribe(stream => {
      if (stream) {
        // this.screenEl.nativeElement.srcObject = stream[0];
        this.isDisableScreenShare = true;
        // this.screenShareDialogRef = this.screenShareDialog.open(ScreenshareComponent, {
        //   width: '600px',
        //   data: { stream }
        // });
        this.screenShareStream = stream;

        // this.screenShareDialogRef.afterClosed().subscribe(result => {
        //   console.log('The dialog was closed');
        // });
      } else {
        // this.screenEl.nativeElement.srcObject = null;
        // this.screenShareDialogRef.close()
        this.screenShareStream = null;
        this.isDisableScreenShare = false;
      }
    })
  }

  async startMeeting() {
    let test = new TestSetup(this.inject);
    //let meetingc: Meeting;
    await this.media.getMedia(true, "withoutVideo");
    // this.user1VideoEl.nativeElement.muted = true;
    // this.user1VideoEl.nativeElement.srcObject = this.appContext.localStream;

    console.log("+++ SOUND", SoundMeter, this.appContext.localStream.getTracks())
    const soundMeter = new SoundMeter(new AudioContext());
    soundMeter.connectToSource(this.appContext.localStream, function (e) {
      if (e) {
        alert(e);
        return;
      }
    });

    if (this.appContext.currentUser) {
      let userUUID = this.appContext.currentUser.userUUID;
      this.selfUserUUID = userUUID.replace(":", "");

      this.meetingObj = await test.startMeetingSetup("Test Meeting: " + new Date().toLocaleDateString());
      this.meetingObj.selfUser.soundMeter = soundMeter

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

      // this.meetingObj.newGlobalMessageListner().subscribe((data) => {
      //   if (
      //     this.userChatSelected.nativeElement.value == "global" &&
      //     data.everyone
      //   ) {
      //     this.messageList.push(data);
      //   }
      // });

      this.meetingObj.addMeetingPeerListener().subscribe();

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
    // this.user1VideoEl.nativeElement.muted = true;
    // this.user1VideoEl.nativeElement.srcObject = this.appContext.localStream;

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
      // this.meetingObj.newGlobalMessageListner().subscribe((data) => {
      //   if (
      //     this.userChatSelected.nativeElement.value == "global" &&
      //     data.everyone
      //   ) {
      //     this.messageList.push(data);
      //   }
      // });

      this.meetingObj.addMeetingPeerListener().subscribe();
    });
  }

  leaveMeeting() {
    this.meetingObj.leaveMeeting();
  }

  toggleAV(type, user) {
    if (this.meetingObj && this.meetingObj.selfUser)
      this.meetingObj.selfUser.toggleAV(type);
  }

  trackChatMessage(index: number, item) {
    return item.key;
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
    // this.messageInp.nativeElement.value = "";
    // this.messageInp.nativeElement.focus();
  }

  screenShare() {
    this.meetingObj.startScreenshare();
  }

  renameParticipant(data, user) {
    let name = prompt("Enter name?");
    this.meetingObj.renameUser(name);
  }

  stateChangeObs(data, user) {
    if (data.type == "name-change") {
      user.participant.userName = data.state.userName;
      return;
    }

    if (data.type == "meeting-update") {
      this.meetingObj.meeting.meetingName = data.state.meetingName;
      this.meetingObj.meeting.meetingTopic = data.state.meetingTopic;
      return;
    }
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

  copyLink() {
    this.meetingObj.getOtum().subscribe((otum) => {
      console.log("received otum in meetintest..", otum);
      let meetingLink = `${location.href}?otum=${otum}`;
      var $temp = document.createElement('textarea');
      document.body.append($temp);
      $temp.value = meetingLink
      $temp.select();
      document.execCommand("copy");
      $temp.remove();
      this.appContext.showSnackBar('success', `Link Copied To Clipboard`, 2000);
    });

  }

  openDialog() {
    const dialogRef = this.debugDialog.open(DebugWindowComponent);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`Dialog result: ${result}`);
    });
  }
}
