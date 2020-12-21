import { Participant } from "./participant";
import { ApiService } from '../service/api.service';
import { ContextService } from "../service/context.service";
import { LoggerService } from '../service/logger/logger.service';
import { Injector } from '@angular/core';
import { PeerConnection } from "./peerconnection";
import { Subject, of } from 'rxjs';
import { Peermanager } from './peermanager';


export class SelfUser extends Participant {



  constructor(selfUser, inject: Injector, peermanager: Peermanager) {
    super(selfUser, inject);
    //this.participant['isHost'] = true; // to be removed
    this.participant['isSelf'] = true;
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    //  this.rtcService = inject.get(RtcService);
    //  this.peermanager = inject.get(PeermanagerService);
    this.logger = inject.get(LoggerService);
  }

  setasHost() {
    this.participant['isHost'] = true;
  }

  onTrack() {
    return of(this.appContext.localStream)
  }

  getJSON() {
    return this.participant;
  }

  userStateChangeObsListener():Subject<any> {
    return super.userStateChangeObsListener();
  }

  toggleAV(type) {
    if (type == 'video') {
      this.participant.videoActive = !this.participant.videoActive
      this.appContext.localStream.getVideoTracks()[0].enabled = this.participant.videoActive
      this.rtc.userStateChange({ type: 'AVToggle', sub_type: 'video', data: { state: this.participant.videoActive } }, function () { })
      this.userStateChangeObs.next(this.participant);
    } else {
      this.participant.micActive = !this.participant.micActive
      this.appContext.localStream.getAudioTracks()[0].enabled = this.participant.micActive
      this.rtc.userStateChange({ type: 'AVToggle', sub_type: 'audio', data: { state: this.participant.micActive } }, function () { })
      this.userStateChangeObs.next(this.participant);
    }
  }
}
