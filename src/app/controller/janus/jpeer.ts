import Janus from "../../../assets/js/janus.es";
import adapter from "webrtc-adapter";
import { ContextService } from "../../service/context.service";
import { LoggerService } from "../../service/logger/logger.service";
import { Subject } from "rxjs";
import { environment } from "../../../environments/environment";
import { JScreenShare } from "./plugins/screenshare";

export class JPeer {
  pluginHandle = null;
  screenHandle: JScreenShare;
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
  onNewUser = new Subject();
  opaqueId = "videoroomtest-" + Janus.randomString(12);
  roomId = 1234;
  remoteFeeds = {};
  meeting: any = {};
  meetingData: any;
  isOnlyScreen: any;
  audioOnlyRmtStr = null;
  webrtcUp = false;
  screenRoom = null;

  constructor(appContext, logger) {
    this.appContext = appContext;
    this.appContext["janus"] = this;
    this.logger = logger;
    this.meeting = this.appContext.currentMeeting;

    const { isOnlyScreen } = this.meeting;
    this.isOnlyScreen = isOnlyScreen;
  }

  async setup() {
    await this.initJanus();
    await this.setupJanus();

    if (this.isOnlyScreen == "true") {
      await this.setupABPlugin();
    } else {
      await this.setupVRPlugin();
    }
  }

