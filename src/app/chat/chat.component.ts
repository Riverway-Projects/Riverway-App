import {
  Component,
  OnInit,
  ViewChild,
  ElementRef,
  ChangeDetectorRef,
} from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { BreakpointObserver, Breakpoints } from "@angular/cdk/layout";
import { Platform } from "@angular/cdk/platform";

import * as moment from "moment";
import * as _ from "lodash";
import * as $ from "jquery";

import { environment } from "../../environments/environment";
import { ApiService } from "../service/api.service";
import { RtcService } from "../service/rtc.service";
import { ContextService } from "../service/context.service";
import { LoggerService } from "../service/logger/logger.service";
import { v4 as uuidv4 } from "uuid";

@Component({
  selector: "app-chat",
  templateUrl: "./chat.component.html",
  styleUrls: ["./chat.component.scss"],
})
export class ChatComponent implements OnInit {
  @ViewChild("chatWindow") chatWindow: ElementRef;
  @ViewChild("chatBody") chatBody: ElementRef;
  @ViewChild("replyContainer") replyContainer: ElementRef;

  @ViewChild("userRadioBtn") userRadioBtn: ElementRef;

  constructor(
    private http: HttpClient,
    private api: ApiService,
    public appContext: ContextService,
    private logger: LoggerService,
    private rtc: RtcService,
    public platform: Platform,
    private breakpointObserver: BreakpointObserver,
    private cd: ChangeDetectorRef
  ) {}

  meetingHandler: any;
  meetingUUID: string;
  showChatWindow: Boolean = false;
  previousPosition: string = "";

  chatMessages = [];
  chatMessage: string;

  chatTranslationLang = [];
  emojiCategoryExclude = ["flags", "recent"];
  chatWindowOpacity: string = "rgba(255, 255, 255, 0.99)";

  selectedChatUser: string = "Select user";
  chatUser: string = "everyone";
  chatUserselected: string = "everyone";

  chatCache = new Map();
  chatSettings = {};
  isDropup: Boolean = false;
  isMobile: Boolean = false;

  translationCharCount: number = 0;
  everyoneChatCount: number = 0;
  totalPrivateChatCount: number = 0;

  autoPopupDelay = [];
  autoPopupChatTimeout: any;

  showAllBtn: Boolean = true;
  showUserlist: Boolean = true;
  isquote: Boolean = false;
  translateClicked = false;

  quoteMsg: string;
  quoteUser: string;
  quoteTime: string;
  quoteMsgId: string;

  initialUtcTime: number;
  initialLocalTime: number;

  toppings = [];
  toppingList: string[] = ["Meeting", "Individual"]; // 'Group',
  chatType: string;

  isCollapsed: Boolean = false;
  environment = environment;
  moment = moment;
  today = new Date();

  isMyMsg;
  msgPopCount = [];

  headerOptions = {
    headers: new HttpHeaders({
      "Content-type": "application/json",
      "Ocp-Apim-Subscription-Key": atob(environment.translatorKey),
    }),
  };

  ngOnInit(): void {
    if (window.innerWidth < 680) {
      // this.ChatTransparency = 50;
      // this.chatWindowOpacity = 'rgba(255, 255, 255, 0.50)';
      this.isMobile = true;
    }
    for (let i = 6; i <= 60; i += 3) {
      this.autoPopupDelay.push(i + "");
    }

    setTimeout(() => {
      this.getTranslatorLanguages();

      this.api.getUtcTime().subscribe((date) => {
        this.initialUtcTime = moment(date["time"]).unix();
        this.initialLocalTime = moment(new Date()).unix();
      });
    }, 1500);
  }

  initializeChatHandler(meetingHandler: any) {
    this.meetingHandler = meetingHandler;
    this.meetingUUID = meetingHandler["meetingDetails"]["meetingUUID"];

    this.meetingHandler.meetingFacade
      .newGlobalMessageListner()
      .subscribe((messageData) => {
        this.newMeetingMessage(messageData);
      });

    this.meetingHandler.meetingFacade
      .deleteMessageListen()
      .subscribe((messageData) => {
        if (messageData.meetingUUID == this.meetingUUID) {
          this.deleteMeetingMessage(messageData);
        }
      });

    this.cd.detectChanges();
  }

  bringFront() {
    $(".p-dialog-mask").css("z-index", "500");
    this.chatWindow.nativeElement.style.zIndex = "1000";
  }

  fullScreenMode() {
    if (window.innerWidth > 680) {
      if ($(this.chatWindow.nativeElement).hasClass("chat-fullscreen")) {
        $(this.chatWindow.nativeElement).removeClass("chat-fullscreen");
        $(this.chatWindow.nativeElement).css(
          "transform",
          this.previousPosition
        );
      } else {
        this.previousPosition = this.chatWindow.nativeElement.style.transform;
        $(this.chatWindow.nativeElement)
          .addClass("chat-fullscreen")
          .css("transform", "translate3d(0px, 0px, 0px)");
      }
    } else {
      $(this.chatWindow.nativeElement)
        .addClass("chat-fullscreen")
        .css("transform", "translate3d(0px, 0px, 0px)");
    }

    if (window.innerWidth > 680)
      $(this.chatBody.nativeElement).toggleClass("chat-body-fullscreen");
    else $(this.chatBody.nativeElement).addClass("chat-body-fullscreen");

    this.isDropup = !this.isDropup;
    let maximizeIcon = $(this.chatWindow.nativeElement).find(
      ".pi-window-maximize"
    );
    let minimizeIcon = $(this.chatWindow.nativeElement).find(
      ".pi-window-minimize"
    );

    $(maximizeIcon).toggleClass("d-none");
    $(minimizeIcon).toggleClass("d-none");
  }

