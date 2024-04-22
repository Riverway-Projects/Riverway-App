import { Injectable } from "@angular/core";
import { Utility } from "src/assets/util";
import axios from "axios";
import { v4 as uuidv4 } from "uuid";

@Injectable({
  providedIn: "root",
})
export class JanusService {
  adminUrl;
  adminSecret;

  constructor() {
    const utility = new Utility();
    this.adminUrl = utility.getJanusAdminUrl();
    this.adminSecret = utility.getJanusAdminSecret();
  }

  getTransactionId() {
    return uuidv4().substr(0, 7);
  }

  checkIfRoomExists(type, roomId) {
    return axios.post(this.adminUrl, {
      admin_secret: this.adminSecret,
      plugin: `janus.plugin.${type == "ab" ? "audiobridge" : "videoroom"}`,
      request: {
        request: "exists",
        room: roomId,
      },
      transaction: this.getTransactionId(),
      janus: "message_plugin",
    });
  }

  createRoom(type = "ab", roomId, meetingName, meetingUUID) {
    let payload = {};

    if (type == "ab") {
      payload = {
        request: "create",
        room: roomId,
        description: `Audiobridge room for ${meetingName} (${meetingUUID})`,
        audiolevel_ext: true,
        audiolevel_event: true,
        audio_active_packets: 100,
        audio_level_average: 25
      };
    } else {
      payload = {
        request: "create",
        room: roomId,
        ptype: "publisher",
        description: `Videoroom room for ${meetingName} (${meetingUUID})`,
        bitrate: 512000,
        bitrate_cap: false,
        publishers: 25,
        fir_freq: 0,
      };
    }
    
    return axios.post(this.adminUrl, {
      admin_secret: this.adminSecret,
      plugin: `janus.plugin.${type == "ab" ? "audiobridge" : "videoroom"}`,
      request: payload,
      transaction: this.getTransactionId(),
      janus: "message_plugin",
    });
  }
}
