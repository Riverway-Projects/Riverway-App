import { Component, OnInit, ComponentFactoryResolver, ViewChild, ViewContainerRef, ElementRef, Injector, Output, EventEmitter } from "@angular/core";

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

import { TestSetup } from '../testing/testsetup';
import { LocalmediaService } from '../service/localmedia.service';

import * as _ from 'lodash';
import * as $ from "jquery";
import * as moment from 'moment';

@Component({
  selector: "app-meeting-dialog",
  templateUrl: "./meeting-dialog.component.html",
  styleUrls: ["./meeting-dialog.component.scss"],
})

export class MeetingDialogComponent implements OnInit {
  // @Output() hide = new EventEmitter<any>();
  @ViewChild("meetingContainer", { read: ViewContainerRef }) meetingContainer;
  // @ViewChild("chatContainer", { read: ViewContainerRef }) chatContainer;
  // @ViewChild("whiteBoardContainer", { read: ViewContainerRef }) whiteBoardContainer;

  @ViewChild('modalRoot') screenShareRef: any;
  // @ViewChild('screenShareEl') screenShareElement: ElementRef;
  @ViewChild("participantsContainer", { read: ViewContainerRef }) participantsContainer;

  moment = moment;
  Number = Number;
  Object = Object;

  localMedia: any;
  meetingFacade: any;
  meetingUUID: string;
  selfUserData: SelfUser;
  muteAudio: Boolean = false;
  showHostApproval: Boolean = false;

  chatComponentFactory: any;
  chatComponentReference: any;
  meetingComponentFactory: any;
  meetingComponentReference: any;
  participantComponentFactory: any;
  whiteBoardComponentReference: any;
  whiteBoardComponentFactory: any;

  showInvite: Boolean = false;
  participantCards = [];
  showRenameMeetingTitle: Boolean = false;

