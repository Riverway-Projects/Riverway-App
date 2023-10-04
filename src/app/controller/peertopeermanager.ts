import { Injectable } from "@angular/core";
import { Injector } from "@angular/core";
import { ContextService } from "../service/context.service";
import { LoggerService } from "../service/logger/logger.service";
import { JPeer } from "../controller/jpeer";

@Injectable({
  providedIn: "root",
})
export class PeertoPeerManager {
  peers = [];
  appContext: ContextService;
  cWindow: any = window;
  logger: LoggerService;
  jPeer: JPeer;

  constructor(private inject: Injector) {
    this.appContext = inject.get(ContextService);
    this.logger = inject.get(LoggerService);
    this.cWindow.peers = this.peers;
  }

  createPeer(peerData?) {
    return new Promise(async (res, rej) => {
      try {
        if (this.appContext.isServer) {
          // create janus js peer connection
          this.jPeer = new JPeer(this.appContext, this.logger);
          await this.jPeer.setup();
        } else {
        }

        // if (this.peers[addPeerData.joinee]) {
        //   this.peers[addPeerData.joinee].reset();
        //   delete this.peers[addPeerData.joinee];
        // }

        // this.peers[addPeerData.joinee] = new PeerConnection(
        //   addPeerData.joinee,
        //   this.inject
        // );

        // await this.peers[addPeerData.joinee].createConnection(
        //   addPeerData.makeSuperior,
        //   participantRef
        // );

        res("done");
      } catch (e) {
        rej(e);
      }
    });
  }

  async setup(addPeerData?) {
    if (this.peers[addPeerData.joinee]) {
      this.peers[addPeerData.joinee].startConnection();
    }
  }

  onLocalStream() {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.onLocalStream;
    }
  }

  onRemoteTrack(userId) {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.onRemoteStream;
    }

    if (this.peers[userId]) return this.peers[userId].trackObservable;
  }

  onDisConnect(userId) {
    if (this.peers[userId]) return this.peers[userId].disconnectedObservable;
  }

  onScreenShare(userId) {
    if (this.peers[userId]) return this.peers[userId].screenshareObservable;
  }

  retryObservable(userId) {
    if (this.peers[userId]) return this.peers[userId].retryObservable;
  }

  reset(userId) {
    if (this.peers[userId]) this.peers[userId].reset();
  }

  handleICE(userId, data) {
    if (this.peers[userId]) this.peers[userId].handleICE(data);
  }

  handleSDP(userId, data) {
    if (this.peers[userId]) this.peers[userId].handleSDP(data);
  }

  leaveObservable(userId) {
    if (this.peers[userId]) return this.peers[userId].leaveObservable;
  }

  joinMeeting() {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.join();
    }
  }
}
