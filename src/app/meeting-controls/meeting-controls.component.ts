import {
  Component,
  Input,
  Output,
  OnInit,
  EventEmitter,
  ViewChild,
} from "@angular/core";
import { SelfUser } from "../controller/selfuser";
import { Meeting } from "../controller/meeting";
import { ContextService } from "../service/context.service";
import { CommonService } from "../service/common.service";
import { ApiService } from "../service/api.service";
import { RtcService } from "../service/rtc.service";

@Component({
  selector: "app-meeting-controls",
  templateUrl: "./meeting-controls.component.html",
  styleUrls: ["./meeting-controls.component.scss"],
})
export class MeetingControlsComponent implements OnInit {
  @Input("selfUserData") selfUserData: SelfUser;
  @Input("meetingFacade") meetingFacade: Meeting;
  @Input("isLandscapeMobileView") isLandscapeMobileView: Meeting;
  @Input("participantCards") participantCards: any;
  @Output() showInviteDialog = new EventEmitter<boolean>();
  @ViewChild("micOptions") micOptions;

  currentUser: any;
  Object = Object;
  visible = false;
  cNavigator: any = window.navigator;
  mediaRec: any;
  mediaChunks = [];
  cWindow: any = window;
  cStream: any;
  isMediaRecorderAvailable = !!this.cWindow.MediaRecorder

  constructor(
    public appContext: ContextService,
    public common: CommonService,
    public api: ApiService,
    public rtc: RtcService
  ) {}

  ngOnInit() {
    this.currentUser = this.selfUserData[Object.keys(this.selfUserData)[0]];
    console.log(this.meetingFacade, this.selfUserData);

    this.selfUserData.userStateChangeObsListener().subscribe((data) => {
      this.currentUser = data;
      console.log("received in meeting controls", data);
    });
  }

  toggleAV(type: string) {
    let audioStatus = this.currentUser.state.micActive == false ? "ON" : "Off";

    this.meetingFacade.logger.info(
      "UI",
      `User=>'${this.appContext.currentUser["userName"]}' Toggled ${type}=>${audioStatus} from meeting-control in meeting=>'${this.meetingFacade.meetingData["meetingName"]}'`,
      {
        currentUser: this.appContext.currentUser,
        meetingDetails: this.meetingFacade.meetingData,
      },
      this.meetingFacade.meetingData["meetingUUID"]
    );

    this.meetingFacade.toggleAV(type, this.selfUserData.getUUID());
  }

  showParticipantListWindow() {
    this.meetingFacade.logger.info(
      "UI",
      `User=>'${this.appContext.currentUser["userName"]}' opened participants-list window from meeting-control in meeting=>'${this.meetingFacade.meetingData["meetingName"]}'`,
      {
        currentUser: this.appContext.currentUser,
        meetingDetails: this.meetingFacade.meetingData,
      },
      this.meetingFacade.meetingData["meetingUUID"]
    );

    this.api
      .getAllUsersForMeeting(this.meetingFacade.meetingData["meetingUUID"])
      .subscribe((users: any) => {
        this.appContext.allUsers = users.usersdata;
        this.appContext.showParticipantWindow.next("show");
      });
  }

  showInvite() {
    this.meetingFacade.logger.info(
      "UI",
      `User=>'${this.appContext.currentUser["userName"]}' opened invite window from meeting-control in meeting=>'${this.meetingFacade.meetingData["meetingName"]}'`,
      {
        currentUser: this.appContext.currentUser,
        meetingDetails: this.meetingFacade.meetingData,
      },
      this.meetingFacade.meetingData["meetingUUID"]
    );

    this.showInviteDialog.emit();
  }

  async changeAccessory(type, deviceId) {
    if (type == "audiooutput") {
      let isSet = false;
      document.querySelectorAll("video").forEach((v: any) => {
        if (v.setSinkId) {
          v.setSinkId(deviceId);
          isSet = true;
        }
      });

      if (!isSet) {
        this.appContext.showSnackBar("error", `Error selecting speaker!`, 2000);
      } else {
        this.appContext.currentSelectedDevice.speaker.deviceId = deviceId;
      }
    } else {
      await this.meetingFacade.handleIO(type, deviceId);
      console.log(
        " Current Handle IO",
        this.meetingFacade.selfUser.userUUID,
        this.participantCards[this.meetingFacade.selfUser.userUUID]
          .participantVideo.nativeElement
      );
      if (this.participantCards[this.meetingFacade.selfUser.userUUID]) {
        this.participantCards[
          this.meetingFacade.selfUser.userUUID
        ].participantVideo.nativeElement.srcObject =
          this.appContext.localStream;
        this.participantCards[
          this.meetingFacade.selfUser.userUUID
        ].participantVideo.nativeElement.muted = true;
        // this.participantCards[this.meetingFacade.selfUser.userUUID].participantVideo.nativeElement.setAttribute('data-current-audio', this.appContext.localStream?.getAudioTracks()[0]?.getCapabilities().deviceId)
      }
    }
  }

