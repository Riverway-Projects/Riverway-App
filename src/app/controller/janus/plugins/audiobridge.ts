import Janus from "../../../../assets/js/janus.es";
import { ContextService } from "../../../service/context.service";
import { LoggerService } from "../../../service/logger/logger.service";
import { Subject } from "rxjs";

export class JAudioBridge {
  audioHandle = null;
  appContext: ContextService;
  logger: LoggerService;
  jHandle = null;
  myid = null;
  onLocalAudio = new Subject();
  onRemoteAudio = new Subject();
  onNewUser = new Subject();
  onLeave = new Subject();
  onICEState = new Subject();
  opaqueId = "audiobridge-" + Janus.randomString(12);
  meeting: any = {};
  details = null;
  audioOnlyRmtStr = null;
  webrtcUp = false;
  roomId = null;

  constructor(appContext, logger, jHandle, details) {
    this.appContext = appContext;
    this.logger = logger;
    this.meeting = this.appContext.currentMeeting;

    this.jHandle = jHandle;
    this.details = details;
    console.log("[janus][audiobridge] constructor");

    // setInterval(() => {
    //   console.log("++", this.audioHandle.getBitrate());
    // }, 1000);
  }

  // uses videoroom plugin
  async attachAudioBridgePlugin() {
    console.log("[janus][audiobridge] Setting up audiobridge");

    return new Promise((resolve, reject) => {
      this.jHandle.attach({
        plugin: "janus.plugin.audiobridge",
        opaqueId: this.opaqueId,
        success: (audioHandle) => {
          this.audioHandle = audioHandle;
          console.log(
            "[janus][audiobridge] Audiobridge plugin attached! This is a publisher / manager"
          );
          resolve(true);
        },
        error: function (error) {
          console.error(
            "[janus][audiobridge] Error attaching plugin...",
            error
          );
        },
        iceState: (state) => {
          console.log("[janus][audiobridge] ICE state changed to " + state);
          if(state == 'disconnected') {
            this.onICEState.next('disconnected');
          }
        },
        mediaState: function (medium, on, mid) {
          console.log(
            "[janus][audiobridge] " +
              (on ? "started" : "stopped") +
              " receiving our " +
              medium +
              " (mid=" +
              mid +
              ")"
          );
        },
        webrtcState: (on) => {
          console.log(
            "[janus][audiobridge] Janus says our WebRTC PeerConnection is: " +
              (on ? "up" : "down") +
              " now"
          );
          if (!on) return;

          // TODO send once.
          // this.audioHandle.send({
          //   message: { request: "configure", bitrate: 0 },
          // });
        },
        slowLink: function (uplink, lost, mid) {
          console.warn(
            "[janus][audiobridge] Janus reports problems " +
              (uplink ? "sending" : "receiving") +
              " packets on mid " +
              mid +
              " (" +
              lost +
              " lost packets)"
          );
        },
        onmessage: this.handleOnMessage.bind(this),
        onlocaltrack: (track, on) => {
          console.log(
            "[janus][audiobridge] Local track " +
              (on ? "added" : "removed") +
              ":",
            track
          );
          const stream = new MediaStream([track]);
          this.onLocalAudio.next(stream);

          if (!this.appContext.avSelected.audioKind) {
            this.appContext.peermanager.jPeer.audioRoom.audioHandle.muteAudio();
          }
        },
        // eslint-disable-next-line no-unused-vars
        onremotetrack: (track, mid, on, metadata) => {
          console.log(
            "[janus][audiobridge] Remote track (mid=" +
              mid +
              ") " +
              (on ? "added" : "removed") +
              (metadata ? " (" + metadata.reason + ") " : "") +
              ":",
            track
          );
          if (this.audioOnlyRmtStr || track.kind !== "audio") return;

          if (!on) {
            // Track removed, get rid of the stream and the rendering
            this.audioOnlyRmtStr = null;
            this.appContext.globalABAudio = null;
            return;
          }
          this.audioOnlyRmtStr = new MediaStream([track]);
          this.appContext.globalABAudio = this.audioOnlyRmtStr;
          this.onRemoteAudio.next(this.audioOnlyRmtStr);
        },
        oncleanup: () => {
          console.log(
            "[janus][audiobridge] ::: Got a cleanup notification: we are unpublished now :::"
          );
          this.webrtcUp = false;
        },
      });
    });
  }

