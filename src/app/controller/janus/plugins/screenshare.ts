import Janus from "../../../../assets/js/janus.es";
import { ContextService } from "../../../service/context.service";
import { LoggerService } from "../../../service/logger/logger.service";
import { Subject } from "rxjs";

export class JScreenShare {
  screenHandle = null;
  appContext: ContextService;
  logger: LoggerService;
  jHandle = null;
  myid = null;
  mypvtid = null;
  feedStreams = {};
  feeds = [];
  localTracks = {};
  configuredOk = new Subject();
  onScreenshareEnd = new Subject();
  onScreenshare = new Subject();
  opaqueId = "screenshare-" + Janus.randomString(12);
  roomId = null;
  remoteFeeds = {};
  meeting: any = {};
  ssPublisher = false;
  details = null;

  constructor(appContext, logger, jHandle, details) {
    this.appContext = appContext;
    this.logger = logger;
    this.meeting = this.appContext.currentMeeting;

    this.jHandle = jHandle;
    this.details = details;
  }

  // uses videoroom plugin
  async attachScreensharePlugin() {
    console.log("[janus][screenshare] Setting up screenshare");

    return new Promise((resolve, reject) => {
      this.jHandle.attach({
        plugin: "janus.plugin.videoroom",
        opaqueId: this.opaqueId,
        success: (screenHandle) => {
          this.screenHandle = screenHandle;
          console.log(
            "[janus][screenshare] Screenshare plugin attached! -- This is a publisher/manager"
          );
          resolve(true);
        },
        error: function (error) {
          console.log("[janus][screenshare] error: ", error);
        },
        consentDialog: function (on) {
          console.log(
            "[janus][screenshare] Consent dialog should be " +
              (on ? "on" : "off") +
              " now"
          );
        },
        iceState: function (state) {
          console.log("[janus][screenshare] ICE state changed to " + state);
        },
        mediaState: function (medium, on, mid) {
          console.log(
            "[janus][screenshare] Janus " +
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
            "[janus][screenshare] Janus says our WebRTC PeerConnection is: " +
              (on ? "up" : "down") +
              " now"
          );

          if (!on) return;

          // TODO send once.
          // this.screenHandle.send({
          //   message: { request: "configure", bitrate: 0 },
          // });
        },
        slowLink: function (uplink, lost, mid) {
          Janus.warn(
            "Janus reports problems " +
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
          console.log("[janus][screenshare] Local track", track);
          let trackId = track.id.replace(/[{}]/g, "");

          if (!on) {
            // Track removed, get rid of the stream and the rendering
            let stream = this.localTracks[trackId];
            if (stream) {
              try {
                let tracks = stream.getTracks();
                for (let i in tracks) {
                  let mst = tracks[i];
                  if (mst) mst.stop();
                }
              } catch (e) {}
            }

            delete this.localTracks[trackId];
            this.onScreenshareEnd.next("stopped");
            return;
          }

          // If we're here, a new track was added
          let stream = this.localTracks[trackId];
          if (stream) {
            // We've been here already
            return;
          }

          if (track.kind == "video") {
            this.localTracks[trackId] = stream;
          }
        },
        oncleanup: function () {
          console.log(
            "[janus][screenshare] ::: Got a cleanup notification: we are unpublished now :::"
          );
        },
      });
    });
  }

  publishOwnFeed() {
    console.log("[janus][screenshare] Publishing own feed");
    // Publish our stream
    // We want sendonly audio and video (uncomment the data track
    // too if you want to publish via datachannels as well)
    let tracks = [];

    tracks.push({
      type: "screen",
      capture: true,
      recv: false,
    });

    this.screenHandle.createOffer({
      tracks: tracks,
      success: (jsep) => {
        let publish = { request: "configure", audio: true, video: true };
        this.screenHandle.send({ message: publish, jsep: jsep });
        console.log("[janus][screenshare]  [ [debug] send offer SDP", {
          message: publish,
          jsep: jsep,
        });
      },
      error: (error) => {
        console.log("[janus][screenshare] webrtc error", error);
        this.logger.error("Facade", `publishOwnFeed error`, {
          message: error.message,
        });
      },
    });
  }

  // when a new user wants publishes their media.
  async newRemoteFeed(id, display) {
    // A new feed has been published, create a new plugin handle and attach to it as a subscriber
    console.log("[janus][screenshare] Adding remote feed", id, display);

    let remoteFeed = null;

    this.jHandle.attach({
      plugin: "janus.plugin.videoroom",
      opaqueId: this.opaqueId,
      success: (handle) => {
        if (!this.remoteFeeds[display]) {
          this.remoteFeeds[display] = handle;
        }

        remoteFeed = this.remoteFeeds[display];
        console.log("[janus][screenshare] Subscriber plugin added");

        remoteFeed.remoteTracks = {};
        remoteFeed.remoteVideos = 0;

        // We wait for the plugin to send us an offer
        let listen = {
          request: "join",
          room: this.roomId,
          ptype: "subscriber",
          feed: id,
        };

        remoteFeed.send({ message: listen });
      },
      error: function (error) {
        console.log("[janus][screenshare] remote error");
        // bootbox.alert("Error attaching plugin... " + error);
      },
      iceState: function (state) {
        console.log(
          "[janus][screenshare] ICE state (feed #" +
            remoteFeed.rfindex +
            ") changed to " +
            state
        );
      },
      webrtcState: function (on) {
        console.log(
          "[janus][screenshare] Janus says this WebRTC PeerConnection (feed #" +
            remoteFeed.rfindex +
            ") is " +
            (on ? "up" : "down") +
            " now"
        );
      },
      slowLink: function (uplink, lost, mid) {
        console.log(
          "[janus][screenshare] Janus reports problems " +
            (uplink ? "sending" : "receiving") +
            " packets on mid " +
            mid +
            " (" +
            lost +
            " lost packets)"
        );
      },
      onmessage: (msg, jsep) => {
        console.log(
          "[janus][screenshare] ::: Got a message (subscriber) :::",
          msg
        );
        let event = msg["videoroom"];

        if (msg["error"]) {
          console.log("[janus][screenshare] Error", msg["error"]);
        } else if (event) {
          if (event === "attached") {
            console.log(
              "[janus][screenshare] Successfully attached to feed in room ",
              msg["room"]
            );
          } else {
            // What has just happened?
          }
        }

        if (jsep) {
          console.log("[janus][screenshare] Handling SDP as well...", jsep);
          // Answer and attach
          remoteFeed.createAnswer({
            jsep: jsep,
            // We only specify data channels here, as this way in
            // case they were offered we'll enable them. Since we
            // don't mention audio or video tracks, we autoaccept them
            // as recvonly (since we won't capture anything ourselves)
            tracks: [{ type: "data" }],
            success: (jsep) => {
              console.log("[janus][screenshare] Got SDP!", jsep);
              let body = { request: "start", room: this.roomId };
              remoteFeed.send({ message: body, jsep: jsep });
            },
            error: function (error) {
              console.log("[janus][screenshare] WebRTC error:", error);
            },
          });
        }
      },
      onremotetrack: (track, mid, on, metadata) => {
        console.log(
          "[janus][screenshare] Remote track received",
          track,
          mid,
          on,
          metadata,
          display
        );

        if (!on) {
          // Track removed, get rid of the stream and the rendering
          delete remoteFeed.remoteTracks[mid];
          return;
        }

        if (!track.muted) {
          let stream = new MediaStream([track]);
          console.log("[janus][screenshare] Triggering screenshare", stream, track, this.onScreenshare)
          this.onScreenshare.next({ userUUID: display, stream });
        }
      },
      oncleanup: function () {
        console.log(
          "[janus][screenshare] ::: Got a cleanup notification (remote feed " +
            id +
            ") :::"
        );

        remoteFeed.send({ message: "leave" });
        remoteFeed.simulcastStarted = false;
      },
    });
  }

  // local handle on message
  async handleOnMessage(msg, jsep) {
    console.log("[janus][screenshare] ::: Got a message (publisher) :::", msg);

    let event = msg["videoroom"];

    if (event) {
      if (event === "joined") {
        // Publisher/manager created, negotiate WebRTC and attach to existing feeds, if any
        this.myid = msg["id"];
        this.mypvtid = msg["private_id"];
        console.log(
          "[janus][screenshare] Successfully joined room",
          msg["room"],
          "with ID",
          this.myid
        );

        if (this.ssPublisher) {
          this.publishOwnFeed();
        } else {
          // Any new feed to attach to? only in VR
          if (msg["publishers"]) {
            let list = msg["publishers"];
            console.log(
              "[janus][screenshare] Got a list of available publishers/feeds:",
              list
            );
            for (let f in list) {
              if (list[f]["dummy"]) continue;
              let id = list[f]["id"];
              let display = list[f]["display"];
              this.newRemoteFeed(id, display);
            }
          }
        }
      } else if (event === "event") {

        if(msg["error"]) {
          console.error("[janus][screenshare] ", msg["error"]);
          return;
        }

        if (!msg["streams"] && msg["configured"] == "ok") {
          this.configuredOk.next("ok");
        }

        // Any info on our streams or a new feed to attach to?
        if (!this.ssPublisher && msg["publishers"]) {
          // when there's a new user.
          let list = msg["publishers"];
          console.log("[janus][screenshare] got publishers: ", list);

          for (let f in list) {
            if (list[f]["dummy"]) continue;
            let id = list[f]["id"];
            let display = list[f]["display"];
            this.newRemoteFeed(id, display);
          }
        } else if (msg["unpublished"]) {
        }
      }
    }

    // answer sdp from server.
    if (jsep) {
      console.log("[janus][screenshare]  Handling SDP as well...", jsep);
      this.screenHandle.handleRemoteJsep({ jsep: jsep });
    }
  }

  async createScreenshareRoom() {
    return new Promise((resolve, reject) => {
      // Create a new room
      let create = {
        request: "create",
        description: "Screenshare room",
        bitrate: 128000,
        bitrate_cap: true,
        publishers: 1,
      };

      this.screenHandle.send({
        message: create,
        success: (result) => {
          if (result["error"]) {
            console.log("[janus][screenshare] Error", result);
            return;
          }

          let event = result["videoroom"];
          console.log("[janus][screenshare] Event: " + event);
          this.ssPublisher = true;
          if (event) {
            this.roomId = result["room"];
            resolve(result["room"]);
            // Our own screen sharing session has been created, join it
            console.log(
              "[janus][screenshare] Screen sharing session created: " +
                this.roomId
            );
            this.join(this.roomId);
          }
        },
        error: (err) => {
          reject(err);
        },
      });
    });
  }

  join(roomId) {
    const { userName, userUUID } = this.appContext.currentUser;
    
    let message = {
      request: "join",
      room: roomId,
      ptype: "publisher",
      display: `${userName} (${userUUID})`,
    };

    this.roomId = roomId;

    this.screenHandle.send({
      message,
      success: (result) => {
        // console.log("[janus][screenshare] Joined", roomId);
      },
      error: (error) => {
        console.error(" Error sending create/join request", error);
      },
    });
  }

  hangup() {
    this.screenHandle.hangup();
    this.screenHandle.send({
      message: "leave",
    });

    // this.screenHandle = null;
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
