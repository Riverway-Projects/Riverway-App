import Janus from "../../../../assets/js/janus.es";
import { ContextService } from "../../../service/context.service";
import { LoggerService } from "../../../service/logger/logger.service";
import { Subject } from "rxjs";

export class JVideoRoom {
  videoHandle = null;
  appContext: ContextService;
  logger: LoggerService;
  jHandle = null;
  myid = null;
  mypvtid = null;
  localVideoTracks = {};
  onLocalVideo = new Subject();
  onRemoteVideo = new Subject();
  opaqueId = "videoroom-" + Janus.randomString(12);
  roomId = null;
  remoteFeeds = {};
  meeting: any = {};
  details = null;
  mystream = null;
  subscribers = {};
  subPvtIdUUIDMap = {};

  constructor(appContext, logger, jHandle) {
    this.appContext = appContext;
    this.logger = logger;
    this.meeting = this.appContext.currentMeeting;

    this.jHandle = jHandle;
    console.log("[janus][videoroom] constructor");
  }

  // uses videoroom plugin
  async attachVideoRoomPlugin(onVideoPublished) {
    console.log(
      "[janus][videoroom] Setting up videoroom",
      onVideoPublished.observers?.length
    );
    return new Promise((resolve, reject) => {
      this.jHandle.attach({
        plugin: "janus.plugin.videoroom",
        opaqueId: this.opaqueId,
        success: (videoHandle) => {
          this.videoHandle = videoHandle;
          console.log(
            "[janus][videoroom] Videoroom plugin attached! -- This is a publisher/manager"
          );
          resolve(true);
        },
        error: function (error) {
          console.error(
            "[janus][videoroom]  -- Error attaching plugin...",
            error
          );
        },
        iceState: function (state) {
          console.log("[janus][videoroom] ICE state changed to " + state);
        },
        mediaState: (medium, on, mid) => {
          console.log(
            "[janus][videoroom] Janus " +
              (on ? "started" : "stopped") +
              " receiving our " +
              medium +
              " (mid=" +
              mid +
              ")"
          );

          if (on) {
            // janus started to receive our video.
            console.log(`[debug] onVideoPublished`, onVideoPublished);
            onVideoPublished.next({
              isPublishing: true,
              jUserId: this.myid,
              jUserPvtId: this.mypvtid,
            });
          }
        },
        webrtcState: (on) => {
          console.log(
            "[janus][videoroom] Janus says our WebRTC PeerConnection is: " +
              (on ? "up" : "down") +
              " now"
          );
          if (!on) return;

          // TODO send once.
          // this.videoHandle.send({
          //   message: { request: "configure", bitrate: 0 },
          // });
        },
        slowLink: function (uplink, lost, mid) {
          console.log(
            "[janus][videoroom] Janus reports problems " +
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
            "[janus][videoroom] Local track " +
              (on ? "added" : "removed") +
              ":",
            track
          );

          // We use the track ID as name of the element, but it may contain invalid characters
          let trackId = track.id.replace(/[{}]/g, "");
          if (!on) {
            // Track removed, get rid of the stream and the rendering
            let stream = this.localVideoTracks[trackId];
            if (stream) {
              try {
                let tracks = stream.getTracks();
                for (let i in tracks) {
                  let mst = tracks[i];
                  if (mst !== null && mst !== undefined) mst.stop();
                }
              } catch (e) {}
            }

            delete this.localVideoTracks[trackId];
            return;
          }

          // If we're here, a new track was added
          let stream = this.localVideoTracks[trackId];
          if (stream) {
            // We've been here already
            return;
          }

          if (track.kind === "video") {
            stream = new MediaStream([track]);
            this.localVideoTracks[trackId] = stream;
            // attach to self card
            // Janus.attachMediaStream($("#myvideo" + trackId).get(0), stream);
            // emit local stream to all.

            // if (this.appContext.avSelected.videoKind == "withoutVideo") {
            //   this.appContext.peermanager.jPeer.videoRoom.videoHandle.muteVideo();
            // }

            this.onLocalVideo.next({ stream, handle: this.videoHandle });
          }
        },
        oncleanup: () => {
          console.log(
            "[janus][videoroom] ::: Got a cleanup notification: we are unpublished now :::"
          );
          this.mystream = null;
          this.localVideoTracks = {};
          if (this.videoHandle) {
            onVideoPublished.next({
              isPublishing: false,
              jUserId: null,
              jUserPvtId: null,
            });
          }
        },
      });
    });
  }

