import { Component, OnInit, ComponentFactoryResolver, ViewChild, ViewContainerRef, ElementRef, Injector } from "@angular/core";

import { ParticipantCardComponent } from "../participant-card/participant-card.component";
// import { ChatComponent } from '../chat/chat.component';
// import { WhiteboardComponent } from '../whiteboard/whiteboard.component';

import { ContextService } from "../service/context.service";
import { ApiService } from "../service/api.service";
import { RtcService } from "../service/rtc.service";

import { Meeting } from '../controller/meeting';
import { SelfUser } from '../controller/selfuser';
import { Participant } from '../controller/participant';
import { PeertoPeerManager } from '../controller/peertopeermanager';

import { LocalmediaService } from '../service/localmedia.service';
import { BehaviorSubject } from 'rxjs';

import * as _ from 'lodash';
import * as $ from "jquery";
import * as moment from 'moment';

@Component({
  selector: "app-meeting-dialog",
  templateUrl: "./meeting-dialog.component.html",
  styleUrls: ["./meeting-dialog.component.scss"],
})
export class MeetingDialogComponent implements OnInit {
  @ViewChild("meetingDialog") meetingDialog: ElementRef;
  @ViewChild("meetingContainer", { read: ViewContainerRef }) meetingContainer;
  @ViewChild("chatContainer", { read: ViewContainerRef }) chatContainer;
  @ViewChild("whiteBoardContainer", { read: ViewContainerRef }) whiteBoardContainer;
  // @ViewChild('meetingTopicInput') meetingTopicInput: ElementRef;
  @ViewChild('modalRoot') screenShareRef: any;
  @ViewChild('screenShareEl') screenShareElement: ElementRef;
  @ViewChild("participantsContainer", { read: ViewContainerRef }) participantsContainer;

  moment = moment;
  Number = Number;
  listenForView = new BehaviorSubject("");

  meetingFacade: any;
  localMedia: any;
  myLocalStream: MediaStream;

  meetingName: string = '';
  muteAudio: Boolean = false;

  selfUserData: SelfUser;
  sliders: any = ['a'];

  display: Boolean = true; // whether the dialog is open
  showShare: Boolean = false; // show share screen
  awaitConfirmation: Boolean = false;


  meetingUUID: string;
  meetingData: any = {}
  meetingCreatedTS;
  userName: string;


  waitInterval;
  meetingDetailsInteval = null;

  join: Boolean = false;
  restart: Boolean = false;
  initiated: Boolean = false;
  notStarted: Boolean = false;
  showRequests: Boolean = false;
  isBeingRestarted: Boolean = false;
  isDisabledJoinMeetBtn: Boolean = false;
  showCreateMeetingTopic: Boolean = false;
  isDisabledCreateMeetBtn: Boolean = false;
  sharescreen_showJoinRequests: Boolean = false;

  meetingComponentReference: any;
  chatComponentReference: any;
  participantComponentFactory: any;
  whiteBoardComponentReference: any;

  meetingComponentFactory: any;
  chatComponentFactory: any;
  whiteBoardComponentFactory: any;

  showInvite: Boolean = false;
  participants = {};
  subscribers = [];
  isMaximised: Boolean = false;
  retryJoinBtn: Boolean = false;
  showJoinMeetingBox: Boolean = false;
  isConfirmUnmute: Boolean = false;
  typeOfUnmute = 'Video'

  // 0 not sharing, 1 sharing, 2 sharing disabled
  isScreenSharing = 0;
  isWhiteBoardSharing = 0;

  screenShareContainerRef;
  currentUserRef;

  screenSharedBy: any = {};
  participantCards = [];
  participantsSpeakings = [];
  isFullScreen: Boolean = false;
  showRenameMeetingTitle: Boolean = false;
  showToolTipScreenShare: number = 0;
  videoKind;
  meetingTopic;
  hostFacade;
  meetingDetails;
  otum;

  constructor(
    public resolver: ComponentFactoryResolver,
    public appContext: ContextService,
    private api: ApiService,
    // private event: EventService,
    private rtc: RtcService,
    public inject: Injector
  ) {
    this.localMedia = inject.get(LocalmediaService);
    this.participantComponentFactory = this.resolver.resolveComponentFactory(ParticipantCardComponent);

    // this.meetingComponentFactory = this.resolver.resolveComponentFactory(MeetingComponent);
    // this.chatComponentFactory = this.resolver.resolveComponentFactory(ChatComponent);
    // this.whiteBoardComponentFactory = this.resolver.resolveComponentFactory(WhiteboardComponent);
  }

