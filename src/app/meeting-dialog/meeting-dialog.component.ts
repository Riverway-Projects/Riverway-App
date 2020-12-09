import { Component, OnInit, ComponentFactoryResolver, ViewChild, ViewContainerRef, ElementRef, Injector } from "@angular/core";

// import { MeetingComponent } from "./../meeting/meeting.component";
// import { ChatComponent } from '../chat/chat.component';
// import { WhiteboardComponent } from '../whiteboard/whiteboard.component';

import { ContextService } from "../service/context.service";
import { ApiService } from "../service/api.service";
import { RtcService } from "../service/rtc.service";
// import { EventService } from "./../service/event.service";

import { Meeting } from '../controller/meeting';
import { LocalmediaService } from '../service/localmedia.service';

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

  meetingFacade: any;
  localMedia: any;
  myLocalStream: MediaStream;

  meetingTopic = '';
  muteAudio: Boolean = false;

  display = true; // whether the dialog is open
  showShare = false; // show share screen
  awaitConfirmation = false;
  awaitConfirmationMsg = {
    main: 'Awaiting Confirmation',
    sub: 'Please wait while the host approves your request.'
  };
  notStarted = false;
  requestor = {};
  join = false;
  showCreateMeetingTopic = false;
  meetingUUID;
  initiated: false;
  restart: false;
  isBeingRestarted: false;
  isDisabledCreateMeetBtn = false;
  isDisabledJoinMeetBtn = false;
  meetingData: any = {}
  meetingCreatedTS;
  showRequests = false;
  sharescreen_showJoinRequests = false;
  requestsList = {};
  requestsListLength = 0;
  waitInterval;
  meetingDetailsInteval = null;

  meetingComponentReference;
  chatComponentReference;
  whiteBoardComponentReference;

  meetingComponentFactory;
  chatComponentFactory;
  whiteBoardComponentFactory;

  isMaximised = false;
  maxMinWindow: any;
  showJoinMeetingBox = false;
  participants = {};
  retryJoinBtn = false;
  subscribers = [];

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

  startMeeting(videoKind: string) {
    this.meetingFacade = new Meeting(this.inject);

    this.myLocalStream = this.localMedia.getMedia(!this.muteAudio, videoKind);

    // this.api.createMeeting(this.meetingTopic).subscribe((meeting: any) => { });

    this.meetingFacade.startMeeting(this.meetingTopic, this.myLocalStream, this.appContext['currentUser']).subscribe((meetingData) => {
      this.meetingFacade.initMeeting(this.appContext['currentUser'], meetingData);

      // this.meetingFacade.addMeetingPeerListener().subscribe((participant:Participant) => {
        //initiate peer connection to the new user.
        // This is A.  Trigger for B and Trigger for C.
      //   console.log("participant ..",participant);
      //   participant.onTrack().subscribe((rstream) => { })
      // })

      // createParticipantUI Compoenent Dyanamically.
      // participatnUI[selfuserId] = participantUI;
      //show the track for self user.
    });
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