import { Injectable } from "@angular/core";
import { Subject } from "rxjs";

import { ErrorService } from "./error.service";
import { LoggerService } from "./logger/logger.service";
import { ContextService } from "./context.service";

let audio_constraint: any = {
  sampleRate: 11025,
  echoCancellation: true,
  autoGainControl: true,
  noiseSuppression: true,
  sampleSize: 16,
  channelCount: 2,
  volume: 1.0,
};

@Injectable({
  providedIn: "root",
})
export class LocalmediaService {
  mediaAvailable = new Subject();
  constructor(
    private errService: ErrorService,
    private appContext: ContextService,
    private logger: LoggerService
  ) {}

  getDisplayMedia() {
    let navigator: any = window.navigator;
    if (navigator.getDisplayMedia) {
      return navigator.getDisplayMedia({ video: true });
    } else if (navigator.mediaDevices.getDisplayMedia) {
      return navigator.mediaDevices.getDisplayMedia({ video: true });
    }
  }

  getMedia(audioType, videoType: string, meetingDetails?: any) {
    return new Promise(async (res, rej) => {
      let defaultInputDevice: any = await this.getEnumeratedDevices();
      this.appContext.currentSelectedDevice.mic.deviceId = defaultInputDevice;

      if (navigator.mediaDevices.getSupportedConstraints().deviceId) {
        audio_constraint.deviceId = defaultInputDevice
          ? { exact: defaultInputDevice }
          : undefined;
      }

      var constraints: any = {
        audio: audio_constraint,
      };

      if (meetingDetails?.isOnlyScreen == "false") {
        constraints.video = {
          width: {
            min: "300",
            max: "640",
          },
          height: {
            min: "200",
            max: "480",
          },
          frameRate: {
            max: "15",
          },
        };
      }

      navigator.mediaDevices
        .getUserMedia(constraints)
        .then(async (stream: MediaStream) => {
          this.logger.info(
            "Fascade",
            "Self stream in getUserMedia( ) inside localmedia.service.ts",
            {
              currentUser: this.appContext.currentUser,
              meetingDetails: this.appContext.currentMeeting,
              stream: stream,
            }
          );

          if (!audioType) {
            stream.getAudioTracks()[0].enabled = false;
          }

          if (videoType == "withoutVideo" && stream.getVideoTracks().length) {
            stream.getVideoTracks()[0].enabled = false;
          }

          this.logger.info(
            "Facade",
            "Got Media",
            {
              audioType,
              videoType,
              constraints,
              settings:
                meetingDetails?.isOnlyScreen == "false"
                  ? stream.getVideoTracks()[0].getSettings()
                  : {},
            },
            ""
          );
          console.log("+++ +GOT MEDIA", stream, stream.getTracks());

          this.mediaAvailable.next(stream);
          this.appContext.localStream = stream;
          res(stream);
        })
        .catch((error) => {
          this.logger.error(
            "Fascade",
            "Error in getUserMedia( ) inside localmedia.service.ts",
            {
              currentUser: this.appContext.currentUser,
              meetingDetails: this.appContext.currentMeeting,
              error: error,
            }
          );

          if (
            error.name == "NotFoundError" ||
            error.name == "DevicesNotFoundError"
          ) {
            //required track is missing
            this.errService.showErrorPopup(
              error.message,
              "Audio or Video not available"
            );
          } else if (
            error.name == "NotReadableError" ||
            error.name == "TrackStartError"
          ) {
            //webcam or mic are already in use
            this.errService.showErrorPopup(
              error.message,
              "Audio or Video not available or already in use."
            );
          } else if (
            error.name == "OverconstrainedError" ||
            error.name == "ConstraintNotSatisfiedError"
          ) {
            //constraints can not be satisfied by avb. devices
            this.errService.showErrorPopup(
              error.message,
              "Audio or Video constraints cannot be satisfied."
            );
          } else if (
            error.name == "NotAllowedError" ||
            error.name == "PermissionDeniedError"
          ) {
            //permission denied in browser
            this.errService.showErrorPopup(
              error.message,
              "You've blocked the permission to access Mic/ Camera."
            );
          } else if (error.name == "TypeError" || error.name == "TypeError") {
            //empty constraints object
            this.errService.showErrorPopup(error.message, "Type error.");
          } else {
            this.errService.showErrorPopup(
              error.message,
              "Unknown error. Please retry."
            );
            //other errors
          }

          this.logger.info(
            "Facade",
            "Got Media Error",
            { errorMsg: error.message, errorObj: error, errorName: error.name },
            ""
          );
        });
    });
  }

  getStreamByID(audioId, videoId) {
    const audioSource = audioId;
    const videoSource = videoId;

    const constraints = {
      audio: {
        ...audio_constraint,
        deviceId: audioSource ? { exact: audioSource } : undefined,
      },
    };

    return navigator.mediaDevices.getUserMedia(constraints);
  }