  ngOnInit() {
    this.appContext.peermanager = new PeertoPeerManager(this.inject);
  }

  ngAfterViewInit() {
    this.meetingFacade = new Meeting(this.inject);
    //  console.log(this.meetingData['ongoing']['meetingUUID']);
    console.log("AV options:", this.muteAudio, this.videoKind);

    if (this.meetingTopic != undefined) {
      console.log("meeting Topic=", this.meetingTopic);
      this.createMeeting()
    }
    else if (this.meetingData['ongoing'] != undefined) {
      console.log("Joining with meeting data..", this.meetingData);
      this.joinMeetingCheckData(); //otum case..
    } else {
      console.log("Join with details..", this.meetingDetails)
      this.hostJoinaMeeting();
    }
    // this.appContext.peermanager = new PeertoPeerManager(this.inject);
  }

  async createMeeting() {
    let data = await this.meetingFacade.createMeeting(this.meetingTopic, this.appContext.currentUser);
    this.meetingDetails = data['meetingData'];
    console.log("created meeting ..", this.meetingDetails);
    this.startMeeting();
  }

  async hostJoinaMeeting() { // host refresh case... join meeting going on ..errors to be fixed..
    this.meetingData = await this.meetingFacade.startMeeting(this.meetingDetails, this.appContext.currentUser);
    this.startMeeting();
  }

  async startMeeting() {
    //    this.myLocalStream = this.appContext.localStream = await this.localMedia.getMeetingOTMedia(true, videoKind); // done at root page
    this.api.getMeetingOTMU({ meetingUUID: this.meetingDetails['meetingUUID'] }).subscribe((data) => {
      this.otum = data['otum'];
      console.log("meetingData...", this.otum)
    });
    
    this.hostFacade = this.meetingFacade.getHost();
    console.log("host ..set..", this.hostFacade);
    let isInitiated: any = await this.meetingFacade.initMeeting();
    if (isInitiated) {
      this.selfUserData = this.meetingFacade.getSelfUser();
      this.selfUserData.setAV(this.muteAudio, this.videoKind);
      this.showJoinMeetingBox = false;
      this.showCreateMeetingTopic = false;
      this.addParticipant(this.selfUserData);

      this.meetingFacade.addMeetingPeerListener().subscribe((participantFacade: Participant) => {
        this.addParticipant(participantFacade);
        console.log("added participant card ..", participantFacade);
        participantFacade.userStateChangeObsListener().subscribe((data) => {
          console.log(" user state change data", data);
        });
        });

    }
  }

  sendApprovalRequest() {

    this.api.approvalRequest(this.meetingUUID).subscribe((data) => {
      //this.rtc.app({ data: this.participant.state }, function () { })
    });
  }

  //work in progress
  approvalStatusListener() {
    this.rtc.approvalStatusListener().subscribe((data) => {

    });
    this.api.checkIfApproved(this.meetingUUID).subscribe((data) => {
      if (data['status']['approval'] == "approved") {
        this.showJoinMeetingBox = true;
      }
    });
  }

  checkIfApproved() {
    this.api.checkIfApproved(this.meetingUUID).subscribe((data) => {
      if (data['approval'] == "approved") {

      }
    });
  }

  // not used .. can use addParticipant(selfluser)
  createSelfCard(selfUserData: any) {
    let participantRef = this.participantsContainer.createComponent(this.participantComponentFactory).instance;
    //  participantRef.participantProp = JSON.parse(JSON.stringify(selfUserData.participant));
    participantRef.participantFacade = selfUserData;
    this.participantCards[selfUserData.getUUID()] = participantRef;
  }



  addParticipant(participantFacade) {
    if (this.participantCards[participantFacade.getUUID()] != undefined) {
      console.log("Participant Already Exists ...");
      return;
    }
    let participantRef = this.participantsContainer.createComponent(this.participantComponentFactory).instance;
    participantRef.participantFacade = participantFacade;
    this.participantCards[participantFacade.getUUID()] = participantRef;
  }

  joinMeetingCheckData() {
    this.joinMeeting(this.meetingData['meetingToken'], this.meetingData['ongoing']);
  }


