import { Injectable } from "@angular/core";
import { Injector } from "@angular/core";
import { ContextService } from "../service/context.service";
import { LoggerService } from "../service/logger/logger.service";
import { JPeer } from "./janus/jpeer";
import { Participant } from "./participant";
import { PeerConnection } from "./peerconnection";
import { LocalmediaService } from "../service/localmedia.service";

@Injectable({
  providedIn: "root",
})
export class PeertoPeerManager {
  peers: PeerConnection[] = [];
  appContext: ContextService;
  cWindow: any = window;
  logger: LoggerService;
  jPeer: JPeer;
  localMedia: LocalmediaService;

  constructor(private inject: Injector) {
    this.appContext = inject.get(ContextService);
    this.logger = inject.get(LoggerService);
    this.localMedia = inject.get(LocalmediaService);
    this.cWindow.peers = this.peers;
  }

  createPeer(addPeerData?, participantRef?) {
    return new Promise(async (res, rej) => {
      try {
        if (this.appContext.isServer) {
          // create janus js peer connection
          this.jPeer = new JPeer(this.appContext, this.logger);
          const { videoKind } = this.appContext.avSelected;
          await this.jPeer.setup(videoKind);
          this.cWindow.jPeer = this.jPeer;

          this.setupServerSubscribers();
        } else {
          if (this.peers[addPeerData.joinee]) {
            this.peers[addPeerData.joinee].reset();
            delete this.peers[addPeerData.joinee];
          }
          this.peers[addPeerData.joinee] = new PeerConnection(
            addPeerData.joinee,
            this.inject
          );
          await this.peers[addPeerData.joinee].createConnection(
            addPeerData.makeSuperior,
            participantRef
          );
        }

        res("done");
      } catch (e) {
        rej(e);
      }
    });
  }

  async startp2pConnection(addPeerData) {
    if (this.peers[addPeerData.joinee]) {
      this.peers[addPeerData.joinee].startConnection();
    }
  }

  async setupLocalMedia() {
    console.log("[debug] setup local");
    this.appContext.localStream = (await this.localMedia.getMedia(
      this.appContext.avSelected.audioKind,
      this.appContext.avSelected.videoKind,
      this.appContext.currentMeeting
    )) as MediaStream;

    if (
      this.appContext.currentMeeting.isOnlyScreen == "false" &&
      this.appContext.avSelected.videoKind == "withVideo"
    ) {
      // attach only the video stream to local UI.
      this.appContext.selfUserRef.vStream = new MediaStream([
        this.appContext.localStream.getVideoTracks()[0],
      ]);
    }
  }

