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

  createConnection(addPeerData, participantRef, meetingUUID?) {
    console.log("[peerConnection][PeerManager] connect method", this.peers, addPeerData)
    return new Promise(async (res, rej) => {
      try {
        if (!this.peers[addPeerData.joinee]) {
          console.log("Creating new peer connection object", addPeerData, this.peers)
          this.peers[addPeerData.joinee] = new PeerConnection(addPeerData.joinee, this.inject);
          await this.peers[addPeerData.joinee].createConnection(addPeerData.makeSuperior, participantRef);
        } else { 
          console.log("Using existing peer connection object", addPeerData, this.peers)
          await this.peers[addPeerData.joinee].createConnection(addPeerData.makeSuperior, participantRef)
        } 
   
        res('done')
      } catch (e) {
        console.log("++++ e", e);
        rej(e);
      }
    })
  }

  startConnection(addPeerData, meetingUUID?) {
    console.log("++++ startConnection")

    if (this.peers[addPeerData.joinee]) {
      this.peers[addPeerData.joinee].startConnection();
    }
  }

  reconnect() {
  }

  addAnswer(addPeerData) {
    this.peers[addPeerData.joinee].addAnswer(addPeerData);
  }

  onTrack(userId) {
    if (this.peers[userId])
      return this.peers[userId].trackObservable;
  }

  connectObservable(userId) {
    if (this.peers[userId])
      return this.peers[userId].connectObservable;
  }

  onDisConnect(userId) {
    if (this.peers[userId])
      return this.peers[userId].disconnectedObservable;
  }

  onScreenShare(userId) {
    if (this.peers[userId])
      return this.peers[userId].screenshareObservable;
  }

  retryObservable(userId) {
    if (this.peers[userId])
      return this.peers[userId].retryObservable;
  }

  onConnect(userId) {
    if (this.peers[userId])
      return this.peers[userId].connectObservable;
  }

  onRetry(userId) {
    if (this.peers[userId])
      return this.peers[userId].retryObservable;
  }

  reset(userId) {
    if (this.peers[userId])
      this.peers[userId].reset();
  }

  handleICE(userId, data) {
    if (this.peers[userId])
      this.peers[userId].handleICE(data);
  }

  handleSDP(userId, data) {
    if (this.peers[userId])
      this.peers[userId].handleSDP(data);
  }

  handleLeave(userId, data) {
    if (this.peers[userId])
      this.peers[userId].handleLeave(data);
  }

  disconnectObservable(userId) {
    if (this.peers[userId])
      return this.peers[userId].disconnectObservable;
  }
}
