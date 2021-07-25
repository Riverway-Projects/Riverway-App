import { Component, OnInit, ComponentFactoryResolver, ViewChild, ViewContainerRef, ElementRef, Injector, ApplicationRef } from "@angular/core";
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { Platform } from '@angular/cdk/platform';

import { ParticipantCardComponent } from "../participant-card/participant-card.component";
import { ChatComponent } from '../chat/chat.component';
// import { WhiteboardComponent } from '../whiteboard/whiteboard.component';

import { ContextService } from "../service/context.service";
import { ApiService } from "../service/api.service";
import { LoggerService } from '../service/logger/logger.service';
import { ErrorService } from "../service/error.service";
import { CommonService } from "../service/common.service";

import { Meeting } from '../controller/meeting';
import { SelfUser } from '../controller/selfuser';
import { Participant } from '../controller/participant';
import { PeertoPeerManager } from '../controller/peertopeermanager';

import { LocalmediaService } from '../service/localmedia.service';

import * as _ from 'lodash';
// import debounce from "lodash/debounce";
import * as $ from "jquery";
import * as moment from 'moment';

@Component({
  selector: "app-meeting-dialog",
  templateUrl: "./meeting-dialog.component.html",
  styleUrls: ["./meeting-dialog.component.scss"],
})

export class MeetingDialogComponent implements OnInit {

  @ViewChild("meetingDialog", { read: ViewContainerRef }) meetingDialog: any;
  @ViewChild("divVideoContainer", { static: true }) gallery: ElementRef;
  @ViewChild("videoWrapper", { read: ViewContainerRef }) videoWrapper: any;

  @ViewChild("chatContainer", { read: ViewContainerRef }) chatContainer: any;
  @ViewChild("participantsContainer", { read: ViewContainerRef }) participantsContainer: any;
  // @ViewChild("whiteBoardContainer", { read: ViewContainerRef }) whiteBoardContainer: any;

  @ViewChild('modalRoot') screenShareRef: any;

  moment = moment;
  Number = Number;
  Object = Object;

  localMedia: any;
  meetingFacade: any;
  selfUserData: SelfUser;
  muteAudio: Boolean = false;
  totalChatCount: number = 0;
  showJoinRequests: Boolean = false;
  showHostApproval: Boolean = false;

  chatComponentFactory: any;
  chatComponentReference: any;
  meetingComponentFactory: any;
  meetingComponentReference: any;
  participantComponentFactory: any;
  whiteBoardComponentReference: any;
  whiteBoardComponentFactory: any;

  showInvite: Boolean = false;
  leaveMeeting: Boolean = false;
  showRenameBox: Boolean = false;

  rename: string;
  renameUUID: string;

  participantCards = [];
  participantDynRefs = {};
  showRenameMeetingTitle: Boolean = false;

  otum: string;
  token: string;
  audioKind: Boolean;
  videoKind: string;
  meetingDetails: any;
  newMeeting: Boolean;
  meetingName: string;
  windowResize: string;

  hostFacade: any;
  approvalTimeout: any;

  notStarted: Boolean;
  display: Boolean = false;
  showconfirm: Boolean = true;
  isLandscapeMobileView: Boolean = false;

  isMaximized = false;
  myTime = {};
  chatMembers = [];
  subscribers = [];
  currentUser: any = {
    translate: ""
  };
  hostUnmuteVisible: Boolean = false

  // private videoCount: number = 9;
  // private videoAlignCount: number = 9;
  // private containerName: string = "";
  // private screenWidth: number = 0;
  // private screenHeight: number = 0;
  // private videoIndex: number = 0;
  // private container: any;

  constructor(
    public resolver: ComponentFactoryResolver,
    public appContext: ContextService,
    private error: ErrorService,
    private api: ApiService,
    private common: CommonService,
    private app: ApplicationRef,
    private logger: LoggerService,
    private inject: Injector,
    private breakpointObserver: BreakpointObserver,
    public platform: Platform
  ) {
    this.localMedia = inject.get(LocalmediaService);
    this.participantComponentFactory = this.resolver.resolveComponentFactory(ParticipantCardComponent);
    // this.whiteBoardComponentFactory = this.resolver.resolveComponentFactory(WhiteboardComponent);


  }

  ngOnInit() {
    this.meetingName = this.meetingDetails['meetingName'];
    this.appContext.peermanager = new PeertoPeerManager(this.inject);

    this.meetingFacade = new Meeting(this.inject);
    /*this.meetingFacade.renameMeetingTitleListen().subscribe((meetingData) => {
      if (meetingData.meetingUUID == this.meetingUUID) {
        this.appContext.currentMeeting['meetingName'] = meetingData['meetingName'];
        this.meetingDetails['meetingName'] = meetingData['meetingName'];
      }
    });*/

    if (this.appContext.currentUser['userUUID'] == this.meetingDetails['createdby']) {
      this.showconfirm = false;
    }

    this.common.hostWantsTounMuteObs.subscribe((data: any) => {
      if(data.fromRTC && !data.state.micActive) {
        this.hostUnmuteVisible = true
      }
    })

    // let max = 4;
    // let i = 1;

    // let interval = setInterval(() => {
    //   if(i == max) {
    //     clearInterval(interval)
    //     return;
    //   }
    //   this.testAddSelfCardUI();
    //   i++
    // }, 1000)
  }

  ngAfterViewInit() {
    try {
      this.currentUser['userUUID'] = this.appContext.currentUser['userUUID'];
      this.chatComponentFactory = this.resolver.resolveComponentFactory(ChatComponent);
      this.chatComponentReference = this.chatContainer.createComponent(this.chatComponentFactory).instance;
      this.chatComponentReference.initializeChatHandler(this);

      this.chatComponentReference.chatUser = "everyone";
      this.chatComponentReference.chatUserselected = "everyone";
      this.chatComponentReference.selectedChatUser = "Select User";
      this.chatComponentReference.loadChatHistory();

      if (window.innerWidth > 1090) {
        setTimeout(() => {
          let offset = $(".meeting-dialog-close-icon").offset();
          if (offset)
            this.chatComponentReference.chatWindow.nativeElement.style.transform = `translate3d(${offset.left + 65}px, 10%, 0px)`;
        }, 1000);
      }

      this.appContext.peermanager = new PeertoPeerManager(this.inject);
      if (this.newMeeting == true) {
        this.startMeeting();
      } else {
        this.joinMeeting();
      }

      // setTimeout(() => {
      //   let dialog = this.meetingDialog._lContainer[0][0].children[0].children[0];
      //   this.screenWidth = dialog.clientWidth;
      //   this.screenHeight = dialog.clientHeight;
      //   let videoCnt = this.videoCount > this.videoAlignCount ? this.videoAlignCount : this.videoCount;

      //   document.getElementById("temp").innerHTML = "divContainer1" + "," + videoCnt + "," + this.screenWidth + "," + this.screenHeight;
      // }, 1000);
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside ngAfterViewInit() in meeting-dialog.component", error, this.meetingDetails.meetingUUID);
    }

    $(document).delegate(".p-dialog-header-maximize", 'click', (event) => {
      if ($(event.currentTarget).find('.pi-window-maximize').length) {
        this.isMaximized = false
      } else {
        this.isMaximized = true;
      }
    })
  }