  setupServerSubscribers() {
    let onRemoteVideo = this.jPeer.onRemoteVideo();
    let onLocalVideo = this.jPeer.onLocalVideo();
    let onLocalAudio = this.jPeer.onLocalAudio();
    let onScreenshare = this.jPeer.onScreenshare();
    let onLeave = this.jPeer.onLeave();
    let onICEState = this.jPeer.onICEState();

    if (onRemoteVideo) {
      onRemoteVideo.subscribe((data: any) => {
        const { stream, userUUID, videoHandle } = data;
        console.log("[janus][p2pm] onRemoteVideo", userUUID, stream);
        const participantObj: Participant =
          this.appContext.currentMeetingFacade.getPeerByUserUUID(userUUID);

        console.log("[debug] Got participant video", participantObj);

        if (participantObj) {
          participantObj.videoHandle = videoHandle;
          participantObj.vStream = stream;
          console.log(
            "[janus][p2pm] onRemoteVideo vStream attached",
            participantObj
          );
        } else {
          console.warn(
            "[janus][p2pm] onRemoteVideo Participant not found",
            userUUID
          );
        }
      });
    }

    if (onLocalVideo) {
      onLocalVideo.subscribe((data: any) => {
        const { stream, handle } = data;
        console.log(
          "[janus][p2pm] onLocalVideo",
          stream,
          this.appContext.currentMeetingFacade
        );
        this.appContext.currentMeetingFacade.selfUser.vStream = stream;
        this.appContext.currentMeetingFacade.setSelfAVState();
        this.appContext.currentMeetingFacade.selfUser.videoHandle = handle;
      });
    }

    if (onLocalAudio) {
      onLocalAudio.subscribe((track) => {
        console.log("[janus][p2pm] onLocalAudio", track);
      });
    }

    if (onScreenshare) {
      onScreenshare.subscribe((data: any) => {
        const { stream, userUUID } = data;
        let [userName, userId] = userUUID.split(" ");

        this.appContext.screenshareStream.stream = stream;
        this.appContext.screenshareStream.user = { userName, userUUID: userId };

        this.appContext.currentMeetingDialog.showScreenshareStarted = true;
        console.log("[janus][p2pm] onScreenshare", stream);
      });
    }

    if (onLeave) {
      onLeave.subscribe((aID: any) => {
        const participantObj: Participant =
          this.appContext.currentMeetingFacade.getPeerByAID(aID);

        if (participantObj) {
          if (this.jPeer.videoRoom.remoteFeeds[participantObj.userUUID]) {
            delete this.jPeer.videoRoom.remoteFeeds[participantObj.userUUID];
          }

          this.appContext.currentMeetingFacade.removeUserAndCard(
            participantObj.userUUID
          );
        }
      });
    }

    if (onICEState) {
      onICEState.subscribe((state: any) => {
        // const participantObj: Participant =
        //   this.appContext.currentMeetingFacade.getPeerByAID(aID);

        // if (participantObj) {
        //   if (this.jPeer.videoRoom.remoteFeeds[participantObj.userUUID]) {
        //     delete this.jPeer.videoRoom.remoteFeeds[participantObj.userUUID];
        //   }

        //   this.appContext.currentMeetingFacade.removeUserAndCard(
        //     participantObj.userUUID
        //   );
        // }

        if(state == 'disconnected') {
          this.appContext.currentMeetingFacade.removeUserAndCardAll();
          this.jPeer.hangupAudio();
        }
      });
    }
  }

  // self toggle AV
  async toggleAV(type) {
    return new Promise(async (resolve, reject) => {
      if (type == "video") {
        if (this.appContext.isServer && this.jPeer) {
          if (this.jPeer?.videoRoom?.videoHandle) {
            // detach video plugin, once video is turned off.
            await this.detachVideoRoomAsPublisher();
            this.appContext.selfUserRef.videoState = false;

            this.logger.info(
              "Facade",
              `Toggle Video ${this.appContext.selfUserRef.videoState}`,
              { videoActive: this.appContext.selfUserRef.videoState }
            );
          } else {
            await this.attachVideoRoomAsPublisher();
            this.joinJRoom("vr", this.appContext.currentMeeting.meetingOTUM);
            this.appContext.selfUserRef.videoState = true;
          }
        } else {
          // p2p mode
          let tracks = this.appContext.localStream.getVideoTracks();
          if (tracks.length) {
            tracks[0].enabled = !tracks[0]?.enabled;
            this.appContext.selfUserRef.videoState = tracks[0].enabled;

            if (this && this.peers) {
              Object.keys(this.peers).map(async (userUUID) => {
                let pc = this.peers[userUUID].connection;
                if (pc) {
                  let sender = pc
                    .getSenders()
                    .filter(
                      (sender) => sender.track && sender.track.kind == "video"
                    )[0];
                  if (sender) {
                    sender.track.enabled =
                      this.appContext.selfUserRef.videoState;
                  }
                }
              });
            }
          }
        }

        this.appContext.toggleAVPending = false;
      } else if (type == "audio") {
        if (this.appContext.isServer && this.jPeer) {
          if (this.jPeer?.audioRoom?.audioHandle) {
            const isAudioMuted =
              this.jPeer.audioRoom.audioHandle.isAudioMuted();

            if (isAudioMuted) {
              this.jPeer.audioRoom.audioHandle.unmuteAudio();
            } else {
              this.jPeer.audioRoom.audioHandle.muteAudio();
            }

            this.appContext.selfUserRef.micState = isAudioMuted;
            this.logger.info(
              "Facade",
              `Toggle Audio ${this.appContext.selfUserRef.micState}`,
              { micActive: this.appContext.selfUserRef.micState }
            );
          }
        } else {
          // p2p mode

          let tracks = this.appContext.localStream.getAudioTracks();
          if (tracks.length) {
            tracks[0].enabled = !tracks[0].enabled;
            this.appContext.selfUserRef.micState = tracks[0].enabled;

            this.logger.info(
              "Facade",
              `Toggle Audio ${this.appContext.selfUserRef.micState}`,
              { micActive: this.appContext.selfUserRef.micState }
            );
            this.appContext.toggleAVPending = false;
          }
        }

        this.appContext.toggleAVPending = false;
      } else {
        console.log("Audio handle not found.");
        this.appContext.showSnackBar("error", "Audio handle error.", 2000);
      }

      resolve("done");
    });
  }

