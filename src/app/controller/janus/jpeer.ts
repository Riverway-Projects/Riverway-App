import Janus from "../../../assets/js/janus.es";
import adapter from "webrtc-adapter";
import { ContextService } from "../../service/context.service";
import { LoggerService } from "../../service/logger/logger.service";
import { Subject } from "rxjs";
import { environment } from "../../../environments/environment";
import { JScreenShare } from "./plugins/screenshare";
import { JAudioBridge } from "./plugins/audiobridge";
import { JVideoRoom } from "./plugins/videoroom";

export class JPeer { 
  screenRoom: JScreenShare;
  audioRoom: JAudioBridge;
  videoRoom: JVideoRoom;

  onVideoPublished = new Subject();
  appContext: ContextService;
  onScreenshareStream = new Subject();
  screenshareSubs = null;
  logger: LoggerService;
  jHandle = null;
  meeting: any = {};

  constructor(appContext, logger) {
    this.appContext = appContext;
    this.logger = logger;
    this.meeting = this.appContext.currentMeeting;
  }

  async setup(videoKind) {
    await this.initJanus();
    await this.setupJanus();

    // enable audio/video
    await this.setupAudioBridge();
    await this.setupVideoRoom(videoKind);
  }

  initJanus() {
    return new Promise((resolve, reject) => {
      console.log("[janus][jpeer] Init Janus");
      Janus.init({
        debug: false,
        dependencies: Janus.useDefaultDependencies({ adapter: adapter }), // or: Janus.useOldDependencies() to get the behaviour of previous Janus versions
        callback: () => resolve(true),
      });
    });
  }

  setupJanus() {
    return new Promise((resolve, reject) => {
      this.jHandle = new Janus({
        server: environment.serverUrl,
        iceServers: [
          {
            urls: environment.iceServers,
            username: environment.iceUser,
            credential: environment.icePassword,
          },
        ],
        success: () => {
          // Done! attach to plugin XYZ
          console.log("[janus][jpeer] Setup Janus", this.jHandle);
          resolve(true);
        },
        error: function (cause) {
          // Error, can't go on...
          reject(cause);
        },
        destroyed: function () {
          // I should get rid of this
        },
      });
    });
  }

  create() {
    let register = {
      request: "create",
      room: 1234,
      ptype: "publisher",
      display: this.appContext.currentUser.userName,
    };
  }

  async setupScreenshare(details?) {
    return new Promise(async (resolve, reject) => {
      try {
        this.screenRoom = new JScreenShare(
          this.appContext,
          this.logger,
          this.jHandle,
          details
        );

        await this.screenRoom.attachScreensharePlugin();
        this.screenshareSubs = this.screenRoom.onScreenshare.subscribe(
          (data) => {
            this.onScreenshareStream.next(data);
          }
        );

        resolve("done");
      } catch (e) {
        reject(e);
      }
    });
  }

  async setupAudioBridge(details?) {
    return new Promise(async (resolve, reject) => {
      try {
        this.audioRoom = new JAudioBridge(
          this.appContext,
          this.logger,
          this.jHandle,
          details
        );

        await this.audioRoom.attachAudioBridgePlugin();
        resolve("done");
      } catch (e) {
        reject(e);
      }
    });
  }

  async setupVideoRoom(videoKind) {
    return new Promise(async (resolve, reject) => {
      try {
        this.videoRoom = new JVideoRoom(
          this.appContext,
          this.logger,
          this.jHandle
        );

        if (videoKind == "withVideo") {
          await this.videoRoom.attachVideoRoomPlugin(this.onVideoPublished);
        }

        resolve("done");
      } catch (e) {
        reject(e);
      }
    });
  }

  joinRoom(type = "av", roomId) {
    console.log("[janus][jpeer] Joining meeting", type, roomId);

    if (type == "av") {
      if (this.audioRoom) this.audioRoom.join(roomId);
      if (this.videoRoom) this.videoRoom.join(roomId);
    } else if (type == "vr") {
      if (this.videoRoom) this.videoRoom.join(roomId);
    } else if (type == "ab") {
      if (this.audioRoom) this.audioRoom.join(roomId);
    } else if (type == "screen") {
      if (this.screenRoom) this.screenRoom.join(roomId);
    } else {
      console.log("Invalid type.");
    }
  }

