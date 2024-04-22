import { Component, OnInit, ChangeDetectorRef } from "@angular/core";
import { ContextService } from "src/app/service/context.service";
import { RtcService } from "src/app/service/rtc.service";
import { CommonService } from "src/app/service/common.service";
import getStats from "src/assets/getStats";
@Component({
  selector: "app-debug-window",
  templateUrl: "./debug-window.component.html",
  styleUrls: ["./debug-window.component.scss"],
})
export class DebugWindowComponent implements OnInit {
    constructor(public appContext: ContextService, public rtc: RtcService, private common: CommonService, private cd: ChangeDetectorRef) {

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
  debugDataStr = {}
  resultData = {}
  JSON = JSON;
  rtcDebug: any = {}
  moreOpen = {};
  strIntervals = {};
  isTurnTesting = false;
  debugItemIgnoreList = ['channelCount', 'deviceId', 'groupId', 'echoCancellation', 'autoGainControl', 'latency', 'noiseSuppression', 'sampleRate', 'sampleSize', 'aspectRatio', 'resizeMode']
  relayCandidates = {};

  ngOnInit() {
    this.appContext.checkAndEndTour('root');

  }

  ngOnDestroy() {
    this.isDestoryed = true

    if(this.debugStatusInterval)
      clearInterval(this.debugStatusInterval)
    
    if(this.debugStatusSub) {
      this.debugStatusSub.unsubscribe()
    }

    for(let item in this.strIntervals) {
      clearInterval(this.strIntervals[item]);
    }
  }
  
  testTurn() {
    this.isTurnTesting = true;
    this.appContext.checkTURNServer()
    .then((status) => {
      if(status) {
        this.appContext.showSnackBar("success", "TURN/STUN OK.", 2000);
      } else {
        this.appContext.showSnackBar("error", "TURN/STUN not OK.", 2000);
      }
      this.isTurnTesting = false;
    })
    .catch(() => {
      this.appContext.showSnackBar("error", "TURN/STUN working not OK.", 2000);
      this.isTurnTesting = false;
    })
  }

  close() {
    if(this.appContext.debugWindowRef)
      this.appContext.debugWindowRef.close();
      this.common.debugOpen.next(false);
  }

  toggleMore(userUUID) {
    this.moreOpen[userUUID] = !this.moreOpen[userUUID];
  }

  getDevice() {
    return this.appContext.enumeratedDevices?.audiooutput?.filter(e => e.deviceId == this.appContext.currentSelectedDevice.speaker?.deviceId)[0]?.label || ""
  }

  getTrackSettings(track) {
    const settings = track.getSettings()
    let htmlStr = ""
    for(let item in settings) {
      if(this.debugItemIgnoreList.includes(item))
        continue

      if(item == 'frameRate') {
        htmlStr += `<p class='debug-items'>&nbsp;&nbsp; ${item}: ${Number(settings[item]).toFixed(2)} </p>`
      } else {
        htmlStr += `<p class='debug-items'>&nbsp;&nbsp; ${item}: ${settings[item]} </p>`
      }
    }

    return htmlStr;
  }
  
  // async ngAfterViewInit() {
  //   for (let userUUID in this.appContext.peermanager?.peers) {
  //     let pco = this.appContext.peermanager.peers[userUUID];
  //     let pc = pco.connection;

  //     this.strIntervals[userUUID] = setInterval(async () => {
  //       let stats = await pc.getStats(null);
  //       let statsOutput = "";
  //       this.relayCandidates[userUUID] = [];

  //       stats.forEach((report) => {
  //         statsOutput +=
  //           `<h2>Report: ${report.type}</h2>\n<strong>ID:</strong> ${report.id}<br>\n` +
  //           `<strong>Timestamp:</strong> ${report.timestamp}<br>\n`;
    
  //         // Now the statistics for this report; we intentionally drop the ones we
  //         // sorted to the top above
    
  //         Object.keys(report).forEach((statName) => {
  //           if (
  //             statName !== "id" &&
  //             statName !== "timestamp" &&
  //             statName !== "type"
  //           ) {
  //             statsOutput += `<strong>${statName}:</strong> ${report[statName]}<br>\n`;
  //           }
  //         });

  //         if(report.type == 'local-candidate') {
  //           Object.keys(report).forEach((statName) => {
  //             if(statName == 'candidateType' && report[statName] == 'relay') {
  //               this.relayCandidates[userUUID].push({
  //                 url: report.url,
  //                 ip: report.ip,
  //                 address: report.address,
  //                 isRemote: report.isRemote,
  //                 networkType: report.networkType,
  //                 protocol: report.protocol,
  //                 relayProtocol: report.relayProtocol
  //               })
  //             }
  //           });
  //         }

  //         this.debugDataStr[userUUID] = statsOutput;
  //       });
  //     }, 1000)

  //     if(pc) {
  //       getStats(
  //         pc,
  //         async (result) => {
  //           if (this.isDestoryed) {
  //             result.nomore();
  //           }
  
  //           result.connectionType.remote.ipAddress;
  //           result.connectionType.remote.candidateType;
  //           result.connectionType.transport;
  //           result.bandwidth.speed; // bandwidth download speed (bytes per second)
  
  //           result.user = pco
  //           result.connection = pc
  //           result.custom = {}
  //           if(pc) {
  //             result.custom.config = pc.getConfiguration()
  //             result.custom.localStream = pc.getLocalStreams()
  //             result.custom.localStreamTracks = pc.getLocalStreams()[0]?.getTracks()
  //             result.custom.remoteStream = pc.getRemoteStreams()
  //             result.custom.remoteStreamTracks = pc.getRemoteStreams()[0]?.getTracks()
  //             result.custom.senders = pc.getSenders()
  //             result.custom.receivers = pc.getReceivers()
  //             result.custom.transivers = pc.getTransceivers()
  //           }
  //           this.debugData[userUUID] = result;
  //         },
  //         1000
  //       );
  //     }
  //   }
  // }
}