  onRemoteVideo(userId) {
    if (this.peers[userId]) return this.peers[userId].trackObservable;
  }

  onLocalVideo(userId) {
    if (this.peers[userId]) return this.peers[userId].trackObservable;
  }

  onLocalAudio(userId) {
    if (this.peers[userId]) return this.peers[userId].trackObservable;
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

  joinJRoom(type = "av", roomId) {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.joinRoom(type, Number(roomId));
    }
  }

  createScreenshareRoom() {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.createScreenshareRoom();
    }
  }

  attachVideoRoomAsPublisher() {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.attachVideoRoomAsPublisher();
    }
  }

  attachVideoRoomAsSubscriber(userUUID, roomId, privateId, jUserId) {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.attachVideoRoomAsSubscriber(
        userUUID,
        roomId,
        privateId,
        jUserId
      );
    }
  }

  detachVideoRoomAsSubscriber(userUUID) {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.detachVideoRoomAsSubscriber(userUUID);
    }
  }

  detachVideoRoomAsPublisher() {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.detachVideoRoomAsPublisher();
    }
  }

  stopPubliserScreenshare() {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.stopPubliserScreenshare();
    }
  }

  stopSubscriberScreenshare() {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.stopSubscriberScreenshare();
    }
  }

  screenshareEnded() {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.screenshareEnded();
    }
  }

  onJanusReceiveScreen() {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.onJanusReceiveScreen();
    }
  }

  async setupScreenshare() {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.setupScreenshare();
    }
  }

  // self
  isAudioMuted() {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.isAudioMuted();
    } else {
      let tracks = this.appContext.localStream?.getAudioTracks() || [];
      if (tracks.length) {
        return !tracks[0].enabled;
      }
    }

    return true;
  }

  // self
  isVideoMuted() {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.isVideoMuted();
    } else {
      let tracks = this.appContext.localStream?.getVideoTracks() || [];
      if (tracks.length) {
        return !tracks[0].enabled;
      }
    }

    return true;
  }

  onJanusJoined() {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.onJanusJoined();
    } else {
      console.error("[debug] error sub to video publish.");
    }
  }

  isConnected(userUUID?) {
    if (this.appContext.isServer && this.jPeer) {
      return this.jPeer.audioRoom?.audioHandle?.webrtcStuff?.pc?.connectionState == "connected";
    } else {
      return this.peers[userUUID]?.connection?.connectionState == "connected";
    }
  }

  hangupServerFull() {
    if (this.appContext.isServer && this.jPeer) {
      this.jPeer.hangupFull();
      this.jPeer = null;
    }
  }
}
