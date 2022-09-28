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

  constructor(
    public appContext: ContextService,
    public common: CommonService,
    public api: ApiService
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
      this.mediaChunks = [];
      let displayStream = await this.cNavigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
        // preferCurrentTab: true,
      });

      this.appContext.audioCtxNodes["local"] = this.appContext.recorderAudCtx
        .createMediaStreamSource(this.appContext.localStream)
        .connect(this.appContext.recorderStrDest);

      const mixedTracks = this.appContext.recorderStrDest.stream.getTracks()[0];
      let displayVideoTrack = displayStream.getVideoTracks()[0];

      this.cStream = new MediaStream([mixedTracks, displayVideoTrack]);

      this.mediaRec = new this.cWindow.MediaRecorder(this.cStream);
      this.mediaRec.start(500);

      this.mediaRec.ondataavailable = (e) => {
        console.log('ondataavail', e);
        this.mediaChunks.push(e.data);
      };

      this.mediaRec.onstop = (e) => {
        console.log("data available after MediaRecorder.stop() called.");
        this.stopRecord();
      };
    } catch (err) {
      console.error(`Error: ${err}`);
    }
  }

  stopRecord() {
    if (this.mediaRec.state != "inactive") this.mediaRec.stop();

    console.log("record 3:", this.mediaChunks);

    if (this.cStream) {
      this.cStream.getTracks().forEach((e) => e.stop());

      var blob = new Blob(this.mediaChunks, {
        type: "video/mp4;codecs=avc1",
      });
      var url = URL.createObjectURL(blob);
      var a: any = document.createElement("a");
      document.body.appendChild(a);
      a.style = "display: none";
      a.href = url;
      a.download = "riverway.mp4";
      a.click();
      window.URL.revokeObjectURL(url);
      this.cStream = null;
    }
  }
}
