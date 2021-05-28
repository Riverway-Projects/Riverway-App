import { Component, OnInit } from "@angular/core";
import { ContextService } from "src/app/service/context.service";
import getStats from "getstats";

@Component({
  selector: "app-debug-window",
  templateUrl: "./debug-window.component.html",
  styleUrls: ["./debug-window.component.scss"],
})
export class DebugWindowComponent implements OnInit {
  constructor(public appContext: ContextService) {}

  connectionCheckInterval = null;
  isDestoryed = false;
  debugData = {}

  ngOnInit() {
    console.log("++ APP", this.appContext.peermanager);
  }

  ngOnDestroy() {
    this.isDestoryed = true
  }
  
  ngAfterViewInit() {
    for (let userUUID in this.appContext.peermanager.peers) {
      var pco = this.appContext.peermanager.peers[userUUID];
      var pc = pco.connection;
      getStats(
        pc,
        (result) => {
          if (this.isDestoryed) {
            result.nomore();
          }

          result.connectionType.remote.ipAddress;
          result.connectionType.remote.candidateType;
          result.connectionType.transport;
          result.bandwidth.speed; // bandwidth download speed (bytes per second)
          console.log("SendRecv type", result, userUUID);

          result.user = pco
          result.connection = pc
          result.custom = {}
          result.custom.config = pc.getConfiguration()
          result.custom.localStream = pc.getLocalStreams()
          result.custom.localStreamTracks = pc.getLocalStreams()[0].getTracks()
          result.custom.remoteStream = pc.getRemoteStreams()
          result.custom.remoteStreamTracks = pc.getRemoteStreams()[0].getTracks()
          result.custom.senders = pc.getSenders()
          result.custom.receivers = pc.getReceivers()
          result.custom.transivers = pc.getTransceivers()
          this.debugData[userUUID] = result;
        },
        1000
      );
    }
  }
}