  getTranslatorLanguages() {
    let translatorLanguages = [];
    this.http.get(environment.translatorLangListURL).subscribe((data) => {
      _.forEach(data["translation"], function (language, index) {
        language.shortName = index;
        translatorLanguages.push(language);
      });
      this.chatTranslationLang = _.concat(
        this.chatTranslationLang,
        translatorLanguages
      );
      // console.log(this.chatTranslationLang);
    });
  }

  UpdateLandscapeGridUI() {
    if (this.platform.ANDROID || this.platform.IOS) {
      this.breakpointObserver
        .observe([Breakpoints.Web, Breakpoints.Tablet, Breakpoints.Handset])
        .subscribe((result) => {
          if (result.matches) {
            if (
              window.innerWidth < 800 &&
              result.breakpoints[
                "(max-width: 959.99px) and (orientation: landscape)"
              ]
            ) {
              setTimeout(() => {
                this.meetingHandler.windowResize = "default";
                // this.meetingHandler.updateParticipantCardUI();
              }, 100);
            }
          }
        });
    }
  }

  toggleChatWindow() {
    if (!this.showChatWindow) {
      this.loadChatHistory();
    }
    this.showChatWindow = !this.showChatWindow;

    let isOpened = this.showChatWindow ? "Opened" : "Closed";
    this.logger.info(
      "UI",
      `User=>${this.appContext.currentUser.userName} ${isOpened} Chat-Window for meeting=>${this.meetingHandler.meetingDetails.meetingName}`,
      {
        meetingData: this.meetingHandler.meetingDetails,
        currentUser: this.appContext.currentUser,
      },
      this.meetingHandler.meetingDetails.meetingUUID
    );

    this.bringFront();
  }

  chatCardToggle() {
    $(this.chatBody.nativeElement).toggleClass(
      "chat-body-fullscreen-settingsToggle"
    );
    this.isCollapsed = !this.isCollapsed;
  }

  addEmoji(event: any) {
    const { chatMessage } = this;
    this.chatMessage = this.chatMessage
      ? `${chatMessage}${event.emoji.native}`
      : `${event.emoji.native}`;
  }

  formatLabel(value: number) {
    return value + "%";
  }

  userSelected(member: any) {
    this.chatUserselected = null;
    this.selectedChatUser =
      member.meetingName || member.participant.userName || member.eventName;
    this.chatUser = member.meetingName
      ? member.meetingUUID
      : member.userUUID
      ? member.userUUID
      : member.eventUUID;
    this.loadChatHistory();
  }

  updateChatSettings(settings: string) {
    try {
      if (settings == "autoPopup") {
        this.chatSettings["autoPopup"] = this.appContext.currentUser.autoPopup;
      }
      if (settings == "autoPopupDelay") {
        this.chatSettings["autoPopupDelay"] =
          this.appContext.currentUser.autoPopupDelay;
      }
      if (settings == "translate") {
        this.chatSettings["translate"] = this.appContext.currentUser.translate;
      }
      if (settings == "translateLanguage") {
        this.chatSettings["translateLanguage"] =
          this.appContext.currentUser.translateLanguage;

        if (!this.appContext.currentUser.translate) {
          this.chatSettings["translate"] = true;
          this.appContext.currentUser.translate = true;
        }
      }
      this.chatSettings["userUUID"] = this.appContext.currentUser.userUUID;
      this.chatSettings["userName"] = this.appContext.currentUser.userName;

      // if (this.eventUUID) {
      //   this.chatSettings['eventUUID'] = this.eventUUID;
      // } else {
      this.chatSettings["meetingUUID"] = this.meetingUUID;
      // }

      this.api.updateUserDetails(this.chatSettings).subscribe((resp) => {
        this.logger.info(
          "UI",
          `User=>${this.appContext.currentUser.userName} Updated chat-settings who was in Meeting=>${this.meetingHandler.meetingDetails.meetingName}`,
          {
            meetingDetails: this.meetingHandler.meetingDetails,
            currentUser: this.appContext.currentUser,
            chatSettings: this.chatSettings,
          },
          this.meetingHandler.meetingDetails.meetingUUID
        );

        this.appContext.showSnackBar(
          "success",
          `Chat settings updated successfully.`,
          2000
        );
      });
    } catch (error) {
      this.logger.info(
        "UI",
        "Angular unhandled exception inside updateChatSettings( ) in chat.component",
        {
          currentUser: this.appContext["currrentUser"],
          meetingDetails: this.meetingHandler.meetingDetails,
          errorDetails: error,
        },
        this.meetingHandler.meetingDetails.meetingUUID
      );
    }
  }

