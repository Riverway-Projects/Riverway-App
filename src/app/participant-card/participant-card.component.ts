import {
  Component,
  AfterViewInit,
  ViewChild,
  ChangeDetectorRef,
} from "@angular/core";
import { BehaviorSubject } from "rxjs";
import { ContextService } from "../service/context.service";
import { RtcService } from "../service/rtc.service";
// import { SoundMeter } from "./../portal/soundmeter";
import { CommonService } from "../service/common.service";
import { LoggerService } from "../service/logger/logger.service";
import { Participant } from "../controller/participant";
@Component({
  selector: "app-participant-card",
  templateUrl: "./participant-card.component.html",
  styleUrls: ["./participant-card.component.scss"],
})
export class ParticipantCardComponent implements AfterViewInit {
  @ViewChild("participantVideo") participantVideo;
  @ViewChild("participantAudio") participantAudio;

  listenForView = new BehaviorSubject(HTMLElement);
  meetingHandler: any;
  participantFacade: Participant;
  participant: any = {};
  localStream = null;
  showLogs = false;
  resize = false;
  audioLevel = null;

  Object = Object;

  constructor(
    public appContext: ContextService,
    public rtc: RtcService,
    private cd: ChangeDetectorRef,
    private common: CommonService,
    private logger: LoggerService
  ) {}

  ngOnInit() {
    this.participant = this.participantFacade?.participant || {};
    this.participantFacade.cardRef = this;
  }

  initMeetingDialogHandler(meetingHandler) {
    this.meetingHandler = meetingHandler;
  }

  ngAfterViewInit() {
    this.participantFacade.createAudioMeter(this.appContext.localStream);
  }

  async adjustBandwidth(bandwidth) {
    if (bandwidth == "custom") {
      this.appContext.currentMeetingDialog.showCustomVideoQuality = true;
      return;
    }
    let newRes = this.appContext.bandwidths[bandwidth];
    await this.appContext.currentMeetingFacade.handleIO(
      "videoinput",
      this.appContext.currentSelectedDevice.video.deviceId,
      newRes
    );

    for (let userUUID in this.appContext.peermanager.peers) {
      let pco = this.appContext.peermanager.peers[userUUID];
      pco.setBandwidthNew(bandwidth);
    }

    this.appContext.currentBandwidth = bandwidth;
  }

  createLocalStreamObs(meetingFacade) {
    this.participantFacade.onLocalStream().subscribe((stream: any) => {
      console.log("++++GOT LOCAL STREAM", stream);
      this.appContext.localStream = stream;
      this.participantFacade.vStream = stream;

      if (this.appContext.avSelected.videoKind == "withoutVideo") {
        this.appContext.peermanager.jPeer.pluginHandle.muteVideo();
      }

      if (!this.appContext.avSelected.audioKind) {
        this.appContext.peermanager.jPeer.pluginHandle.muteAudio();
      }
    });
  }

  createObservers(meetingFacade) {
    try {
      this.participantFacade.subscribers.push(
        this.participantFacade.onRemoteTrack().subscribe((remoteData: any) => {
          try {
            const { track: remoteTrack, userUUID } = remoteData;
            console.log("++++ remoteTrack TRACK", userUUID, remoteTrack);

            if (remoteTrack.kind == "audio") {
              this.participantFacade.aStream = new MediaStream([remoteTrack]);
            } else {
              this.participantFacade.vStream = new MediaStream([remoteTrack]);
            }

            return;
            let stream: MediaStream = remoteTrack[0];

            if (stream) {
              // setTimeout(() => {
              if (this.participantVideo?.nativeElement) {
                this.participantFacade.createAudioMeter(stream);
                this.participantVideo.nativeElement.srcObject = stream;
                try {
                  this.participantVideo.nativeElement.play();
                } catch (e) {}
                this.meetingHandler.logger.info(
                  "UI",
                  "Ontrack event - Stream attached to video element.",
                  {
                    stream,
                    of: this.participantFacade.userUUID,
                    isPlaying: !this.participantVideo.nativeElement.paused,
                  }
                );
                if (this.appContext.audioCtx) {
                  this.appContext.audioCtxNodes[
                    this.participantFacade["userUUID"]
                  ] = this.appContext.audioCtx
                    .createMediaStreamSource(stream)
                    .connect(this.appContext.recorderDestination);
                }

                this.rtc.userStateChange(
                  {
                    type: "av-change",
                    data: meetingFacade.selfUser.participant.state,
                  },
                  function () {}
                );
              } else {
                this.meetingHandler.logger.info(
                  "UI",
                  "Ontrack event - Participant video element not rendered.",
                  { stream, of: this.participantFacade.userUUID }
                );
              }
              // }, 500);
            } else {
              this.meetingHandler.logger.info(
                "UI",
                "Ontrack event - stream is not available.",
                { stream, of: this.participantFacade.userUUID }
              );
            }
          } catch (error) {
            this.meetingHandler.logger.error(
              "UI",
              "Angular exception handler inside createObservers() in participant-card.component",
              { error: error.message }
            );
          }
        })
      );

      // this.participantFacade.subscribers.push(
      //   this.participantFacade.onScreenShare().subscribe((stream: any) => {
      //     if (stream) {
      //       this.appContext.screenshareStream = {
      //         stream: stream[0],
      //         user: this.participant,
      //       };
      //       console.log("got screen", this.appContext.screenshareStream);
      //     } else {
      //       this.appContext.screenshareStream = null;
      //     }
      //   })
      // );

      // this.participantFacade.subscribers.push(
      //   this.participantFacade.onConnect().subscribe((data: any) => {
      //     meetingFacade.attachScreen(this.participant);
      //   })
      // );
    } catch (error) {
      this.meetingHandler.logger.error(
        "UI",
        "Angular exception handler inside createObservers() in participant-card.component",
        { error: error, participant: this.participantFacade.participant },
        this.meetingHandler.meetingDetails.meetingUUID
      );
    }
  }