  publishOwnFeed(useAudio) {
    console.log("[janus][audiobridge] Publishing own feed");
    // Publish our stream
    // We want sendonly audio and video (uncomment the data track
    // too if you want to publish via datachannels as well)
    let tracks = [];
    if (useAudio)
      tracks.push({
        type: "audio",
        capture: true,
        recv: true,
      });

    this.audioHandle.createOffer({
      tracks: tracks,
      customizeSdp: function (jsep) {},
      success: (jsep) => {
        let publish;

        publish = { request: "configure", muted: false };
        this.audioHandle.send({ message: publish, jsep: jsep });
        console.log("[janus][audiobridge] Sent SDP", jsep);
      },
      error: (error) => {
        this.logger.error("Facade", `publishOwnFeed error`, {
          message: error.message,
        });
      },
    });
  }

  // local handle on message
  async handleOnMessage(msg, jsep) {
    console.log("[janus][audiobridge] ::: Got a message (publisher) :::", msg);
    let event = msg["audiobridge"];

    if (event) {
      if (event === "joined") {
        // Publisher/manager created, negotiate WebRTC and attach to existing feeds, if any
        this.myid = msg["id"];
        if (this.myid) {
          console.log(
            "[janus][audiobridge] Successfully joined room",
            msg["room"],
            "with ID",
            this.myid
          );

          if (!this.webrtcUp) {
            this.webrtcUp = true;
            // create offer and get media streams
            this.publishOwnFeed(true);
          }
        }

        // Any room participant? only in AB
        if (msg["participants"] && msg["participants"].length > 0) {
          msg["participants"].map((participant) => {
            const participantObj =
              this.appContext.currentMeetingFacade.getPeerByUserUUID(
                participant.display
              );
            if (participantObj) {
              participantObj.aID = participant.id;
            } else {
              console.warn(
                "[janus][audiobridge] Participant object not found",
                participant.id
              );
            }
          });
        }
      } else if (event === "destroyed") {
        // The room has been destroyed
        console.warn("[janus][audiobridge] The room has been destroyed!");
      } else if (event === "event") {
        if (msg["error"]) {
          console.error("[janus][audiobridge] ", msg["error"]);
          return;
        }

        if (msg["participants"] && msg["participants"].length > 0) {
          msg["participants"].map((participant) => {
            const participantObj =
              this.appContext.currentMeetingFacade.getPeerByUserUUID(
                participant.display
              );

            if (participantObj) {
              participantObj.aID = participant.id;
            } else {
              console.warn(
                "[janus][audiobridge] Participant object not found",
                participant.id
              );
            }
          });
        } else if (msg["leaving"]) {
          // One of the publishers has gone away?
          let aID = msg["leaving"];
          console.log("[janus][audiobridge] Publisher left: " + aID);
          this.onLeave.next(aID);
        }
      }
    }

    if (jsep) {
      console.log("[janus][audiobridge] Handling SDP as well...", jsep);
      this.audioHandle.handleRemoteJsep({ jsep: jsep });
    }
  }

  hangup() {
    this.audioHandle.hangup();
  }

  createAudioRoom(meetingName, otum) {
    if (!otum) {
      throw Error("OTUM is required.");
    }

    let register = {
      request: "create",
      room: otum,
      display: this.appContext.currentUser.userName,
      description: meetingName,
      audiolevel_ext: true,
      audiolevel_event: true,
    };
  }

  join(roomId) {
    const { userName, userUUID } = this.appContext.currentUser;
    let message = {
      request: "join",
      room: roomId,
      ptype: "publisher",
      display: userUUID,
    };

    this.roomId = roomId;
    this.audioHandle.send({
      message,
      success: function (result) {
        // console.log("[janus][audiobridge] Joined room as publisher", roomId);
      },
      error: function (error) {
        console.error(
          "[janus][audiobridge] Error sending create/join request",
          error
        );
      },
    });
  }

  // Helper to escape XML tags
  escapeXmlTags(value) {
    if (value) {
      let escapedValue = value.replace(new RegExp("<", "g"), "&lt");
      escapedValue = escapedValue.replace(new RegExp(">", "g"), "&gt");
      return escapedValue;
    }
  }
}