  allowHost(type) {
    if(type == 'allow')
      this.common.hostWantsTounMuteObs.next({ stats: type,  toggleType: 'audio' })
    
    this.hostUnmuteVisible = false
  }

  async startMeeting() {
    try {
      this.hostFacade = this.meetingFacade.getHost();
      console.log("host ..set..", this.hostFacade);

      let isInitiated: any = this.meetingFacade.joinMeeting(this.token, this.appContext.currentUser, this.meetingDetails);
      if (isInitiated) {
        this.meetingOperation('started');
      }
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside startMeeting() in meeting-dialog.component", error, this.meetingDetails.meetingUUID);
    }
  }


  addParticipant(participantFacade: any) {
    try {
      if (this.participantCards[participantFacade.getUUID()]) {
        this.participantCards[participantFacade.getUUID()].participantFacade = participantFacade;

        if (!participantFacade.isSelf())
          this.participantCards[participantFacade.getUUID()].createObservers(this.meetingFacade)
        return;
      }

      // this.addVideoControls(participantFacade);

      let isSelf = participantFacade.participant.userUUID == this.appContext.currentUser.userUUID ? "(Self-card)" : "";
      this.logger.info("UI", `Participant=>"${participantFacade.participant.userName}"${isSelf} Added to 
    meeting=>"${this.meetingDetails.meetingName}" UI for user=>"${this.appContext.currentUser.userName}"`,
        { meetingData: this.meetingDetails, participantData: participantFacade.participant, currentUser: this.appContext.currentUser },
        this.meetingDetails['meetingUUID']);
      // this.calculateConstraint();

      let participantDyRef = this.participantsContainer.createComponent(this.participantComponentFactory);
      let participantRef = participantDyRef.instance
      this.participantDynRefs[participantFacade.getUUID()] = participantDyRef;
      participantRef.participantFacade = participantFacade;
      this.participantCards[participantFacade.getUUID()] = participantRef;

      if (participantFacade.participant.userUUID == this.appContext.currentUser.userUUID) {
        // this.setChatDefaults(participantFacade, participantRef);
        participantRef.participant = this.currentUser;
      } else {
        this.chatMembers.push(participantFacade);
      }
      participantRef.initMeetingDialogHandler(this);

      if (!participantFacade.isSelf())
        participantRef.createObservers(this.meetingFacade);
      this.appContext.addLogsToUI(`Got meeting peer: ${participantFacade.userUUID}`)

      this.windowResize = "default";
      this.updateParticipantCardUI();

      if (participantFacade.isSelf()) {
        this['selfFacade'] = participantFacade
      }

      this.keyBoardShortcuts();
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside addParticipant() in meeting-dialog.component", { error: error, participant: participantFacade }, this.meetingDetails.meetingUUID);
    }
  }


  async joinMeeting() {
    try {
      let isJoinedMeeting = this.meetingFacade.joinMeeting(this.token, this.appContext.currentUser, this.meetingDetails);
      this.hostFacade = this.meetingFacade.getHost();

      if (isJoinedMeeting) {
        this.meetingOperation('joined');
      }
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside joinMeeting() in meeting-dialog.component", error);
    }
  }


  async meetingOperation(type: string) {
    try {
      this.appContext['currentMeeting'] = this.meetingDetails;
      let isHost = this.appContext.currentUser.userUUID == this.meetingDetails.createdby ? '(Host)' : "";

      if (type == 'joined' && !isHost) {
        // this.subscribers.push(
        this.meetingFacade.verifyMeetinTokenObs.subscribe(data => {
          if (data['status']) {
            this.meetingFacade.makeJoinRequest(data => {
              console.log("+++ MAKE JOIN", data)
            }, this.meetingDetails['meetingUUID']);
          }
        })
        // )

        this.meetingFacade.approvalStatusListener().subscribe(data => {
          if (data.cstatus === 'approved') {
            this.showconfirm = false;
            this.display = true;
            clearTimeout(this.approvalTimeout);

            this.meetingflow(type);
            this.participantOperation();
          }
        })
      } else { // Host case
        this.showconfirm = false;
        this.display = true;
        clearTimeout(this.approvalTimeout);
        this.meetingflow(type);
        this.participantOperation();
      }

    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside meetingOperation() in meeting-dialog.component", error, this.meetingDetails.meetingUUID);
    }
  }


  async meetingflow(type: string) {
    try {
      let isHost = this.appContext.currentUser.userUUID == this.meetingDetails.createdby ? '(Host)' : "";

      this.approvalTimeout = setTimeout(() => {
        this.logger.info("UI", `User=>"${this.appContext.currentUser['userName']}" is awaiting host confiration for meeting=>"${this.meetingDetails.meetingName}"`,
          { currentUser: this.appContext.currentUser, meetingDetails: this.meetingDetails });
      }, 1000);

      this.selfUserData = await this.meetingFacade.getSelfUser();
      this.logger.info("UI", `User=>"${this.appContext.currentUser.userName}"${isHost} ${type} the meeting=>"${this.meetingDetails.meetingName}"`,
        { CurrentUser: this.appContext.currentUser, meetingDetails: this.meetingDetails }, this.meetingDetails['meetingUUID']);

      this.meetingFacade.requestQueueListListener().subscribe(data => {
        console.log("...........user ..", data)
      })

      this.selfUserData.setAV(this.audioKind, this.videoKind == 'withVideo' ? true : false);
      this.currentUser = this.selfUserData[Object.keys(this.selfUserData)[0]];

      this.api.getMeetingOTMU({ meetingUUID: this.meetingDetails.meetingUUID }).subscribe((data) => {
        this.otum = data['otum'];
      });


      if (window.innerWidth < 800) {
        setTimeout(() => {
          $("#meeting-dialog .p-dialog-header-maximize-icon").click();
          if (this.platform.ANDROID || this.platform.IOS) {
            this.appContext.isMobile = true;
          }
        }, 0);
      }

      // if (this.appContext.currentUser.userUUID == this.meetingDetails.createdby) {
      this.addParticipant(this.selfUserData);
      // }
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside meetingflow() in meeting-dialog.component", error, this.meetingDetails.meetingUUID);
    }
  }