  retryJoining() {
    this.participantFacade.currentConnectionState = "retrying...";
    this.participantFacade.retry((response) => {
      if (!response.status && response.msg == "usernotfound") {
        this.appContext.showSnackBar("error", "User not found!", 2000);
        // this.participantFacade.peermanager.handleLeave(
        //   this.participantFacade.userUUID,
        //   this.meetingHandler.meetingDetails
        // );
      }
      console.log(response);
    }, true);

    this.meetingHandler.logger.info(
      "UI",
      `Clicked on retry-icon in participant-card`
    );
  }

  openPrivateChat() {
    this.participant["chatCount"] = 0;
    this.meetingHandler.privateChat(this.participantFacade["userUUID"]);
  }

  rename() {
    if (this.participantFacade.isSelf()) {
      this.meetingHandler.showRenameBox = true;
      this.meetingHandler.rename = this.participant.userName;
      this.meetingHandler.renameUUID = this.participant.userUUID;
    }
  }

  updateDisplayPicture() {
    this.meetingHandler.logger.info("UI", `Clicked on edit profile picture.`);

    this.meetingHandler.showProfileChange = true;
    this.meetingHandler.selectedAIPrevImage =
      this.appContext.currentMeetingFacade.selfUser?.participant?.profile;
  }

  participantFullView() {
    this.participant.fullView = !this.participant.fullView;
    console.log(this.participant.fullView);
  }

  fullscreen() {
    this.participant.fullscreen = !this.participant.fullscreen;

    if (this.participant.fullscreen) {
      this.participant.fullView = true;
    } else {
      this.participant.fullView = false;
    }

    $("#meeting-dialog .p-dialog-header-maximize-icon").click();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }

  showProgressMessage(msg) {
    if (console && msg) {
      if (typeof msg == "string") {
        console.log(msg);
      } else {
        for (var i = 0; i < msg.length; i++) {
          console.log(msg[i]);
        }
      }
    }
  }

  initiateSpeedDetection() {
    this.showProgressMessage("Loading the image, please wait...");
    this.measureConnectionSpeed();
  }

  measureConnectionSpeed() {
    var startTime, endTime;
    var download = new Image();
    download.onload = () => {
      endTime = new Date().getTime();
      showResults();
    };

    download.onerror = (err, msg) => {
      this.showProgressMessage("Invalid image, or error downloading");
    };

    startTime = new Date().getTime();
    var cacheBuster = "?nnn=" + startTime;
    //JUST AN EXAMPLE, PLEASE USE YOUR OWN PICTURE!
    var imageAddr =
      "https://freetestdata.com/wp-content/uploads/2022/02/Free_Test_Data_1MB_JPG.jpg";
    var downloadSize = 11534336; //bytes

    download.src = imageAddr + cacheBuster;

    const showResults = () => {
      var duration = (endTime - startTime) / 1000;
      var bitsLoaded = downloadSize * 8;
      var speedBps: any = (bitsLoaded / duration).toFixed(2);
      var speedKbps: any = (speedBps / 1024).toFixed(2);
      var speedMbps: any = (speedKbps / 1024).toFixed(2);
      this.showProgressMessage([
        "Your connection speed is:",
        speedBps + " bps",
        speedKbps + " kbps",
        speedMbps + " Mbps",
      ]);
    };
  }
}
