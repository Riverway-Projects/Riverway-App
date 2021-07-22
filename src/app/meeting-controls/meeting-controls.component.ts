import { Component, Input, Output, OnInit, EventEmitter, ViewChild } from '@angular/core';
import { SelfUser } from "../controller/selfuser";
import { Meeting } from '../controller/meeting';
import { ContextService } from "../service/context.service";
import { CommonService } from "../service/common.service";

@Component({
  selector: 'app-meeting-controls',
  templateUrl: './meeting-controls.component.html',
  styleUrls: ['./meeting-controls.component.scss'],
})
export class MeetingControlsComponent implements OnInit {
  @Input('selfUserData') selfUserData: SelfUser;
  @Input('meetingFacade') meetingFacade: Meeting;
  @Input('isLandscapeMobileView') isLandscapeMobileView: Meeting;
  @Input('participantCards') participantCards: any;
  @Output() showInviteDialog = new EventEmitter<boolean>();
  @ViewChild("micOptions") micOptions;

  currentUser: any;
  Object = Object;
  visible = false

  constructor(public appContext: ContextService, public common: CommonService) { }

  ngOnInit() {
    this.currentUser = this.selfUserData[Object.keys(this.selfUserData)[0]];
    console.log(this.meetingFacade, this.selfUserData);

    this.selfUserData.userStateChangeObsListener().subscribe((data) => {
      this.currentUser = data;
      console.log("received in meeting controls", data);
    });

    this.common.hostWantsTounMuteObs.subscribe((data: any) => {
      if(data.fromRTC && !data.state.micActive) {
        this.visible = true
      }
    })
  }

  allowHost(type) {
    if(type == 'allow')
      this.common.hostWantsTounMuteObs.next({ stats: type,  toggleType: 'audio' })
    
    this.visible = false
  }

  toggleMicMenu(flag) {
    if (flag) {
      this.meetingFacade.getAllStreams(true)
    } else {
      this.meetingFacade.getAllStreams(false)
    }
  }

  toggleAV(type: string) {
    let audioStatus = this.currentUser.state.micActive == false ? "ON" : "Off";

    this.meetingFacade.logger.info("UI",
      `User=>'${this.appContext.currentUser['userName']}' Toggled ${type}=>${audioStatus} from meeting-control in meeting=>'${this.meetingFacade.meetingData['meetingName']}'`,
      { currentUser: this.appContext.currentUser, meetingDetails: this.meetingFacade.meetingData }, this.meetingFacade.meetingData['meetingUUID']);

    this.meetingFacade.toggleAV('audio', this.selfUserData.getUUID());
  }

  showParticipantListWindow() {
    this.meetingFacade.logger.info("UI",
      `User=>'${this.appContext.currentUser['userName']}' opened participants-list window from meeting-control in meeting=>'${this.meetingFacade.meetingData['meetingName']}'`,
      { currentUser: this.appContext.currentUser, meetingDetails: this.meetingFacade.meetingData }, this.meetingFacade.meetingData['meetingUUID']);

    this.appContext.showParticipantWindow.next("show");
  }

  showInvite() {
    this.meetingFacade.logger.info("UI",
      `User=>'${this.appContext.currentUser['userName']}' opened invite window from meeting-control in meeting=>'${this.meetingFacade.meetingData['meetingName']}'`,
      { currentUser: this.appContext.currentUser, meetingDetails: this.meetingFacade.meetingData }, this.meetingFacade.meetingData['meetingUUID']);

    this.showInviteDialog.emit();
  }

  async changeAccessory(type, deviceId) {
    if (type == 'audiooutput') {
      // document.querySelectorAll("#videos video").forEach((v: any) => {
      //   if (v.setSinkId)
      //     v.setSinkId(deviceId)
      // })

      // let enumDevices = this.appContext.enumeratedDevices.audioinput;
      // this.externalAudioAcessories = _.filter(this.appContext.enumeratedDevices.audioinput, function(accessories){
      //   return accessories.label != enumDevices[0].label.split('-')[1].trim();
      // });
    } else {
      await this.meetingFacade.handleIO(type, deviceId)
      console.log(" Current Handle IO", this.meetingFacade.selfUser.userUUID, this.participantCards[this.meetingFacade.selfUser.userUUID].participantVideo.nativeElement)
      if (this.participantCards[this.meetingFacade.selfUser.userUUID]) {
        this.participantCards[this.meetingFacade.selfUser.userUUID].participantVideo.nativeElement.srcObject = this.appContext.localStream;
        this.participantCards[this.meetingFacade.selfUser.userUUID].participantVideo.nativeElement.muted = true
        this.participantCards[this.meetingFacade.selfUser.userUUID].participantVideo.nativeElement.setAttribute('data-current-audio', this.appContext.localStream?.getAudioTracks()[0]?.getCapabilities().deviceId)
      }
    }
  }


  flipCamera() {
    // Code here
  }

  drawIo() {
    let drawApp = window.open('', 'draw.io', 'top=50,left=250,width=900,height=600');

    setTimeout(() => {
      drawApp.location.href = "https://app.diagrams.net/";
      drawApp.document.title = "Quickmeet Drawingboard";
    }, 1000)
  }

  screenshare() {
    this.meetingFacade.logger.info("UI",
      `User=>'${this.appContext.currentUser['userName']}' ${this.meetingFacade.screenShareStream ? 'Stopped' : 'Started'} screenshare from meeting-control in meeting=>'${this.meetingFacade.meetingData['meetingName']}'`,
      { currentUser: this.appContext.currentUser, meetingDetails: this.meetingFacade.meetingData }, this.meetingFacade.meetingData['meetingUUID']);

    this.meetingFacade.startScreenshare();
  }
}
