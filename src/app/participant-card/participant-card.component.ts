import {
  Component,
  AfterViewInit,
} from "@angular/core";
import { BehaviorSubject } from "rxjs";
import { ContextService } from "../service/context.service";
import { RtcService } from "../service/rtc.service";
// import { SoundMeter } from "./../portal/soundmeter";
import { Participant } from "../controller/participant";
@Component({
  selector: "app-participant-card",
  templateUrl: "./participant-card.component.html",
  styleUrls: ["./participant-card.component.scss"],
})
export class ParticipantCardComponent implements AfterViewInit {
  listenForView = new BehaviorSubject(HTMLElement);
  meetingDialogRef: any;
  participantFacade: Participant;
  localStream = null;
  showLogs = false;
  resize = false;
  audioLevel = null;
  isFullscreen = false;
  Object = Object;
  constructor(public appContext: ContextService, public rtc: RtcService) {}

  ngOnInit() {}

  ngAfterViewInit() {
    // this.participantFacade.createAudioMeter(this.appContext.localStream);
  }

  // async adjustBandwidth(bandwidth) {
  //   if (bandwidth == "custom") {
  //     this.appContext.currentMeetingDialog.showCustomVideoQuality = true;
  //     return;
  //   }
  //   let newRes = this.appContext.bandwidths[bandwidth];
  //   await this.appContext.currentMeetingFacade.handleIO(
  //     "videoinput",
  //     this.appContext.currentSelectedDevice.video.deviceId,
  //     newRes
  //   );

  //   for (let userUUID in this.appContext.peermanager.peers) {
  //     let pco = this.appContext.peermanager.peers[userUUID];
  //     pco.setBandwidthNew(bandwidth);
  //   }

  //   this.appContext.currentBandwidth = bandwidth;
  // }

  // retryJoining() {
  //   this.participantFacade.currentConnectionState = "retrying...";
  //   this.participantFacade.retry((response) => {
  //     if (!response.status && response.msg == "usernotfound") {
  //       this.appContext.showSnackBar("error", "User not found!", 2000);
  //       // this.participantFacade.peermanager.handleLeave(
  //       //   this.participantFacade.userUUID,
  //       //   this.meetingDialogRef.meetingDetails
  //       // );
  //     }
  //     console.log(response);
  //   }, true);

  //   this.meetingDialogRef.logger.info(
  //     "UI",
  //     `Clicked on retry-icon in participant-card`
  //   );
  // }

  openPrivateChat() {
    this.participantFacade.chatCount = 0;
    this.meetingDialogRef.privateChat(this.participantFacade.userUUID);
  }

  rename() {
    if (this.participantFacade.isSelf()) {
      this.meetingDialogRef.showRenameBox = true;
      this.meetingDialogRef.rename = this.participantFacade.userName;
      this.meetingDialogRef.renameUUID = this.participantFacade.userUUID;
    }
  }

  updateDisplayPicture() {
    this.meetingDialogRef.logger.info("UI", `Clicked on edit profile picture.`);

    this.meetingDialogRef.showProfileChange = true;
    this.meetingDialogRef.selectedAIPrevImage =
      this.appContext.currentMeetingFacade.selfUser?.participant?.profile;
  }

  participantFullView() {
    this.participantFacade.fullView = !this.participantFacade.fullView;
    console.log(this.participantFacade.fullView);
  }

  fullscreen() {
    this.isFullscreen = !this.isFullscreen;

    if (this.isFullscreen) {
      this.participantFacade.fullView = true;
    } else {
      this.participantFacade.fullView = false;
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