  changeUser() {
    this.chatUserselected = "Everyone";
    this.selectedChatUser = "Select user";
    this.chatUser = "everyone";
    this.loadChatHistory();
  }

  triggerUserSelect() {
    setTimeout(() => {
      this.chatUserselected = "Everyone";
      $(this.userRadioBtn.nativeElement).click();
    }, 0);
  }

  copyMsg(chat: any) {
    var $temp = $("<textarea></textarea>");
    $("body").append($temp);
    $temp.val(chat.message).select();
    document.execCommand("copy");
    $temp.remove();
  }

  replyMsg(chat: any) {
    console.log("CHAT",chat);
    this.isquote = true;
    this.quoteMsg = chat.message;
    this.quoteUser = chat.fromName;
    this.quoteMsgId = chat.messageID;
    this.quoteTime = moment(chat["timestamp"]).format("hh:mm A");

    let scrollSelector = $(this.chatWindow.nativeElement).find(".chat-writing");
    $(scrollSelector).focus();
  }

  replyPrivately(chat: any) {
    let isReplyToMemberIsInMeeting = _.some(
      this.meetingHandler.chatMembers,
      function (member) {
        return member.participant.userUUID == chat.from;
      }
    );

    if (isReplyToMemberIsInMeeting) {
      this.isquote = true;
      this.quoteMsg = chat.message;
      this.quoteUser = chat.fromName;
      this.quoteTime = moment(chat["timestamp"]).format("hh:mm A");

      this.chatUserselected = null;
      this.selectedChatUser =
        chat.meetingName || chat.fromName || chat.eventName;
      this.chatUser = chat.meetingName
        ? chat.meetingUUID
        : chat.from
        ? chat.from
        : chat.eventUUID;
      this.loadChatHistory();

      let scrollSelector = $(this.chatWindow.nativeElement).find(
        ".chat-writing"
      );
      $(scrollSelector).focus();
    }
  }

  deleteMsg(chat: any) {
    try {
      chat["meetingUUID"] = this.meetingUUID;
      chat["to"] =
        this.chatUser != "everyone" ? this.chatUser : this.meetingUUID;

      this.api.deleteChatMessage(chat).subscribe((response) => {
        if (response["status"] == "success") {
          this.chatMessages = _.filter(
            this.chatMessages,
            (messageData: any) => {
              return chat.messageID != messageData.messageID;
            }
          );

          // this.deleteChatFromGlobalChatDatastrucures(chat);

          if (this.chatUser == "everyone") {
            this.chatCache.set(
              "everyoneChatCache",
              _.filter(
                this.chatCache.get("everyoneChatCache"),
                (messageData: any) => {
                  return chat.messageID != messageData.messageID;
                }
              )
            );
          } else {
            this.chatCache.set(
              this.chatUser,
              _.filter(
                this.chatCache.get(this.chatUser),
                (messageData: any) => {
                  return chat.messageID != messageData.messageID;
                }
              )
            );
          }

          this.meetingHandler.meetingFacade.deleteChatMessage(chat);
        }
        let chatRecipient = chat.everyone ? "everyone" : this.selectedChatUser;
        this.logger.info(
          "UI",
          `User=>${this.appContext.currentUser.userName} Deleted a self sent chat message which was sent to=>${chatRecipient} who was in Meeting=>${this.meetingHandler.meetingDetails.meetingName}`,
          {
            meetingDetails: this.meetingHandler.meetingDetails,
            currentUser: this.appContext.currentUser,
            deletedChat: chat,
          },
          this.meetingHandler.meetingDetails.meetingUUID
        );

        this.appContext.sendLogs("info", 1000, "Delete Message", {
          component: "chat-component",
          method: "deleteMsg",
          data: { chatData: chat, ApiResponse: response },
        });
      });
    } catch (error) {
      this.logger.info(
        "UI",
        "Angular unhandled exception inside deleteMsg( ) in chat.component",
        {
          currentUser: this.appContext["currrentUser"],
          meetingDetails: this.meetingHandler.meetingDetails,
          errorDetails: error,
        },
        this.meetingHandler.meetingDetails.meetingUUID
      );
    }
  }

