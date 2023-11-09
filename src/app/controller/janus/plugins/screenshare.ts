import Janus from "../../../../assets/js/janus.es";
import adapter from "webrtc-adapter";
import { ContextService } from "../../../service/context.service";
import { LoggerService } from "../../../service/logger/logger.service";
import { Subject } from "rxjs";
import { environment } from "../../../../environments/environment";
import { Injector } from "@angular/core";

export class JScreenShare {
  screenHandle = null;
  appContext: ContextService;
  logger: LoggerService;
  jHandle = null;
  myid = null;
  mypvtid = null;
  feedStreams = {};
  feeds = [];
  localVideos = 0;
  localTracks = {};
  mystream = null;
  onLocalStream = new Subject();
  onRemoteStream = new Subject();
  configuredOk = new Subject();
  onScreenshareEnd = new Subject();
  onNewUser = new Subject();
  opaqueId = "videoroomtest-" + Janus.randomString(12);
  roomId = null;
  remoteFeeds = {};
  meeting: any = {};
  meetingData: any;
  isOnlyScreen: any;
  audioOnlyRmtStr = null;
  webrtcUp = false;
  screenRoom = null;
  ssPublisher = false;
  details = null;

  constructor(appContext, logger, jHandle, details) {
    this.appContext = appContext;
    this.appContext["janus"] = this;
    this.logger = logger;
    this.meeting = this.appContext.currentMeeting;

    const { isOnlyScreen } = this.meeting;
    this.isOnlyScreen = isOnlyScreen;
    this.jHandle = jHandle;
    this.details = details;
  }

