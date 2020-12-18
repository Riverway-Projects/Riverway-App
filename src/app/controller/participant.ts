
import { LocalmediaService } from '../service/localmedia.service';
import { ApiService } from '../service/api.service';
import { ContextService } from "../service/context.service";
import { LoggerService } from '../service/logger/logger.service';
import { Injector } from '@angular/core';
import { Observable, BehaviorSubject, Subject } from 'rxjs';
import { Peermanager } from './peermanager';
import { RtcService } from '../service/rtc.service';
export class Participant {

  participant: any = {};
  apiService: ApiService;
  appContext: ContextService;
  logger: LoggerService;
  peermanager: any;
  rtc: RtcService;
  userUUID: any;
  media: any;
  userStateChangeObs = new Subject();

  constructor(userDetails, inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.logger = inject.get(LoggerService);
    this.rtc = inject.get(RtcService);
    this.media = inject.get(LocalmediaService);

    this.participant = {
      ...userDetails,
      isHost: false,
      micActive: true,
      videoActive: true,
      isSelf: false,
      pinned: false,
      connectionActive: false
    };

    this.peermanager = this.appContext.peermanager;
    console.log("+++ PM ", this.peermanager)
    this.userUUID = this.participant['userUUID'];
  }

  connect(addPeerData, meetingUUID) {
    this.peermanager.connect(addPeerData, meetingUUID);
  }

  onTrack() {
    console.log("Track Received in participant .... manager", this.peermanager);
    return this.peermanager.onTrack(this.userUUID)
  }

  onConnect(meetingData) {
    return this.peermanager.connectObservable(this.userUUID)
  }

  mute() {
    this.participant['mute'] = true;
    // this.audioMuteObs.next(this.participant);
  }
  unmute() {
    this.participant['mute'] = false;
    // this.audioMuteObs.next(this.participant);
  }

  onDisConnect() {
    return this.peermanager.disconnectObservable(this.userUUID)
  }


  onRetry() {
    return this.peermanager.retryObservable(this.userUUID)
  }

  getUUID() {
    return this.userUUID;
  }

  getJSON() {
    return this.participant;
  }

  userStateChangeObsListener() {
    this.rtc.userStateChangeObsListener(this.userUUID).subscribe(async (userStateData) => {
      console.log("userStateChangeObsListener .....", userStateData);
      this.userStateChangeObs.next(userStateData);
    })

    return this.userStateChangeObs;
  }

  toggleAV(type) {
    if (type == 'video') {
      this.participant.videoActive = !this.participant.videoActive
      this.appContext.localStream.getVideoTracks()[0].enabled = this.participant.videoActive
      this.rtc.userStateChange({ type: 'AVToggle', sub_type: 'video', data: { state: this.participant.videoActive } }, function () { })
    } else {
      this.participant.micActive = !this.participant.micActive
      this.appContext.localStream.getAudioTracks()[0].enabled = this.participant.micActive
      this.rtc.userStateChange({ type: 'AVToggle', sub_type: 'audio', data: { state: this.participant.micActive } }, function () { })
    }
  }
}