  participantOperation() {
    try {
      this.subscribers.map(s => s && s.unsubscribe())
      this.subscribers.push(this.meetingFacade.addMeetingPeerListener().subscribe((participantFacade: Participant) => {
        console.log(`[peerConnection][${participantFacade.userUUID}][Mdialog] Got new participantFacade of ${participantFacade.userName}`, participantFacade);
        if (this.meetingFacade?.meetingData?.meetingUUID == participantFacade.meetingUUID) {
          this.addParticipant(participantFacade);

          // participantFacade.subscribers.push(participantFacade.onTrack().subscribe((rstream: any) => {
          //   this.logger.error("UI", "+++ USER onTrack stream", { stream: rstream, participant: participantFacade }, this.meetingFacade.meetingData.meetingUUID)
          // }));

          // participantFacade.subscribers.push(participantFacade.onRename().subscribe((data: any) => {
          // Code here
          // }));

          participantFacade.subscribers.push(participantFacade.userStateChangeObsListener().subscribe((data: any) => {
            if (data.type == "name-change" && participantFacade.userUUID == data.userUUID) {
              participantFacade.participant.userName = data.state.userName;
            }

            if (data.type == "meeting-update") {
              this.meetingFacade.meeting.meetingName = data.state.meetingName;
              this.appContext.currentMeeting.meetingName = data.state.meetingName;
              // this.appContext.showSnackBar('success', `Host Updated the Meeting Name`, 2000);
            }
          }))

          participantFacade.subscribers.push(participantFacade.onConnect().subscribe((data: any) => {
            console.log(`[peerConnection][${participantFacade.userUUID}][Mdialog] ${participantFacade.userName} connected`, participantFacade);
            if (this.myTime[participantFacade.userUUID]) {
              clearTimeout(this.myTime[participantFacade.userUUID]);
            }
          }));

          participantFacade.subscribers.push(participantFacade.onDisConnect().subscribe((data: any) => {
            // data.type: disconnect, leave, p2pClosed
            // disconnect: socket.io generated when connection is broken/refreshed/network issue
            // leave: when uuser leaves explicitly
            // p2pClosed: generated by peerConnection object when p2p connection failed or disconnected.

            if (this.meetingFacade.meetingData.meetingUUID == data.meetingUUID) {
              this.error.showErrorMessage(`${participantFacade.participant.userName} left !`)

              if (this.appContext.screenshareStream && this.appContext.screenshareStream.user) {
                if (this.appContext.screenshareStream.user.userUUID == participantFacade.userUUID) {
                  this.appContext.screenshareStream = null
                }
              }

              this.logger.info("UI", `User=>"${participantFacade.participant.userName}" left from Meeting=>"${this.meetingDetails.meetingName}"`,
                { meetingData: this.meetingDetails, participantData: participantFacade.participant, currentUser: this.appContext.currentUser }, this.meetingDetails['meetingUUID']);

              this.appContext.addLogsToUI(`left : ${data.type} ${participantFacade.userUUID}`, true)

              this.participantDynRefs[participantFacade.userUUID].destroy()
              delete this.participantDynRefs[participantFacade.userUUID]
              delete this.participantCards[participantFacade.userUUID];
              this.chatMembers = _.filter(this.chatMembers, function (participant, index) {
                return participant.userUUID != participantFacade.userUUID;
              });
              this.meetingFacade.cleanUp(participantFacade.userUUID);
              this.updateParticipantCardUI();
            }
          }));

          participantFacade.subscribers.push(participantFacade.onMeetingEndObs().subscribe((data: any) => {
            // data.type: disconnect, leave, p2pClosed
            // disconnect: socket.io generated when connection is broken/refreshed/network issue
            // leave: when uuser leaves explicitly
            // p2pClosed: generated by peerConnection object when p2p connection failed or disconnected.

            if (this.meetingFacade.meetingData.meetingUUID == data.meetingUUID) {
              this.error.showErrorMessage(`${participantFacade.participant.userName} ended meeting !`)

              if (this.appContext.screenshareStream && this.appContext.screenshareStream.user) {
                if (this.appContext.screenshareStream.user.userUUID == participantFacade.userUUID) {
                  this.appContext.screenshareStream = null
                }
              }

              this.logger.info("UI", `User=>"${participantFacade.participant.userName}" ended the Meeting=>"${this.meetingDetails.meetingName}"`,
                { meetingData: this.meetingDetails, participantData: participantFacade.participant, currentUser: this.appContext.currentUser }, this.meetingDetails['meetingUUID']);

              Object.keys(this.participantDynRefs).map(userUUID => {
                this.participantDynRefs[userUUID].destroy()
                delete this.participantDynRefs[userUUID]
                delete this.participantCards[userUUID];
              })

              this.meetingFacade.fullCleanUp();
              this.display = false;
            }
          }));
        }
      }))
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside participantOperation() in meeting-dialog.component", error, this.meetingDetails.meetingUUID);
    }
  }


  privateChat(chatTo: string) {
    if (chatTo != this.currentUser['userUUID']) {
      if (!this.chatComponentReference.showChatWindow) {
        this.chatComponentReference.showChatWindow = !this.chatComponentReference.showChatWindow;
        setTimeout(() => {
          $("#collapseExample .mat-form-field-wrapper").addClass("padding-bottom-0");
          if (!$(this.chatComponentReference.chatWindow.nativeElement).find('.fa-check-square-o').length) {
            $(this.chatComponentReference.chatWindow.nativeElement).find('.mat-select-value-text').prepend('<i class="fa fa-check-square-o"></i>');
          }
          if (window.innerWidth < 680) {
            this.chatComponentReference.fullScreenMode();
          }
        }, 300)

        setTimeout(() => {
          $(this.chatComponentReference.chatWindow.nativeElement).find(".separator").not(':first').hide();
        }, 100)
      }
      this.chatComponentReference.chatUser = chatTo;
      this.chatComponentReference.selectedChatUser = this.participantCards[chatTo].participant.userName;
      this.chatComponentReference.chatUserselected = null;
      this.chatComponentReference.loadChatHistory();
    }
  }