  videoKind;
  meetingTopic;
  hostFacade;
  meetingDetails;
  otum;
  newMeeting: Boolean;
  token;
  meetingName;
  notStarted: Boolean;
  display: Boolean = true;
  audioKind;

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
    console.log(this.meetingDetails);
    console.log(this.videoKind);
    console.log(this.audioKind);
    console.log(this.newMeeting);
    console.log(this.token);
    console.log(this.appContext.currentUser);
    this.meetingName = this.meetingDetails['meetingName'];
    this.appContext.peermanager = new PeertoPeerManager(this.inject);
  }

  ngAfterViewInit() {
    this.meetingFacade = new Meeting(this.inject);
    this.appContext.peermanager = new PeertoPeerManager(this.inject);
    if (this.newMeeting == true) {
      this.startMeeting();
    } else {
      this.joinMeeting();
    }
  }


  //deprecated
  async hostJoinaMeeting() { // host refresh case... join meeting going on ..errors to be fixed..
    //  this.meetingData = await this.meetingFacade.startMeeting(this.meetingDetails, this.appContext.currentUser);
    //this.startMeeting();
  }


  async startMeeting() {
    this.api.getMeetingOTMU({ meetingUUID: this.meetingDetails['meetingUUID'] }).subscribe((data) => {
      this.otum = data['otum'];
      console.log("meetingData...", this.otum)
    });

    this.hostFacade = this.meetingFacade.getHost();
    console.log("host ..set..", this.hostFacade);

    let isInitiated: any = await this.meetingFacade.joinMeeting(this.token, this.appContext.currentUser, this.meetingDetails);
    if (isInitiated) {
      this.selfUserData = this.meetingFacade.getSelfUser();
      this.selfUserData.setAV(this.audioKind, this.videoKind == 'withVideo' ? true : false);
      this.addParticipant(this.selfUserData);

      this.meetingFacade.addMeetingPeerListener().subscribe((participantFacade: Participant) => {
        this.addParticipant(participantFacade);
        console.log("added participant card ..", participantFacade);

        this.api.getUserMeetingState(participantFacade.userUUID, this.meetingDetails['meetingUUID']).subscribe((data) => {
          console.log("********   getUserMeetingState   ******", data);
        });

        participantFacade.subscribers.push(participantFacade.onConnect().subscribe((data: any) => {
          console.log("+++ USER CONNECTED", data, participantFacade)
          // this.addParticipant(participantFacade);
        }));

        participantFacade.subscribers.push(participantFacade.userStateChangeObsListener().subscribe((data) => {
          console.log(" user state change data", data);
        }));

        participantFacade.subscribers.push(participantFacade.onDisConnect().subscribe((data: any) => {
          // data.type: disconnect, leave, p2pClosed
          // disconnect: socket.io generated when connection is broken/refreshed/network issue
          // leave: when uuser leaves explicitly
          // p2pClosed: generated by peerConnection object when p2p connection failed or disconnected.

          // this.error.showErrorMessage(`${data.type}: ${participant.userUUID}`)
          console.log("+++ disconnected", data, participantFacade)
          if (data.type != 'disconnect')
            participantFacade.reset();

          this.appContext.addLogsToUI(`Disconnected (meetingtest.comp): ${data.type} ${participantFacade.userUUID}`, true)

          // if(participant.videoEl)
          //   participant.videoEl.remove();
          // if(this.videoElements[participant.userUUID])
          //   delete this.videoElements[participant.userUUID]

          participantFacade.subscribers.map(sub => sub.unsubscribe())
        }));

      });
    }

  }


  addParticipant(participantFacade) {
    if (this.participantCards[participantFacade.getUUID()] != undefined) {
      console.log("Participant Already Exists ...");
      return;
    }
    let participantRef = this.participantsContainer.createComponent(this.participantComponentFactory).instance;
    participantRef.participantFacade = participantFacade;
    this.participantCards[participantFacade.getUUID()] = participantRef;
    this.appContext.addLogsToUI(`Got meeting peer: ${participantFacade.userUUID}`)
  }


  async joinMeeting() {
    let isJoinedMeeting = await this.meetingFacade.joinMeeting(this.token, this.appContext.currentUser, this.meetingDetails);
    this.hostFacade = this.meetingFacade.getHost();

    if (isJoinedMeeting) {
      this.meetingFacade.addMeetingPeerListener().subscribe((participantFacade: Participant) => {

        this.addParticipant(participantFacade);
        console.log("added participant card ..", participantFacade);

        participantFacade.subscribers.push(participantFacade.onDisConnect().subscribe((data: any) => {
          // data.type: disconnect, leave, p2pClosed
          // disconnect: socket.io generated when connection is broken/refreshed/network issue
          // leave: when uuser leaves explicitly
          // p2pClosed: generated by peerConnection object when p2p connection failed or disconnected.

          // this.error.showErrorMessage(`${data.type}: ${participant.userUUID}`)
          console.log("+++ disconnected", data, participantFacade)
          if (data.type != 'disconnect')
            participantFacade.reset();

          this.appContext.addLogsToUI(`Disconnected (meetingtest.comp): ${data.type} ${participantFacade.userUUID}`, true)

          // if(participant.videoEl)
          //   participant.videoEl.remove();
          // if(this.videoElements[participant.userUUID])
          //   delete this.videoElements[participant.userUUID]

          participantFacade.subscribers.map(sub => sub.unsubscribe())
        }));

      });

      this.selfUserData = await this.meetingFacade.getSelfUser();
      this.selfUserData.setAV(this.audioKind, this.videoKind == 'withVideo' ? true : false);

      this.api.getMeetingOTMU({ meetingUUID: this.meetingDetails.meetingUUID }).subscribe((data) => {
        this.otum = data['otum'];
      });

      if (this.selfUserData) {
        this.addParticipant(this.selfUserData);
        console.log("added selfuser card..")
      }
    }
  }


  close() {
    // this.hide.next({hide: "true"});
  }

  toggleScreenSharing() {
    // code Here
  }

  closeDialog() {
    this.display = false;
    // remove the dialog reference in appContext.meetingDialogArrays
  }

  showRequest() {
    this.showHostApproval = true;
  }

  goFullscreen() {
    // code here
  }



  renameMeetingTitle() {
    if (this.meetingName && this.meetingName != this.meetingDetails['meetingName']) {
      this.meetingDetails['meetingName'] = this.meetingName;
      this.showRenameMeetingTitle = false;
    }
  }

  renameMeetingTitleBox() {
    if (this.appContext.currentUser.userUUID === this.selfUserData['userUUID']) {
      this.showRenameMeetingTitle = true;
    }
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
