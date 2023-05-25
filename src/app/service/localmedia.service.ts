import { Injectable } from "@angular/core";
import { Subject } from "rxjs";

import { ErrorService } from "./error.service";
import { LoggerService } from "./logger/logger.service";
import { ContextService } from "./context.service";

let audio_constraint: any = {
  sampleRate: 16000, // 8000, 16000, 22050, 32000, 44100, 48000, 96000, 192000Hz
  echoCancellation: true,
  autoGainControl: true,
  noiseSuppression: true,
  sampleSize: 16, // 8, 16, 24, 32 bits
  channelCount: 1,
  volume: 1.0,
};

@Injectable({
  providedIn: "root",
})
export class LocalmediaService {
  mediaAvailable = new Subject();
  allDevices = {};

  constructor(
    private errService: ErrorService,
    private appContext: ContextService,
    private logger: LoggerService
  ) {}

  getDisplayMedia() {
    let navigator: any = window.navigator;
    if (navigator.getDisplayMedia) {
      return navigator.getDisplayMedia(this.appContext.screenShareConstraints);
    } else if (navigator.mediaDevices.getDisplayMedia) {
      return navigator.mediaDevices.getDisplayMedia(
        this.appContext.screenShareConstraints
      );
    }
  }

  getMedia(audioType, videoType: string, meetingDetails?: any) {
    return new Promise(async (res, rej) => {
      let defaultInputDevice: any = await this.getEnumeratedDevices();
      this.appContext.currentSelectedDevice.mic.deviceId = "default";

      if (navigator.mediaDevices.getSupportedConstraints().deviceId) {
        audio_constraint.deviceId = defaultInputDevice
          ? { exact: defaultInputDevice }
          : undefined;
      }

      var constraints: any = {
        audio: audio_constraint,
      };

      if (meetingDetails?.isOnlyScreen == "false") {
        constraints.video = this.appContext.avConstraints.video;
      }

      navigator.mediaDevices
        .getUserMedia(constraints)
        .then(async (stream: MediaStream) => {
          await this.getEnumeratedDevices();

          let meta = { audio: {}, video: {} };
          let audioTrack = stream.getAudioTracks()[0];
          meta.audio = {
            capabilites:
              typeof audioTrack?.getCapabilities === "function"
                ? audioTrack.getCapabilities()
                : {},
            constraints:
              typeof audioTrack?.getConstraints === "function"
                ? audioTrack.getConstraints()
                : {},
            settings:
              typeof audioTrack?.getSettings === "function"
                ? audioTrack.getSettings()
                : {},
          };

          if (!audioType) {
            stream.getAudioTracks()[0].enabled = false;
          }

          if (videoType == "withoutVideo" && stream.getVideoTracks().length) {
            stream.getVideoTracks()[0].enabled = false;
          }

          if (meetingDetails?.isOnlyScreen == "false") {
            let videoTrack = stream.getVideoTracks()[0];

            meta.video = {
              capabilites:
                typeof videoTrack?.getCapabilities === "function"
                  ? videoTrack.getCapabilities()
                  : {},
              constraints:
                typeof videoTrack?.getConstraints === "function"
                  ? videoTrack.getConstraints()
                  : {},
              settings:
                typeof videoTrack?.getSettings === "function"
                  ? videoTrack.getSettings()
                  : {},
            };
          }

          let selectedAudioOutput = this.getSelectedAudioOutputDevice();
          let selectedVideoInput = this.getSelectedVideoInputDevice();
          let selectedAudioInput = this.getSelectedAudioInputDevice();

          if (selectedVideoInput) {
            this.appContext.currentSelectedDevice.video.deviceId =
              selectedVideoInput.deviceId;
            this.appContext.currentSelectedDevice.video.label =
              selectedVideoInput.label;
          }

          this.appContext.currentSelectedDevice.mic.deviceId =
            selectedAudioInput.deviceId;
          this.appContext.currentSelectedDevice.mic.label =
            selectedAudioInput.label;

          this.logger.info("Facade", "Got Media", {
            meetingType:
              meetingDetails?.isOnlyScreen == "true" ? "Screenshare" : "Video",
            micStatus: audioType,
            videoStatus: videoType,
            constraints,
            meta,
            selectedAudioInput: {
              label: audioTrack.label,
              id: audioTrack.id,
            },
            selectedAudioOutput: {
              label: selectedAudioOutput.label,
              id: selectedAudioOutput.deviceId,
            },
            selectedVideoInput:
              meetingDetails?.isOnlyScreen == "false"
                ? {
                    label: selectedVideoInput.label,
                    id: selectedVideoInput.deviceId,
                  }
                : undefined,
            allDevices: this.allDevices,
          });

          this.mediaAvailable.next(stream);
          this.appContext.localStream = stream;
          res(stream);
        })
        .catch((error) => {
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

          this.logger.error("Facade", "getUserMedia error", {
            errorMsg: error.message,
            errorName: error.name,
            stack: error.stack,
          });
        });
    });
  }