  retryJoinMeeting() {
    this.joinMeeting();
  }


  onResizeEnd(type: string) {
    this.windowResize = "manual";
    setTimeout(() => {
      this.updateParticipantCardUI();
    }, 100)

    // const debouncedRecalculateLayout = debounce(this.recalculateLayout, 50);
    // debouncedRecalculateLayout();

    this.logger.info("UI", `User=>"${this.appContext.currentUser['userName']}" ${type} the meeting-dialog => "${this.meetingDetails.meetingName}"`,
      { currentUser: this.appContext.currentUser, meetingDetails: this.meetingDetails }, this.meetingDetails.meetingUUID);
  }


  testAddSelfCardUI() {
    let participantFacade = this['selfFacade'];
    let participantRef = this.participantsContainer.createComponent(this.participantComponentFactory).instance;
    participantRef.participantFacade = participantFacade;

    this.participantCards.push(participantRef);
    participantRef.initMeetingDialogHandler(this);

    this.windowResize = "default";
    this.updateParticipantCardUI();
  }


  chatIconRepositionToCenter() {
    setTimeout(() => {
      if (document.querySelectorAll('.sharing-container').length) {
        let midPosition = (document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 2) - 40;
        let translateValue = `translate(0px, ${midPosition}px)`;

        $("#meeting-dialog .chat-icon").css("transform", translateValue);
      }
    }, 0);
  }


  updateParticipantCardUI() {
    return
    try {
      var participants = Object.keys(this.participantCards);

      if (participants) {
        if (this.platform.ANDROID || this.platform.IOS) {
          this.breakpointObserver.observe([
            Breakpoints.Web,
            Breakpoints.Tablet,
            Breakpoints.Handset,
          ]).subscribe(result => {
            if (result.matches) {
              if (result.breakpoints["(max-width: 599.99px) and (orientation: portrait)"]) {
                this.isLandscapeMobileView = false;

                setTimeout(() => {
                  let calculatedHeight = $("#meeting-dialog .p-dialog").height() - $("#meeting-dialog .control-panel").height();
                  let calculatedWidth = $("#meeting-dialog .p-dialog").width();

                  $("#meeting-dialog .p-dialog-content").width($("#meeting-dialog .p-dialog").width());
                  $("#meeting-dialog .sharing-container").css({ "margin-left": "initial", "width": calculatedWidth, "height": calculatedHeight });
                  this.mobilePortraitCardUI(participants);
                  this.chatIconRepositionToCenter();
                }, 50)
              } else if (window.innerWidth < 800 && result.breakpoints["(max-width: 959.99px) and (orientation: landscape)"]) {
                this.isLandscapeMobileView = true;

                setTimeout(() => {
                  let landscapeControlWidth = $('.landscape-controls').width();
                  let calculatedWidth = $("#meeting-dialog .p-dialog").width() - landscapeControlWidth;
                  let containerHeigth = $("#meeting-dialog .p-dialog-resizable").height();

                  $("#meeting-dialog .p-dialog-content").width($("#meeting-dialog .p-dialog").width());
                  $("#meeting-dialog .sharing-container").css({
                    "margin-left": landscapeControlWidth, "width": calculatedWidth, "height": containerHeigth
                  });

                  this.mobileLandscapeCardUI(participants);
                  this.chatIconRepositionToCenter();
                }, 50)
              } else {
                setTimeout(() => {
                  let calculatedHeight = $("#meeting-dialog .p-dialog").height() - $("#meeting-dialog .control-panel").height();
                  let calculatedWidth = $("#meeting-dialog .p-dialog").width();

                  $("#meeting-dialog .p-dialog-content").width($("#meeting-dialog .p-dialog").width());
                  $("#meeting-dialog .sharing-container").css({ "margin-left": "initial", "width": calculatedWidth, "height": calculatedHeight });

                  this.isLandscapeMobileView = false;
                  this.desktopCardUI(participants);
                  this.chatIconRepositionToCenter();
                }, 50);
              }
            }
          });
        } else {
          setTimeout(() => {
            this.isLandscapeMobileView = false;
            this.desktopCardUI(participants);
            this.chatIconRepositionToCenter();
          }, 0);
        }
      } else {
        this.logger.error("UI", `Participants Object is null inside updateParticipantCardUI() in meeting-dialog.component for 
        User=>'${this.appContext.currentUser['userName']}' in meeting => '${this.meetingDetails.meetingName}'`, {}, this.meetingDetails.meetingUUID);
      }
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside updateParticipantCardUI() in meeting-dialog.component", error, this.meetingDetails.meetingUUID);
    }
  }


