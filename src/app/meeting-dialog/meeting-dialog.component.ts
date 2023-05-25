import {
  Component,
  OnInit,
  ComponentFactoryResolver,
  ViewChild,
  ViewContainerRef,
  ElementRef,
  Injector,
  ApplicationRef,
  ChangeDetectorRef,
} from "@angular/core";
import { DomSanitizer } from "@angular/platform-browser";
import { FormBuilder, FormGroup, Validators } from "@angular/forms";
import { Platform } from "@angular/cdk/platform";

import { ParticipantCardComponent } from "../participant-card/participant-card.component";
import { ChatComponent } from "../chat/chat.component";
// import { WhiteboardComponent } from '../whiteboard/whiteboard.component';

import { ContextService } from "../service/context.service";
import { ApiService } from "../service/api.service";
import { LoggerService } from "../service/logger/logger.service";
import { ErrorService } from "../service/error.service";
import { CommonService } from "../service/common.service";

import { Meeting } from "../controller/meeting";
import { SelfUser } from "../controller/selfuser";
import { Participant } from "../controller/participant";
import { PeertoPeerManager } from "../controller/peertopeermanager";

import { LocalmediaService } from "../service/localmedia.service";

import * as _ from "lodash";
import * as $ from "jquery";
import * as moment from "moment";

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
  @ViewChild("participantsContainer", { read: ViewContainerRef })
  participantsContainer: any;
  // @ViewChild("whiteBoardContainer", { read: ViewContainerRef }) whiteBoardContainer: any;

  @ViewChild("modalRoot") screenShareRef: any;
  @ViewChild("tooltip") tooltip: any;
  @ViewChild("participantCardContainerRef") participantCardContainerRef;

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
  cWindow: any = window;
  showRenameBox: Boolean = false;

  rename: string;
  renameUUID: string;
  // displayPicture: any;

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
  isToggleSS = false;

  isMaximized = false;
  myTime = {};
  chatMembers = [];
  subscribers = [];
  currentUser: any = {
    translate: "",
  };
  hostUnmuteVisible: Boolean = false;
  hostUnmuting = null;
  showProfileChange: Boolean = false;
  message = "";
  imgURL: any = "";
  isWhiteboard = false;
  isScreenSharePrompt = false;
  rows = 0;
  columns = 0;
  gridStyle = {};
  generatingImage = false;
  uploadImageType = "false";
  aiPrompt = "";
  aiErrorMsg = "";
  aiError = false;
  showCustomVideoQuality = false;
  customVideoQForm: any;
  isSettingCustomVideoSettings = false;
  customVideoSettingError = "";
  previousGenImages = [];
  selectedAIImage = null;
  croppedImgUrl: any = null;
  showMeetingAdvisory = false;
  isShowMeetingAdvisoryCalled = false;
  showMeetingAdvisoryMsg = "";
  selectedAI = 1;
  stableDImg = null;

  constructor(
    public resolver: ComponentFactoryResolver,
    public appContext: ContextService,
    private error: ErrorService,
    private api: ApiService,
    private common: CommonService,
    private app: ApplicationRef,
    private logger: LoggerService,
    private inject: Injector,
    public platform: Platform,
    private cd: ChangeDetectorRef,
    private domSanitizer: DomSanitizer,
    private formBuilder: FormBuilder
  ) {
    this.localMedia = inject.get(LocalmediaService);
    this.participantComponentFactory = this.resolver.resolveComponentFactory(
      ParticipantCardComponent
    );
    this.appContext.currentMeetingDialog = this;
    this.customVideoQForm = this.formBuilder.group({
      height: null,
      width: null,
      bandwidth: null,
      framerate: null
    });
  }

  ngOnInit() {
    try {
      if (screen?.orientation) {
        screen.orientation
          .lock("natural")
          .then(() => { })
          .catch((error) => { });
      }
    } catch (e) {
      console.log(e);
    }

    this.meetingName = this.meetingDetails["meetingName"];
    this.appContext.peermanager = new PeertoPeerManager(this.inject);

    this.meetingFacade = new Meeting(this.inject);
    if (
      this.appContext.currentUser["userUUID"] ==
      this.meetingDetails["createdby"]
    ) {
      this.showconfirm = false;
    }

    this.common.hostWantsTounMuteObs.subscribe((data: any) => {
      if (
        data.fromRTC &&
        data.type == "toggle-av" &&
        (!data.state.micActive || !data.state.videoActive)
      ) {
        this.hostUnmuteVisible = true;
        this.hostUnmuting = data.toggleType;
      }
    });

    this.common.leaveMeetingObs.subscribe((data: any) => {
      if (data.leave) {
        this.closeDialog("leaveMeeting");
      }
    });
    this.cWindow.testSelfCard = this.testAddSelfCardUI.bind(this);

    this.api.getAIGeneratedImages().subscribe((data: any) => {
      this.parseGenerateImages(data);
    });

    // let max = 7;
    // let i = 1;

    // let interval = setInterval(() => {
    //   if (i == max) {
    //     clearInterval(interval)
    //     return;
    //   }
    //   this.testAddSelfCardUI();
    //   i++
    // }, 1000)
  }

  parseGenerateImages(data) {
    if (data.allImages.length > 0) {
      this.previousGenImages = data.allImages;
    } else {
      this.previousGenImages = [];
    }
  }

  getVal() {
    var numUsers = Object.keys(this.participantCards).length;

    // Calculate rows and columns
    var numColumns = Math.ceil(Math.sqrt(numUsers)); // Example: use square root for column calculation
    var numRows = Math.ceil(numUsers / numColumns);

    this.rows = numRows;
    this.columns = numColumns;

    if (this.isMaximized) {
      if (
        Object.keys(this.participantCards).length > 1 &&
        Object.keys(this.participantCards).length <= 15
      ) {
        return {
          "grid-template-columns": `repeat(${numColumns}, 1fr)`,
          "grid-template-rows": `repeat(${numColumns == 1 ? 2 : numRows}, 1fr)`,
        };
      }
    }

    if (Object.keys(this.participantCards).length <= 4) {
      return {
        "grid-template-columns": `repeat(${numUsers == 2 ? 1 : numColumns
          }, 1fr)`,
        "grid-template-rows": `repeat(${numUsers == 2 ? 2 : numRows}, 1fr)`,
      };
    }
  }

  ngAfterViewInit() {
    try {
      this.currentUser["userUUID"] = this.appContext.currentUser["userUUID"];
      this.chatComponentFactory =
        this.resolver.resolveComponentFactory(ChatComponent);
      this.chatComponentReference = this.chatContainer.createComponent(
        this.chatComponentFactory
      ).instance;
      this.chatComponentReference.initializeChatHandler(this);

      this.chatComponentReference.chatUser = "everyone";
      this.chatComponentReference.chatUserselected = "everyone";
      this.chatComponentReference.selectedChatUser = "Select User";
      this.chatComponentReference.loadChatHistory();

      if (window.innerWidth > 1090) {
        setTimeout(() => {
          let offset = $(".meeting-dialog-close-icon").offset();
          // if (offset)
          // this.chatComponentReference.chatWindow.nativeElement.style.transform = `translate3d(${offset.left + 65}px, 10%, 0px)`;
        }, 1000);
      }

      this.appContext.peermanager = new PeertoPeerManager(this.inject);
      if (this.newMeeting == true) {
        // join click, new meeting
        this.startMeeting();
      } else {
        // join via link
        this.joinMeeting();
      }
    } catch (error) {
      this.logger.error(
        "UI",
        "Angular exception handler inside ngAfterViewInit() in meeting-dialog.component",
        error,
        this.meetingDetails.meetingUUID
      );
    }

    this.common.requestListObs.subscribe((data: any) => {
      if (data && data.length > 0) {
        setTimeout(() => {
          if (this.tooltip) this.tooltip.show();
        }, 0);
      }
    });

    // const resizeObserver = new ResizeObserver((entries) => {
    //   const entry = entries[0];
    //   console.log("+++ENTRY", entries);

    //   if (entry) {
    //   }
    // });

    // setTimeout(() => {
    //   resizeObserver.observe(
    //     document.querySelector(".meeting-dialog .participant-cards-container")
    //   );
    // }, 200);
  }

  allowHost(type) {
    if (type == "allow" && this.hostUnmuting != null)
      this.common.hostWantsTounMuteObs.next({
        stats: type,
        toggleType: this.hostUnmuting,
      });

    this.hostUnmuteVisible = false;
  }

  readURL(files) {
    if (files.length === 0) return;

    var mimeType = files[0].type;
    if (mimeType.match(/image\/*/) == null) {
      this.message = "Only images are supported.";
      return;
    }

    // var reader = new FileReader();
    // // this.imagePath = files;
    // reader.readAsDataURL(files[0]);
    // reader.onload = (_event) => {
    //   this.imgURL = reader.result;
    // };

    var reader = new FileReader();
    reader.readAsDataURL(files[0]);
    reader.onload = (_event) => {
      if (files[0].size > 2000) {
        var img: any = new Image();
        img.src = reader.result;
        img.onload = () => {
          var canvas = document.createElement("canvas");
          var ctx = canvas.getContext("2d");
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0, img.width, img.height);
          var compressedDataUrl = canvas.toDataURL("image/jpeg", 0.5);
          this.imgURL = compressedDataUrl;
        };
      } else {
        this.imgURL = reader.result;
      }
    };
  }

  submitProfile() {
    if ((!this.croppedImgUrl || this.croppedImgUrl?.length == 0) && (!this.imgURL || this.imgURL?.length == 0)) {
      return;
    }

    this.meetingFacade.submitProfile(this.croppedImgUrl || this.imgURL, () => {
      this.showProfileChange = false;
      this.aiErrorMsg = '';
      this.aiPrompt = '';
      this.imgURL = null;
      this.croppedImgUrl = null;
      this.aiError = false;

      this.logger.info(
        "UI",
        `Profile pic change of ${this.currentUser["userName"] || this.currentUser.userUUID
        } success `,
        {},
        this.meetingDetails["meetingUUID"]
      );
    });
  }

  downloadImage(imgUrl: string) {
    const link = document.createElement('a');
    link.href = imgUrl;
    link.download = 'image.jpg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  deleteImage(id: string) {
    this.api.deleteGeneratedImage(id).subscribe((data: any) => {
      this.parseGenerateImages(data);
      this.appContext.showSnackBar('warning', 'Image deleted.', 2000);
    });
  }

  deleteProfile() {
    this.imgURL = "";
    this.meetingFacade.deleteProfile(() => {
      this.logger.info(
        "UI",
        `Profile picture deletion of ${this.currentUser["userName"] || this.currentUser.userUUID
        } is success `,
        {},
        this.meetingDetails["meetingUUID"]
      );
    });
    return false;
  }

  async startMeeting() {
    try {
      this.hostFacade = this.meetingFacade.getHost();

      let isInitiated: any = await this.meetingFacade.joinMeeting(
        this.token,
        this.appContext.currentUser,
        this.meetingDetails
      );

      if (isInitiated) {
        this.meetingOperation("started");
      }
    } catch (error) {
      this.logger.error(
        "UI",
        "Angular exception handler inside startMeeting() in meeting-dialog.component",
        error,
        this.meetingDetails.meetingUUID
      );
    }
  }

  addParticipantUICard(participantFacade: any) {
    return new Promise(async (resolve, reject) => {
      try {
        let participantCardRef =
          this.participantCards[participantFacade.userUUID] || null;
        if (participantCardRef) {
          participantCardRef.participantFacade = participantFacade;

          if (!participantFacade.isSelf()) {
            participantCardRef.createObservers(this.meetingFacade);
          }

          resolve("done");
          return;
        }

        let isSelf =
          participantFacade.participant.userUUID ==
          this.appContext.currentUser.userUUID;

        let participantDyRef = this.participantsContainer.createComponent(
          this.participantComponentFactory
        );

        participantCardRef = participantDyRef.instance;
        this.participantDynRefs[participantFacade.userUUID] = participantDyRef;
        participantCardRef.participantFacade = participantFacade;
        this.participantCards[participantFacade.userUUID] = participantCardRef;

        if (
          participantFacade.participant.userUUID ==
          this.appContext.currentUser.userUUID
        ) {
          participantCardRef.participant = this.currentUser;
        } else {
          this.chatMembers.push(participantFacade);
        }
        participantCardRef.initMeetingDialogHandler(this);

        if (!participantFacade.isSelf())
          participantCardRef.createObservers(this.meetingFacade);

        this.windowResize = "default";
        if (participantFacade.isSelf()) {
          this["selfFacade"] = participantFacade;
        }
        this.logger.info(
          "UI",
          isSelf
            ? "Self card added to UI"
            : `Participant '${participantFacade.participant.userName}' added to UI.`,
          { participantData: participantFacade.participant }
        );
        this.keyBoardShortcuts();

        // console.log("+++SFthis.participantsContainer.nativeElement", this.participantCardContainerRef.nativeElement.scrollHeight)
        this.calculateScrollAndShowDown(
          this.participantCardContainerRef.nativeElement
        );

        resolve("done");
      } catch (error) {
        this.logger.error(
          "UI",
          "Angular exception handler inside addParticipantUICard() in meeting-dialog.component",
          { error: error, participant: participantFacade },
          this.meetingDetails.meetingUUID
        );
        reject(error);
      }
    });
  }

  scrollToBottomOfParContainer() {
    this.participantCardContainerRef.nativeElement.scrollTop =
      this.participantCardContainerRef.nativeElement.scrollHeight;
  }

  shouldShowDownButton() {
    return (
      this.participantCardContainerRef?.nativeElement?.scrollHeight >
      this.participantCardContainerRef?.nativeElement?.scrollTop +
      this.participantCardContainerRef?.nativeElement?.clientHeight
    );
  }

  async joinMeeting() {
    this.api
      .getMeetingDetails(this.meetingDetails.meetingUUID)
      .subscribe(async (newMeetingData: any) => {
        let meetingDetails = newMeetingData.meetingData;
        if (
          meetingDetails.meetingEnded == "true" &&
          meetingDetails.createdby !== this.appContext.currentUser.userUUID
        ) {
          this.appContext.showSnackBar("error", `Meeting has ended.`, 5000);
          this.common.nextMessageAwait.next({
            main: "Meeting Has Ended!",
            sub: "Meeting you are trying to join has ended.",
          });
          return;
        } else {
          try {
            let isJoinedMeeting = await this.meetingFacade.joinMeeting(
              this.token,
              this.appContext.currentUser,
              this.meetingDetails
            );
            this.hostFacade = this.meetingFacade.getHost();

            if (isJoinedMeeting) {
              this.meetingOperation("joined");
            }
          } catch (error) {
            this.logger.error(
              "UI",
              "Angular exception handler inside joinMeeting() in meeting-dialog.component",
              error
            );
          }
        }
      });
  }

  async meetingOperation(type: string) {
    try {
      this.appContext["currentMeeting"] = this.meetingDetails;
      let isHost =
        this.appContext.currentUser.userUUID == this.meetingDetails.createdby
          ? "(Host)"
          : "";
      if ((type == "joined" || type == "started") && !isHost) {
        this.meetingFacade.approvalStatusListener().subscribe((data) => {
          if (data.cstatus === "approved") {
            this.logger.info("UI", "Approved to join meeting", {});
            this.showconfirm = false;
            this.display = true;
            clearTimeout(this.approvalTimeout);

            this.addSelfUICard();
            this.participantOperation();
          }
        });

        // this.meetingFacade.verifyMeetinTokenObs.subscribe((data) => {
        //   if (data["status"] && this.meetingFacade) {
        this.meetingFacade.makeJoinRequest((data) => { },
          this.meetingDetails["meetingUUID"]);
        //   }
        // });
      } else {
        // Host case
        this.showconfirm = false;
        this.display = true;
        clearTimeout(this.approvalTimeout);
        this.addSelfUICard();
        this.participantOperation();
      }

      this.cd.detectChanges();
    } catch (error) {
      this.logger.error(
        "UI",
        "Angular exception handler inside meetingOperation() in meeting-dialog.component",
        error
      );
    }
  }

  async addSelfUICard() {
    try {
      this.selfUserData = await this.meetingFacade.getSelfUser();
      this.currentUser = this.selfUserData[Object.keys(this.selfUserData)[0]];
      this.selectedAIImage = this.selfUserData?.participant?.profile;
      this.meetingFacade.requestQueueListListener().subscribe(() => { });

      this.api
        .getMeetingOTMU({ meetingUUID: this.meetingDetails.meetingUUID })
        .subscribe((data) => {
          this.otum = data["otum"];
        });

      if (window.innerWidth < 992) {
        setTimeout(() => {
          // $("#meeting-dialog .p-dialog-header-maximize-icon").click();
          if (this.platform.ANDROID || this.platform.IOS) {
            this.appContext.isMobile = true;
          }
        }, 0);
      }

      await this.addParticipantUICard(this.selfUserData);
    } catch (error) {
      this.logger.error(
        "UI",
        "Angular exception handler inside addParticipantUICard() in meeting-dialog.component",
        error,
        this.meetingDetails.meetingUUID
      );
    }
  }

  participantOperation() {
    try {
      this.subscribers.map((s) => s && s.unsubscribe());
      this.subscribers.push(
        this.meetingFacade
          .addMeetingPeerListener()
          .subscribe(async (participantFacade: Participant) => {
            console.log(
              `[peerConnection][${participantFacade.userUUID}][Mdialog] Got new participantFacade of ${participantFacade.userName}`,
              participantFacade
            );
            if (
              this.meetingFacade?.meetingData?.meetingUUID ==
              participantFacade.meetingUUID
            ) {
              await this.addParticipantUICard(participantFacade);

              this.logger.info(
                "UI",
                "Addmeetingpeer - added Participant UI card",
                { of: participantFacade.userUUID }
              );

              participantFacade.subscribers.push(
                participantFacade
                  .userStateChangeObsListener()
                  .subscribe((data: any) => {
                    if (data.type == "meeting-update") {
                      this.meetingFacade.meeting.meetingName =
                        data.state.meetingName;
                      this.appContext.currentMeeting.meetingName =
                        data.state.meetingName;
                      // this.appContext.showSnackBar('success', `Host Updated the Meeting Name`, 2000);
                    }
                  })
              );

              participantFacade.subscribers.push(
                participantFacade.onConnect().subscribe((data: any) => {
                  console.log(
                    `[peerConnection][${participantFacade.userUUID}][Mdialog] ${participantFacade.userName} connected`,
                    participantFacade
                  );
                  if (this.myTime[participantFacade.userUUID]) {
                    clearTimeout(this.myTime[participantFacade.userUUID]);
                  }
                })
              );

              participantFacade.subscribers.push(
                participantFacade.onDisConnect().subscribe((data: any) => {
                  // data.type: disconnect, leave, p2pClosed
                  // disconnect: socket.io generated when connection is broken/refreshed/network issue
                  // leave: when uuser leaves explicitly
                  // p2pClosed: generated by peerConnection object when p2p connection failed or disconnected.
                  if (
                    this.appContext.screenshareStream &&
                    this.appContext.screenshareStream.user
                  ) {
                    if (
                      this.appContext.screenshareStream.user.userUUID ==
                      participantFacade.userUUID
                    ) {
                      this.appContext.screenshareStream = null;
                    }
                  }

                  if (this.participantCards[participantFacade.userUUID]) {
                    this.error.showErrorMessage(
                      `${participantFacade.participant.userName} left!`
                    );

                    this.logger.info(
                      "UI",
                      `${participantFacade.participant.userName} left from Meeting`,
                      {
                        of: participantFacade.participant.userUUID,
                      }
                    );

                    this.participantDynRefs[
                      participantFacade.userUUID
                    ].destroy();
                    delete this.participantDynRefs[participantFacade.userUUID];
                    delete this.participantCards[participantFacade.userUUID];

                    this.meetingFacade.cleanUp(participantFacade.userUUID);
                    this.chatMembers = _.filter(
                      this.chatMembers,
                      function (participant, index) {
                        return (
                          participant.userUUID != participantFacade.userUUID
                        );
                      }
                    );
                  }
                })
              );

              participantFacade.subscribers.push(
                participantFacade.onMeetingEndObs().subscribe((data: any) => {
                  // data.type: disconnect, leave, p2pClosed
                  // disconnect: socket.io generated when connection is broken/refreshed/network issue
                  // leave: when uuser leaves explicitly
                  // p2pClosed: generated by peerConnection object when p2p connection failed or disconnected.

                  if (
                    this.meetingFacade?.meetingData?.meetingUUID ==
                    data.meetingUUID
                  ) {
                    this.error.showErrorMessage(
                      `${participantFacade.participant.userName} ended meeting !`
                    );

                    if (
                      this.appContext.screenshareStream &&
                      this.appContext.screenshareStream.user
                    ) {
                      if (
                        this.appContext.screenshareStream.user.userUUID ==
                        participantFacade.userUUID
                      ) {
                        this.appContext.screenshareStream = null;
                      }
                    }

                    this.logger.info(
                      "UI",
                      `User=>"${participantFacade.participant.userName}" ended the Meeting=>"${this.meetingDetails.meetingName}"`,
                      {
                        meetingData: this.meetingDetails,
                        participantData: participantFacade.participant,
                        currentUser: this.appContext.currentUser,
                      },
                      this.meetingDetails["meetingUUID"]
                    );

                    Object.keys(this.participantDynRefs).map((userUUID) => {
                      this.participantDynRefs[userUUID].destroy();
                      delete this.participantDynRefs[userUUID];
                      delete this.participantCards[userUUID];
                    });

                    delete this.appContext.currentMeeting;
                    this.meetingFacade.fullCleanUp();
                    this.display = false;
                  }
                })
              );
            }
          })
      );
    } catch (error) {
      this.logger.error(
        "UI",
        "Angular exception handler inside participantOperation() in meeting-dialog.component",
        error,
        this.meetingDetails.meetingUUID
      );
    }
  }

  calculateScrollAndShowDown(target) {
    // if (target.scrollTop >= target.scrollHeight - target.clientHeight) {
    //   this.downButton.nativeElement.style.display = "block";
    // } else {
    //   this.downButton.nativeElement.style.display = "none";
    // }
  }

  privateChat(chatTo: string) {
    if (chatTo != this.currentUser["userUUID"]) {
      if (!this.chatComponentReference.showChatWindow) {
        this.chatComponentReference.showChatWindow =
          !this.chatComponentReference.showChatWindow;
        setTimeout(() => {
          $("#collapseExample .mat-form-field-wrapper").addClass(
            "padding-bottom-0"
          );
          if (
            !$(this.chatComponentReference.chatWindow.nativeElement).find(
              ".fa-check-square-o"
            ).length
          ) {
            $(this.chatComponentReference.chatWindow.nativeElement)
              .find(".mat-select-value-text")
              .prepend('<i class="fa fa-check-square-o"></i>');
          }
          if (window.innerWidth < 680) {
            this.chatComponentReference.fullScreenMode();
          }
        }, 300);

        setTimeout(() => {
          $(this.chatComponentReference.chatWindow.nativeElement)
            .find(".separator")
            .not(":first")
            .hide();
        }, 100);
      }
      this.chatComponentReference.chatUser = chatTo;
      this.chatComponentReference.selectedChatUser =
        this.participantCards[chatTo].participant.userName;
      this.chatComponentReference.chatUserselected = null;
      this.chatComponentReference.loadChatHistory();
    }
  }

  retryJoinMeeting() {
    this.joinMeeting();
  }

  autoGen() {
    if (this.appContext.currentUser?.isPhoneEmail == 'none') {
      this.appContext.showSnackBar("warning", `You've not registered. Please register.`, 5000);
      this.common.auth.next('register');
      return;
    }

    if (this.aiPrompt.trim().length == 0) {
      return;
    }

    this.generatingImage = true;
    this.api.generateImage(this.aiPrompt).subscribe((data: any) => {
      this.generatingImage = false;

      if (data.status == "failed") {
        this.aiError = true;
        this.aiErrorMsg = data.message;
        return;
      }

      this.parseGenerateImages(data);

      this.aiError = false;
      this.aiErrorMsg = data.message;
      let base64: any = this.domSanitizer.bypassSecurityTrustUrl(
        `data:image/png;base64,${data.base64}`
      );
      this.imgURL = base64.changingThisBreaksApplicationSecurity;
      this.selectedAIImage = this.imgURL;
    });

    this.api.generateImageStable(this.aiPrompt).subscribe((data: any) => {
      if(data.base64) {
        this.stableDImg = this.domSanitizer.bypassSecurityTrustUrl(
          `data:image/png;base64,${data.base64}`
        );
      }
    });
  }

  selectGenerateAIImg(img) {
    this.imgURL = img;
    this.selectedAIImage = img;
  }

  imageCropped(event: any) {
    this.croppedImgUrl = event.base64;
  }

  imageLoaded() {
    // show cropper
  }

  cropperReady() {
    // cropper ready
  }

  screenshare() {
    if (this.meetingFacade.getPlatformDetails().platform_type == "desktop") {
      this.meetingFacade.logger.info(
        "UI",
        `User=>'${this.appContext.currentUser["userName"]}' ${this.meetingFacade.screenShareStream ? "Stopped" : "Started"
        } screenshare from meeting-control in meeting=>'${this.meetingFacade.meetingData["meetingName"]
        }'`,
        {
          currentUser: this.appContext.currentUser,
          meetingDetails: this.meetingFacade.meetingData,
        }
      );

      this.meetingFacade.startScreenshare();
    } else {
      this.isScreenSharePrompt = !this.isScreenSharePrompt;
    }
  }

  dialogMaximized($event) {
    this.isMaximized = $event.maximized;
    this.logger.info(
      "UI",
      `User=>"${this.appContext.currentUser["userName"]}" Maximized/Minimized the meeting-dialog => "${this.meetingDetails.meetingName}"`,
      {
        currentUser: this.appContext.currentUser,
        meetingDetails: this.meetingDetails,
      },
      this.meetingDetails.meetingUUID
    );
  }

  onResizeEnd(type: string) {
    this.windowResize = "manual";
    this.logger.info(
      "UI",
      `User=>"${this.appContext.currentUser["userName"]}" ${type} the meeting-dialog => "${this.meetingDetails.meetingName}"`,
      {
        currentUser: this.appContext.currentUser,
        meetingDetails: this.meetingDetails,
      },
      this.meetingDetails.meetingUUID
    );
  }

  testAddSelfCardUI() {
    let participantFacade = this["selfFacade"];
    let participantRef = this.participantsContainer.createComponent(
      this.participantComponentFactory
    ).instance;
    participantRef.participantFacade = participantFacade;

    this.participantCards.push(participantRef);
    participantRef.initMeetingDialogHandler(this);

    this.windowResize = "default";
  }

  chatIconRepositionToCenter() {
    setTimeout(() => {
      if (document.querySelectorAll(".sharing-container").length) {
        let midPosition =
          document.querySelectorAll(".sharing-container")[0]["offsetHeight"] /
          2 -
          40;
        let translateValue = `translate(0px, ${midPosition}px)`;

        $("#meeting-dialog .chat-icon").css("transform", translateValue);
      }
    }, 0);
  }

  closeEditPic() {
    this.showProfileChange = false;
    this.aiErrorMsg = '';
    this.aiPrompt = '';
    this.imgURL = null;
    this.croppedImgUrl = null;
    this.aiError = false;
  }

  keyBoardShortcuts() {
    try {
      let self = this,
        operation;

      $(window).on("keydown", function (event) {
        if (
          (event.altKey || event.metaKey) &&
          (event.key == "a" || event.key == "A")
        ) {
          event.preventDefault();
          self.selfUserData.toggleAV("audio");
          operation = "Audio toggle";
        }

        if (
          (event.altKey || event.metaKey) &&
          (event.key == "v" || event.key == "V")
        ) {
          self.selfUserData.toggleAV("video");
          operation = "Video toggle";
        }

        if (
          (event.altKey || event.metaKey) &&
          (event.key == "c" || event.key == "C")
        ) {
          self.chatComponentReference.showChatWindow =
            !self.chatComponentReference.showChatWindow;
          setTimeout(() => {
            $("#collapseExample .mat-form-field-wrapper").addClass(
              "padding-bottom-0"
            );
          }, 300);
          self.chatComponentReference.chatUser = "everyone";
          self.chatComponentReference.loadChatHistory();
          operation = "toggle chat window";
        }

        if (
          (event.altKey || event.metaKey) &&
          (event.key == "e" || event.key == "E")
        ) {
          event.preventDefault();
          self.leaveMeeting = true;
          operation = "Open Leave/End meeting window";
        }

        if (
          (event.altKey || event.metaKey) &&
          (event.key == "i" || event.key == "I")
        ) {
          self.showInvite = !self.showInvite;
          operation = "Open Invite window";
        }
        //   if (event.key == "Escape" && $(".chat-window").hasClass('chat-fullscreen')) {
        //     $(".chat-window").toggleClass('chat-fullscreen');
        //     $(".chat-body").toggleClass('chat-body-fullscreen');
        //   }

        if (
          (event.altKey || event.metaKey) &&
          (event.key == "i" ||
            event.key == "I" ||
            event.key == "e" ||
            event.key == "E" ||
            event.key == "c" ||
            event.key == "C" ||
            event.key == "v" ||
            event.key == "V" ||
            event.key == "a" ||
            event.key == "A")
        ) {
          // self.logger.info("UI", `User=>'${self.appContext.currentUser['userName']}' entered keyBoardShortcuts operation=>'${operation}' for the meeting-dialog => '${self.meetingDetails.meetingName}'`, { currentUser: self.appContext.currentUser, meetingDetails: self.meetingDetails, eventDetails: {} });
        }
      });
    } catch (error) {
      this.logger.error(
        "UI",
        "Angular exception handler inside keyBoardShortcuts() in meeting-dialog.component",
        error,
        this.meetingDetails.meetingUUID
      );
    }
  }

  toggleChatWindow() {
    if (!this.chatComponentReference.showChatWindow) {
      this.chatComponentReference.showChatWindow =
        !this.chatComponentReference.showChatWindow;
      setTimeout(() => {
        if (window.innerWidth < 680) {
          this.chatComponentReference.fullScreenMode();
        }
      }, 300);

      setTimeout(() => {
        this.chatComponentReference.bringFront();
      }, 0);
      this.chatComponentReference.chatUser = "everyone";
      this.chatComponentReference.chatUserselected = "everyone";
      this.chatComponentReference.selectedChatUser = "Select User";
      this.chatComponentReference.loadChatHistory();

      let isOpened = this.chatComponentReference.showChatWindow
        ? "Opened"
        : "Closed";
      this.logger.info(
        "UI",
        `User=>"${this.appContext.currentUser.userName}" ${isOpened} Chat-Window for meeting=>"${this.meetingDetails.meetingName}"`,
        {
          meetingData: this.meetingDetails,
          currentUser: this.appContext.currentUser,
        },
        this.meetingDetails.meetingUUID
      );
    }
  }

  private deleteFrame(index) {
    $("#video" + index).remove();
    // this.ngAfterViewInit();
  }

  flipCamera() {
    // Code here
  }

  toggleScreenSharing() {
    // code Here
  }

  changeAccessory(type, deviceId) {
    if (type == "audiooutput") {
      let isSet = false;
      document.querySelectorAll("video").forEach((v: any) => {
        if (v.setSinkId) {
          v.setSinkId(deviceId);
          isSet = true;
        }
      });

      if (!isSet) {
        this.appContext.showSnackBar("error", `Error selecting speaker!`, 2000);
      } else {
        this.appContext.currentSelectedDevice.speaker.deviceId = deviceId;
      }
    } else {
      this.meetingFacade.handleIO(type, deviceId);
    }
  }

  closeDialog(type: string) {
    try {
      if (type == "endMeeting") {
        // if (this.selfUserData['userUUID'] == this.meetingDetails['createdby']) {
        this.meetingFacade.endMeeting();
        this.logger.info(
          "UI",
          `User=>"${this.appContext.currentUser.userName}" ended the meeting => "${this.meetingDetails.meetingName}"`,
          {
            meetingData: this.meetingDetails,
            currentUser: this.appContext.currentUser,
          },
          this.meetingDetails["meetingUUID"]
        );
      } else {
        this.meetingFacade.leaveMeeting();
        if (this.appContext["closedBrowserTabManualy"]) {
          this.logger.info(
            "UI",
            `User=>"${this.appContext.currentUser.userName}" left the meeting => "${this.meetingDetails.meetingName}"`,
            {
              meetingData: this.meetingDetails,
              currentUser: this.appContext.currentUser,
            },
            this.meetingDetails["meetingUUID"]
          );
        }
      }
      delete this.meetingFacade;

      // hide dialogs
      this.display = false;
      this.leaveMeeting = false;

      this.appContext.stopLocalStream();
      delete this.appContext.currentMeeting;
      delete this.appContext.currentMeetingDialog;
      $("#meeting-dialog").remove();
      $(this.chatComponentReference.chatWindow.nativeElement).remove();
      $(window).off("keydown");
      this.appContext.showParticipantWindow.next("hide");

      let self = this;
      let isMeetingNewlyCreated = _.some(
        this.appContext.newlyCreatedMeetings,
        function (meeting) {
          return meeting.meetingUUID == self.meetingDetails["meetingUUID"];
        }
      );

      if (
        isMeetingNewlyCreated &&
        this.appContext.recentMeetings.length &&
        this.appContext.meetingCheckData["allMeetings"].length
      ) {
        this.appContext.recentMeetings.unshift(this.meetingDetails);
        this.appContext.meetingCheckData["allMeetings"].unshift(
          this.meetingDetails
        );
      }

      this.appContext.meetingDialogsArray =
        this.appContext.meetingDialogsArray.filter((meeting) => {
          if (
            meeting.instance.meetingDetails.meetingUUID !==
            this.meetingDetails.meetingUUID
          ) {
            return true;
          } else {
            meeting.destroy();
            return false;
          }
        });
    } catch (error) {
      this.logger.error(
        "UI",
        "Angular exception handler inside closeDialog() in meeting-dialog.component",
        { stack: error.stack, error: error.message }
      );
    }
  }

  drawIo() {
    let drawApp = window.open(
      "",
      "draw.io",
      "top=50,left=250,width=900,height=600"
    );

    setTimeout(() => {
      drawApp.location.href = "https://app.diagrams.net/";
      drawApp.document.title = "Quickmeet Drawingboard";
    }, 1000);
  }

  renameMeetingTitle() {
    if (
      this.meetingName &&
      this.meetingName != this.meetingDetails["meetingName"]
    ) {
      this.meetingDetails["meetingName"] = this.meetingName;
      this.showRenameMeetingTitle = false;
      this.meetingFacade.updateMeetingName(this.meetingName);
    }
  }

  renameMeetingTitleBox() {
    if (this.meetingDetails.createdby === this.selfUserData["userUUID"]) {
      // host
      this.showRenameMeetingTitle = true;
      this.meetingName = this.meetingDetails["meetingName"];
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

    this.api
      .updateUserDetails({ userName: this.rename, userUUID: this.renameUUID })
      .subscribe((resp) => {
        this.appContext.showSnackBar("success", `Name updated`, 2000);
        this.meetingFacade.renameUser(this.rename);
      });
  }

  shareLink(kind: string) {
    try {
      let meetingLink =
        document.location.origin + "/joinconference?otum=" + this.otum;
      let meetingName = this.meetingName;
      let conferenceTopic = _.capitalize(meetingName);
      let shareLinkTemplate = `*${this.appContext.currentUser.userName
        }* is inviting you to join *${conferenceTopic}*.\n\n
      Join through web browser: \n${meetingLink}\n\nJoin through QuickMeet iOS App: \n${meetingLink.replace(
          /http(s)?/g,
          "QuickMeet"
        )}\n\n
      Join using Conference Code: *${this.otum}*`;

      if (kind == "copy-clipboard") {
        let $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(shareLinkTemplate).select();
        document.execCommand("copy");
        $temp.remove();

        this.appContext.showSnackBar("success", `Copied To Clipboard`, 2000);
      } else if (kind == "iOS") {
        window.open(
          `https://apps.apple.com/us/app/unlimitedmeetings/id1545107625`
        );
      } else if (kind == "whatsapp") {
        window.open(
          `https://api.whatsapp.com/send?text=${encodeURIComponent(
            shareLinkTemplate
          )}`
        );
      } else if (kind == "twitter") {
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
          window.open(
            `mailto:?subject=&body=${encodeURIComponent(shareLinkTemplate)}`
          );
        }
      } else if (kind == "sms") {
        window.open(`sms:?=&body=${encodeURIComponent(shareLinkTemplate)}`);
      } else if (kind == "copy-link") {
        var $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(meetingLink).select();
        document.execCommand("copy");
        $temp.remove();
        this.appContext.showSnackBar(
          "success",
          `Link Copied To Clipboard`,
          2000
        );
      } else if (kind == "copy-code") {
        var $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(this.otum).select();
        document.execCommand("copy");
        $temp.remove();
        this.appContext.showSnackBar(
          "success",
          `Conference Code Copied To Clipboard`,
          2000
        );
      }

      this.logger.info(
        "UI",
        `User=>'${this.appContext.currentUser.userName}' Shared a invite through ${kind} in the meeting => '${this.meetingName}'`,
        {
          meetingData: this.appContext.currentMeeting,
          currentUser: this.appContext.currentUser,
          shareLinkTemplate: shareLinkTemplate,
        },
        this.appContext.currentMeeting["meetingUUID"]
      );
    } catch (error) {
      this.logger.error(
        "UI",
        "Angular exception handler inside shareLink() in meeting-dialog.component",
        error,
        this.meetingDetails.meetingUUID
      );
    }
  }

  toggleSS(value) {
    this.isToggleSS = value;
  }

  async setCustomVideoSettings() {
    const { height, width, bandwidth, framerate } = this.customVideoQForm.value;
    this.customVideoSettingError = "";

    try {
      if (!height || !width || !bandwidth || !framerate) {
        this.customVideoSettingError = "Please enter all the values."
        return;
      }

      const newRes = { height: Number(height), width: Number(width), frameRate: Number(framerate) };
      this.isSettingCustomVideoSettings = true;

      await this.appContext.currentMeetingFacade.handleIO('videoinput', this.appContext.currentSelectedDevice.video.deviceId, newRes);

      for (let userUUID in this.appContext.peermanager.peers) {
        let pco = this.appContext.peermanager.peers[userUUID];
        pco.setBandwidthNew(bandwidth, true);
      }
      this.showCustomVideoQuality = false;
      this.appContext.showSnackBar("success", `Video settings changed.`, 2000);

    } catch (e) {
      this.appContext.showSnackBar("error", `Error changing video settings.`, 2000);
    }

    this.isSettingCustomVideoSettings = false;

  }
}