  deleteMeetingMessage(messageData: any) {
    try {
      this.chatMessages = _.filter(this.chatMessages, (chat: any) => {
        return chat.messageID != messageData.messageID;
      });

      if (messageData["everyone"]) {
        this.chatCache.set(
          "everyoneChatCache",
          _.filter(this.chatCache.get("everyoneChatCache"), (chat: any) => {
            return chat.messageID != messageData.messageID;
          })
        );
      } else if (
        !messageData["everyone"] &&
        this.chatCache.get(messageData.from)
      ) {
        this.chatCache.set(
          messageData.from,
          _.filter(this.chatCache.get(messageData.from), (chat: any) => {
            return chat.messageID != messageData.messageID;
          })
        );
      }

      let chatMsgTobeDeleteExistsInLocal = _.some(
        this.chatMessages,
        (chat: any) => {
          return chat.messageID != messageData.messageID;
        }
      );

      this.logger.info(
        "UI",
        `Chat message is deleted from UI for user=>${this.appContext.currentUser.userName} in meeting=>${this.meetingHandler.meetingDetails.meetingName}`,
        {
          meetingDetails: this.meetingHandler.meetingDetails,
          currentUser: this.appContext.currentUser,
          deletedChat: messageData,
          chatMsgTobeDeleteExistsInLocal: chatMsgTobeDeleteExistsInLocal,
        },
        this.meetingUUID
      );

      if (!chatMsgTobeDeleteExistsInLocal) {
        if (
          this.meetingHandler.totalChatCount &&
          messageData["everyone"] &&
          !this.chatCache.get("everyoneChatCache").length
        ) {
          this.meetingHandler.totalChatCount--;
        }

        if (
          this.meetingHandler.totalChatCount &&
          !messageData["everyone"] &&
          !this.chatCache.get(messageData.from)
        ) {
          this.meetingHandler.totalChatCount--;
          setTimeout(() => {
            if (
              this.meetingHandler.participantCards[messageData.from].chatCount
            ) {
              this.meetingHandler.participantCards[messageData.from]
                .chatCount--;
            }
          }, 2000);
        }
      }
    } catch (error) {
      this.logger.info(
        "UI",
        "Angular unhandled exception inside deleteMeetingMessage( ) in chat.component",
        {
          currentUser: this.appContext["currrentUser"],
          meetingDetails: this.meetingHandler.meetingDetails,
          errorDetails: error,
        },
        this.meetingHandler.meetingDetails.meetingUUID
      );
    }
  }

  sendChat(event: any, chatMessage, autoPopup) {
    event.preventDefault();
    if (chatMessage?.trim().length) {
      // this.chatMessage = chatMessage.trim();
      // setTimeout(() => {
      //   if (this.autoPopupChatTimeout) {
      //     this.autoPopupChatTimeout()
      //   }
      // });

      this.sendMessage(chatMessage, autoPopup);
      this.isquote = this.isquote ? false : false;
    } else {
      this.chatMessage = "";
    }
    setTimeout(
      () => $(this.chatWindow.nativeElement).find(".chat-writing").val(""),
      0
    );
  }

  sendMessage(chatMessage: string, autoPopup: string) {
    try {
      let messageData = {
        message: chatMessage,
        timestamp: Date.now(),
        chatType: this.chatUser == "everyone" ? "meeting" : "individual",
        meetingUUID: this.meetingUUID,
        to: this.chatUser == "everyone" ? this.meetingUUID : this.chatUser,
        everyone: this.chatUser == "everyone" ? true : false,
        from: this.appContext.currentUser.userUUID,
        fromName: this.appContext.currentUser.userName,
        messageID:
          moment.utc(this.initialUtcTime).unix() +
          (moment(Date.now()).unix() - moment(this.initialLocalTime).unix()),
      };

      if (this.isquote) {
        messageData["replyMsg"] = this.quoteMsg;
        messageData["replyName"] = this.quoteUser;
        messageData["replyTime"] = this.quoteTime;
        messageData["replyMessageID"] = this.quoteMsgId;
      }

      this.sendMeetingMessage(messageData);

      messageData["isMyMsg"] = true;

      // this.addMsgToGlobalChatCacheDatastructures(messageData);
      if (messageData.everyone) {
        this.chatCache.get("everyoneChatCache").push(messageData);
      } else {
        this.chatCache.get(messageData.to).push(messageData);
      }
      this.chatMessages.push(messageData);

      if (autoPopup) {
        this.meetingHandler.autoPopupChatReference.autoPopupChatMessages.push(
          messageData
        );
        this.meetingHandler.autoPopupChatReference.showChatControls = false;
        setTimeout(() => {
          this.meetingHandler.autoPopupChatReference.autoPopupChatMessages.shift();
        }, this.appContext.currentUser.autoPopupDelay * 1000);
      }
      this.chatMessage = "";

      let scrollSelector = $(this.chatWindow.nativeElement).find(".chat-body");
      $(scrollSelector).animate(
        { scrollTop: $(scrollSelector)[0].scrollHeight },
        "slow"
      );
      // new Audio('assets/audio/dew_drops.mp3').play();

      setTimeout(() => {
        $(this.chatWindow.nativeElement)
          .find(".separator")
          .not(":first")
          .hide();
      }, 0);
    } catch (error) {
      this.logger.info(
        "UI",
        "Angular unhandled exception inside sendMessage( ) in chat.component",
        {
          currentUser: this.appContext["currrentUser"],
          meetingDetails: this.meetingHandler.meetingDetails,
          errorDetails: error,
        },
        this.meetingHandler.meetingDetails.meetingUUID
      );
    }
  }