  getAudioTrack() {
    return new Promise(function (res, rej) {
      let audio_constraint = {
        sampleRate: 11025,
        sampleSize: 16,
        channelCount: 1,
        volume: 1.0,
        echoCancellation: true,
        autoGainControl: true,
        noiseSuppression: true,
      };

      var constraints = {
        audio: audio_constraint,
      };

      navigator.mediaDevices
        .getUserMedia(constraints)
        .then(async (stream: MediaStream) => {
          res(stream);
        })
        .catch((error) => {
          this.logger.error(
            "Fascade",
            "Error in getUserMedia( ) inside localmedia.service.ts",
            {
              currentUser: this.appContext.currentUser,
              meetingDetails: this.appContext.currentMeeting,
              error: error,
            }
          );

          if (
            error.name == "NotFoundError" ||
            error.name == "DevicesNotFoundError"
          ) {
            //required track is missing
            this.errService.showErrorPopup(
              error.message,
              "Audio or Video not available"
            );
          } else if (
            error.name == "NotReadableError" ||
            error.name == "TrackStartError"
          ) {
            //webcam or mic are already in use
            this.errService.showErrorPopup(
              error.message,
              "Audio or Video not available or already in use."
            );
          } else if (
            error.name == "OverconstrainedError" ||
            error.name == "ConstraintNotSatisfiedError"
          ) {
            //constraints can not be satisfied by avb. devices
            this.errService.showErrorPopup(
              error.message,
              "Audio or Video constraints cannot be satisfied."
            );
          } else if (
            error.name == "NotAllowedError" ||
            error.name == "PermissionDeniedError"
          ) {
            //permission denied in browser
            this.errService.showErrorPopup(
              error.message,
              "You've blocked the permission to access Mic/ Camera."
            );
          } else if (error.name == "TypeError" || error.name == "TypeError") {
            //empty constraints object
            this.errService.showErrorPopup(error.message, "Type error.");
          } else {
            this.errService.showErrorPopup(
              error.message,
              "Unknown error. Please retry."
            );
            //other errors
          }
        });
    });
  }

  getVideoTrack() {
    return new Promise(function (res, rej) {
      var constraints = {
        video: { width: { exact: 320 }, height: { exact: 240 }, frameRate: 30 },
      };

      navigator.mediaDevices
        .getUserMedia(constraints)
        .then(async (stream: MediaStream) => {
          res(stream.getVideoTracks()[0]);
        })
        .catch((error) => {
          this.logger.error(
            "Fascade",
            "Error in getUserMedia( ) inside localmedia.service.ts",
            {
              currentUser: this.appContext.currentUser,
              meetingDetails: this.appContext.currentMeeting,
              error: error,
            }
          );

          if (
            error.name == "NotFoundError" ||
            error.name == "DevicesNotFoundError"
          ) {
            //required track is missing
            this.errService.showErrorPopup(
              error.message,
              "Audio or Video not available"
            );
          } else if (
            error.name == "NotReadableError" ||
            error.name == "TrackStartError"
          ) {
            //webcam or mic are already in use
            this.errService.showErrorPopup(
              error.message,
              "Audio or Video not available or already in use."
            );
          } else if (
            error.name == "OverconstrainedError" ||
            error.name == "ConstraintNotSatisfiedError"
          ) {
            //constraints can not be satisfied by avb. devices
            this.errService.showErrorPopup(
              error.message,
              "Audio or Video constraints cannot be satisfied."
            );
          } else if (
            error.name == "NotAllowedError" ||
            error.name == "PermissionDeniedError"
          ) {
            //permission denied in browser
            this.errService.showErrorPopup(
              error.message,
              "You've blocked the permission to access Mic/ Camera."
            );
          } else if (error.name == "TypeError" || error.name == "TypeError") {
            //empty constraints object
            this.errService.showErrorPopup(error.message, "Type error.");
          } else {
            this.errService.showErrorPopup(
              error.message,
              "Unknown error. Please retry."
            );
            //other errors
          }
        });
    });
  }

  async getEnumeratedDevices() {
    var communicationDevice = null;
    var defaultDevice = null;
    var allDevices = {};

    return new Promise((resolve, reject) => {
      navigator.mediaDevices
        .enumerateDevices()
        .then(async (devices) => {
          for (let i = 0; i < devices.length; i++) {
            if (!allDevices[devices[i].kind]) allDevices[devices[i].kind] = [];

            allDevices[devices[i].kind].push(devices[i]);

            if (
              devices[i].kind == "audioinput" &&
              devices[i].deviceId == "communications"
            ) {
              communicationDevice = devices[i];
            }

            if (
              devices[i].kind == "audioinput" &&
              devices[i].deviceId == "default"
            ) {
              defaultDevice = devices[i];
            }
          }

          if (communicationDevice) {
            resolve(communicationDevice.deviceId);
          } else {
            if (defaultDevice) {
              resolve("default");
            } else {
              console.log("allDevices", allDevices);
              resolve(allDevices["audioinput"][0].deviceId);
            }
          }
        })
        .catch((e) => {
          console.error("== got error enumerateDevices devices", e);
          this.logger.error(
            "Facade",
            "Angular exception handler inside getEnumeratedDevices() in meeting.ts fascade",
            e
          );
          reject(e);
        });
    });
  }
}
