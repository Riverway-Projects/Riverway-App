import { Participant } from "./participant";
import { ApiService } from '../service/api.service';
import { ContextService } from "../service/context.service";
import { LoggerService } from '../service/logger/logger.service';
import { Injector } from '@angular/core';
import { PeerConnection } from "./peerconnection";
import { Subject, of } from 'rxjs';
import { Peermanager } from './peermanager';


export class SelfUser extends Participant {
  isHost;
  videoActive: boolean;
  gotStream = new Subject();
  rtcService: any;

  constructor(selfUser, inject: Injector, peermanager: Peermanager) {
    super(selfUser, inject);
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.logger = inject.get(LoggerService);
  }

  onTrack() {
    return of(this.appContext.localStream)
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