  sendMessageInline(chatMessage: any, autoPopup: string, el) {

    let inlineMsgData = chatMessage.data.messageData || {}
    let message = el.emoji ? el.emoji.native : el.value

    if(message.trim().length <= 0) {
      return
    }
    
    
    try {
      let messageData = {
        message: message,
        timestamp: Date.now(),
        chatType: inlineMsgData.everyone == true || inlineMsgData.everyone == "true" ? "meeting" : "individual",
        meetingUUID: this.meetingUUID,
        to: inlineMsgData.everyone == true || inlineMsgData.everyone == "true" ? this.meetingUUID : inlineMsgData.from,
        everyone: inlineMsgData.everyone == true || inlineMsgData.everyone == "true" ? true : false,
        from: this.appContext.currentUser.userUUID,
        fromName: this.appContext.currentUser.userName,
        messageID:
          moment.utc(this.initialUtcTime).unix() +
          (moment(Date.now()).unix() - moment(this.initialLocalTime).unix()),
      };


      messageData["replyMsg"] = inlineMsgData.message;
      messageData["replyName"] = inlineMsgData.fromName;
      messageData["replyTime"] = moment(inlineMsgData.timestamp).format("hh:mm A") ;
      messageData["replyMessageID"] = messageData.messageID; 

      this.sendMeetingMessage(messageData);
      el.value = ""
      let removeId = chatMessage.data.msgId;
      $(`.${removeId} .p-toast-icon-close-icon`).click();
      
      messageData["isMyMsg"] = true;

      // this.addMsgToGlobalChatCacheDatastructures(messageData);
      if (inlineMsgData.everyone == true || inlineMsgData.everyone == "true") {
        this.chatCache.get("everyoneChatCache").push(messageData);
      } else {
        this.chatCache.get(messageData.to).push(messageData);
      }
      this.chatMessages.push(messageData);

      let scrollSelector = $(this.chatWindow.nativeElement).find(".chat-body");
      $(scrollSelector).animate(
        { scrollTop: $(scrollSelector)[0].scrollHeight },
        "slow"
      );
      // new Audio('assets/audio/dew_drops.mp3').play();

      setTimeout(() => {
        $(this.chatWindow.nativeElement)
          .find(".separator")
          .not(":first")
          .hide();
      }, 0);
    } catch (error) {
      this.logger.info(
        "UI",
        "Angular unhandled exception inside sendMessage( ) in chat.component",
        {
          currentUser: this.appContext["currrentUser"],
          meetingDetails: this.meetingHandler.meetingDetails,
          errorDetails: error,
        },
        this.meetingHandler.meetingDetails.meetingUUID
      );
    }
  }

  toggleInlineMsg(el) {
    el.classList.toggle('reply-show')
  }

  toggleInlineEmojiMart(el) {
    if(!el.classList.contains('mart-show') && $('.mart-show')) {
      $('.mart-show').removeClass('mart-show');
    }

    el.classList.toggle('mart-show')
  }

  newMeetingMessage(messageData: any) {
    try {
      if (
        (messageData.everyone ||
          messageData.to == this.appContext.currentUser.userUUID) &&
        (messageData.hasOwnProperty("meetingUUID")
          ? messageData.meetingUUID == this.meetingUUID
          : true)
      ) {
        this.handleChatCount(messageData);

        if (
          (this.chatUser == "everyone" ? true : false) == messageData.everyone
        ) {
          messageData["isMyMsg"] = false;
          // messageData['time'] = moment(messageData['timestamp']).format("hh:mm A");
        }

        if (
          !Number.isInteger(parseInt(messageData.message)) &&
          messageData.message.length > 1 &&
          messageData.message.length <= 100 &&
          this.translationCharCount + messageData.message.length <
            this.environment.translatorCharLimit
        ) {
          this.translateMsg(messageData);
        } else {
          this.DontTranslateMsg(messageData);
        }

        this.logger.info(
          "UI",
          `User=>${this.appContext["currentUser"]["userName"]} Received a chat message from sender=>${messageData.fromName} in meeting=>${this.meetingHandler.meetingDetails.meetingName}`,
          {
            currentUser: this.appContext["currrentUser"],
            meetingDetails: this.meetingHandler.meetingDetails,
            chatDetails: messageData,
            chatSettings: this.chatSettings,
          },
          this.meetingHandler.meetingDetails.meetingUUID
        );

        setTimeout(() => {
          $(this.chatWindow.nativeElement)
            .find(".separator")
            .not(":first")
            .hide();
        }, 0);
      }
    } catch (error) {
      this.logger.info(
        "UI",
        "Angular unhandled exception inside newMeetingMessage( ) in chat.component",
        {
          currentUser: this.appContext["currrentUser"],
          meetingDetails: this.meetingHandler.meetingDetails,
          errorDetails: error,
        },
        this.meetingHandler.meetingDetails.meetingUUID
      );
    }
  }

  handleChatCount(messageData: any) {
    try {
      if (
        (!this.showChatWindow && messageData.everyone) || // everyone == true
        (this.chatUser != "everyone" &&
          this.showChatWindow &&
          messageData.everyone)
      ) {
        this.everyoneChatCount++;
        this.meetingHandler.totalChatCount++;
        // }
      } else if (
        // everyone == false
        (!messageData.everyone && !this.showChatWindow) ||
        (this.chatUser == "everyone" &&
          this.showChatWindow &&
          !messageData.everyone) ||
        (this.chatUser != messageData.from &&
          this.showChatWindow &&
          !messageData.everyone)
      ) {
        this.meetingHandler.totalChatCount++;
        this.totalPrivateChatCount++;
        if (
          !this.meetingHandler.meetingFacade["meeting"].participants[
            messageData.from
          ].hasOwnProperty("chatCount")
        ) {
          this.meetingHandler.meetingFacade["meeting"].participants[
            messageData.from
          ].chatCount = 1;
          this.meetingHandler.participantCards[messageData.from].chatCount = 1;
        } else {
          this.meetingHandler.participantCards[messageData.from].chatCount++;
          this.meetingHandler.meetingFacade["meeting"].participants[
            messageData.from
          ].chatCount++;
        }
        // }
      }
      // }
    } catch (error) {
      this.logger.info(
        "UI",
        "Angular unhandled exception inside handleChatCount( ) in chat.component",
        {
          currentUser: this.appContext["currentUser"],
          meetingDetails: this.meetingHandler.meetingDetails,
          errorDetails: error,
        },
        this.meetingHandler.meetingDetails.meetingUUID
      );
    }
  }