  async getStreamByID(audioId, videoId, type = "true", newRes) {
    // type = false is video, true screenshare meeting.
    let stream = null;
    if (audioId) {
      const audioSource = audioId;

      let constraints: any = {
        audio: {
          ...audio_constraint,
          deviceId: audioSource ? { exact: audioSource } : undefined,
        },
      };

      if (type == "false") {
        constraints.video = this.appContext.avConstraints.video;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (e) {
        this.logger.error(
          "Facade",
          "Error in getStreamByID( ) inside localmedia.service.ts",
          {
            error: e.message,
          }
        );
      }

      return stream;
    } else if (videoId) {
      const videoSource = videoId;
      let tempRes: any = Object.assign(
        {},
        newRes || this.appContext.avConstraints.video
      );
      delete tempRes.bandwidth;

      let constraints: any = {
        video: {
          ...tempRes,
          deviceId: videoSource ? { exact: videoSource } : undefined,
        },
      };

      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (e) {
        if (this.appContext.currentMeetingDialog.isSettingCustomVideoSettings) {
          this.errService.showErrorPopup(e.message, "Setting invalid.");
        }
        this.logger.error(
          "Facade",
          "Error in getStreamByID( ) inside localmedia.service.ts",
          {
            error: e.message,
          }
        );
      }

      return stream;
    }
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
            "Facade",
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
            "Facade",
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

    return new Promise((resolve, reject) => {
      navigator.mediaDevices
        .enumerateDevices()
        .then(async (devices) => {
          for (let i = 0; i < devices.length; i++) {
            if (!this.allDevices[devices[i].kind])
              this.allDevices[devices[i].kind] = [];
            this.allDevices[devices[i].kind].push(devices[i]);

            // choose a communications input device
            if (
              devices[i].kind == "audioinput" &&
              devices[i].deviceId == "communications"
            ) {
              communicationDevice = devices[i];
            }

            // choose a default input device
            if (
              devices[i].kind == "audioinput" &&
              devices[i].deviceId == "default"
            ) {
              defaultDevice = devices[i];
            }
          }

          // if we have communication device use that if not use default.
          if (communicationDevice) {
            resolve(communicationDevice.deviceId);
          } else {
            if (defaultDevice) {
              resolve("default");
            } else {
              resolve(this.allDevices["audioinput"][0].deviceId);
            }
          }

          resolve("");
        })
        .catch((e) => {
          this.logger.error("Facade", "enumerateDevices error", {
            errorMsg: e.message,
            errorName: e.name,
            stack: e.stack,
          });
          reject(e);
        });
    });
  }

  getSelectedAudioOutputDevice() {
    if (this.allDevices["audiooutput"]) {
      for (let i = 0; i < this.allDevices["audiooutput"].length; i++) {
        if (
          this.allDevices["audiooutput"][i].deviceId ==
          this.appContext.currentSelectedDevice.speaker.deviceId
        ) {
          return this.allDevices["audiooutput"][i];
        }
      }
    }

    return {};
  }

  getSelectedVideoInputDevice() {
    if (this.allDevices["videoinput"]) {
      return this.allDevices["videoinput"][0]
        ? this.allDevices["videoinput"][0]
        : {};
    }
  }

  getSelectedAudioInputDevice() {
    if (this.allDevices["audioinput"]) {
      return this.allDevices["audioinput"][0]
        ? this.allDevices["audioinput"][0]
        : {};
    }
  }
}