  publishOwnFeed() {
    console.log("[janus][videoroom] Publishing own feed");

    this.videoHandle.createOffer({
      tracks: [
        {
          type: "video",
          capture: true,
          recv: false,
          // We may need to enable simulcast or SVC on the video track
          simulcast: false,
          // We only support SVC for VP9 and (still WIP) AV1
          svc: null,
        },
      ],
      customizeSdp: function (jsep) {},
      success: (jsep) => {
        let publish = { request: "configure", audio: false, video: true };
        this.videoHandle.send(
          { message: publish, jsep: jsep },
          () => {
            console.log("[janus][videoroom] Offer sent fine.");
          },
          (e) => {
            console.error("[janus][videoroom] Error sending offer", e);
          }
        );
        console.log("[janus][videoroom] Created and sent offer SDP", {
          message: publish,
          jsep: jsep,
        });
      },
      error: (error) => {
        console.log("[janus][videoroom] webrtc error", error);
        this.logger.error("Facade", `publishOwnFeed error`, {
          message: error.message,
        });
      },
    });
  }

  // when a new user wants publishes their media.
  async newRemoteFeed(id, userUUID, streams) {
    return;
    // A new feed has been published, create a new plugin handle and attach to it as a subscriber

    // if (!streams) streams = this.feedStreams[id];

    console.log("[janus][videoroom] Adding remote feed", id, userUUID, streams);

    const participantObj =
      this.appContext.currentMeetingFacade.getPeerByUserUUID(userUUID);
    if (participantObj) {
      participantObj.vID = id;
    } else {
      console.warn("[janus][videoroom] Participant object not found", id);
    }

    let remoteFeed = null;

    this.jHandle.attach({
      plugin: "janus.plugin.videoroom",
      opaqueId: this.opaqueId,
      success: (handle) => {
        if (!this.remoteFeeds[userUUID]) {
          this.remoteFeeds[userUUID] = handle;
        }

        remoteFeed = this.remoteFeeds[userUUID];
        console.log("[janus][videoroom] Subscriber plugin added");

        remoteFeed.remoteTracks = {};
        remoteFeed.remoteVideos = 0;
        remoteFeed.simulcastStarted = false;
        remoteFeed.svcStarted = false;

        // Prepare the streams to subscribe to, as an array: we have the list of
        // streams the feed is publishing, so we can choose what to pick or skip

        let subscription = [];

        for (let i in streams) {
          let stream = streams[i];
          console.log("[janus][videoroom] Remote stream", stream);
          // If the publisher is VP8/VP9 and this is an older Safari, let's avoid video
          if (
            stream.type === "video" &&
            Janus.webRTCAdapter.browserDetails.browser === "safari" &&
            ((stream.codec === "vp9" && !Janus.safariVp9) ||
              (stream.codec === "vp8" && !Janus.safariVp8))
          ) {
            console.error(
              "[janus][videoroom] Publisher is using",
              stream.codec.toUpperCase,
              "but Safari doesn't support it: disabling video stream",
              userUUID
            );
            continue;
          }

          subscription.push({
            feed: stream.id, // This is mandatory
            mid: stream.mid, // This is optional (all streams, if missing)
          });

          // FIXME Right now, this is always the same feed: in the future, it won't
          remoteFeed.rfid = stream.id;
          // remoteFeed.rfdisplay = escapeXmlTags(stream.display);
          remoteFeed.rfdisplay = this.escapeXmlTags(stream.userUUID);
        }

        // We wait for the plugin to send us an offer
        let subscribe = {
          request: "join",
          room: this.roomId,
          ptype: "subscriber",
          streams: subscription,
          use_msid: false,
          private_id: this.mypvtid,
        };

        remoteFeed.send({ message: subscribe });
      },
      error: function (error) {
        console.log("[janus][videoroom] remote error", error);
      },
      iceState: function (state) {
        console.log(
          "ICE state (feed #" + remoteFeed.rfindex + ") changed to " + state
        );
      },
      webrtcState: function (on) {
        console.log(
          "Janus says this WebRTC PeerConnection (feed #" +
            remoteFeed.rfindex +
            ") is " +
            (on ? "up" : "down") +
            " now"
        );
      },
      slowLink: function (uplink, lost, mid) {
        console.log(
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
        console.log(
          "[janus][videoroom] ::: Got a message (subscriber) :::",
          msg
        );

        let event = msg["videoroom"];

        if (msg["error"]) {
          console.log("[janus][videoroom] Error", msg["error"]);
        } else if (event) {
          if (event === "attached") {
            console.log(
              "[janus][videoroom] Successfully attached to feed in room",
              msg["room"]
            );
          }
        }

        if (jsep) {
          console.log("[janus][videoroom] Handling SDP as well...", jsep);

          // Answer and attach
          remoteFeed.createAnswer({
            jsep: jsep,
            // We only specify data channels here, as this way in
            // case they were offered we'll enable them. Since we
            // don't mention audio or video tracks, we autoaccept them
            // as recvonly (since we won't capture anything ourselves)
            tracks: [{ type: "data" }],
            success: (jsep) => {
              console.log("[janus][videoroom] Got SDP!", jsep);
              let body = { request: "start", room: this.roomId };
              remoteFeed.send({ message: body, jsep: jsep });
            },
            error: function (error) {
              console.error("WebRTC error:", error);
            },
          });
        }
      },
      onremotetrack: (track, mid, on, metadata) => {
        console.log(
          "[janus][videoroom] Remote track " + (on ? "added" : "removed") + ":",
          userUUID,
          track
        );

        if (!on) {
          // Track removed, get rid of the stream and the rendering
          delete remoteFeed.remoteTracks[mid];
          return;
        }

        if (!track.muted) {
          const stream = new MediaStream([track]);
          this.onRemoteVideo.next({
            stream,
            userUUID,
            videoHandle: remoteFeed,
          });
        }
      },
      oncleanup: function () {
        console.log(
          "[janus][videoroom]  ::: Got a cleanup notification (remote feed " +
            id +
            ") :::",
          userUUID
        );
      },
    });
  }

  async createSubscriber(userUUID, roomId, privateId, jUserId) {
    return new Promise((resolve, reject) => {
      let subHandleRef = null;
      this.jHandle.attach({
        plugin: "janus.plugin.videoroom",
        opaqueId: this.opaqueId,
        success: (subHandle) => {
          this.subPvtIdUUIDMap[jUserId] = userUUID;

          if (!this.subscribers[userUUID]) {
            this.subscribers[userUUID] = subHandle;
          }

          subHandleRef = this.subscribers[userUUID];
          console.log("[janus][videoroom] Subscriber plugin added");
          console.log(
            "[janus][videoroom] Subscribing to " + jUserId + " video stream."
          );

          subHandle.remoteTracks = {};
          subHandle.remoteVideos = 0;
          subHandle.simulcastStarted = false;
          subHandle.svcStarted = false;
          subHandle.jUserId = jUserId;
          subHandle.privateId = privateId;
          subHandle.userUUID = userUUID;

          // We wait for the plugin to send us an offer

          let subscribe = {
            request: "join",
            room: roomId,
            ptype: "subscriber",
            streams: [{ feed: jUserId }],
            use_msid: false,
            private_id: privateId,
          };

          subHandle.send(
            { message: subscribe },
            () => {
              console.log("[janus][videoroom] Join sent.");
            },
            (e) => {
              console.error("[janus][videoroom] Error sending join", e);
            }
          );
          resolve(subHandleRef);
        },
        error: function (error) {
          console.log("[janus][videoroom] remote error", error);
        },
        iceState: function (state) {
          console.log(
            "ICE state (feed #" + subHandleRef.rfindex + ") changed to " + state
          );
        },
        webrtcState: function (on) {
          console.log(
            "Janus says this WebRTC PeerConnection (feed #" +
              subHandleRef.rfindex +
              ") is " +
              (on ? "up" : "down") +
              " now"
          );
        },
        slowLink: function (uplink, lost, mid) {
          console.log(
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
          console.log(
            "[janus][videoroom] ::: Got a message (subscriber) :::",
            msg
          );

          let event = msg["videoroom"];

          if (msg["error"]) {
            console.log("[janus][videoroom] Error", msg["error"]);
          } else if (event) {
            if (event === "attached") {
              console.log(
                "[janus][videoroom] Successfully attached to feed in room",
                msg["room"]
              );
            }
          }

          if (jsep) {
            console.log("[janus][videoroom] Handling SDP as well...", jsep);

            // Answer and attach
            subHandleRef.createAnswer({
              jsep: jsep,
              // We only specify data channels here, as this way in
              // case they were offered we'll enable them. Since we
              // don't mention audio or video tracks, we autoaccept them
              // as recvonly (since we won't capture anything ourselves)
              tracks: [{ type: "data" }],
              success: (jsep) => {
                let body = { request: "start", room: this.roomId };
                console.log("[janus][videoroom] Got SDP!", jsep, this.roomId);
                subHandleRef.send(
                  { message: body, jsep: jsep },
                  () => {
                    console.log("[janus][videoroom] Answer sent fine.");
                  },
                  (e) => {
                    console.error("[janus][videoroom] Error sending answer", e);
                  }
                );
              },
              error: function (error) {
                console.error("WebRTC error:", error);
              },
            });
          }
        },
        onremotetrack: (track, mid, on, metadata) => {
          console.log(
            "[janus][videoroom] Remote track " +
              (on ? "added" : "removed") +
              ":",
            userUUID,
            track
          );

          if (!on) {
            // Track removed, get rid of the stream and the rendering
            delete subHandleRef.remoteTracks[mid];
            return;
          }

          if (!track.muted) {
            const stream = new MediaStream([track]);
            this.onRemoteVideo.next({
              stream,
              userUUID,
              videoHandle: subHandleRef,
            });
          }
        },
        oncleanup: function () {
          console.log(
            "[janus][videoroom]  ::: Got a cleanup notification (remote feed " +
              jUserId +
              ") :::",
            userUUID
          );
        },
      });
    });
  }

  // local handle on message
  async handleOnMessage(msg, jsep) {
    console.log("[janus][videoroom] ::: Got a message (publisher) :::", msg);
    let event = msg["videoroom"];

    if (event) {
      if (event === "joined") {
        // Publisher/manager created, negotiate WebRTC and attach to existing feeds, if any
        this.myid = msg["id"];
        this.mypvtid = msg["private_id"];

        console.log(
          "[janus][videoroom] Joined room",
          msg["room"],
          this.myid,
          msg
        );

        // create offer and get media streams
        this.publishOwnFeed();

        // Any new feed to attach to? only in VR
        if (msg["publishers"]) {
          let list = msg["publishers"];
          console.log(
            "[janus][videoroom] Got a list of available publishers/feeds:",
            list
          );

          for (let f in list) {
            if (list[f]["dummy"]) continue;

            let id = list[f]["id"];
            let streams = list[f]["streams"];
            let userUUID = list[f]["display"];

            for (let i in streams) {
              let stream = streams[i];
              stream["id"] = id;
              stream["userUUID"] = userUUID;
            }

            this.newRemoteFeed(id, userUUID, streams);
          }
        }
      } else if (event === "destroyed") {
        // The room has been destroyed
        console.log("[janus][videoroom] The room has been destroyed!");
      } else if (event === "event") {
        if (msg["error"]) {
          console.error("[janus][videoroom] ", msg["error"]);
          return;
        }

        // Any info on our streams or a new feed to attach to?
        if (msg["streams"]) {
        } else if (msg["publishers"]) {
          // when there's a new user.
          let list = msg["publishers"];

          console.log(
            "[janus][videoroom] Got a list of available publishers/feeds",
            list
          );

          for (let f in list) {
            if (list[f]["dummy"]) continue;
            let id = list[f]["id"];
            let userUUID = list[f]["display"];
            let streams = list[f]["streams"];

            for (let i in streams) {
              let stream = streams[i];
              stream["id"] = id;
              stream["userUUID"] = userUUID;
            }

            this.newRemoteFeed(id, userUUID, streams);
          }
        } else if (msg["participants"]) {
          let list = msg["participants"];
          console.log("[janus][videoroom] Got a list of participants:", list);
        } else if (msg["leaving"]) {
          let id = msg["leaving"];
          let userUUID = null;
          if (this.subPvtIdUUIDMap[id]) {
            userUUID = this.subPvtIdUUIDMap[id];
          }

          Object.keys(this.subscribers).map((userUUID) => {
            let user = this.subscribers[userUUID];
            if (user?.userUUID == userUUID) {
              user.detach();
              delete this.subscribers[userUUID];
            }
          });
          // One of the publishers has gone away?
          // let vID = msg["leaving"];
          // const participantObj = this.appContext.currentMeetingFacade.getPeerByVID(vID);
          // console.log("[janus][videoroom] Publisher left: " + vID, participantObj.userUUID);
        }
      }
    }

    // answer sdp from server.
    if (jsep) {
      console.log("[janus][videoroom] Handling SDP as well...", jsep);
      this.videoHandle.handleRemoteJsep({ jsep: jsep });
      // Check if any of the media we wanted to publish has
      // been rejected (e.g., wrong or unsupported codec)
      let video = msg["video_codec"];
      if (
        this.mystream &&
        this.mystream.getVideoTracks() &&
        this.mystream.getVideoTracks().length > 0 &&
        !video
      ) {
        console.log("[janus][videoroom] Video unsupported");
      }
    }
  }

  hangup() {
    this.videoHandle.hangup();
  }

  createVideoRoom(meetingName, otum) {
    if (!otum) {
      throw Error("OTUM is required.");
    }

    let register = {
      request: "create",
      room: otum,
      ptype: "publisher",
      display: this.appContext.currentUser.userName,
      description: meetingName,
      bitrate: 128000,
      bitrate_cap: true,
      fir_freq: 10,
    };
  }

  join(roomId) {
    const { userName, userUUID } = this.appContext.currentUser;
    let message = {};

    message = {
      request: "join",
      room: roomId,
      ptype: "publisher",
      display: userUUID,
    };

    this.roomId = roomId;
    this.videoHandle.send({
      message,
      success: function (result) {
        // console.log("[janus][videoroom] Joined", this.roomId);
      },
      error: function (error) {
        console.error(
          "[janus][videoroom] Error sending create/join request",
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