  translateMsg(messageData: any) {
    let browserLocale = navigator.language;
    let isEnglish = browserLocale.startsWith("en-") || browserLocale == "en";
    let translationLanguage = "en";

    if (!this.appContext.currentUser.translate) {
      translationLanguage = isEnglish ? "en" : browserLocale;
    } else if (
      this.appContext.currentUser.translate &&
      this.appContext.currentUser.translateLanguage != "en"
    ) {
      translationLanguage = this.appContext.currentUser.translateLanguage;
    }

    if (translationLanguage == "en") {
      this.DontTranslateMsg(messageData);
      return;
    }

    try {
      this.http
        .post(
          `${environment.translatorApiURL}?api-version=3.0&to=${translationLanguage} `,
          [{ text: messageData["message"] }],
          this.headerOptions
        )
        .subscribe(
          (response) => {
            this.translationCharCount += messageData.message.length;
            messageData["nativeMessage"] = messageData["message"];
            messageData["message"] = response[0]["translations"][0]["text"];

            this.showMessageNotification(messageData);
            if (messageData.everyone) {
              // && this.chatCache.get("everyoneChatCache")
              this.chatCache.get("everyoneChatCache").push(messageData);

              if (this.chatUser == "everyone") {
                // this.showChatWindow &&
                this.chatMessages = JSON.parse(
                  JSON.stringify(this.chatCache.get("everyoneChatCache"))
                );
              }
            } else if (
              !messageData.everyone &&
              this.chatCache.get(messageData.from)
            ) {
              this.chatCache.get(messageData.from).push(messageData);

              if (this.chatUser == messageData.from) {
                // this.showChatWindow &&
                this.chatMessages = JSON.parse(
                  JSON.stringify(this.chatCache.get(messageData.from))
                );
              }
            } else if (
              !messageData.everyone &&
              !this.chatCache.get(messageData.from)
            ) {
              this.chatCache.set(messageData.from, []);
              this.chatCache.get(messageData.from).push(messageData);

              if (this.chatUser == messageData.from) {
                // this.showChatWindow &&
                this.chatMessages = JSON.parse(
                  JSON.stringify(this.chatCache.get(messageData.from))
                );
              }
            }

            let scrollSelector = $(this.chatWindow.nativeElement).find(
              ".chat-body"
            );
            $(scrollSelector).animate(
              { scrollTop: $(scrollSelector)[0].scrollHeight },
              "slow"
            );

            let data = {
              meetingUUID: this.meetingUUID,
              data: messageData,
            };
            this.api.updateTranslatedMsg(messageData).subscribe((response) => {
              if (response["status"] == "success") {
                // console.log(response)
              }
            });
          },
          (error) => {
            this.DontTranslateMsg(messageData);
          }
        );
    } catch (error) {
      this.logger.info(
        "UI",
        "Angular unhandled exception inside translateMsg( ) in chat.component",
        {
          currentUser: this.appContext["currrentUser"],
          meetingDetails: this.meetingHandler.meetingDetails,
          errorDetails: error,
        },
        this.meetingHandler.meetingDetails.meetingUUID
      );
    }
  }

  DontTranslateMsg(messageData: any) {
    this.showMessageNotification(messageData);

    try {
      if (messageData.everyone && this.chatCache.get("everyoneChatCache")) {
        this.chatCache.get("everyoneChatCache").push(messageData);

        if (this.showChatWindow && this.chatUser == "everyone") {
          this.chatMessages = JSON.parse(
            JSON.stringify(this.chatCache.get("everyoneChatCache"))
          );
        }
      } else if (
        !messageData.everyone &&
        this.chatCache.get(messageData.from)
      ) {
        this.chatCache.get(messageData.from).push(messageData);

        if (this.showChatWindow && this.chatUser == messageData.from) {
          this.chatMessages = JSON.parse(
            JSON.stringify(this.chatCache.get(messageData.from))
          );
        }
      }

      let scrollSelector = $(this.chatWindow.nativeElement).find(".chat-body");
      $(scrollSelector).animate(
        { scrollTop: $(scrollSelector)[0].scrollHeight },
        "slow"
      );
    } catch (error) {
      this.logger.info(
        "UI",
        "Angular unhandled exception inside DontTranslateMsg( ) in chat.component",
        {
          currentUser: this.appContext["currrentUser"],
          meetingDetails: this.meetingHandler.meetingDetails,
          errorDetails: error,
        },
        this.meetingHandler.meetingDetails.meetingUUID
      );
    }
  }

