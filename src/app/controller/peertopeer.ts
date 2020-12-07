import { Injectable } from '@angular/core';
import {Injector} from '@angular/core';
import {Observable,BehaviorSubject,Subject} from 'rxjs';
import {Peermanager} from './peermanager';
import {MockPeer} from './mockpeer';

@Injectable({
  providedIn: 'root'
})
export class PeertoPeer extends Peermanager {
mypeerconnections = [];
  constructor()  {
    super();
  }

  connect(toUserUUID, meetingUUID, localStream?) {
   super.connect(toUserUUID,meetingUUID,localStream);
  // this.mypeerconnections[toUserUUID] = new PeerConnection(toUserUUID,inject)
   this.mypeerconnections[toUserUUID].connect(toUserUUID,meetingUUID,localStream);
  }


  trackObservable(userId) {
    return this.mypeerconnections[userId].trackObservable;
  }

  newUserObs(userId) {
    return this.trackObservables[userId];
  }

  reset() {

  }
}