  onJanusReceiveScreen() {
    return this.screenRoom.onJanusReceiveScreen;
  }

  screenshareEnded() {
    return this.screenRoom.onScreenshareEnd;
  }

  async stopPubliserScreenshare() {
    if (this.screenRoom) {
      this.screenRoom.screenHandle.hangup();
      if (this.screenshareSubs) this.screenshareSubs.unsubscribe();

      if (this.screenRoom.onJanusReceiveScreen) {
        this.screenRoom.onJanusReceiveScreen.unsubscribe();
      }

      if (this.screenRoom.onScreenshareEnd) {
        this.screenRoom.onScreenshareEnd.unsubscribe();
      }

      if (this.screenRoom.onScreenshare) {
        this.screenRoom.onScreenshare.unsubscribe();
      }

      this.screenRoom.screenHandle = null;
      this.screenRoom = null;
    }
  }

  async stopSubscriberScreenshare() {
    if (this.screenRoom?.receiverHandler) {
      this.screenRoom.receiverHandler.hangup();
      this.screenRoom.receiverHandler = null;
      this.screenRoom = null;

      if (this.screenshareSubs) this.screenshareSubs.unsubscribe();
    }
  }

  onRemoteVideo() {
    return this.videoRoom?.onRemoteVideo || null;
  }

  onLocalVideo() {
    return this.videoRoom?.onLocalVideo || null;
  }

  onRemoteAudio() {
    return this.audioRoom?.onRemoteAudio || null;
  }

  onLocalAudio() {
    return this.audioRoom?.onLocalAudio || null;
  }

  onICEState() {
    return this.audioRoom?.onICEState || null;
  }

  onLeave() {
    return this.audioRoom?.onLeave || null;
  }

  onScreenshare() {
    return this.onScreenshareStream;
  }

  onJanusJoined() {
    if (this.onVideoPublished) {
      return this.onVideoPublished;
    } else {
      console.error("[debug] error sub to video publish.");
      return null;
    }
  }

  isVideoMuted() {
    return this.videoRoom?.videoHandle?.isVideoMuted() ?? true;
  }

  isAudioMuted() {
    return this.audioRoom?.audioHandle?.isAudioMuted() ?? true;
  }

  createScreenshareRoom() {
    return this.screenRoom.createScreenshareRoom();
  }

  async attachVideoRoomAsPublisher() {
    return this.videoRoom.attachVideoRoomPlugin(this.onVideoPublished);
  }

  async attachVideoRoomAsSubscriber(userUUID, roomId, privateId, jUserId) {
    return this.videoRoom.createSubscriber(
      userUUID,
      roomId,
      privateId,
      jUserId
    );
  }

  detachVideoRoomAsPublisher() {
    if (this.videoRoom?.videoHandle) {
      this.videoRoom.videoHandle.detach();
      this.videoRoom.videoHandle = null;
    }
  }

  detachVideoRoomAsSubscriber(userUUID) {
    if (this.videoRoom?.subscribers[userUUID]) {
      this.videoRoom.subscribers[userUUID].detach();
      this.videoRoom.subscribers[userUUID] = null;
    }
  }

  // Helper to escape XML tags
  escapeXmlTags(value) {
    if (value) {
      let escapedValue = value.replace(new RegExp("<", "g"), "&lt");
      escapedValue = escapedValue.replace(new RegExp(">", "g"), "&gt");
      return escapedValue;
    }
  }

  hangupFull() {
    if (this.jHandle) {
      this.jHandle.destroy();
      this.jHandle = null;
    }

    if (this.videoRoom?.videoHandle) {
      this.videoRoom.videoHandle.session.destroy();
      this.videoRoom.videoHandle = null;
    }

    if (this.audioRoom?.audioHandle) {
      this.audioRoom.audioHandle.session.destroy();
      this.audioRoom.audioHandle = null;
    }

    if (this.screenRoom?.screenHandle) {
      this.screenRoom.screenHandle.session.destroy();
      this.screenRoom.screenHandle = null;
    }
  }

  hangupAudio() {
    if (this.audioRoom?.audioHandle) {
      this.audioRoom.audioHandle.session.destroy();
      this.audioRoom.audioHandle = null;
    }

    this.audioRoom = null;
  }
}
