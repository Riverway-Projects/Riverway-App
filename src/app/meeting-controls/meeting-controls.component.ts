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
import RecordRTC from "recordrtc";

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
  isMediaRecorderAvailable = !!this.cWindow.MediaRecorder;
  displayMedia = null;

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

  getMixedAudioStream(arrayOfMediaStreams) {
    let context = null;
    try {
      context = new AudioContext();
    } catch (e) {
      console.log(e);
      return false;
    }

    var audioSources = [];

    var gainNode = context.createGain();
    gainNode.connect(context.destination);
    gainNode.gain.value = 0;

    var audioTracksLength = 0;
    arrayOfMediaStreams.forEach(function (stream) {
      if (!stream.getAudioTracks().length) {
        return;
      }
      audioTracksLength++;

      var audioSource = context.createMediaStreamSource(stream);
      audioSource.connect(gainNode);
      audioSources.push(audioSource);
    });

    if (!audioTracksLength) {
      return;
    }

    var mediaStreamDestination = context.createMediaStreamDestination();
    audioSources.forEach(function (audioSource) {
      audioSource.connect(mediaStreamDestination);
    });
    return mediaStreamDestination.stream;
  }

  async recordScreen() {
    try {
      var recorder_option = {
        type: "video",
        disableLogs: false,
        mimeType: "video/webm;codecs=vp8",
        audioBitsPerSecond: 128000,
        videoBitsPerSecond: 128000,
        frameRate: 20,
        timeSlice: 1000,
        // video: { width: 1290, height: 720 },
        ondataavailable: (e) => {
          console.log(
            "[record] ondataavail",
            e,
            this.mediaRec.state,
            this.mediaRec
          );
          this.mediaChunks.push(e);
          e.arrayBuffer().then((buf) => {
            this.rtc.sendBlob(buf); // socket IO
          });
        },
      };

      this.rtc.sendBlob({ start: true });
      this.mediaChunks = [];

      this.displayMedia = await this.cNavigator.mediaDevices.getDisplayMedia({
        video: true,
      });

      const node = this.appContext.recorderAudCtx.createMediaStreamSource(
        this.appContext.localStream
      );
      this.appContext.audioCtxNodes["local"] = node.connect(
        this.appContext.recorderStrDest
      );

      const mixedAudioTrackStream: any = this.appContext.recorderStrDest.stream;
      let audioPlayer = null;

      console.log("display strea", mixedAudioTrackStream);

      if (
        mixedAudioTrackStream &&
        mixedAudioTrackStream.getAudioTracks &&
        mixedAudioTrackStream.getAudioTracks().length
      ) {

        var singleAudioStream = this.getMixedAudioStream([
          mixedAudioTrackStream,
        ]);
        if (typeof singleAudioStream == "boolean") {
          // isError = true;
          // stopStream();
          alert(
            "Something went Wrong. Important! Restart your Browser or Reload Nimbus Capture extension."
          );
          return;
        }
        singleAudioStream.addTrack(this.displayMedia.getVideoTracks()[0]);
        this.displayMedia = singleAudioStream;
      }

      this.displayMedia.getVideoTracks()[0].onended = () => {
        this.stopRecord();
      };

      this.mediaRec = RecordRTC(this.displayMedia, recorder_option);
      this.mediaRec.startRecording();
      this.mediaRec.getBlob = function (blob) {
        console.log("blob", blob);
      };
    } catch (err) {
      console.error(`Error: ${err}`);
    }
  }

  stopRecord(timeout = false) {
    if (this.displayMedia)
      this.displayMedia.getVideoTracks().forEach((e) => e.stop());

    this.mediaRec.stopRecording(async (audioVideoWebMURL) => {
      this.mediaRec = null;
      this.displayMedia = null;

      setTimeout(() => {
        this.rtc.sendBlob({ stop: true });
        if (!timeout) {
          this.cWindow.open(
            `${location.origin}/recordings/${btoa(
              this.meetingFacade.meetingData["meetingUUID"]
            )}`
          );
        }
      }, 0);
    });
  }
}