  sendMeetingMessage(messageData: any) {
    let chatRecipient = messageData.everyone
      ? "everyone"
      : this.selectedChatUser;
    this.logger.info(
      "UI",
      `User=>${this.appContext.currentUser.userName} Sent a chat Message to=>${chatRecipient} in meeting=>${this.meetingHandler.meetingDetails.meetingName}`,
      {
        meetingDetails: this.meetingHandler.meetingDetails,
        currentUser: this.appContext.currentUser,
        messageData: messageData,
      },
      this.meetingHandler.meetingDetails.meetingUUID
    );

    this.meetingHandler.meetingFacade.sendMessage(messageData);
  }

  getMessageHistory(data: any) {
    if (data.everyone) {
      let meetingUUID = data.of;
      return this.api.getGroupChatHistory(this.meetingUUID);
    } else {
      let userUUID = data.of;
      return this.api.getChatHistory(userUUID);
    }
  }

  loadChatHistory() {
    try {
      let data = {
        everyone:
          this.chatUser == "everyone" ||
          this.chatUserselected == "everyone" ||
          this.chatUser.includes("Event")
            ? true
            : false,
        of: this.chatUser == "everyone" ? "" : this.chatUser,
      };

      setTimeout(() => {
        // if (!this.appContext.currentUser['translateLanguage']) {
        //   this.chatSettings['translateLanguage'] = 'en';
        //   this.appContext.currentUser['translateLanguage'] = "en";
        // }

        if (this.meetingUUID) {
          // || this.dialogHandler['eventUUID']
          let scrollSelector = $(this.chatWindow.nativeElement).find(
            ".chat-writing"
          );
          if (window.innerWidth > 680) {
            $(scrollSelector).focus();
          }
        }
      }, 300);

      setTimeout(() => {
        $(this.chatWindow.nativeElement)
          .find(".separator")
          .not(":first")
          .hide();
      }, 0);

      // this.fetchLocalChat();
      // this.fetchDBChat(data);

      if (this.chatUser != "everyone") {
        let currentUser = this.chatUser;

        if (
          this.meetingHandler.totalChatCount &&
          this.meetingHandler.meetingFacade["meeting"].participants[
            this.chatUser
          ].hasOwnProperty("chatCount")
        ) {
          this.meetingHandler.totalChatCount =
            this.meetingHandler.totalChatCount -
            this.meetingHandler.meetingFacade["meeting"].participants[
              this.chatUser
            ].chatCount;
        }

        if (
          this.totalPrivateChatCount &&
          this.meetingHandler.meetingFacade["meeting"].participants[
            this.chatUser
          ].hasOwnProperty("chatCount")
        ) {
          this.totalPrivateChatCount =
            this.totalPrivateChatCount -
            this.meetingHandler.meetingFacade["meeting"].participants[
              this.chatUser
            ].chatCount;
        }

        if (
          this.meetingHandler.meetingFacade["meeting"].participants[
            this.chatUser
          ].chatCount
        ) {
          this.meetingHandler.participantCards[this.chatUser].chatCount = 0;
          this.meetingHandler.meetingFacade["meeting"].participants[
            this.chatUser
          ].chatCount = 0;

          // Handle Global-chat counts
          /*
          if (this.appContext.totalChats) {
            this.appContext.totalChats -= this.appContext[this.chatUser];
          }
          if (this.appContext.individualChats) {
            this.appContext.individualChats -= this.appContext[this.chatUser];
          }
          this.appContext[this.chatUser] = 0;
          */
        }

        // Fetch from cache if pre-loaded for perticular user
        if (this.chatCache.get(this.chatUser)) {
          this.chatCache.get(this.chatUser).map((chat) => {
            if (!chat["time"]) {
              chat["time"] = moment(chat.timestamp).format("hh:mm A");
            }
          });
          this.chatMessages = JSON.parse(
            JSON.stringify(this.chatCache.get(this.chatUser))
          );

          setTimeout(() => {
            let scrollSelector = $(this.chatWindow.nativeElement).find(
              ".chat-body"
            );
            $(scrollSelector).animate(
              { scrollTop: $(scrollSelector)[0].scrollHeight },
              "fast"
            );
          }, 0);

          return;
        } else {
          this.chatMessages = [];
        }
      } else {
        // this.selectedChatUser = this.chatUser;
        if (this.meetingHandler.totalChatCount) {
          this.meetingHandler.totalChatCount =
            this.meetingHandler.totalChatCount - this.everyoneChatCount;
        }

        if (this.everyoneChatCount) {
          this.everyoneChatCount = 0;
        }

        // Fetch from cache if pre-loaded for 'everyone' group
        if (this.chatCache.get("everyoneChatCache")) {
          this.chatCache.get("everyoneChatCache").map((chat) => {
            if (!chat["time"]) {
              chat["time"] = moment(chat.timestamp).format("hh:mm A");
            }
          });
          this.chatMessages = JSON.parse(
            JSON.stringify(this.chatCache.get("everyoneChatCache"))
          );

          setTimeout(() => {
            let scrollSelector = $(this.chatWindow.nativeElement).find(
              ".chat-body"
            );
            $(scrollSelector).animate(
              { scrollTop: $(scrollSelector)[0].scrollHeight },
              "fast"
            );
          }, 0);

          return;
        } else {
          this.chatMessages = [];
        }
      }

      this.getMessageHistory(data).subscribe((messages) => {
        if (messages["chatHistory"].length) {
          if (this.chatUser == "everyone" ? true : false) {
            this.chatCache.set(
              "everyoneChatCache",
              messages["chatHistory"]
                .map((e) => JSON.parse(e))
                .map((chat) =>
                  Object.assign(
                    {},
                    { time: moment(chat.timestamp).format("hh:mm A") },
                    chat
                  )
                )
            );
            this.updateChatMessageWithTranslatedVerion(
              messages,
              "everyoneChatCache"
            );
          } else {
            let meetingMsg = [];
            messages["chatHistory"]
              .map((e) => JSON.parse(e))
              .map((chat) => {
                Object.assign(
                  {},
                  { time: moment(chat.timestamp).format("hh:mm A") },
                  chat
                );

                if (chat.hasOwnProperty("meetingUUID")) {
                  if (this.meetingUUID == chat.meetingUUID) {
                    meetingMsg.push(chat);
                  }
                } else {
                  // Global individual messages
                  meetingMsg.push(chat);
                }
              });
            this.chatCache.set(this.chatUser, meetingMsg);
            this.updateChatMessageWithTranslatedVerion(messages, this.chatUser);
          }

          setTimeout(() => {
            if (this.chatWindow) {
              let scrollSelector = $(this.chatWindow.nativeElement).find(
                ".chat-body"
              );
              $(scrollSelector).animate(
                { scrollTop: $(scrollSelector)[0].scrollHeight },
                "fast"
              );
            }
          }, 100);
        } else {
          if (this.chatUser == "everyone") {
            this.chatCache.set("everyoneChatCache", []);
          } else {
            this.chatCache.set(this.chatUser, []);
          }
          this.chatMessages = [];
        }
      });
    } catch (error) {
      this.logger.info(
        "UI",
        "Angular unhandled exception inside loadChatHistory( ) in chat.component",
        {
          currentUser: this.appContext["currrentUser"],
          meetingDetails: this.meetingHandler.meetingDetails,
          errorDetails: error,
        },
        this.meetingHandler.meetingDetails.meetingUUID
      );
    }
  }