  flipCamera() {
    // Code here
  }

  drawIo() {
    let drawApp = window.open(
      "",
      "draw.io",
      "top=50,left=250,width=900,height=600"
    );

    setTimeout(() => {
      drawApp.location.href = "https://app.diagrams.net/";
      drawApp.document.title = "Quickmeet Drawingboard";
    }, 1000);
  }

  screenshare() {
    this.meetingFacade.logger.info(
      "UI",
      `User=>'${this.appContext.currentUser["userName"]}' ${
        this.meetingFacade.screenShareStream ? "Stopped" : "Started"
      } screenshare from meeting-control in meeting=>'${
        this.meetingFacade.meetingData["meetingName"]
      }'`,
      {
        currentUser: this.appContext.currentUser,
        meetingDetails: this.meetingFacade.meetingData,
      },
      this.meetingFacade.meetingData["meetingUUID"]
    );

    this.meetingFacade.startScreenshare();
  }

  async recordScreen() {
    try {
      this.rtc.sendBlob({ start: true })
      this.mediaChunks = [];
      const displayStream = await this.cNavigator.mediaDevices.getDisplayMedia({
        video: true,
        // audio: true
        // preferCurrentTab: true,
      });

      const node = this.appContext.recorderAudCtx.createMediaStreamSource(
        this.appContext.localStream
      );
      this.appContext.audioCtxNodes["local"] = node.connect(
        this.appContext.recorderStrDest
      );

      const mixedTracks = this.appContext.recorderStrDest.stream.getTracks()[0];
      const displayVideoTrack = displayStream.getVideoTracks()[0];

      try {
        this.cStream = new MediaStream([mixedTracks, displayVideoTrack]);
      } catch (e) {
        console.log("[record] error", e);
      }

      displayStream.addEventListener(
        "inactive",
        () => {
          displayStream.getTracks().forEach((e) => e.stop());
          this.stopRecord();
          if (this.appContext.audioCtxNodes["local"]) {
            this.appContext.audioCtxNodes["local"].disconnect();
          }
        },
        false
      );

      
      this.mediaRec = new this.cWindow.MediaRecorder(this.cStream);
      console.log('[record]cstream', this.cStream, this.mediaRec);
      this.mediaRec.start(600);
      let startTimer = setTimeout(() => {
        this.stopRecord(true)
      }, 3000);

      this.mediaRec.ondataavailable = (e) => {
        console.log(
          "[record] ondataavail",
          e.data,
          this.mediaRec.state,
          this.mediaRec
        );
        this.mediaChunks.push(e.data);
        e.data.arrayBuffer().then(buf => {
          this.rtc.sendBlob(buf)  // socket IO
        })
        // this.rtc.sendBlob(new Uint8Array(e.data));
      };

      this.mediaRec.onstop = (e) => {
        console.log(
          "[record]data available after MediaRecorder.stop() called.", e
        );
      };

      this.mediaRec.onwarning = (e) => {
        console.log('warning');
      }

      this.mediaRec.onerror = (e) => {
        console.log('error');
      }

      this.mediaRec.onpause = (e) => {
        console.log('pause');
      }

      this.mediaRec.onstart = (e) => {
        this.appContext.showSnackBar('success', 'Recording started', 2000);
        if(startTimer) {
          clearTimeout(startTimer)
          startTimer = null
        }
      }
    } catch (err) {
      console.error(`Error: ${err}`);
    }
  }

  stopRecord(timeout = false) {
    if (this.mediaRec.state != "inactive") this.mediaRec.stop();

    if(timeout) {
      this.appContext.showSnackBar('error', 'Recording cannot be started', 4000);
    }

    if (this.cStream) {
      // const blob = new Blob(this.mediaChunks, {
      //   type: "video/webm",
      // });
      // const url = URL.createObjectURL(blob);
      // const a: any = document.createElement("a");
      // document.body.appendChild(a);
      // a.style = "display: none";
      // a.href = url;
      // a.download = "riverway.webm";
      // a.click();
      // window.URL.revokeObjectURL(url);
      this.cStream.getVideoTracks().forEach((e) => e.stop());
      this.cStream = null;
      setTimeout(() => {
        this.rtc.sendBlob({ stop: true })
        if(!timeout) {this.cWindow.open(`${location.origin}/recordings/${btoa(this.meetingFacade.meetingData["meetingUUID"])}` )}
      }, 0);
    }
  }
}
