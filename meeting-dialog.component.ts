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
  awaitConfirmationMsg = {
    main: 'Awaiting Confirmation',
    sub: 'Please wait while the host approves your request.'
  };

  meetingUUID: string;
  meetingData: any = {}
  meetingCreatedTS;
  userName: string;

  requestor = {};
  requestsList = {};
  requestsListLength = 0;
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
  participantObject = [];
  participantsSpeakings = [];
  isFullScreen: Boolean = false;
  showRenameMeetingTitle: Boolean = false;
  showToolTipScreenShare: number = 0;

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
    // this.appContext.peermanager = new PeertoPeerManager(this.inject);
  }

  async startMeeting(videoKind: string) {

    this.meetingFacade = new Meeting(this.inject);

    this.myLocalStream = this.appContext.localStream = await this.localMedia.getMedia(true, videoKind);

    this.meetingData = await this.meetingFacade.createMeeting(this.meetingName, this.appContext.currentUser);
    let isInitiated: any = await this.meetingFacade.initMeeting();

    if (isInitiated && this.myLocalStream['active']) {
      this.selfUserData = this.meetingFacade.getSelfUser();

      // if (!this.muteAudio) {
      //   this.selfUserData.participant.toggleAudio('audio');
      // }
  
      this.createSelfCard(this.selfUserData);

      this.meetingFacade.addMeetingPeerListener().subscribe((participantProperties: Participant) => {
        // let participantUI = this.addParticipant(participantProperties);
        this.participantObject.push(participantProperties);
        // this.appContext[meetingUUID]['allParticipants'][participantProperties['userUUID']] = participantProperties;
        // participantUI = participant;
      });
    } else {
      alert('Local media streams Not available.');
    }
  }


  createSelfCard(selfUserData: any) {
    let participantRef = this.participantsContainer.createComponent(this.participantComponentFactory).instance;
    participantRef.participantProp = JSON.parse(JSON.stringify(selfUserData.participant));

    // participantRef.listenForView.subscribe(e => {
    //   participantRef.waitForView().subscribe(e => {
    setTimeout(() => {
      participantRef.participantVideo.nativeElement.muted = true;
      participantRef.participantVideo.nativeElement.srcObject = this.myLocalStream;

      this.showJoinMeetingBox = false;
      this.showCreateMeetingTopic = false;

      // $(participantRef.participantVideo.nativeElement).wrap('<div style="width:200px; border: 1px solid black;"></div>').before(selfUserData.participant['userUUID']);
      $('.p-dialog-content').append(`<br><div style="align-self: flex-end;">${location.origin}/testing?otum=${this.meetingData.otum}</div>`);
      //   });
      // });
    }, 0)
  }


  addParticipant(RemoteStream, participantProperties) {
    let participantRef = this.participantsContainer.createComponent(this.participantComponentFactory).instance;
    participantRef.participantProp = JSON.parse(JSON.stringify(participantProperties.participant));

    setTimeout(() => {
      participantRef.participantVideo.nativeElement.muted = true;
      participantRef.participantVideo.nativeElement.srcObject = RemoteStream.streams[0];
    }, 0)
  }


  async joinMeeting(videoKind: string) {
    this.meetingFacade = new Meeting(this.inject);

    this.myLocalStream = this.appContext.localStream = await this.localMedia.getMedia(true, videoKind);

    this['myData'] = await this.meetingFacade.joinMeeting(this.meetingData['meetingToken'], this.appContext.currentUser, this.meetingData['ongoing']);

    this.selfUserData = await this.meetingFacade.getSelfUser();

    // if (!this.muteAudio) {
    //   this.selfUserData.participant.toggleAudio('audio');
    // }

    this.api.getMeetingOTMU({ meetingUUID: this.meetingUUID }).subscribe((data) => {
      this.meetingData.otum = data['otum'];
    });

    if (this.selfUserData && this.myLocalStream['active']) {

      this.createSelfCard(this.selfUserData);

      this.meetingFacade.addMeetingPeerListener().subscribe((participantProperties: Participant) => {
        participantProperties.onTrack().subscribe((rstream) => {
          this.addParticipant(rstream, participantProperties);
        });

        // let participantUI = this.addParticipant(participantProperties);

        let participantExists = _.some(this.participantObject, function (item, index) {
          return (item == participantProperties.participant['userUUID']);
        });

        if (!participantExists) {
          this.participantObject.push(participantProperties.participant['userUUID'] = participantProperties.participant['userUUID']);
        }
        // this.appContext[meetingUUID]['allParticipants'][participantProperties['userUUID']] = participantProperties;
        // participantUI = participant;
      });
    }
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
    let meetingLink = document.location.origin + "/joinconference?otum=" + this.meetingData.otum;
    let meetingTopic = this.meetingName;
    let conferenceTopic = _.capitalize(meetingTopic);
    let shareLinkTemplate = `*${this.appContext.currentUser.userName}* is inviting you to join *${conferenceTopic}*.\n\nJoin through web browser: \n${meetingLink}\n\nJoin through QuickMeet iOS App: \n${meetingLink.replace(/http(s)?/g, "QuickMeet")}\n\nJoin using Conference Code: *${this.meetingData.otum}*`;

    if (kind == "copy" || kind == "iOS") {
      var $temp = $("<textarea></textarea>");
      $("body").append($temp);
      $temp.val(shareLinkTemplate).select();
      document.execCommand("copy");
      $temp.remove();

      // this.appContext.showSnackBar('success', `Link Copied To Clipboard`, 2000);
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
    } else if (kind == "code") {
      var $temp = $("<textarea></textarea>");
      $("body").append($temp);
      $temp.val(this.meetingData.otum).select();
      document.execCommand("copy");
      $temp.remove();
    }
  }

}