  async joinMeeting(token, meetingDetails) {

    //  this.myLocalStream = this.appContext.localStream = await this.localMedia.getMedia(true, this.videoKind);
    let isJoinedMeeting = await this.meetingFacade.joinMeeting(token, this.appContext.currentUser, meetingDetails);
    this.hostFacade = this.meetingFacade.getHost();
    if (isJoinedMeeting) {
      this.meetingFacade.addMeetingPeerListener().subscribe((participantFacade: Participant) => {
        this.addParticipant(participantFacade);
        console.log("added participant card ..", participantFacade);
      });
      this.showJoinMeetingBox = false;
      this.selfUserData = await this.meetingFacade.getSelfUser();
      this.api.getMeetingOTMU({ meetingUUID: this.meetingUUID }).subscribe((data) => {

        this.meetingData.otum = data['otum'];
      });
      if (this.selfUserData) {
        this.addParticipant(this.selfUserData);
        console.log("added selfuser card..")

      }
    }
  }

  joinWithMeetingDetails() {
    console.log(this.meetingDetails);
    this.meetingUUID = this.meetingDetails['meetingUUID'];
    this.api.getMeetingToken(this.meetingDetails['meetingUUID']).subscribe((tokendata) => {
      this.joinMeeting(tokendata['meetingToken'], this.meetingDetails);
    });
  
    //meetingDetails set by root page ..
  }


  closeEvent() {
    this.subscribers.map(sub => sub.unsubscribe())
    this.subscribers = [];
    // delete this.appContext.meetingDialogs[this.meetingUUID];
    // this.appContext.meetingDialogsArray = this.appContext.meetingDialogsArray.filter(meeting => meeting.instance.meetingUUID !== this.meetingUUID);
  }

  toggleScreenSharing() {
    // code Here
  }

  closeDialog() {
    this.display = false;
  }

  // dialogClosed() {
  // code here
  // }

  approveRequest(userUUID, status) {
    // code here
  }

  retryJoinMeeting() {
    // code here
  }

  cancelJoinMeetingReq(flag: Boolean) {
    // code here
  }

  confirmUnmute(flag: string) {
    // code here
  }

  micMute() {
    // code here
  }

  goFullscreen() {
    // code here
  }

  sharescreen_showJoinRequest() {
    // code here
  }

  renameMeetingTitle() {
    // code here
  }

  renameMeetingTitleBox() {
    // if (this.appContext.currentUser.userUUID === this.createdby) {
    //   this.showRenameMeetingTitle = true;
    // }
  }


  shareLink(kind: string) {
    let meetingLink = document.location.origin + "/joinconference?otum=" + this.otum;
    let meetingTopic = this.meetingTopic;
    let conferenceTopic = _.capitalize(meetingTopic);
    let shareLinkTemplate = `*${this.appContext.currentUser.userName}* is inviting you to join *${conferenceTopic}*.\n\nJoin through web browser: \n${meetingLink}\n\nJoin through QuickMeet iOS App: \n${meetingLink.replace(/http(s)?/g, "QuickMeet")}\n\nJoin using Conference Code: *${this.otum}*`;

    if (kind == "copy" || kind == "iOS") {
      var $temp = $("<textarea></textarea>");
      $("body").append($temp);
      $temp.val(shareLinkTemplate).select();
      document.execCommand("copy");
      $temp.remove();

      this.appContext.showSnackBar('success', `Copied To Clipboard`, 2000);
    } else if (kind == "whatsapp") {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareLinkTemplate)}`);
    } else if (kind == "twitter") {
      window.open(
        `https://twitter.com/intent/tweet?text=${encodeURIComponent(
          shareLinkTemplate
        )}`
      );
    } else if (kind == "gmail") {
      window.location.href = `mailto:?subject=&body=${encodeURIComponent(
        shareLinkTemplate
      )}`;
    }
    else if (kind == "sms") {
      window.location.href = `sms:?=&body=${encodeURIComponent(
        shareLinkTemplate
      )}`;
    } else if (kind == "link") {
      var $temp = $("<textarea></textarea>");
      $("body").append($temp);
      $temp.val(meetingLink).select();
      document.execCommand("copy");
      $temp.remove();
      this.appContext.showSnackBar('success', `Link Copied To Clipboard`, 2000);
    } else if (kind == "code") {
      var $temp = $("<textarea></textarea>");
      $("body").append($temp);
      $temp.val(this.otum).select();
      document.execCommand("copy");
      $temp.remove();
      this.appContext.showSnackBar('success', `Conference Code Copied To Clipboard`, 2000);
    }
  }

}