  initJanus() {
    return new Promise((resolve, reject) => {
      Janus.init({
        debug: true,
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
          console.log("Janus Attach Success.");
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

  // audiobridge plugin
  async setupABPlugin() {
    console.log("+++SETTTING UP AB");
    return new Promise((resolve, reject) => {
      this.jHandle.attach({
        plugin: "janus.plugin.audiobridge",
        opaqueId: this.opaqueId,
        success: (pluginHandle) => {
          // $("#details").remove();
          this.pluginHandle = pluginHandle;
          Janus.log(
            "Plugin attached! (" +
              this.pluginHandle.getPlugin() +
              ", id=" +
              this.pluginHandle.getId() +
              ")"
          );
          Janus.log("  -- This is a publisher/manager");
          resolve(true);
        },
        error: function (error) {
          console.log("[debug] error: ", error);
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
          this.pluginHandle.send({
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
          console.log("[debug] local track", track);
          Janus.debug("Local track " + (on ? "added" : "removed") + ":", track);
          // let stream = new MediaStream([track]);
          this.onLocalStream.next(null);
        },
        // eslint-disable-next-line no-unused-vars
        onremotetrack: (track, mid, on, metadata) => {
          Janus.log(
            "Remote track (mid=" +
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
            $("#roomaudio").remove();
            return;
          }
          this.audioOnlyRmtStr = new MediaStream([track]);
          this.appContext.globalABAudio = this.audioOnlyRmtStr;

          // $("#room").removeClass("hide").show();
          // if ($("#roomaudio").length === 0) {
          //   $("#mixedaudio").append(
          //     '<audio class="rounded centered" id="roomaudio" width="100%" height="100%" autoplay/>'
          //   );
          // }
          // Janus.attachMediaStream($("#roomaudio").get(0), this.audioOnlyRmtStr);
          // Mute button
          // let audioenabled = true;

          // this.pluginHandle.send({
          //   message: { request: "configure", muted: !audioenabled },
          // });

          // $("#toggleaudio")
          //   .click(() => {
          //     audioenabled = !audioenabled;
          //     if (audioenabled)
          //       $("#toggleaudio")
          //         .html("Mute")
          //         .removeClass("btn-success")
          //         .addClass("btn-danger");
          //     else
          //       $("#toggleaudio")
          //         .html("Unmute")
          //         .removeClass("btn-danger")
          //         .addClass("btn-success");

          //   })
          //   .removeClass("hide")
          //   .show();
          // Spatial position, if enabled
          // $("#position").click(function () {
          //   bootbox.prompt(
          //     "Insert new spatial position: [0-100] (0=left, 50=center, 100=right)",
          //     function (result) {
          //       let spatial = parseInt(result);
          //       if (isNaN(spatial) || spatial < 0 || spatial > 100) {
          //         bootbox.alert("Invalid value");
          //         return;
          //       }
          //       mixertest.send({
          //         message: { request: "configure", spatial_position: spatial },
          //       });
          //     }
          //   );
          // });
        },
        oncleanup: () => {
          Janus.log(
            " ::: Got a cleanup notification: we are unpublished now :::"
          );
          this.webrtcUp = false;
          this.mystream = null;
          delete this.feedStreams[this.myid];
          this.localTracks = {};
          this.localVideos = 0;
        },
      });
    });
  }

  // videoroom plugin
  async setupVRPlugin() {
    console.log("+++SETTTING UP VR");
    return new Promise((resolve, reject) => {
      this.jHandle.attach({
        plugin: "janus.plugin.videoroom",
        opaqueId: this.opaqueId,
        success: (pluginHandle) => {
          // $("#details").remove();
          this.pluginHandle = pluginHandle;
          Janus.log(
            "Plugin attached! (" +
              this.pluginHandle.getPlugin() +
              ", id=" +
              this.pluginHandle.getId() +
              ")"
          );
          Janus.log("  -- This is a publisher/manager");
          resolve(true);
        },
        error: function (error) {
          console.log("[debug] error: ", error);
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
          this.pluginHandle.send({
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
          console.log("[debug] local track", track);
          Janus.debug("Local track " + (on ? "added" : "removed") + ":", track);
          // We use the track ID as name of the element, but it may contain invalid characters
          let trackId = track.id.replace(/[{}]/g, "");
          if (!on) {
            // Track removed, get rid of the stream and the rendering
            let stream = this.localTracks[trackId];
            if (stream) {
              try {
                let tracks = stream.getTracks();
                for (let i in tracks) {
                  let mst = tracks[i];
                  if (mst !== null && mst !== undefined) mst.stop();
                }
              } catch (e) {}
            }

            if (track.kind === "video") {
              $("#myvideo" + trackId).remove();
              this.localVideos--;
              if (this.localVideos === 0) {
                // No video, at least for now: show a placeholder
              }
            }
            delete this.localTracks[trackId];
            return;
          }

          // If we're here, a new track was added
          let stream = this.localTracks[trackId];
          if (stream) {
            // We've been here already
            return;
          }

          if (track.kind === "audio") {
            // We ignore local audio tracks, they'd generate echo anyway
            if (this.localVideos === 0) {
              // No video, at least for now: show a placeholder
            }
          } else {
            // New video track: create a stream out of it
            this.localVideos++;
            stream = new MediaStream([track]);
            this.localTracks[trackId] = stream;
            // attach to self card
            // Janus.attachMediaStream($("#myvideo" + trackId).get(0), stream);
            // emit local stream to all.
            this.onLocalStream.next(stream);
          }

          if (
            this.pluginHandle.webrtcStuff.pc.iceConnectionState !==
              "completed" &&
            this.pluginHandle.webrtcStuff.pc.iceConnectionState !== "connected"
          ) {
            // show publishing message here.
          }
        },
        // eslint-disable-next-line no-unused-vars
        onremotetrack: function (track, mid, on) {
          console.log("[debug] remote track", track);
          // The publisher stream is sendonly, we don't expect anything here
        },
        oncleanup: function () {
          Janus.log(
            " ::: Got a cleanup notification: we are unpublished now :::"
          );
          this.mystream = null;
          delete this.feedStreams[this.myid];
          this.localTracks = {};
          this.localVideos = 0;
        },
      });
    });
  }

  // uses videoroom plugin
  attachScreensharePlugin() {}

  publishOwnFeed(useAudio, pluginType = "ab") {
    console.log("+++Pub own feed", pluginType);
    // Publish our stream
    // We want sendonly audio and video (uncomment the data track
    // too if you want to publish via datachannels as well)
    let tracks = [];
    if (useAudio)
      tracks.push({
        type: "audio",
        capture: true,
        recv: pluginType == "ab" ? true : false,
      });

    if (pluginType == "vr") {
      tracks.push({
        type: "video",
        capture: true,
        recv: false,
        // We may need to enable simulcast or SVC on the video track
        simulcast: false,
        // We only support SVC for VP9 and (still WIP) AV1
        svc: null,
      });
    }

    console.log("[debug] create offer", tracks);

    this.pluginHandle.createOffer({
      tracks: tracks,
      customizeSdp: function (jsep) {
        if (pluginType == "ab") {
          // if you need stereo
          // if(jsep.sdp.indexOf("stereo=1") == -1) {
          //   // Make sure that our offer contains stereo too
          //   jsep.sdp = jsep.sdp.replace("useinbandfec=1", "useinbandfec=1;stereo=1");
          // }
        }
        // If DTX is enabled, munge the SDP
        // if(doDtx) {
        //   jsep.sdp = jsep.sdp.replace("useinbandfec=1", "useinbandfec=1;usedtx=1")
        // }
      },
      success: (jsep) => {
        console.log("[debug] got offer SDP", jsep);
        Janus.debug("Got publisher SDP!", jsep);
        let publish;

        if (pluginType == "vr") {
          publish = { request: "configure", audio: useAudio, video: true };
        } else if (pluginType == "ab") {
          publish = { request: "configure", muted: false };
        }
        // You can force a specific codec to use when publishing by using the
        // audiocodec and videocodec properties, for instance:
        // 		publish["audiocodec"] = "opus"
        // to force Opus as the audio codec to use, or:
        // 		publish["videocodec"] = "vp9"
        // to force VP9 as the videocodec to use. In both case, though, forcing
        // a codec will only work if: (1) the codec is actually in the SDP (and
        // so the browser supports it), and (2) the codec is in the list of
        // allowed codecs in a room. With respect to the point (2) above,
        // refer to the text in janus.plugin.videoroom.jcfg for more details.
        // We allow people to specify a codec via query string, for demo purposes
        // if(acodec)
        //   publish["audiocodec"] = acodec;
        // if(vcodec)
        //   publish["videocodec"] = vcodec;
        this.pluginHandle.send({ message: publish, jsep: jsep });
        console.log("[debug] send offer SDP", { message: publish, jsep: jsep });
      },
      error: (error) => {
        console.log("[debug] webrtc error", error);
        Janus.error("WebRTC error:", error);
        this.logger.error("Facade", `publishOwnFeed error`, {
          message: error.message,
        });
        if (useAudio) {
          this.publishOwnFeed(false);
        } else {
          // bootbox.alert("WebRTC error... " + error.message);
          // $('#publish').removeAttr('disabled').click(function() { publishOwnFeed(true); });
        }
      },
    });
  }

  // when a new user wants publishes their media.
  async newRemoteFeed(id, display, streams) {
    // A new feed has been published, create a new plugin handle and attach to it as a subscriber
    if (!streams) streams = this.feedStreams[id];
    console.log("[debug] adding remote feed", id, display, streams);

    // TODO: find a better solution to create participant obj before onRemoteStream is called.
    const participantObj: any =
      await this.appContext.currentMeetingFacade.addParticipant(display);
    participantObj.jID = id;
    this.onNewUser.next(display);

    let remoteFeed = null;

    this.jHandle.attach({
      plugin: "janus.plugin.videoroom",
      opaqueId: this.opaqueId,
      success: (handle) => {
        participantObj.jHandle = handle;
        if (!this.remoteFeeds[display]) {
          this.remoteFeeds[display] = handle;
        }

        remoteFeed = this.remoteFeeds[display];
        console.log("[debug] sub plugin added");

        remoteFeed.remoteTracks = {};
        remoteFeed.remoteVideos = 0;
        remoteFeed.simulcastStarted = false;
        remoteFeed.svcStarted = false;

        Janus.log(
          "Plugin attached! (" +
            remoteFeed.getPlugin() +
            ", id=" +
            remoteFeed.getId() +
            ")"
        );

        Janus.log("  -- This is a subscriber");

        // Prepare the streams to subscribe to, as an array: we have the list of
        // streams the feed is publishing, so we can choose what to pick or skip

        let subscription = [];

        for (let i in streams) {
          let stream = streams[i];
          // If the publisher is VP8/VP9 and this is an older Safari, let's avoid video
          if (
            stream.type === "video" &&
            Janus.webRTCAdapter.browserDetails.browser === "safari" &&
            ((stream.codec === "vp9" && !Janus.safariVp9) ||
              (stream.codec === "vp8" && !Janus.safariVp8))
          ) {
            // toastr.warning("Publisher is using " + stream.codec.toUpperCase +
            // ", but Safari doesn't support it: disabling video stream #" + stream.mindex);
            continue;
          }
          subscription.push({
            feed: stream.id, // This is mandatory
            mid: stream.mid, // This is optional (all streams, if missing)
          });
          // FIXME Right now, this is always the same feed: in the future, it won't
          remoteFeed.rfid = stream.id;
          // remoteFeed.rfdisplay = escapeXmlTags(stream.display);
          remoteFeed.rfdisplay = this.escapeXmlTags(stream.display);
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
        console.log("[debug] remote error");
        Janus.error("  -- Error attaching plugin...", error);
        // bootbox.alert("Error attaching plugin... " + error);
      },
      iceState: function (state) {
        Janus.log(
          "ICE state (feed #" + remoteFeed.rfindex + ") changed to " + state
        );
      },
      webrtcState: function (on) {
        console.log("[debug] webrtc state: ", on);

        Janus.log(
          "Janus says this WebRTC PeerConnection (feed #" +
            remoteFeed.rfindex +
            ") is " +
            (on ? "up" : "down") +
            " now"
        );
      },
      slowLink: function (uplink, lost, mid) {
        console.log("[debug] slow link: ", uplink, lost, mid);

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
        Janus.debug(" ::: Got a message (subscriber) :::", msg);
        let event = msg["videoroom"];
        Janus.debug("Event: " + event);

        console.log("[debug] remote Event: ", msg, jsep);

        if (msg["error"]) {
          // bootbox.alert(msg["error"]);
        } else if (event) {
          if (event === "attached") {
            console.log("[debug] feeds: ", this.feeds);
            // Subscriber created and attached
            for (let i = 1; i < 6; i++) {
              if (!this.feeds[i]) {
                this.feeds[i] = remoteFeed;
                remoteFeed.rfindex = i;
                remoteFeed.userUUID = display;
                this.remoteFeeds[display] = remoteFeed;
                break;
              }
            }
            Janus.log("Successfully attached to feed in room " + msg["room"]);
          } else if (event === "event") {
            // Check if we got a simulcast-related event from this publisher
            let substream = msg["substream"];
            let temporal = msg["temporal"];
            if (
              (substream !== null && substream !== undefined) ||
              (temporal !== null && temporal !== undefined)
            ) {
              if (!remoteFeed.simulcastStarted) {
                remoteFeed.simulcastStarted = true;
                // Add some new buttons
                // addSimulcastSvcButtons(remoteFeed.rfindex, true);
              }
              // We just received notice that there's been a switch, update the buttons
              // updateSimulcastSvcButtons(remoteFeed.rfindex, substream, temporal);
            }
            // Or maybe SVC?
            let spatial = msg["spatial_layer"];
            temporal = msg["temporal_layer"];
            if (
              (spatial !== null && spatial !== undefined) ||
              (temporal !== null && temporal !== undefined)
            ) {
              if (!remoteFeed.svcStarted) {
                remoteFeed.svcStarted = true;
                // Add some new buttons
                // addSimulcastSvcButtons(remoteFeed.rfindex, true);
              }
              // We just received notice that there's been a switch, update the buttons
              // updateSimulcastSvcButtons(remoteFeed.rfindex, spatial, temporal);
            }
          } else {
            // What has just happened?
          }
        }

        if (jsep) {
          Janus.debug("Handling SDP as well...", jsep);
          let stereo = jsep.sdp.indexOf("stereo=1") !== -1;
          // Answer and attach
          remoteFeed.createAnswer({
            jsep: jsep,
            // We only specify data channels here, as this way in
            // case they were offered we'll enable them. Since we
            // don't mention audio or video tracks, we autoaccept them
            // as recvonly (since we won't capture anything ourselves)
            tracks: [{ type: "data" }],
            customizeSdp: function (jsep) {
              if (stereo && jsep.sdp.indexOf("stereo=1") == -1) {
                // Make sure that our offer contains stereo too
                jsep.sdp = jsep.sdp.replace(
                  "useinbandfec=1",
                  "useinbandfec=1;stereo=1"
                );
              }
            },
            success: (jsep) => {
              Janus.debug("Got SDP!", jsep);
              let body = { request: "start", room: this.roomId };
              remoteFeed.send({ message: body, jsep: jsep });
            },
            error: function (error) {
              Janus.error("WebRTC error:", error);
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
          "[debug]3 remote track received: ",
          track,
          mid,
          on,
          metadata,
          display
        );

        Janus.debug(
          "Remote feed #" +
            remoteFeed.rfindex +
            ", remote track (mid=" +
            mid +
            ") " +
            (on ? "added" : "removed") +
            (metadata ? " (" + metadata.reason + ") " : "") +
            ":",
          track
        );
        if (!on) {
          // Track removed, get rid of the stream and the rendering
          $("#remotevideo" + remoteFeed.rfindex + "-" + mid).remove();
          if (track.kind === "video") {
          }
          delete remoteFeed.remoteTracks[mid];
          return;
        }

        // If we're here, a new track was added
        if (remoteFeed.spinner) {
          remoteFeed.spinner.stop();
          remoteFeed.spinner = null;
        }

        if ($("#remotevideo" + remoteFeed.rfindex + "-" + mid).length > 0)
          return;

        this.onRemoteStream.next({ track, userUUID: display });
        return;
        if (track.kind === "audio") {
          // New audio track: create a stream out of it, and use a hidden <audio> element
          let stream = new MediaStream([track]);
          remoteFeed.remoteTracks[mid] = stream;
          Janus.log("Created remote audio stream:", stream);
          $("#videoremote" + remoteFeed.rfindex).append(
            '<audio class="hide" id="remotevideo' +
              remoteFeed.rfindex +
              "-" +
              mid +
              '" autoplay playsinline/>'
          );
          Janus.attachMediaStream(
            $("#remotevideo" + remoteFeed.rfindex + "-" + mid).get(0),
            stream
          );
          if (remoteFeed.remoteVideos === 0) {
            // No video, at least for now: show a placeholder
            if (
              $("#videoremote" + remoteFeed.rfindex + " .no-video-container")
                .length === 0
            ) {
              $("#videoremote" + remoteFeed.rfindex).append(
                '<div class="no-video-container">' +
                  '<i class="fa fa-video-camera fa-5 no-video-icon"></i>' +
                  '<span class="no-video-text">No remote video available</span>' +
                  "</div>"
              );
            }
          }
        } else {
          // New video track: create a stream out of it
          remoteFeed.remoteVideos++;
          $(
            "#videoremote" + remoteFeed.rfindex + " .no-video-container"
          ).remove();
          let stream = new MediaStream([track]);
          remoteFeed.remoteTracks[mid] = stream;
          Janus.log("Created remote video stream:", stream);
          $("#videoremote" + remoteFeed.rfindex).append(
            '<video class="rounded centered" id="remotevideo' +
              remoteFeed.rfindex +
              "-" +
              mid +
              '" width=100% autoplay playsinline/>'
          );
          $("#videoremote" + remoteFeed.rfindex).append(
            '<span class="label label-primary hide" id="curres' +
              remoteFeed.rfindex +
              '" style="position: absolute; bottom: 0px; left: 0px; margin: 15px;"></span>' +
              '<span class="label label-info hide" id="curbitrate' +
              remoteFeed.rfindex +
              '" style="position: absolute; bottom: 0px; right: 0px; margin: 15px;"></span>'
          );
          Janus.attachMediaStream(
            $("#remotevideo" + remoteFeed.rfindex + "-" + mid).get(0),
            stream
          );
          // Note: we'll need this for additional videos too
          // if (!bitrateTimer[remoteFeed.rfindex]) {
          //   $("#curbitrate" + remoteFeed.rfindex)
          //     .removeClass("hide")
          //     .show();
          //   bitrateTimer[remoteFeed.rfindex] = setInterval(function () {
          //     if (!$("#videoremote" + remoteFeed.rfindex + " video").get(0))
          //       return;
          //     // Display updated bitrate, if supported
          //     let bitrate = remoteFeed.getBitrate();
          //     // $('#curbitrate'+remoteFeed.rfindex).text(bitrate);
          //     // Check if the resolution changed too
          //     let width = $("#videoremote" + remoteFeed.rfindex + " video").get(
          //       0
          //     ).videoWidth;
          //     let height = $(
          //       "#videoremote" + remoteFeed.rfindex + " video"
          //     ).get(0).videoHeight;
          //     if (width > 0 && height > 0) {
          //       let res = width + "x" + height;
          //       if (remoteFeed.simulcastStarted) res += " (simulcast)";
          //       else if (remoteFeed.svcStarted) res += " (SVC)";
          //       // $('#curres'+remoteFeed.rfindex).removeClass('hide').text(res).show();
          //     }
          //   }, 1000);
          // }
        }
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
    Janus.log(" ::: Got a message (publisher) :::", msg);
    console.log("[debug] onmessage: ", msg, jsep);

    const pluginType = this.isOnlyScreen == "true" ? "ab" : "vr";
    let event = pluginType == "vr" ? msg["videoroom"] : msg["audiobridge"];
    Janus.log("Event: " + event, msg);
    if (event) {
      if (event === "joined") {
        // Publisher/manager created, negotiate WebRTC and attach to existing feeds, if any
        this.myid = msg["id"];
        this.mypvtid = msg["private_id"];
        Janus.log(
          "Successfully joined room " + msg["room"] + " with ID " + this.myid
        );

        if (pluginType == "ab" && this.myid) {
          if (!this.webrtcUp) {
            this.webrtcUp = true;
            // create offer and get media streams
            this.publishOwnFeed(true, "ab");
          }
        } else if (pluginType == "vr") {
          // create offer and get media streams
          this.publishOwnFeed(true, "vr");
        }

        // Any new feed to attach to? only in VR
        if (msg["publishers"]) {
          let list = msg["publishers"];
          Janus.log("Got a list of available publishers/feeds:", list);
          for (let f in list) {
            if (list[f]["dummy"]) continue;
            let id = list[f]["id"];
            let streams = list[f]["streams"];
            let display = list[f]["display"];
            for (let i in streams) {
              let stream = streams[i];
              stream["id"] = id;
              stream["display"] = display;
            }
            this.feedStreams[id] = streams;
            Janus.log("  >> [" + id + "] " + display + ":", streams);
            this.newRemoteFeed(id, display, streams);
          }
        }

        // Any room participant? only in AB
        if (msg["participants"]) {
          let list = msg["participants"];
          Janus.log("Got a list of participants:", list);
          for (let f in list) {
            let id = list[f]["id"];
            let display = this.escapeXmlTags(list[f]["display"]);
            let setup = list[f]["setup"];
            let muted = list[f]["muted"];
            let spatial = list[f]["spatial_position"];

            const participantObj: any =
              await this.appContext.currentMeetingFacade.addParticipant(
                display
              );

            // this ID is required for removal of card.
            participantObj.jID = list[f]["id"];
            this.onNewUser.next(display);

            console.log("++++ NEW USER", display, setup, muted, spatial);
            // Janus.debug("  >> [" + id + "] " + display + " (setup=" + setup + ", muted=" + muted + ")");
            // if($('#rp' + id).length === 0) {
            //   // Add to the participants list
            //   let slider = '';
            //   if(spatial !== null && spatial !== undefined)
            //     slider = '<span>[L <input id="sp' + id + '" type="text" style="width: 10%;"/> R] </span>';
            //   $('#list').append('<li id="rp' + id +'" class="list-group-item">' +
            //     slider +
            //     display +
            //     ' <i class="absetup fa fa-chain-broken"></i>' +
            //     ' <i class="abmuted fa fa-microphone-slash"></i></li>');
            //   if(spatial !== null && spatial !== undefined) {
            //     $('#sp' + id).slider({ min: 0, max: 100, step: 1, value: 50, handle: 'triangle', enabled: false });
            //     $('#position').removeClass('hide').show();
            //   }
            //   $('#rp' + id + ' > i').hide();
            // }
            // if(muted === true || muted === "true")
            //   $('#rp' + id + ' > i.abmuted').removeClass('hide').show();
            // else
            //   $('#rp' + id + ' > i.abmuted').hide();
            // if(setup === true || setup === "true")
            //   $('#rp' + id + ' > i.absetup').hide();
            // else
            //   $('#rp' + id + ' > i.absetup').removeClass('hide').show();
            // if(spatial !== null && spatial !== undefined)
            //   $('#sp' + id).slider('setValue', spatial);
          }
        }
      } else if (event === "roomchanged") {
        // The user switched to a different room
        this.myid = msg["id"];
        Janus.log("Moved to room " + msg["room"] + ", new ID: " + this.myid);
        // Any room participant?
        $("#list").empty();
        if (msg["participants"]) {
          let list = msg["participants"];
          Janus.debug("Got a list of participants:", list);
          for (let f in list) {
            let id = list[f]["id"];
            let display = this.escapeXmlTags(list[f]["display"]);
            let setup = list[f]["setup"];
            let muted = list[f]["muted"];
            let spatial = list[f]["spatial_position"];
            // Janus.debug("  >> [" + id + "] " + display + " (setup=" + setup + ", muted=" + muted + ")");
            // if($('#rp' + id).length === 0) {
            //   // Add to the participants list
            //   let slider = '';
            //   if(spatial !== null && spatial !== undefined)
            //     slider = '<span>[L <input id="sp' + id + '" type="text" style="width: 10%;"/> R] </span>';
            //   $('#list').append('<li id="rp' + id +'" class="list-group-item">' +
            //     slider +
            //     display +
            //     ' <i class="absetup fa fa-chain-broken"></i>' +
            //     ' <i class="abmuted fa fa-microphone-slash"></i></li>');
            //   if(spatial !== null && spatial !== undefined) {
            //     $('#sp' + id).slider({ min: 0, max: 100, step: 1, value: 50, handle: 'triangle', enabled: false });
            //     $('#position').removeClass('hide').show();
            //   }
            //   $('#rp' + id + ' > i').hide();
            // }
            // if(muted === true || muted === "true")
            //   $('#rp' + id + ' > i.abmuted').removeClass('hide').show();
            // else
            //   $('#rp' + id + ' > i.abmuted').hide();
            // if(setup === true || setup === "true")
            //   $('#rp' + id + ' > i.absetup').hide();
            // else
            //   $('#rp' + id + ' > i.absetup').removeClass('hide').show();
            // if(spatial !== null && spatial !== undefined)
            //   $('#sp' + id).slider('setValue', spatial);
          }
        }
      } else if (event === "destroyed") {
        // The room has been destroyed
        Janus.warn("The room has been destroyed!");
      } else if (event === "event") {
        // Any info on our streams or a new feed to attach to?
        if (msg["streams"]) {
          let streams = msg["streams"];
          for (let i in streams) {
            let stream = streams[i];
            stream["id"] = this.myid;
            stream["display"] = "test";
          }

          this.feedStreams[this.myid] = streams;
        } else if (msg["publishers"]) {
          // when there's a new user.
          let list = msg["publishers"];
          console.log("[debug] got publishers: ", list);
          Janus.log("Got a list of available publishers/feeds:", list);
          for (let f in list) {
            if (list[f]["dummy"]) continue;
            let id = list[f]["id"];
            let display = list[f]["display"];
            let streams = list[f]["streams"];
            for (let i in streams) {
              let stream = streams[i];
              stream["id"] = id;
              stream["display"] = display;
            }
            this.feedStreams[id] = streams;
            Janus.log("[debug]  >> [" + id + "] " + display + ":", streams);
            this.newRemoteFeed(id, display, streams);
          }
        } else if (msg["participants"]) {
          let list = msg["participants"];
          Janus.log("Got a list of participants:", list);
          for (let f in list) {
            let id = list[f]["id"];
            let display = this.escapeXmlTags(list[f]["display"]);
            let setup = list[f]["setup"];
            let muted = list[f]["muted"];
            let spatial = list[f]["spatial_position"];
            // Janus.debug("  >> [" + id + "] " + display + " (setup=" + setup + ", muted=" + muted + ")");
            // if($('#rp' + id).length === 0) {
            //   // Add to the participants list
            //   let slider = '';
            //   if(spatial !== null && spatial !== undefined)
            //     slider = '<span>[L <input id="sp' + id + '" type="text" style="width: 10%;"/> R] </span>';
            //   $('#list').append('<li id="rp' + id +'" class="list-group-item">' +
            //     slider +
            //     display +
            //     ' <i class="absetup fa fa-chain-broken"></i>' +
            //     ' <i class="abmuted fa fa-microphone-slash"></i></li>');
            //   if(spatial !== null && spatial !== undefined) {
            //     $('#sp' + id).slider({ min: 0, max: 100, step: 1, value: 50, handle: 'triangle', enabled: false });
            //     $('#position').removeClass('hide').show();
            //   }
            //   $('#rp' + id + ' > i').hide();
            // }
            // if(muted === true || muted === "true")
            //   $('#rp' + id + ' > i.abmuted').removeClass('hide').show();
            // else
            //   $('#rp' + id + ' > i.abmuted').hide();
            // if(setup === true || setup === "true")
            //   $('#rp' + id + ' > i.absetup').hide();
            // else
            //   $('#rp' + id + ' > i.absetup').removeClass('hide').show();
            // if(spatial !== null && spatial !== undefined)
            //   $('#sp' + id).slider('setValue', spatial);
          }
        } else if (msg["leaving"]) {
          // One of the publishers has gone away?
          let jID = msg["leaving"];
          const participantObj =
            this.appContext.currentMeetingFacade.getPeerByJID(jID);

          Janus.log("Publisher left: " + jID, participantObj);

          if (participantObj) {
            this.appContext.currentMeetingFacade.removeUserAndCard(
              participantObj.userUUID
            );
          }
        }
        // else if (msg["unpublished"]) {
        //   // One of the publishers has unpublished?
        //   let unpublished = msg["unpublished"];
        //   Janus.log("Publisher left: " + unpublished);
        //   if (unpublished === "ok") {
        //     // That's us
        //     this.pluginHandle.hangup();
        //     return;
        //   }

        //   let remoteFeed = null;
        //   for (let key in this.remoteFeeds) {
        //     if (this.remoteFeeds[key].rfid == unpublished) {
        //       remoteFeed = this.remoteFeeds[key];
        //       break;
        //     }
        //   }

        //   // for (let i = 1; i < 6; i++) {
        //   //   if (this.feeds[i] && this.feeds[i].rfid == unpublished) {
        //   //     break;
        //   //   }
        //   // }

        //   if (remoteFeed) {
        //     Janus.log(
        //       "Feed " +
        //         remoteFeed.rfid +
        //         " (" +
        //         remoteFeed.rfdisplay +
        //         ") has left the room, detaching"
        //     );

        //     this.remoteFeeds[remoteFeed.userUUID] = null;
        //     remoteFeed.detach();
        //     delete this.remoteFeeds[remoteFeed.userUUID];
        //   }
        // }
        // else if (msg["error"]) {
        //   if (msg["error_code"] === 426) {
        //     // This is a "no such room" error: give a more meaningful description
        //     bootbox.alert(
        //       "<p>Apparently room <code>" +
        //         myroom +
        //         "</code> (the one this demo uses as a test room) " +
        //         "does not exist...</p><p>Do you have an updated <code>janus.plugin.videoroom.jcfg</code> " +
        //         "configuration file? If not, make sure you copy the details of room <code>" +
        //         myroom +
        //         "</code> " +
        //         "from that sample in your current configuration file, then restart Janus and try again."
        //     );
        //   } else {
        //     bootbox.alert(msg["error"]);
        //   }
        // }
      }
    }

    // answer sdp from server.
    if (jsep) {
      Janus.log("Handling SDP as well...", jsep);
      this.pluginHandle.handleRemoteJsep({ jsep: jsep });
      // Check if any of the media we wanted to publish has
      // been rejected (e.g., wrong or unsupported codec)
      let audio = msg["audio_codec"];
      if (
        this.mystream &&
        this.mystream.getAudioTracks() &&
        this.mystream.getAudioTracks().length > 0 &&
        !audio
      ) {
        // Audio has been rejected
        // toastr.warning(
        //   "Our audio stream has been rejected, viewers won't hear us"
        // );
      }
      let video = msg["video_codec"];
      if (
        this.mystream &&
        this.mystream.getVideoTracks() &&
        this.mystream.getVideoTracks().length > 0 &&
        !video
      ) {
        // Video has been rejected
        // toastr.warning(
        //   "Our video stream has been rejected, viewers won't see us"
        // );
        // Hide the webcam video
        // $("#myvideo").hide();
        // $("#videolocal").append(
        //   '<div class="no-video-container">' +
        //     '<i class="fa fa-video-camera fa-5 no-video-icon" style="height: 100%;"></i>' +
        //     '<span class="no-video-text" style="font-size: 16px;">Video rejected, no webcam</span>' +
        //     "</div>"
        // );
      }
    }
  }

  create() {
    let register = {
      request: "create",
      room: 1234,
      ptype: "publisher",
      display: this.appContext.currentUser.userName,
    };

    this.pluginHandle.send({
      message: register,
      // success: function (result) {
      //   console.log("+++RESULT", result);
      // },
      // error: function (error) {
      //   console.error("Error sending create/join request", error);
      // },
    });
  }

  async setupScreenshare(details, roomId?) {
    return new Promise(async (resolve, reject) => {
      try {
        this.screenHandle = new JScreenShare(
          this.appContext,
          this.logger,
          this.jHandle,
          details
        );

        await this.screenHandle.attachScreensharePlugin();

        if (roomId) {
          this.join("screen", roomId);
          resolve(null);
        } else {
          const roomId = await this.screenHandle.createScreenshareRoom();
          resolve(roomId);
        }
      } catch (e) {
        reject(e);
      }
    });
  }

  join(type = "ab", roomId?) {
    let message;

    if (type == "ab" || type == "vr") {
      message = {
        request: "join",
        room: this.roomId,
        ptype: "publisher",
        display: this.appContext.currentUser.userUUID,
      };

      this.pluginHandle.send({
        message,
        success: function (result) {
          console.log("Joined");
        },
        error: function (error) {
          console.error("Error sending create/join request", error);
        },
      });
    } else if (type == "screen") {
      this.screenHandle.join(roomId);
    }
  }

  screenshareConfiguredOk() {
    return this.screenHandle.configuredOk;
  }

  screenshareEnded() {
    return this.screenHandle.onScreenshareEnd;
  }

  stopScreenshare() {
    if (this.screenHandle) {
      this.screenHandle.hangup();
      this.screenHandle = null;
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
}