  // uses videoroom plugin
  async attachScreensharePlugin() {
    return new Promise((resolve, reject) => {
      this.jHandle.attach({
        plugin: "janus.plugin.videoroom",
        opaqueId: this.opaqueId,
        success: (screenHandle) => {
          // $("#details").remove();
          this.screenHandle = screenHandle;
          Janus.log(
            "[screen] Plugin attached! (" +
              this.screenHandle.getPlugin() +
              ", id=" +
              this.screenHandle.getId() +
              ")"
          );
          Janus.log(" [screen]   -- This is a publisher/manager");
          resolve(true);
        },
        error: function (error) {
          console.log("[ [screen]  debug] error: ", error);
          Janus.error("  -- Error attaching plugin...", error);
        },
        consentDialog: function (on) {
          Janus.log("Consent dialog should be " + (on ? "on" : "off") + " now");
        },
        iceState: function (state) {
          Janus.log("ICE state changed to " + state);
        },
        mediaState: function (medium, on, mid) {
          console.log("[debug] media state: ", on);
          Janus.log(
            "Janus " +
              (on ? "started" : "stopped") +
              " receiving our " +
              medium +
              " (mid=" +
              mid +
              ")"
          );
        },
        webrtcState: (on) => {
          console.log("[debug] webrtc state: ", on);

          Janus.log(
            "Janus says our WebRTC PeerConnection is: " +
              (on ? "up" : "down") +
              " now"
          );
          if (!on) return;

          // $("#bitrate a").click(() => {
          //   let id = $(this).attr("id");
          //   let bitrate = parseInt(id) * 1000;
          //   if (bitrate === 0) {
          //     Janus.log("Not limiting bandwidth via REMB");
          //   } else {
          //     Janus.log("Capping bandwidth to " + bitrate + " via REMB");
          //   }

          // TODO send once.
          this.screenHandle.send({
            message: { request: "configure", bitrate: 0 },
          });
          //   return false;
          // });
        },
        slowLink: function (uplink, lost, mid) {
          console.log("[debug] slow link");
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
          console.log("[screen] [debug] local track", track);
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
            this.onScreenshareEnd.next('stopped');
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
        // eslint-disable-next-line no-unused-vars
        onremotetrack: function (track, mid, on) {
          console.log("[debug] remote track", track);
          // The publisher stream is sendonly, we don't expect anything here
        },
        oncleanup: function () {
          // Janus.log(
          //   " ::: Got a cleanup notification: we are unpublished now :::"
          // );
          // this.mystream = null;
          // delete this.feedStreams[this.myid];
          // this.localTracks = {};
          // this.localVideos = 0;
        },
      });
    });
  }

  publishOwnFeed() {
    console.log("[screen] +++Pub own feed");
    // Publish our stream
    // We want sendonly audio and video (uncomment the data track
    // too if you want to publish via datachannels as well)
    let tracks = [];

    // uncomment below to send audio
    // tracks.push({
    //   type: "audio",
    //   capture: true,
    //   recv: false,
    // });

    tracks.push({
      type: "screen",
      capture: true,
      recv: false,
    });

    console.log("[screen] [debug] create offer", tracks);

    this.screenHandle.createOffer({
      tracks: tracks,
      success: (jsep) => {
        console.log("[screen] [debug] got offer SDP", jsep);
        let publish = { request: "configure", audio: true, video: true };
        this.screenHandle.send({ message: publish, jsep: jsep });
        console.log("[screen] [ [debug] send offer SDP", {
          message: publish,
          jsep: jsep,
        });
      },
      error: (error) => {
        console.log("[debug] webrtc error", error);
        Janus.error("WebRTC error:", error);
        this.logger.error("Facade", `publishOwnFeed error`, {
          message: error.message,
        });
      },
    });
  }

  // when a new user wants publishes their media.
  async newRemoteFeed(id, display) {
    // A new feed has been published, create a new plugin handle and attach to it as a subscriber
    console.log("[screen] [debug] adding remote feed", id, display);

    // TODO: find a better solution to create participant obj before onRemoteStream is called.
    // const participantObj: any =
    //   await this.appContext.currentMeetingFacade.addParticipant(display);
    // participantObj.jID = id;
    // this.onNewUser.next(display);

    let remoteFeed = null;
    const source = id;

    this.jHandle.attach({
      plugin: "janus.plugin.videoroom",
      opaqueId: this.opaqueId,
      success: (handle) => {
        // participantObj.jHandle = handle;
        if (!this.remoteFeeds[display]) {
          this.remoteFeeds[display] = handle;
        }

        remoteFeed = this.remoteFeeds[display];
        console.log("[screen] [debug] sub plugin added");

        remoteFeed.remoteTracks = {};
        remoteFeed.remoteVideos = 0;

        // We wait for the plugin to send us an offer
        let listen = {
          request: "join",
          room: this.roomId,
          ptype: "subscriber",
          feed: id,
        };

        console.log("[screen]+++", listen);
        remoteFeed.send({ message: listen });
      },
      error: function (error) {
        console.log("[screen] [debug] remote error");
        Janus.error("  -- Error attaching plugin...", error);
        // bootbox.alert("Error attaching plugin... " + error);
      },
      iceState: function (state) {
        Janus.log(
          "ICE state (feed #" + remoteFeed.rfindex + ") changed to " + state
        );
      },
      webrtcState: function (on) {
        console.log("[screen] [debug] webrtc state: ", on);

        Janus.log(
          "Janus says this WebRTC PeerConnection (feed #" +
            remoteFeed.rfindex +
            ") is " +
            (on ? "up" : "down") +
            " now"
        );
      },
      slowLink: function (uplink, lost, mid) {
        console.log("[screen] [debug] slow link: ", uplink, lost, mid);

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
      onmessage: (msg, jsep) => {
        Janus.debug(" [screen] ::: Got a message (subscriber) :::", msg);
        let event = msg["videoroom"];
        Janus.debug("Event: " + event);
        console.log("[debug] remote Event: ", msg, jsep);

        if (msg["error"]) {
          // bootbox.alert(msg["error"]);
        } else if (event) {
          if (event === "attached") {
            console.log("[screen] [debug] feeds: ", this.feeds);
            Janus.log(
              "[screen] Successfully attached to feed in room " + msg["room"]
            );
          } else {
            // What has just happened?
          }
        }

        if (jsep) {
          Janus.debug("[screen]Handling SDP as well...", jsep);
          let stereo = jsep.sdp.indexOf("stereo=1") !== -1;
          // Answer and attach
          remoteFeed.createAnswer({
            jsep: jsep,
            // We only specify data channels here, as this way in
            // case they were offered we'll enable them. Since we
            // don't mention audio or video tracks, we autoaccept them
            // as recvonly (since we won't capture anything ourselves)
            tracks: [{ type: "data" }],
            success: (jsep) => {
              Janus.debug("[screen]Got SDP!", jsep);
              let body = { request: "start", room: this.roomId };
              remoteFeed.send({ message: body, jsep: jsep });
            },
            error: function (error) {
              Janus.error("[screen]WebRTC error:", error);
              // bootbox.alert("WebRTC error... " + error.message);
            },
          });
        }
      },
      // eslint-disable-next-line no-unused-vars
      onlocaltrack: function (track, on) {
        // The subscriber stream is recvonly, we don't expect anything here
      },
      onremotetrack: (track, mid, on, metadata) => {
        console.log(
          "[screen] [debug] remote track received: ",
          track,
          mid,
          on,
          metadata,
          display
        );

        if (!on) {
          // Track removed, get rid of the stream and the rendering
          $("#remotevideo" + remoteFeed.rfindex + "-" + mid).remove();
          if (track.kind === "video") {
          }
          delete remoteFeed.remoteTracks[mid];
          return;
        }

        let stream = new MediaStream([track]);
        this.appContext.screenshareStream = {
          stream: stream,
          user: {},
        };
        this.appContext.currentMeetingDialog.showScreenshareStarted = true;

        // this.onRemoteStream.next({ track, userUUID: display });
        return;
      },
      oncleanup: function () {
        Janus.log(
          " ::: Got a cleanup notification (remote feed " + id + ") :::"
        );
        remoteFeed.simulcastStarted = false;
      },
    });
  }

  // local handle on message
  async handleOnMessage(msg, jsep) {
    Janus.log("[screen]  ::: Got a message (publisher) :::", msg);

    let event = msg["videoroom"];
    Janus.log("Event: " + event, msg);
    if (event) {
      if (event === "joined") {
        // Publisher/manager created, negotiate WebRTC and attach to existing feeds, if any
        this.myid = msg["id"];
        this.mypvtid = msg["private_id"];
        Janus.log(
          "Successfully joined room " + msg["room"] + " with ID " + this.myid
        );

        if (this.ssPublisher) {
          this.publishOwnFeed();
        } else {
          // Any new feed to attach to? only in VR
          if (msg["publishers"]) {
            let list = msg["publishers"];
            Janus.log("Got a list of available publishers/feeds:", list);
            for (let f in list) {
              if (list[f]["dummy"]) continue;
              let id = list[f]["id"];
              let display = list[f]["display"];
              Janus.log("[screen] >> [" + id + "] " + display + ":");
              this.newRemoteFeed(id, display);
            }
          }
        }
      } else if (event === "event") {
        if (!msg["streams"] && msg["configured"] == "ok") {
          this.configuredOk.next("ok");
        }

        // Any info on our streams or a new feed to attach to?
        if (!this.ssPublisher && msg["publishers"]) {
          // when there's a new user.
          let list = msg["publishers"];
          console.log("[screen] [debug] got publishers: ", list);

          for (let f in list) {
            if (list[f]["dummy"]) continue;
            let id = list[f]["id"];
            let display = list[f]["display"];
            Janus.log("[screen]  >> [" + id + "] " + display);
            this.newRemoteFeed(id, display);
          }
        } else if (msg["unpublished"]) {
        } else if (msg["error"]) {
          alert("ERror" + msg["error"]);
        }
      }
    }

    // answer sdp from server.
    if (jsep) {
      Janus.log("[screen] Handling SDP as well...", jsep);
      this.screenHandle.handleRemoteJsep({ jsep: jsep });
    }
  }

  async createScreenshareRoom() {
    return new Promise((resolve, reject) => {
      // Create a new room
      let create = {
        request: "create",
        description: "Screenshare room demo",
        bitrate: 500000,
        publishers: 1,
      };

      this.screenHandle.send({
        message: create,
        success: (result) => {
          if (result["error"]) {
            console.log("[screen] Error", result);
            return;
          }

          let event = result["videoroom"];
          Janus.log("[screen] Event: " + event);
          this.ssPublisher = true;
          if (event) {
            this.roomId = result["room"];
            resolve(result["room"]);
            // Our own screen sharing session has been created, join it
            Janus.log(
              "[screen] Screen sharing session created: " + this.roomId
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
    let message = {
      request: "join",
      room: roomId,
      ptype: "publisher",
      display: this.appContext.currentUser.userUUID,
    };

    this.roomId = roomId;
    this.screenHandle.send({
      message,
      success: function (result) {
        console.log("[screen] Joined", result);
      },
      error: function (error) {
        console.error("[screen] Error sending create/join request", error);
      },
    });
  }

  hangup() {
    this.screenHandle.hangup();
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
