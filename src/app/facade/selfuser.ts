import { Participant } from "./participant";
import { ApiService } from '../service/api.service';
import { ContextService } from "../service/context.service";
import { LoggerService } from '../service/logger/logger.service';
import { Injector } from '@angular/core';
import { PeerConnection } from "./peerconnection";
import { Observable, BehaviorSubject, Subject, of } from 'rxjs';
import { Peermanager } from './peermanager';


export class SelfUser extends Participant {
  localStream: any;
  localVideo: any;
  drawingStream: null; //self user only
  shareScreenStream: null;
  screenSharePeers: any[]; // List of connections to other peers. mapped to userUUID of other.
  drawingBoardPeers: any[];
  awaitConfirmation: boolean;
  isHost;
  videoActive: boolean;
  audioMute = false;
  videoMute = false;
  gotStream = new Subject();
  rtcService: any;

  constructor(selfUser, inject: Injector, peermanager: Peermanager) {
    super(selfUser, inject, peermanager);
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtcService = inject.get(ContextService);
    //  this.peermanager = inject.get(PeermanagerService);
    this.logger = inject.get(LoggerService);
  }

  init() {

  }



  setStream(stream) {
    console.log("setstream called");
    this.localStream = stream;
  }

  joinMeeting(type) {
    if (type == 'withvideo') {
      this.videoActive = true;
    } else if (type == 'withoutvideo') {
      this.videoActive = false;
    }
  }

  async connect(meetingId, meetingData, stream) {
    await this.peermanager.connect(meetingData.to, meetingId, stream);
  }


  reset() {
    this.peermanager.reset(this.participant['userUUID']);
  }

  getStreamObs() {
    return this.gotStream;
  }

  getStream(type) {
    console.log("getstream called", this.localStream)
    if (this.localStream != undefined) {
      console.log("Stream set already .. returning stream ", this.localStream);
      //this.gotStream.next(this.localStream);
      return of(this.localStream);
    }

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      let audio_constraint = {
        sampleRate: 11025,
        sampleSize: 16,
        channelCount: 1,
        volume: 1.0,
        echoCancellation: true,
        autoGainControl: true,
        noiseSuppression: true,
      };

      let constraints: any = {
        audio: audio_constraint,
        video: type === 'withoutvideo' ? false : { width: 480, height: 360, frameRate: { max: 24 } }
      };

      navigator.mediaDevices
        .getUserMedia(constraints)
        .then((stream) => {
          this.localStream = stream;
          console.log("Got Local Media Stream ..");
          this.gotStream.next(stream);
        });
    }
    return this.gotStream;
  }
}
