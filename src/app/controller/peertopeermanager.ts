import { Injectable } from '@angular/core';
import { Injector } from '@angular/core';
import { Observable, BehaviorSubject, Subject } from 'rxjs';
import { Peermanager } from './peermanager';
import { MockPeer } from './mockpeer';
import { PeerConnection } from './peerconnection';
import { ContextService } from '../service/context.service';

@Injectable({
  providedIn: 'root'
})
export class PeertoPeerManager extends Peermanager {
  peers = [];
  appContext: any;
  constructor(private inject: Injector) {
    super();
    this.appContext = inject.get(ContextService);
  }

  connect(addPeerData, meetingUUID?) { 
    console.log("+++ peers manager", this.peers, addPeerData)
    if(!this.peers[addPeerData.joinee]) {
      this.peers[addPeerData.joinee] = new PeerConnection(addPeerData.joinee, this.inject);
      this.peers[addPeerData.joinee].addTracks(this.appContext.localStream); 
      this.peers[addPeerData.joinee].connect(addPeerData.makeSuperior);
    } else {
      this.peers[addPeerData.joinee].createNewConnection()
      this.peers[addPeerData.joinee].addTracks(this.appContext.localStream); 
      this.peers[addPeerData.joinee].connect(addPeerData.makeSuperior);
    }
  }

  reconnect() {

  }

  addAnswer(addPeerData) {
    this.peers[addPeerData.joinee].addAnswer(addPeerData);
  }

  onTrack(userId) {
    return this.peers[userId].trackObservable;
  }

  connectObservable(userId) {
    return this.peers[userId].connectObservable;
  } 

  onDisConnect(userId) {
    return this.peers[userId].disconnectedObservable;
  }

  retryObservable(userId) {
    return this.peers[userId].retryObservable;
  }

  onConnect(userId) {
    return this.peers[userId].connectObservable;
  }

  onRetry(userId) {
    return this.peers[userId].retryObservable;
  }

  reset(userId) {
    this.peers[userId].reset();
  }

  disconnectObservable(userId) {
    return this.peers[userId].disconnectObservable;
  }
}
