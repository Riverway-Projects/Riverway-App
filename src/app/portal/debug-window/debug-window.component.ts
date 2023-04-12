import { Component, OnInit } from "@angular/core";
import { ContextService } from "src/app/service/context.service";
import { RtcService } from "src/app/service/rtc.service";
import { CommonService } from "src/app/service/common.service";
import getStats from "getstats";
@Component({
  selector: "app-debug-window",
  templateUrl: "./debug-window.component.html",
  styleUrls: ["./debug-window.component.scss"],
})
export class DebugWindowComponent implements OnInit {
  constructor(public appContext: ContextService, public rtc: RtcService, private common: CommonService) {

    if(this.rtc.connected) {
      this.debugStatusSub = this.rtc.statusListener().subscribe((data) => {
        this.rtcDebug = data
      })
    }
  }

  connectionCheckInterval = null;
  debugStatusInterval = null;
  debugStatusSub = null;
  isDestoryed = false;
  debugData = {}
  isShowRTC = true
  rtcDebug: any = {}

  ngOnInit() {
    console.log("++ APP", this.appContext.peermanager);
  }

  ngOnDestroy() {
    this.isDestoryed = true

    if(this.debugStatusInterval)
      clearInterval(this.debugStatusInterval)
    
    if(this.debugStatusSub) {
      this.debugStatusSub.unsubscribe()
    }
  }

  close() {
    if(this.appContext.debugWindowRef)
      this.appContext.debugWindowRef.close();
      this.common.debugOpen.next(false);
  }
  
  ngAfterViewInit() {
    for (let userUUID in this.appContext.peermanager?.peers) {
      let pco = this.appContext.peermanager.peers[userUUID];
      let pc = pco.connection;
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

    this.debugStatusInterval = setInterval(() => {
      if(this.rtc.connected)
        this.rtc.getStats();
    }, 1000);
  }
}