  updateChatMessageWithTranslatedVerion(messages, user) {
    let self = this;

    this.api.getTranslatedMsg(this.meetingUUID).subscribe((response) => {
      if (response["data"].length) {
        _.forEach(self.chatCache.get(user), function (chat, chatMessageIndex) {
          _.forEach(response["data"], function (translatedMsg, index) {
            // console.log(JSON.parse(translatedMsg))

            if (chat.messageID == JSON.parse(translatedMsg).messageID) {
              self.chatCache.get(user)[chatMessageIndex] =
                JSON.parse(translatedMsg);
            }
          });

          if (user != "everyoneChatCache" || self.chatType != "meeting") {
            self.chatMessages = JSON.parse(
              JSON.stringify(self.chatCache.get(user))
            );
          }
        });
      } else {
        if (user != "everyoneChatCache") {
          self.chatMessages = JSON.parse(
            JSON.stringify(self.chatCache.get(user))
          );
        }

        if (self.chatType != "meeting") {
          this.chatMessages = JSON.parse(
            JSON.stringify(self.chatCache.get(user))
          );
        }
      }
    });
  }

  hover(timerbar, time) {
    if (timerbar) {
      $(timerbar).css("animation", "none");
    }
  }

  hoverOut(timerbar, time) {
    if(this.replyContainer.nativeElement.classList?.contains('reply-show')) {
      return;
    }

    if (timerbar) {
      $(timerbar).css("animation", `reducewidth ${time} linear forwards`);
    }
  }

  messageClosed($event) {
    this.msgPopCount = this.msgPopCount.filter(id => id != $event.message.data.msgId)
  }

  showMessageNotification(messageData) {
    const messageClickHandler = (messageDataRef) => {
    }; 

    if (this.appContext.currentUser?.autoPopup) {
      let originalMessage = messageData.nativeMessage || messageData.message;
      let translatedMessage = messageData.nativeMessage
        ? messageData.message
        : "";

      let finalMessage = translatedMessage
        ? `${translatedMessage} (${originalMessage})`
        : originalMessage;

      let msgId = uuidv4().substr(0, 7);
      this.appContext.showMessageNotification(
        {
          title: messageData.everyone
            ? `${messageData.fromName} sent a message on global`
            : `${messageData.fromName} sent a message`,
          body:
            finalMessage.length > 100
              ? finalMessage.substr(0, 100) + "..."
              : finalMessage,
          timestamp: moment(messageData["timestamp"]).format("hh:mm A"),
          duration:
            Number(this.appContext.currentUser?.autoPopupDelay || 3) * 1000,
          msgId: msgId,
          messageData
        },
        messageClickHandler.bind(this, messageData)
      );

      if (this.msgPopCount.length > 2) {
        let removeId = this.msgPopCount.splice(0, 1)[0];
        $(`.${removeId} .p-toast-icon-close-icon`).click();
      }

      this.msgPopCount.push(msgId);
    }
  }
}
