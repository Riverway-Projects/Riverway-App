import { Component, OnInit, ComponentFactoryResolver, ViewChild, ViewContainerRef, ElementRef, Injector } from "@angular/core";

import { ParticipantCardComponent } from "../participant-card/participant-card.component";
// import { ChatComponent } from '../chat/chat.component';
// import { WhiteboardComponent } from '../whiteboard/whiteboard.component';

import { ContextService } from "../service/context.service";
import { ApiService } from "../service/api.service";
import { RtcService } from "../service/rtc.service";

import { Meeting } from '../controller/meeting';
import { Participant } from '../controller/participant';

import { LocalmediaService } from '../service/localmedia.service';
import { BehaviorSubject } from 'rxjs';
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
  @ViewChild('meetingTopicInput') meetingTopicInput: ElementRef;
  @ViewChild('modalRoot') screenShareRef: any;
  @ViewChild('screenShareEl') screenShareElement: ElementRef;
  @ViewChild("participantsContainer", { read: ViewContainerRef }) participantsContainer;
  
  moment = moment;
  Number = Number;
  listenForView = new BehaviorSubject("");

  meetingFacade: any;
  localMedia: any;
  myLocalStream: MediaStream;

  meetingTopic = '';
  muteAudio: Boolean = false;

  sliders: any = ['a'];

  display = true; // whether the dialog is open
  showShare = false; // show share screen
  awaitConfirmation = false;
  awaitConfirmationMsg = {
    main: 'Awaiting Confirmation',
    sub: 'Please wait while the host approves your request.'
  };
  requestor = {};
  meetingUUID;
  meetingData: any = {}
  meetingCreatedTS;
  requestsList = {};
  requestsListLength = 0;
  waitInterval;
  meetingDetailsInteval = null;
  
  join = false;
  restart = false;
  initiated = false;
  notStarted = false;
  showRequests = false;
  isBeingRestarted = false;
  isDisabledJoinMeetBtn = false;
  showCreateMeetingTopic = false;
  isDisabledCreateMeetBtn = false;
  sharescreen_showJoinRequests = false;

  meetingComponentReference;
  chatComponentReference;
  whiteBoardComponentReference;

  meetingComponentFactory;
  chatComponentFactory;
  whiteBoardComponentFactory;

  maxMinWindow: any;
  participants = {};
  subscribers = [];
  isMaximised = false;
  retryJoinBtn = false;
  showJoinMeetingBox = false;

  isConfirmUnmute = false;
  typeOfUnmute = 'Video'

  // 0 not sharing, 1 sharing, 2 sharing disabled
  isScreenSharing = 0;
  isWhiteBoardSharing = 0;

  screenShareContainerRef;
  currentUserRef;

  screenSharedBy: any = {};
  participantsSpeakings = [];
  isFullScreen = false;
  showRenameMeetingTitle = false;
  showToolTipScreenShare = 0;

  constructor(
    private resolver: ComponentFactoryResolver,
    public appContext: ContextService,
    private api: ApiService,
    // private event: EventService,
    private rtc: RtcService,
    public inject: Injector
  ) {
    this.localMedia = inject.get(LocalmediaService);
    // this.dialogHTML = htmlRef.nativeElement;
    // this.meetingComponentFactory = this.resolver.resolveComponentFactory(MeetingComponent);
    // this.chatComponentFactory = this.resolver.resolveComponentFactory(ChatComponent);
    // this.whiteBoardComponentFactory = this.resolver.resolveComponentFactory(WhiteboardComponent);
  }

  ngOnInit() { }

  async startMeeting(videoKind: string) {

    this.meetingFacade = new Meeting(this.inject);

    this.myLocalStream = this.localMedia.getMedia(!this.muteAudio, videoKind);

    // this.api.createMeeting(this.meetingTopic).subscribe((meeting: any) => { });

    let meetingData: any = await this.meetingFacade.createMeeting(this.meetingTopic, this.appContext.currentUser);
    let isInitiated: any = await this.meetingFacade.initMeeting();

    if (isInitiated) {
      let selfUserData = this.meetingFacade.getSelfUser();

      let compFactory = this.resolver.resolveComponentFactory(ParticipantCardComponent);
      let participantSliderRef = this.participantsContainer.createComponent(compFactory).instance;
      participantSliderRef.participantProp = JSON.parse(JSON.stringify(selfUserData.participant));
      // participantSliderRef.onTracks

      this.meetingFacade.addMeetingPeerListener().subscribe((participantProperties: Participant) => {
        let participantUI = this.addParticipant(participantProperties);
        // this.appContext[meetingUUID]['allParticipants'][participantProperties['userUUID']] = participantProperties;
        // participantUI = participant;
      });
    }

    // this.meetingFacade.addMeetingPeerListener().subscribe((participant:Participant) => {
    //initiate peer connection to the new user.
    // This is A.  Trigger for B and Trigger for C.
    //   console.log("participant ..",participant);
    //   participant.onTrack().subscribe((rstream) => { })
    // })

    // createParticipantUI Compoenent Dyanamically.
    // participatnUI[selfuserId] = participantUI;
    //show the track for self user.
    // });
  }

  ngAfterViewInit() {
    this.listenForView.next("viewready");
  }

  addParticipant(participantProperties) {
    let compFactory = this.resolver.resolveComponentFactory(ParticipantCardComponent);
    let participantSliderRef = this.participantsContainer.createComponent(compFactory).instance;
    participantSliderRef.participantProp = JSON.parse(JSON.stringify(participantProperties));
    participantSliderRef.initOntrack();
    return participantSliderRef;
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

  joinMeeting(flag: string) {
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

}