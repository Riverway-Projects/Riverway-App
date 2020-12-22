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
    this.participant['isSelf'] = true;
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.logger = inject.get(LoggerService);
  }

  onTrack() {
    return of(this.appContext.localStream)
  }

  setasHost() {
    this.participant['isHost'] = true;
  }

  toggleAV(type) {
    if (type == 'video') {
      this.participant.videoActive = !this.participant.videoActive
      this.appContext.localStream.getVideoTracks()[0].enabled = this.participant.videoActive
      this.rtc.userStateChange({ type: 'AVToggle', sub_type: 'video', data: { state: this.participant.videoActive } }, function () { })
      //update Api Server - pending;
        this.userStateChangeObs.next(this.participant);  // reemit to other components.
    } else {
      this.participant.micActive = !this.participant.micActive
      this.appContext.localStream.getAudioTracks()[0].enabled = this.participant.micActive
      this.rtc.userStateChange({ type: 'AVToggle', sub_type: 'audio', data: { state: this.participant.micActive } }, function () { })
      //update Api Server - pending;
      this.userStateChangeObs.next(this.participant);
    }
  }

  userStateChangeObsListener() {
    return super.userStateChangeObsListener();
  }

  sendApproveRequest() {

  }

  approvalStatusListener() {
    this.rtc.approvalStatusListener().subscribe((data) => {
      console.log("approval status received ... ", data);
    });
  }
}