  desktopCardUI(participants) {
    try {
      if (participants.length == 1) {
        $("#meeting-dialog").find('app-participant-card').css({
          'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'],
          'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight']
        });
        /*setTimeout(() => {
          $("#meeting-dialog .participant-video, .default-user-img").css({
            'width': "40%",
            'height': "40%"
          });
        }, 0)*/
      } else if (participants.length == 2) {
        $("#meeting-dialog app-participant-card")
          .css({
            'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'],
            'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 2
          });
      } else if (participants.length == 3 || participants.length == 4) {
        if (this.windowResize == "default") {
          $("#meeting-dialog .p-dialog").css({ 'width': '430px' });
        }

        $("#meeting-dialog .p-dialog .p-dialog-content, .sharing-container").width($("#meeting-dialog .p-dialog").width());

        $("#meeting-dialog app-participant-card")
          .css({
            'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'] / 2,
            'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 2
          });
      } else if (participants.length == 5 || participants.length == 6) {
        if (this.windowResize == "default") {
          $("#meeting-dialog .p-dialog").css({ 'width': '650px' });
        }

        $("#meeting-dialog .p-dialog .p-dialog-content, .sharing-container").width($("#meeting-dialog .p-dialog").width());
        $("#meeting-dialog app-participant-card")
          .css({
            'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'] / 3,
            'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 2
          });
      } else if (participants.length > 6 && participants.length < 10) {
        if (this.windowResize == "default") {
          $("#meeting-dialog .p-dialog").css({ 'width': '650px' });
        }

        $("#meeting-dialog .p-dialog .p-dialog-content, .sharing-container").width($("#meeting-dialog .p-dialog").width());
        $("#meeting-dialog app-participant-card")
          .css({
            'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'] / 3,
            'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 3
          });
      } else if (participants.length > 9 && participants.length < 13) {
        if (this.windowResize == "default") {
          $("#meeting-dialog .p-dialog").css({ 'width': '650px' });
        }

        $("#meeting-dialog app-participant-card")
          .css({
            'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'] / 3,
            'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 4
          });
      } else if (participants.length > 12 && participants.length < 17) {
        if (this.windowResize == "default") {
          $("#meeting-dialog .p-dialog").css({ 'width': '840px' });
        }

        $("#meeting-dialog .p-dialog .p-dialog-content, .sharing-container").width($("#meeting-dialog .p-dialog").width());
        $("#meeting-dialog app-participant-card")
          .css({
            'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'] / 4,
            'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 4
          });
      } else if (participants.length > 16 && participants.length < 21) {
        if (this.windowResize == "default") {
          $("#meeting-dialog .p-dialog").css({ 'width': '960px' });
        }

        $("#meeting-dialog .p-dialog .p-dialog-content, .sharing-container").width($("#meeting-dialog .p-dialog").width());
        $("#meeting-dialog app-participant-card")
          .css({
            'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'] / 5,
            'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 4
          });
      } else if (participants.length > 20 && participants.length < 24) {
        $("#meeting-dialog .p-dialog").css({ 'width': '1240px' });
        $("#meeting-dialog .p-dialog .p-dialog-content, .sharing-container").width($("#meeting-dialog .p-dialog").width());

        $("#meeting-dialog app-participant-card")
          .css({
            'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'] / 6,
            'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 4
          });
      } else if (participants.length > 24 && participants.length < 29) {
        $("#meeting-dialog .p-dialog").css({ 'width': '1240px', 'height': '650px' });
        $("#meeting-dialog .p-dialog .p-dialog-content, .sharing-container").width($("#meeting-dialog .p-dialog").width());

        $("#meeting-dialog app-participant-card")
          .css({
            'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'] / 7,
            'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 4
          });
      }

      let widthHeightStats = {
        "participants-length": participants.length,
        "sharing-container-width": $(".sharing-container").width(),
        "sharing-container-height": $(".sharing-container").height(),
        "meeting-control-panel-height": $(".control-panel").height(),

        "meeting-dialog .p-dialog width": $("#meeting-dialog .p-dialog").width(),
        "meeting-dialog .p-dialog height": $("#meeting-dialog .p-dialog").height(),

        "app-participant-card-width": $('#meeting-dialog app-participant-card').width(),
        "app-participant-card-height": $('#meeting-dialog app-participant-card').height(),
      };

      this.logger.info("UI", `Updated desktopCardUI Grid UI with participants-count=>${participants.length} to 
      User=>"${this.appContext.currentUser['userName']}" for the meeting-dialog => "${this.meetingDetails.meetingName}"`,
        { currentUser: this.appContext.currentUser, meetingDetails: this.meetingDetails, widthHeightStats: widthHeightStats }, this.meetingDetails.meetingUUID);
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside desktopCardUI() in meeting-dialog.component", error, this.meetingDetails.meetingUUID);
    }
  }


  mobilePortraitCardUI(participants) {
    try {
      if (participants.length == 1) {
        $('#meeting-dialog app-participant-card').css({
          'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'],
          'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight']
        });
      } else if (participants.length == 2) {
        $('#meeting-dialog app-participant-card').css({
          'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'],
          'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 2
        });
      } else if (participants.length == 3 || participants.length == 4) {
        $('#meeting-dialog app-participant-card').css({
          'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'] / 2,
          'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 2
        });
      } else if (participants.length == 5 || participants.length == 6) {
        $('#meeting-dialog app-participant-card').css({
          'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'] / 2,
          'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 3
        });
      } else if (participants.length >= 7) {
        $('#meeting-dialog app-participant-card').css({
          'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'] / 2,
          'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 4
        });
      }

      let widthHeightStats = {
        "participants-length": participants.length,
        "sharing-container-width": $(".sharing-container").width(),
        "sharing-container-height": $(".sharing-container").height(),
        "meeting-control-panel-height": $(".control-panel").height(),

        "meeting-dialog .p-dialog width": $("#meeting-dialog .p-dialog").width(),
        "meeting-dialog .p-dialog height": $("#meeting-dialog .p-dialog").height(),

        "app-participant-card-width": $('#meeting-dialog app-participant-card').width(),
        "app-participant-card-height": $('#meeting-dialog app-participant-card').height(),
      };

      if ($("#meeting-dialog .p-dialog").width() > $("#meeting-dialog .p-dialog").height() || $("#meeting-dialog .p-dialog").height() < 400) {
        widthHeightStats["p-dialog-height-mismatch"] = true;

        this.logger.info("UI", `p-dialog-height-mismatch during mobilePortraitCardUI Grid UI to User=>"${this.appContext.currentUser['userName']}" for the meeting-dialog => "${this.meetingDetails.meetingName}"`,
          { widthHeightStats: widthHeightStats }, this.meetingDetails.meetingUUID);

        this.windowResize = "default";
        this.updateParticipantCardUI();
      }

      this.logger.info("UI", `Updated mobilePortraitCardUI Grid UI with participants-count=>${participants.length} to 
      User=>"${this.appContext.currentUser['userName']}" for the meeting-dialog => "${this.meetingDetails.meetingName}"`,
        { currentUser: this.appContext.currentUser, meetingDetails: this.meetingDetails, widthHeightStats: widthHeightStats },
        this.meetingDetails.meetingUUID);
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside mobilePortraitCardUI() in meeting-dialog.component", error, this.meetingDetails.meetingUUID);
    }
  }


  mobileLandscapeCardUI(participants) {
    try {
      if (participants.length == 1) {
        $('#meeting-dialog app-participant-card').css({
          'width': document.querySelectorAll('.sharing-container')[0]['offsetWidth'] - 2,
          'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight']
        });
      } else if (participants.length == 2) {
        $('#meeting-dialog app-participant-card').css({
          'width': (document.querySelectorAll('.sharing-container')[0]['offsetWidth'] - 2) / 2,
          'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight']
        });
      } else if (participants.length == 3) {
        $('#meeting-dialog app-participant-card').css({
          'width': (document.querySelectorAll('.sharing-container')[0]['offsetWidth'] - 2) / 2,
          'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 2
        });
      } else if (participants.length == 4) {
        $('#meeting-dialog app-participant-card').css({
          'width': (document.querySelectorAll('.sharing-container')[0]['offsetWidth'] - 2) / 2,
          'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 2
        });
      } else if (participants.length >= 5) {
        $('#meeting-dialog app-participant-card').css({
          'width': (document.querySelectorAll('.sharing-container')[0]['offsetWidth'] - 2) / 3,
          'height': document.querySelectorAll('.sharing-container')[0]['offsetHeight'] / 2
        });
      }

      let widthHeightStats = {
        "participants-length": participants.length,
        "sharing-container-width": $(".sharing-container").width(),
        "sharing-container-height": $(".sharing-container").height(),
        "meeting-control-panel-width": $(".landscape-controls").width(),

        "meeting-dialog .p-dialog width": $("#meeting-dialog .p-dialog").width(),
        "meeting-dialog .p-dialog height": $("#meeting-dialog .p-dialog").height(),

        "app-participant-card-width": $('#meeting-dialog app-participant-card').width(),
        "app-participant-card-height": $('#meeting-dialog app-participant-card').height(),
      };

      this.logger.info("UI", `Updated mobileLandscapeCardUI Grid UI with participants-count=>${participants.length} to 
      User=>"${this.appContext.currentUser['userName']}" for the meeting-dialog => "${this.meetingDetails.meetingName}"`,
        { currentUser: this.appContext.currentUser, meetingDetails: this.meetingDetails, widthHeightStats: widthHeightStats },
        this.meetingDetails.meetingUUID);
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside mobileLandscapeCardUI() in meeting-dialog.component", error, this.meetingDetails.meetingUUID);
    }
  }


  keyBoardShortcuts() {
    try {
      let self = this, operation;

      $(window).on('keydown', function (event) {
        if ((event.altKey || event.metaKey) && (event.key == 'a' || event.key == 'A')) {
          event.preventDefault();
          self.selfUserData.toggleAV('audio');
          operation = 'Audio toggle';
        }

        if ((event.altKey || event.metaKey) && (event.key == 'v' || event.key == 'V')) {
          self.selfUserData.toggleAV('video');
          operation = 'Video toggle';
        }

        if ((event.altKey || event.metaKey) && (event.key == 'c' || event.key == 'C')) {
          self.chatComponentReference.showChatWindow = !self.chatComponentReference.showChatWindow;
          setTimeout(() => {
            $("#collapseExample .mat-form-field-wrapper").addClass("padding-bottom-0");
          }, 300)
          self.chatComponentReference.chatUser = "everyone";
          self.chatComponentReference.loadChatHistory();
          operation = "toggle chat window";
        }

        if ((event.altKey || event.metaKey) && (event.key == 'e' || event.key == 'E')) {
          event.preventDefault();
          self.leaveMeeting = true;
          operation = "Open Leave/End meeting window";
        }

        if ((event.altKey || event.metaKey) && (event.key == 'i' || event.key == 'I')) {
          self.showInvite = !self.showInvite;
          operation = "Open Invite window";
        }
        //   if (event.key == "Escape" && $(".chat-window").hasClass('chat-fullscreen')) {
        //     $(".chat-window").toggleClass('chat-fullscreen');
        //     $(".chat-body").toggleClass('chat-body-fullscreen');
        //   }

        if ((event.altKey || event.metaKey)
          && ((event.key == 'i' || event.key == 'I')
            || (event.key == 'e' || event.key == 'E')
            || (event.key == 'c' || event.key == 'C')
            || (event.key == 'v' || event.key == 'V')
            || (event.key == 'a' || event.key == 'A'))) {
          self.logger.info("UI", `User=>'${self.appContext.currentUser['userName']}' entered keyBoardShortcuts operation=>'${operation}' for the meeting-dialog => '${self.meetingDetails.meetingName}'`,
            { currentUser: self.appContext.currentUser, meetingDetails: self.meetingDetails, eventDetails: event });
        }
      });
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside keyBoardShortcuts() in meeting-dialog.component", error, this.meetingDetails.meetingUUID);
    }
  }



  /*
    private calculateConstraint() {
      const debouncedRecalculateLayout = debounce(this.recalculateLayout, 50);
      window.addEventListener("resize", debouncedRecalculateLayout);
      debouncedRecalculateLayout();
    }
  
  
    private recalculateLayout() {
      let tempvalue;
  
      if (document.getElementById("temp")) {
        tempvalue = document.getElementById("temp").innerHTML;
  
        let containerName = tempvalue.split(',')[0];
        let videoCount = parseInt(tempvalue.split(',')[1]);
        let gallery = document.getElementById(containerName);
        let aspectRatio = 16 / 9;
        // document.getElementById("divContainer1").getBoundingClientRect().width = document.body.getBoundingClientRect().width;
        // document.getElementById("divContainer1").getBoundingClientRect().height = document.body.getBoundingClientRect().height;
        let screenWidth = parseFloat(tempvalue.split(',')[2]);
        let screenHeight = parseFloat(tempvalue.split(',')[3]);
  
        // or use this nice lib: https://github.com/fzembow/rect-scaler
  
  
        let layout = calculateLayout(
          screenWidth,
          screenHeight,
          videoCount,
          aspectRatio
        );
  
        if (gallery) {
          gallery["style"].setProperty("--width", (layout.width - 2) + "px");
          gallery["style"].setProperty("--height", layout.height + "px");
          gallery["style"].setProperty("--cols", layout.cols + "");
        }
      }
    }
  
  
    private addVideoControls(participantFacade) {
  
      try {
        const gallery = document.getElementById("divVideoContainer");
        let containerIndex = 0;
        let isReadytoAppend: boolean = false;
        // let sliderRight: any;
        // let sliderLeft: any;
  
        // for (let index = 0; index < this.videoCount; index++) {
  
        this.videoIndex++;
        let vidElement = document.createElement('div').setAttribute('id', 'card_' + this.videoIndex);
  
        const ref = this.participantComponentFactory.create(this.inject, [], vidElement);
        ref.instance.participantFacade = participantFacade;
        this.app.attachView(ref.hostView);
  
        this.participantCards[participantFacade.getUUID()] = ref.instance;
        this.participantCards[participantFacade.getUUID()]['domVideoIndex'] = this.videoIndex;
  
        //Creating video container div
        var vidContainer = document.createElement('div');
        vidContainer.setAttribute('id', 'video' + this.videoIndex);
        vidContainer.setAttribute('class', 'video-container');
        // vidContainer.style.border = "1px solid grey";
        // this.meetingDialog._lContainer[0][0].children[0].children[0].style.width;
  
        if (vidContainer)
          vidContainer.appendChild(ref.location.nativeElement);
        // vidContainer.appendChild(this.makeLabel("user" + index));
        let currentObect = this;
  
        // vidContainer.addEventListener("click", function () {
        //   currentObect.deleteFrame(index)
        // });
  
        // if (index == 0 || (index >= this.videoAlignCount && index % this.videoAlignCount === 0)) {
        if (this.videoIndex == 1) {
          containerIndex = containerIndex + 1
          isReadytoAppend = true;
          this.container = document.createElement('div');
          this.container.setAttribute('id', 'divContainer' + containerIndex);
          this.container.setAttribute('class', 'grid-container');
        }
        if (this.container)
          this.container.appendChild(vidContainer);
        
        // sliderRight = document.createElement('div');
        // sliderRight.setAttribute('id', 'sliderRight' + containerIndex);
        // sliderRight.setAttribute('class', 'divsliderRight');
        // // sliderRight.html('>');
        // sliderRight.addEventListener("click", function () {
        //   currentObect.toggleContainer(containerIndex, videoCount)
        // });
   
        // sliderLeft = document.createElement('div');
        // sliderLeft.setAttribute('id', 'sliderLeft' + containerIndex);
        // sliderLeft.setAttribute('class', 'divsliderLeft');
        // sliderLeft.addEventListener("click", function () {
        //   currentObect.toggleContainer(containerIndex - 1, videoCount)
        // });
        // if (index != 0) {
        //   container["style"].setProperty("display", "none");
        //   sliderRight["style"].setProperty("display", "none");
        //   sliderLeft["style"].setProperty("display", "none");
   
        // }
        //  }
  
        
        if (isReadytoAppend && gallery) {
          gallery.appendChild(this.container);
          // gallery.appendChild(sliderRight);
          // gallery.appendChild(sliderLeft);
        }
        // }
      } catch (error) {
        this.logger.error("UI", "Angular exception handler inside addVideoControls() in meeting-dialog.component", error);
      }
    }
  
  
    toggleContainer(containerIndex: number, videoCount: any) {
      try {
        let getContainerCount = Math.ceil(videoCount / this.videoAlignCount);
        for (let index = 1; index <= containerIndex; index++) {
  
          if (index != containerIndex)
            document.getElementById("divContainer" + index)["style"].setProperty("display", "none");
          // $('#divContainer' + index).remove();
        }
        // document.getElementById("divContainer" + containerIndex)["style"].setProperty("display", "block");
        document.getElementById("divContainer" + containerIndex)["style"].setProperty("display", "flex");
        document.getElementById("temp").innerHTML = 
        "divContainer" + containerIndex + "," + (this.videoCount - this.videoAlignCount) + "," + this.screenWidth + "," + this.screenHeight;
        this.calculateConstraint();
      } catch (error) {
        this.logger.error("UI", "Angular exception handler inside toggleContainer() in meeting-dialog.component", error);
      }
    }
  */

  toggleChatWindow() {
    if (!this.chatComponentReference.showChatWindow) {
      this.chatComponentReference.showChatWindow = !this.chatComponentReference.showChatWindow;
      setTimeout(() => {
        if (window.innerWidth < 680) {
          this.chatComponentReference.fullScreenMode();
        }
        //   console.log(this.chatComponentReference);
        //   $("#collapseExample .mat-form-field-wrapper").addClass("padding-bottom-0");
        //   if (!$(this.chatComponentReference.chatWindow.nativeElement).find('.fa-check-square-o').length) {
        //     $(this.chatComponentReference.chatWindow.nativeElement).find('.mat-select-value-text').prepend('<i class="fa fa-check-square-o"></i>');
        //   }
      }, 300)
      this.chatComponentReference.chatUser = "everyone";
      this.chatComponentReference.chatUserselected = "everyone";
      this.chatComponentReference.selectedChatUser = "Select User";
      this.chatComponentReference.loadChatHistory();

      let isOpened = this.chatComponentReference.showChatWindow ? 'Opened' : 'Closed';
      this.logger.info("UI", `User=>"${this.appContext.currentUser.userName}" ${isOpened} Chat-Window for meeting=>"${this.meetingDetails.meetingName}"`,
        { meetingData: this.meetingDetails, currentUser: this.appContext.currentUser }, this.meetingDetails.meetingUUID);
    }
  }


  private deleteFrame(index) {
    $('#video' + index).remove();
    // this.ngAfterViewInit();
  }

  close() {
    // this.hide.next({hide: "true"});
  }

  flipCamera() {
    // Code here
  }

  toggleScreenSharing() {
    // code Here
  }

  changeAccessory(type, deviceId) {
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
      this.meetingFacade.handleIO(type, deviceId)
    }
  }


  closeDialog(type: string) {
    try {
      if (type == 'endMeeting') {// if (this.selfUserData['userUUID'] == this.meetingDetails['createdby']) {
        this.meetingFacade.endMeeting();
        this.logger.info("UI", `User=>"${this.appContext.currentUser.userName}" ended the meeting => "${this.meetingDetails.meetingName}"`,
          { meetingData: this.meetingDetails, currentUser: this.appContext.currentUser }, this.meetingDetails['meetingUUID']);
      } else {
        this.meetingFacade.leaveMeeting();
        if (this.appContext['closedBrowserTabManualy']) {
          this.logger.info("UI", `User=>"${this.appContext.currentUser.userName}" left the meeting => "${this.meetingDetails.meetingName}"`,
            { meetingData: this.meetingDetails, currentUser: this.appContext.currentUser }, this.meetingDetails['meetingUUID']);
        }
      }
      this.appContext.meetingDialogsArray = this.appContext.meetingDialogsArray.filter(meeting => {
        meeting.instance.meetingDetails.meetingUUID !== this.meetingDetails.meetingUUID
      });
      delete this.meetingFacade;

      // hide dialogs
      this.display = false;
      this.leaveMeeting = false;

      this.appContext.stopLocalStream();
      delete this.appContext.currentMeeting;
      $("#meeting-dialog").remove();
      $(this.chatComponentReference.chatWindow.nativeElement).remove();
      $(window).off('keydown');
      this.appContext.showParticipantWindow.next("hide");

      let self = this;
      let isMeetingNewlyCreated = _.some(this.appContext.newlyCreatedMeetings, function (meeting) {
        return meeting.meetingUUID == self.meetingDetails['meetingUUID'];
      });

      if (isMeetingNewlyCreated && this.appContext.recentMeetings.length && this.appContext.meetingCheckData['allMeetings'].length) {
        this.appContext.recentMeetings.unshift(this.meetingDetails);
        this.appContext.meetingCheckData['allMeetings'].unshift(this.meetingDetails);
      }
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside closeDialog() in meeting-dialog.component", error, this.meetingDetails.meetingUUID);
    }
  }


  drawIo() {
    let drawApp = window.open('', 'draw.io', 'top=50,left=250,width=900,height=600');

    setTimeout(() => {
      drawApp.location.href = "https://app.diagrams.net/";
      drawApp.document.title = "Quickmeet Drawingboard";
    }, 1000)
  }


  renameMeetingTitle() {
    if (this.meetingName && this.meetingName != this.meetingDetails['meetingName']) {
      this.meetingDetails['meetingName'] = this.meetingName;
      this.showRenameMeetingTitle = false;
      this.meetingFacade.updateMeetingName(this.meetingName);
    }
  }

  renameMeetingTitleBox() {
    if (this.meetingDetails.createdby === this.selfUserData['userUUID']) {// host
      this.showRenameMeetingTitle = true;
      this.meetingName = this.meetingDetails['meetingName'];
    }
  }


  renameParticipant() {
    if (this.rename && this.renameUUID) {
      let renameUUID = this.renameUUID;
      let reName = this.rename;

      this.participantCards[this.renameUUID].userName = this.rename;

      _.each(this.chatMembers, function (participant, index) {
        if (participant.userUUID == renameUUID) {
          participant.userName = reName;
        }
      });
      this.showRenameBox = false;
    }

    this.api.updateUserDetails({ userName: this.rename, userUUID: this.renameUUID }).subscribe(resp => {
      this.appContext.showSnackBar('success', `Name updated`, 2000);
      this.meetingFacade.renameUser(this.rename);
    })
  }


  shareLink(kind: string) {
    try {
      let meetingLink = document.location.origin + "/joinconference?otum=" + this.otum;
      let meetingName = this.meetingName;
      let conferenceTopic = _.capitalize(meetingName);
      let shareLinkTemplate = `*${this.appContext.currentUser.userName}* is inviting you to join *${conferenceTopic}*.\n\n
      Join through web browser: \n${meetingLink}\n\nJoin through QuickMeet iOS App: \n${meetingLink.replace(/http(s)?/g, "QuickMeet")}\n\n
      Join using Conference Code: *${this.otum}*`;

      if (kind == "copy-clipboard" || kind == "iOS") {
        let $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(shareLinkTemplate).select();
        document.execCommand("copy");
        $temp.remove();

        this.appContext.showSnackBar('success', `Copied To Clipboard`, 2000);
      }
      else if (kind == "whatsapp") {
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareLinkTemplate)}`);
      }
      else if (kind == "twitter") {
        window.open(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(
            shareLinkTemplate
          )}`
        );
      } else if (kind == "gmail") {
        if (!this.platform.ANDROID && !this.platform.IOS) {
          window.open(`https://mail.google.com/mail/u/0/?fs=1
          &body=${encodeURIComponent(shareLinkTemplate)}&tf=cm`);
          // &su=*${this.appContext.currentUser.userName}* is inviting you to join *${conferenceTopic}*
        } else if (this.platform.ANDROID || this.platform.IOS) {
          window.open(`mailto:?subject=&body=${encodeURIComponent(
            shareLinkTemplate
          )}`);
        }
      }
      else if (kind == "sms") {
        window.open(`sms:?=&body=${encodeURIComponent(
          shareLinkTemplate
        )}`);
      } else if (kind == "copy-link") {
        var $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(meetingLink).select();
        document.execCommand("copy");
        $temp.remove();
        this.appContext.showSnackBar('success', `Link Copied To Clipboard`, 2000);
      } else if (kind == "copy-code") {
        var $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(this.otum).select();
        document.execCommand("copy");
        $temp.remove();
        this.appContext.showSnackBar('success', `Conference Code Copied To Clipboard`, 2000);
      }

      this.logger.info("UI", `User=>'${this.appContext.currentUser.userName}' Shared a invite through ${kind} in the meeting => '${this.meetingName}'`,
        { meetingData: this.appContext.currentMeeting, currentUser: this.appContext.currentUser, shareLinkTemplate: shareLinkTemplate },
        this.appContext.currentMeeting['meetingUUID']);
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside shareLink() in meeting-dialog.component", error, this.meetingDetails.meetingUUID);
    }
  }
}


/*
function calculateLayout(
  containerWidth: number,
  containerHeight: number,
  videoCount: number,
  aspectRatio: number
): { width: number; height: number; cols: number } {
  try {
    let bestLayout = {
      area: 0,
      cols: 0,
      rows: 0,
      width: 0,
      height: 0
    };

    // brute-force search layout where video occupy the largest area of the container
    for (let cols = 1; cols <= videoCount; cols++) {
      const rows = Math.ceil(videoCount / cols);
      const hScale = containerWidth / (cols * aspectRatio);
      const vScale = containerHeight / rows;
      let width;
      let height;
      if (hScale <= vScale) {
        width = Math.floor(containerWidth / cols);
        height = Math.floor(width / aspectRatio);
      } else {
        height = Math.floor(containerHeight / rows);
        width = Math.floor(height * aspectRatio);
      }
      let area = width * height;
      if (area > bestLayout.area) {
        bestLayout = {
          area,
          width,
          height,
          rows,
          cols
        };
      }
    }
    return bestLayout;
  } catch (error) {
    this.logger.error("UI", "Angular exception handler inside calculateLayout() in meeting-dialog.component", error);
  }
}
*/