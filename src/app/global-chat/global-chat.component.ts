import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';

import { ApiService } from '../service/api.service';
import { ContextService } from "./../service/context.service";
import { environment } from 'src/environments/environment';

import * as moment from 'moment';
import * as _ from "lodash";
import * as $ from "jquery";

@Component({
  selector: 'app-global-chat',
  templateUrl: './global-chat.component.html',
  styleUrls: ['./global-chat.component.scss']
})
export class GlobalChatComponent implements OnInit {
  @ViewChild('chatWindow') chatWindow: ElementRef;
  @ViewChild('chatBody') chatBody: ElementRef;
  @ViewChild('userRadioBtn') userRadioBtn: ElementRef;

  constructor(private http: HttpClient, private api: ApiService, public appContext: ContextService) { }

  meetingHandler: any;
  dialogHandler: any;

  chatMessages = [];
  chatMessage: string;

  chatTranslationLang = [];
  ChatTransparency: number = 100;
  emojiCategoryExclude = ['Flags'];
  chatWindowOpacity: string = 'rgba(255, 255, 255, 0.99)';

  selectedChatUser: string = "Select User";
  chatUser: string;
  chatUserselected: string = "everyone";

  chatCache = new Map();
  chatSettings = {};
  isDropup: Boolean = false;

  translationCharCount: number = 0;
  everyoneChatCount: number = 0;

  autoPopupDelay = [];
  autoPopupChatTimeout;

  showAllBtn: Boolean = true;
  showUserlist: Boolean = true;
  showChatWindow: Boolean = false;
  isquote: Boolean = false;

  quoteMsg: string;
  quoteUser: string;
  quoteTime: string;

  initialUtcTime: number;
  initialLocalTime: number;

  toppings = [];
  toppingList: string[] = ['Group', 'Meeting', 'Individual'];
  chatType: string;
  multiGroupChatList: string[] = [];

  isCollapsed: Boolean = false;
  environment = environment;
  moment = moment;

  isMyMsg;

  headerOptions = {
    headers: new HttpHeaders({
      'Content-type': 'application/json',
      'Ocp-Apim-Subscription-Key': atob(environment.translatorKey),
    })
  };

  ngOnInit(): void {
    /* if (window.innerWidth < 680) {
      this.ChatTransparency = 50;
      this.chatWindowOpacity = 'rgba(255, 255, 255, 0.50)';
    } */
    for (let i = 10; i <= 60; i += 5) {
      this.autoPopupDelay.push(i + "");
    }

    setTimeout(() => {
      this.getTranslatorLanguages();

      this.api.getUtcTime().subscribe((date) => {
        this.initialUtcTime = moment(date['time']).unix();
        this.initialLocalTime = moment(new Date()).unix();
      });
    }, 1500)
  }

  // initializeChatHandler(dialogHandler: any, meetingHandler: any) {
  //   console.log(dialogHandler,meetingHandler,"meetingHandler global")
  //   this.dialogHandler = dialogHandler;
  //   this.meetingHandler = meetingHandler;
  // }

  fullScreenMode() {
    $(this.chatWindow.nativeElement).toggleClass('chat-fullscreen');
    if (!this.appContext.isMobile) {
      $(this.chatWindow.nativeElement).css('transform', 'translate3d(-80px, 0px, 0px)');
    } else {
      if (!this.isDropup) {
        $(this.chatWindow.nativeElement).css('transform', 'translate3d(0px, 0px, 0px)');
      }
    }
    $(this.chatBody.nativeElement).toggleClass('chat-body-fullscreen');

    this.isDropup = !this.isDropup;
    let maximizeIcon = $(this.chatWindow.nativeElement).find(".pi-window-maximize");
    let minimizeIcon = $(this.chatWindow.nativeElement).find(".pi-window-minimize");

    $(maximizeIcon).toggleClass('d-none');
    $(minimizeIcon).toggleClass('d-none');
  }

  getTranslatorLanguages() {
    let translatorLanguages = [];
    this.http.get(environment.translatorLangListURL).subscribe((data) => {
      _.forEach(data['translation'], function (language, index) {
        language.shortName = index;
        translatorLanguages.push(language);
      })
      this.chatTranslationLang = _.concat(this.chatTranslationLang, translatorLanguages);
      console.log(this.chatTranslationLang);
    })
  }

  toggleChatWindow() {
    if (!this.showChatWindow) {
      this.loadChatHistory();
    }
    this.showChatWindow = !this.showChatWindow;
  }

  chatCardToggle() {
    $(this.chatBody.nativeElement).toggleClass('chat-body-fullscreen-settingsToggle');
    this.isCollapsed = !this.isCollapsed;
  }


  addEmoji(event: any) {
    const { chatMessage } = this;
    this.chatMessage = this.chatMessage ? `${chatMessage}${event.emoji.native}` : `${event.emoji.native}`;
  }

  formatLabel(value: number) {
    return value + '%';
  }

  setOpacity() {
    switch (this.ChatTransparency) {
      case 0: this.chatWindowOpacity = 'rgba(255, 255, 255, 0.01)'; break;
      case 10: this.chatWindowOpacity = 'rgba(255, 255, 255, 0.10)'; break;
      case 20: this.chatWindowOpacity = 'rgba(255, 255, 255, 0.20)'; break;
      case 30: this.chatWindowOpacity = 'rgba(255, 255, 255, 0.30)'; break;
      case 40: this.chatWindowOpacity = 'rgba(255, 255, 255, 0.40)'; break;
      case 50: this.chatWindowOpacity = 'rgba(255, 255, 255, 0.50)'; break;
      case 60: this.chatWindowOpacity = 'rgba(255, 255, 255, 0.60)'; break;
      case 70: this.chatWindowOpacity = 'rgba(255, 255, 255, 0.70)'; break;
      case 80: this.chatWindowOpacity = 'rgba(255, 255, 255, 0.80)'; break;
      case 90: this.chatWindowOpacity = 'rgba(255, 255, 255, 0.90)'; break;
      case 100: this.chatWindowOpacity = 'rgba(255, 255, 255, 0.99)'; break;
      default: console.log("Invalid value of Transparency !");
    }
  }


  changeChatFilter() {
    console.log(this.toppings)

    if (this.toppings.includes('Meeting')) {
      let isMeetingExists = _.every(this.dialogHandler.appContext.meetingsArray, (member) => {
        return _.some(this.meetingHandler.chatMembers, (user) => {
          return (user.meetingName ? user.meetingName == member.meetingName : false)
        })
      });

      if (!isMeetingExists) {
        _.each(this.dialogHandler.appContext.meetingsArray, (meeting) => {
          this.meetingHandler.chatMembers.push(meeting);
          this.multiGroupChatList.push(meeting['meetingUUID']);
        })
      }
    } else {
      this.meetingHandler.chatMembers = _.filter(this.meetingHandler.chatMembers, (member) => {
        return !member.hasOwnProperty('meetingName');
      })
      this.multiGroupChatList = _.filter(this.multiGroupChatList, (member) => {
        return !member.includes('Meeting');
      })
    }

    if (this.toppings.includes('Group')) {
      let isGrouplistexists = _.some(this.meetingHandler.chatMembers, (member) => { return member.hasOwnProperty('eventName'); })

      if (!isGrouplistexists) {
        this.meetingHandler.chatMembers.push(this.dialogHandler.appContext.eventData);
        this.multiGroupChatList.push(this.dialogHandler.appContext.eventData.eventUUID);
      }
    } else {
      this.meetingHandler.chatMembers = _.filter(this.meetingHandler.chatMembers, (member, index) => {
        return !member.hasOwnProperty('eventName');
      })
      this.multiGroupChatList = _.filter(this.multiGroupChatList, (member) => {
        return !member.includes('Event');
      })
    }

    if (this.toppings.includes('Individual')) {
      let isIndividualUsersExists = _.some(this.meetingHandler.chatMembers, (member) => {
        return _.some(this.dialogHandler.appContext.allUsersObj, (user) => {
          return (user.userUUID ? user.userUUID == member.userUUID : false)
        })
      });

      if (!isIndividualUsersExists) {
        let self = this;
        Object.keys(this.dialogHandler.appContext.allUsersObj).forEach(function (member) {
          if (self.dialogHandler.appContext.currentUser.userUUID != member) {
            self.meetingHandler.chatMembers.push(self.dialogHandler.appContext.allUsersObj[member]);
            self.multiGroupChatList.push(self.dialogHandler.appContext.allUsersObj[member]['userUUID']);
          }
        })
      }
    } else {
      this.meetingHandler.chatMembers = _.filter(this.meetingHandler.chatMembers, (member, index) => {
        return !member.hasOwnProperty('userUUID');
      })
      this.multiGroupChatList = _.filter(this.multiGroupChatList, (member) => {
        return !member.includes('User');
      })
    }

    this.loadChatHistory();
    if (!this.toppings.length) {
      $(this.chatWindow.nativeElement).find('textarea').prop("disabled", true);
    } else {
      $(this.chatWindow.nativeElement).find('textarea').prop("disabled", false);
      this.chatUserselected = "everyone";
      this.selectedChatUser = "Select User";
    }
  }


  userSelected(member: any) {
    this.chatUserselected = null;
    this.selectedChatUser = member.meetingName || member.userName || member.eventName;
    this.chatUser = member.meetingName ? member.meetingUUID : member.userUUID ? member.userUUID : member.eventUUID;
    this.handleChatCount();
    this.loadChatHistory();
  }


  updateChatSettings(settings: string) {
    if (settings == 'autoPopup') {
      this.chatSettings['autoPopup'] = this.meetingHandler.currentUser.autoPopup;
    }
    if (settings == 'autoPopupDelay') {
      this.chatSettings['autoPopupDelay'] = this.meetingHandler.currentUser.autoPopupDelay;
    }
    if (settings == 'translate') {
      this.chatSettings['translate'] = this.meetingHandler.currentUser.translate;
    }
    if (settings == 'translateLanguage') {
      this.chatSettings['translateLanguage'] = this.meetingHandler.currentUser.translateLanguage;

      if (!this.meetingHandler.currentUser.translate) {
        this.chatSettings['translate'] = true;
        this.meetingHandler.currentUser.translate = true;
      }
    }
    this.chatSettings['userUUID'] = this.meetingHandler.currentUser.userUUID;
    this.chatSettings['userName'] = this.meetingHandler.currentUser.userName;

    if (this.dialogHandler.eventUUID) {
      this.chatSettings['eventUUID'] = this.dialogHandler.eventUUID;
    } else {
      this.chatSettings['meetingUUID'] = this.dialogHandler.meetingUUID;
    }

    this.dialogHandler.api.updateUserDetails(this.chatSettings).subscribe(resp => {
      this.dialogHandler.appContext.showSnackBar('success', `Chat settings updated successfully.`, 2000);
    })
  }


  changeUser() {
    this.chatUserselected = 'everyone';
    this.selectedChatUser = 'Select User';
    this.handleChatCount();
    this.loadChatHistory();
  }


  triggerUserSelect() {
    setTimeout(() => {
      this.chatUserselected = 'everyone';
      $(this.userRadioBtn.nativeElement).click();
    }, 0)
  }


  copyMsg(chat: any) {
    var $temp = $("<textarea></textarea>");
    $("body").append($temp);
    $temp.val(chat.message).select();
    document.execCommand("copy");
    $temp.remove();
  }


  replyMsg(chat: any) {
    this.isquote = true;
    this.quoteMsg = chat.message;
    this.quoteUser = chat.fromName;
    this.quoteTime = moment(chat['timestamp']).format("hh:mm A");

    let scrollSelector = $(this.chatWindow.nativeElement).find('.chat-writing');
    $(scrollSelector).focus();
  }


  replyToALL(chat: any) {
    this.isquote = true;
    this.quoteMsg = chat.message;
    this.quoteUser = chat.fromName;
    this.quoteTime = moment(chat['timestamp']).format("hh:mm A");

    this.chatUserselected = "everyone";
    this.selectedChatUser = "Select User";
    // this.chatUser = chat.meetingName ? chat.meetingUUID : chat.from ? chat.from : chat.eventUUID;
    this.loadChatHistory();

    let scrollSelector = $(this.chatWindow.nativeElement).find('.chat-writing');
    $(scrollSelector).focus();
  }


  deleteMsg(chat: any) {
    this.dialogHandler.meetingUUID ? chat['meetingUUID'] = this.dialogHandler.meetingUUID : '';
    // chat['to'] = this.chatUser != 'everyone' ? this.chatUser : this.dialogHandler.meetingUUID;

    this.api.deleteChatMessage(chat).subscribe((response) => {
      if (response['status'] == "success") {

        this.chatMessages = JSON.parse(JSON.stringify(_.filter(this.chatMessages, (messageData: any) => {
          return chat.messageID != messageData.messageID;
        })));

        this.deleteMsgFromAllCacheDatastructures(chat);

        this.dialogHandler.rtc.deleteChatMessage(chat);
      }
      this.dialogHandler.appContext.sendLogs('info', 1000, 'Delete Message', { component: 'global-chat-component', method: 'deleteMsg', data: { chatData: chat, ApiResponse: response } });
    });
  }


  deleteMsgFromAllCacheDatastructures(chat: any) {
    // delete msg to meeting-chat data-structure too only if meeting-chat window is opened
    let meetingChat: any;

    if (this.dialogHandler.appContext.meetingDialogsArray.length == 1) {
      meetingChat = this.dialogHandler.appContext.meetingDialogs[Object.keys(this.dialogHandler.appContext.meetingDialogs)[0]];
    } else if (this.dialogHandler.appContext.meetingDialogsArray.length > 1) {
      meetingChat = this.dialogHandler.appContext.meetingDialogs[chat.everyone ? chat['to'] : chat['meetingUUID']];
    }

    if (meetingChat) {
      if (meetingChat.hasOwnProperty('chatComponentReference')) {
        if (meetingChat.chatComponentReference.showChatWindow && meetingChat.chatComponentReference.chatUser == (chat.everyone ? "everyone" : chat.to)) {
          
          meetingChat.chatComponentReference.chatMessages = _.filter(meetingChat.chatComponentReference.chatMessages, (messageData: any) => {
            return chat.messageID != messageData.messageID;
          });
        }
      }
    }

    if (this.chatUserselected == 'everyone') {
      this.chatCache.set(this.returnCacheKey(), _.filter(this.chatCache.get(this.returnCacheKey()), (messageData: any) => {
        return chat.messageID != messageData.messageID;
      }))

      // delete the chat in all cache data-structures
      if (this.chatCache.size > 1) {
        var keys = [];

        this.chatCache.forEach((value, key) => {
          if (key != this.returnCacheKey()) {
            keys.push(key);
          }
        });

        if (keys.length) {
          keys.forEach(element => {
            this.chatCache.set(element, _.filter(this.chatCache.get(element), (messageData: any) => {
              return chat.messageID != messageData.messageID;
            }))
          });
        }
      }
    } else {
      this.chatCache.set(this.chatUser, _.filter(this.chatCache.get(this.chatUser), (messageData: any) => {
        return chat.messageID != messageData.messageID;
      }))
    }

    // delete msg from meeting-chat data-structure too
    if (((this.chatUserselected && this.toppings.includes('Meeting')) || (!this.chatUserselected && this.chatUser.includes('Meeting'))) && meetingChat) {
      if (meetingChat.hasOwnProperty('chatComponentReference')) {
        if (meetingChat.chatComponentReference.chatCache.get("everyoneChatCache")) {

          meetingChat.chatComponentReference.chatCache.set("everyoneChatCache",
            _.filter(meetingChat.chatComponentReference.chatCache.get("everyoneChatCache"), (messageData: any) => {
              return chat.messageID != messageData.messageID;
            }));
        }
      }
    }

    // delete msg from meeting-chat data-structure too
    if ((this.chatUserselected && this.toppings.includes('Individual')) || (!this.chatUserselected && this.chatUser.includes('User')) && meetingChat) {
      if (meetingChat.hasOwnProperty('chatComponentReference')) {
        if (meetingChat.chatComponentReference.chatCache.get(chat['to'])) {

          meetingChat.chatComponentReference.chatCache.set(chat['to'],
            _.filter(meetingChat.chatComponentReference.chatCache.get(chat['to']), (messageData: any) => {
              return chat.messageID != messageData.messageID;
            }));
        }
      }
    }
  }


  deleteMeetingMessage(messageData: any) {
    this.chatMessages = JSON.parse(JSON.stringify(_.filter(this.chatMessages, (chat: any) => {
      return chat.messageID != messageData.messageID;
    })));

    if (messageData['everyone']) {
      this.chatCache.set("everyoneChatCache", _.filter(this.chatCache.get("everyoneChatCache"), (chat: any) => {
        return chat.messageID != messageData.messageID;
      }))
    } else if (!messageData['everyone'] && this.chatCache.get(messageData.from)) {
      this.chatCache.set(messageData.from, _.filter(this.chatCache.get(messageData.from), (chat: any) => {
        return chat.messageID != messageData.messageID;
      }))
    }
  }


  sendChat(event, chatMessage, autoPopup) {
    if (this.toppings.length) {
      event.preventDefault();
      if (chatMessage.trim().length) {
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
      setTimeout(() => $(this.chatWindow.nativeElement).find('.chat-writing').val(""), 0)
    }
  }


  sendMessage(chatMessage, autoPopup) {
    let messageData = {
      message: chatMessage,
      // to: this.chatUser == 'everyone' ? '' : this.chatUser, // send meeting ID(eventID)
      timestamp: Date.now(),
      chatType: this.appContext['globalChatType'],
      from: this.appContext.currentUser.userUUID,
      fromName: this.appContext.currentUser.userName,
      everyone: this.chatUserselected == 'everyone' || !this.chatUser.includes('User') ? true : false,
      messageID: moment.utc(this.initialUtcTime).unix() + (moment(Date.now()).unix() - moment(this.initialLocalTime).unix()),
    };

    if (this.isquote) {
      messageData['replyMsg'] = this.quoteMsg;
      messageData['replyName'] = this.quoteUser;
      messageData['replyTime'] = this.quoteTime;
    }

    messageData["isMyMsg"] = true;
    this.dialogHandler.sendMeetingMessage(messageData)

    if (this.dialogHandler.appContext['globalChatType']) {
      this.chatType = this.dialogHandler.appContext['globalChatType'];
    } else {
      this.chatType = 'meeting';
    }

    this.addMsgtoAllCacheDatastructures(messageData);

    if (autoPopup) {
      this.dialogHandler.autoPopupChatReference.autoPopupChatMessages.push(messageData);
      this.dialogHandler.autoPopupChatReference.showChatControls = false;
      setTimeout(() => {
        this.dialogHandler.autoPopupChatReference.autoPopupChatMessages.shift();
      }, this.meetingHandler.currentUser.autoPopupDelay * 1000)
    }
    this.chatMessage = "";

    let scrollSelector = $(this.chatWindow.nativeElement).find('.ui-scrollpanel-content');
    $(scrollSelector).animate({ scrollTop: $(scrollSelector)[0].scrollHeight }, 'slow');
    // new Audio('assets/audio/dew_drops.mp3').play();
  }


  addMsgtoAllCacheDatastructures(messageData: any) {
    let meetingChat: any;
    if (this.dialogHandler.appContext.meetingDialogsArray.length == 1) {
      meetingChat = this.dialogHandler.appContext.meetingDialogs[Object.keys(this.dialogHandler.appContext.meetingDialogs)[0]];
    } else if (this.dialogHandler.appContext.meetingDialogsArray.length > 1) {
      meetingChat = this.dialogHandler.appContext.meetingDialogs[messageData.everyone ? messageData['to'] : messageData['meetingUUID']];
    }

    // add the chat in all cache data-structures
    if (this.chatCache.size) {
      var MeetingCachekeys = [], privateCachekeys = [], groupCachekeys = [];

      this.chatCache.forEach((value, key) => {
        if (this.toppings.includes('Meeting')) {
          if (key.includes('Meeting')) {
            MeetingCachekeys.push(key);
          }
        } else if (this.toppings.includes('Group')) {
          if (key.includes('Group')) {
            groupCachekeys.push(key);
          }
        } else if (this.toppings.includes('Individual')) {
          if (key.includes('User')) {
            privateCachekeys.push(key);
          }
        }
      });

      if (groupCachekeys.length) {
        groupCachekeys.forEach(element => {
          this.chatCache.get(element).push(messageData)
        });
      }

      if (MeetingCachekeys.length) {
        MeetingCachekeys.forEach(element => {
          this.chatCache.get(element).push(messageData)
        });
      }

      if (privateCachekeys.length) {
        privateCachekeys.forEach(element => {
          this.chatCache.get(element).push(messageData)
        });
      }
    } else {
      this.chatCache.set(this.returnCacheKey(), []);
    }

    // add msg to global-chat data-structure too
    if (meetingChat) {
      if (messageData['to'].includes('Meeting') && meetingChat.hasOwnProperty('chatComponentReference')) {
        if (meetingChat.chatComponentReference.chatCache.get("everyoneChatCache")) {
          meetingChat.chatComponentReference.chatCache.get("everyoneChatCache").push(messageData);
        }
      } else if (messageData['to'].includes('User') && meetingChat.hasOwnProperty('chatComponentReference')) {
        if (meetingChat.chatComponentReference.chatCache.get(messageData['to'])) {
          meetingChat.chatComponentReference.chatCache.get(messageData['to']).push(messageData);
        }
      }
    }

    this.chatMessages.push(messageData);

    // Add msg to meeting-chat data-structures if chat-window is open
    if (meetingChat) {
      if (meetingChat.hasOwnProperty('chatComponentReference') && meetingChat.chatComponentReference.showChatWindow) {
        if ((messageData.everyone && meetingChat.chatComponentReference.chatUser == "everyone") || messageData['to'] == meetingChat.chatComponentReference.chatUser) {
          meetingChat.chatComponentReference.chatMessages.push(messageData);

          let meetingChatScrollSelector = $(meetingChat.chatComponentReference.chatWindow.nativeElement).find('.ui-scrollpanel-content');
          $(meetingChatScrollSelector).animate({ scrollTop: $(meetingChatScrollSelector)[0].scrollHeight }, 'slow');
        }
      }
    }
  }


  receiveMessage(messageData: any) {
    if (messageData.to.includes('Meeting') || messageData.to.includes('User') || messageData.to.includes('Event')) {

      ///////  Start Chat-count handler ////////
      if (!this.meetingHandler.currentUser.autoPopup && (!this.showChatWindow || (this.showChatWindow &&
        (this.chatUser != messageData.to && (messageData.to.includes('Meeting') || messageData.to.includes('Event')))
        || (this.chatUser != messageData.from && messageData.to.includes('User'))))) {

        let meetingChat = this.appContext.meetingDialogs[messageData.everyone ? messageData.to : messageData['meetingUUID']];

        if (this.appContext.hasOwnProperty('meetingDialogsArray') && this.appContext.meetingDialogsArray.length && (messageData.to.includes('Meeting') || messageData.to.includes('User'))) {
          if (meetingChat) {
            if (meetingChat.hasOwnProperty('chatComponentReference')) {
              if (meetingChat.chatComponentReference.showChatWindow) {
                if (meetingChat.chatComponentReference.chatUser != (messageData.to.includes('Meeting') ? "everyone" : messageData.from)) { // meeting chat window not opened
                  // if (!this.appContext.meetingDialogs[messageData.to].participants.length) { // meeting not started
                  this.incrementChatCount(messageData);
                }
              } else {
                this.incrementChatCount(messageData);
              }
            } else {
              this.incrementChatCount(messageData);
            }
          } else {
            this.incrementChatCount(messageData);
          }
        } else {
          this.incrementChatCount(messageData);
        }
      }
      ///////  End Chat-count handler ////////

      messageData['isMyMsg'] = false;
      // messageData['time'] = moment(messageData['timestamp']).format("hh:mm A");

      if (this.meetingHandler.currentUser.translate && this.meetingHandler.currentUser.translateLanguage != "en" &&
        !Number.isInteger(parseInt(messageData.message)) && messageData.message.length > 1 && messageData.message.length <= 100 &&
        (this.translationCharCount + messageData.message.length) < this.environment.translatorCharLimit) {

        this.translateMsg(messageData);
      } else {
        this.DontTranslateMsg(messageData);
      }
    }
  }


  incrementChatCount(messageData: any) {
    if (messageData.to.includes('User') && messageData.to == this.appContext.currentUser.userUUID) {
      this.appContext.totalChats++;
      this.appContext.individualChats++;

      if (!this.appContext.hasOwnProperty(messageData.from)) {
        this.appContext[messageData.from] = 0;
      }
      this.appContext[messageData.from]++;

    } else if (messageData.to.includes('Event')) {
      this.appContext.totalChats++;
      this.appContext.groupChats++;

      if (!this.appContext.hasOwnProperty(messageData.to)) {
        this.appContext[messageData.to] = 0;
      }
      this.appContext[messageData.to]++;

    } else if (messageData.to.includes('Meeting')) {// && this.appContext.currentUser.meetings.includes(messageData.to)
      // if (!this.appContext.meetingDialogs[messageData.meetingUUID]) {//  .chatComponentReference.showChatWindow
      this.appContext.totalChats++;
      this.appContext.meetingChats++;

      if (!this.appContext.hasOwnProperty(messageData.to)) {
        this.appContext[messageData.to] = 0;
      }
      this.appContext[messageData.to]++;
      // }
    }
  }


  translateMsg(messageData: any) {
    this.http.post(`${environment.translatorApiURL}?api-version=3.0&to=${this.meetingHandler.currentUser.translateLanguage} `,
      [{ 'text': messageData['message'] }], this.headerOptions)
      .subscribe((response) => {
        this.translationCharCount += messageData.message.length;
        messageData['nativeMessage'] = messageData['message'];
        messageData['message'] = response[0]['translations'][0]['text'];

        if (messageData.everyone && (messageData.to.includes('Meeting') || messageData.to.includes('Event')) && this.chatCache.get(messageData.to)) {
          this.chatCache.get(messageData.to).push(messageData);

          if (this.showChatWindow && this.chatUser == messageData.to) {
            this.chatMessages = JSON.parse(JSON.stringify(this.chatCache.get(messageData.to)));
          }
        } else if (!messageData.everyone && messageData.to.includes('User') && this.chatCache.get(messageData.from)) {
          this.chatCache.get(messageData.from).push(messageData);

          if (this.showChatWindow && this.chatUser == messageData.from) {
            this.chatMessages = JSON.parse(JSON.stringify(this.chatCache.get(messageData.from)));
          }
        }

        let scrollSelector = $(this.chatWindow.nativeElement).find('.ui-scrollpanel-content');
        $(scrollSelector).animate({ scrollTop: $(scrollSelector)[0].scrollHeight }, 'slow');

        let data = {
          "data": messageData
        }

        if (messageData.to.includes('Meeting')) {
          data['meetingUUID'] = messageData.meetingUUID;
        } else if (messageData.to.includes('Event')) {
          data['eventUUID'] = messageData.eventUUID;
        } else if (messageData.to.includes('User')) {
          data['userUUID'] = messageData.from;
        }

        this.api.updateTranslatedMsg(messageData).subscribe((response) => {
          if (response['status'] == "success") {
            // console.log(response)
          }
        });


        /* =========  Auto-popup-chat ========== */
        if (this.meetingHandler.currentUser.autoPopup) {// && !this.showChatWindow
          messageData['isMyMsg'] = false;
          // messageData['time'] = moment(messageData['timestamp']).format("hh:mm A");

          this.dialogHandler.autoPopupChatReference.autoPopupChatMessages.push(messageData);
          this.autoPopupChatTimeout = setTimeout(() => {
            this.dialogHandler.autoPopupChatReference.autoPopupChatMessages.shift();
          }, this.meetingHandler.currentUser.autoPopupDelay * 1000)
        }
      },
        (error) => {
          this.DontTranslateMsg(messageData);
        });
  }


  DontTranslateMsg(messageData: any) {
    if (messageData.everyone && (messageData.to.includes('Meeting') || messageData.to.includes('Event')) && this.chatCache.get(messageData.to)) {
      this.chatCache.get(messageData.to).push(messageData);

      if (this.showChatWindow && this.chatUser == messageData.to) {
        this.chatMessages = JSON.parse(JSON.stringify(this.chatCache.get(messageData.to)));
      }
    } else if (!messageData.everyone && messageData.to.includes('User') && this.chatCache.get(messageData.from)) {
      this.chatCache.get(messageData.from).push(messageData);

      if (this.showChatWindow && this.chatUser == messageData.from) {
        this.chatMessages = JSON.parse(JSON.stringify(this.chatCache.get(messageData.from)));
      }
    }

    /* =========  Auto-popup-chat ========== */
    if (this.meetingHandler.currentUser.autoPopup) {// && !this.showChatWindow
      messageData['isMyMsg'] = false;
      // messageData['time'] = moment(messageData['timestamp']).format("hh:mm A");

      this.dialogHandler.autoPopupChatReference.autoPopupChatMessages.push(messageData);
      this.autoPopupChatTimeout = setTimeout(() => {
        this.dialogHandler.autoPopupChatReference.autoPopupChatMessages.shift();
      }, this.meetingHandler.currentUser.autoPopupDelay * 1000)
    }


    let scrollSelector = $(this.chatWindow.nativeElement).find('.ui-scrollpanel-content');
    $(scrollSelector).animate({ scrollTop: $(scrollSelector)[0].scrollHeight }, 'slow');
  }


  handleChatCount() {
    if (!this.chatUserselected && this.appContext[this.chatUser]) {
      this.appContext.totalChats -= this.appContext[this.chatUser];

      if (this.chatUser.includes('User')) {
        this.appContext.individualChats -= this.appContext[this.chatUser];

        // Handle chat-counts in meeting-dialog
        if (this.appContext.hasOwnProperty('meetingDialogsArray') && this.appContext.meetingDialogsArray.length) {
          if (this.appContext.meetingDialogsArray[0].instance.hasOwnProperty('meetingComponentReference')) {
            this.appContext.meetingDialogsArray[0].instance.meetingComponentReference.totalChatCount -= this.appContext.meetingDialogsArray[0].instance.meetingComponentReference.participantObject[this.chatUser].chatCount;
            this.appContext.meetingDialogsArray[0].instance.meetingComponentReference.participantsObj[this.chatUser].chatCount = 0;
            this.appContext.meetingDialogsArray[0].instance.meetingComponentReference.participantObject[this.chatUser].chatCount = 0;
          }
        }
      } else if (this.chatUser.includes('Event')) {
        this.appContext.groupChats -= this.appContext[this.chatUser];
      } else if (this.chatUser.includes('Meeting')) {
        this.appContext.meetingChats -= this.appContext[this.chatUser];

        // Handle chat-counts in meeting-dialog
        if (this.appContext.hasOwnProperty('meetingDialogsArray') && this.appContext.meetingDialogsArray.length) {
          if (this.appContext.meetingDialogsArray[0].instance.hasOwnProperty('meetingComponentReference')) {
            this.appContext.meetingDialogsArray[0].instance.meetingComponentReference.totalChatCount -= this.appContext.meetingDialogsArray[0].instance.chatComponentReference.everyoneChatCount;
            this.appContext.meetingDialogsArray[0].instance.chatComponentReference.everyoneChatCount = 0;
          }
        }
      }

      this.appContext[this.chatUser] = 0;
    }
  }


  loadChatHistory() {
    let data = {
      'everyone': this.chatUserselected == "everyone" || this.chatUser.includes('Event') || this.chatUser.includes('Meeting') ? true : false,
      'of': this.chatUser == 'everyone' ? '' : this.chatUser
    };

    setTimeout(() => {
      if (!this.meetingHandler.currentUser['translateLanguage']) {
        this.chatSettings['translateLanguage'] = 'en';
        this.meetingHandler.currentUser['translateLanguage'] = "en";
      }

      if (this.dialogHandler && (this.dialogHandler['meetingUUID'] || this.dialogHandler['eventUUID'])) {
        let scrollSelector = $(this.chatWindow.nativeElement).find('.chat-writing');
        $(scrollSelector).focus();
      }
    }, 300)

    // this.fetchLocalChat();
    // this.fetchDBChat(data);

    if (this.chatUserselected != 'everyone' && this.chatUser) {

      // Fetch from cache if pre-loaded for perticular user
      if (this.chatCache.get(this.chatUser)) {
        this.chatMessages = JSON.parse(JSON.stringify(this.chatCache.get(this.chatUser)));

        this.scrollToBottom();

        return;
      } else {
        this.chatMessages = [];
      }
    } else {
      // this.meetingHandler.totalChatCount = this.meetingHandler.totalChatCount - this.everyoneChatCount;

      // if (this.everyoneChatCount) {
      //   this.everyoneChatCount = 0;
      // }

      // Fetch from cache if pre-loaded for 'everyone' group
      /* if (this.chatCache.get('everyoneChatCache')) {
        this.chatCache.get('everyoneChatCache').map(chat => {
          if (!chat['time']) {
            chat['time'] = moment(chat.timestamp).format("hh:mm A");
          }
        });
        this.chatMessages = JSON.parse(JSON.stringify(this.chatCache.get('everyoneChatCache')));
  
        setTimeout(() => {
          let scrollSelector = $(this.chatWindow.nativeElement).find('.ui-scrollpanel-content');
          $(scrollSelector).animate({ scrollTop: $(scrollSelector)[0].scrollHeight }, 'fast');
        }, 100)
  
        return;
      } else {
        this.chatMessages = [];
      } */
      this.chatMessages = [];
    }

    let self = this;
    if (this.chatUserselected == "everyone" && this.multiGroupChatList.length) {

      if (this.chatCache.get(this.returnCacheKey())) {
        this.chatMessages = JSON.parse(JSON.stringify(this.chatCache.get(this.returnCacheKey())));
        this.scrollToBottom();
      } else {
        this.getMultiGroupMessageHistory();
      }
      return;
    } else if (this.chatUserselected == "everyone" && !this.multiGroupChatList.length) {
      return;
    }

    this.getMessageHistory(data);
  }


  returnCacheKey() {
    let cacheKey;

    if (this.toppings.includes('Group') && !this.toppings.includes('Meeting') && !this.toppings.includes('Individual')) {
      cacheKey = "allGroups_ChatCache";
    } else if (this.toppings.includes('Meeting') && !this.toppings.includes('Group') && !this.toppings.includes('Individual')) {
      cacheKey = "allMeetings_ChatCache";
    } else if (this.toppings.includes('Individual') && !this.toppings.includes('Group') && !this.toppings.includes('Meeting')) {
      cacheKey = "allUsers_ChatCache";
    } else if (this.toppings.includes('Group') && this.toppings.includes('Meeting') && !this.toppings.includes('Individual')) {
      cacheKey = "allGroups&Meetings_ChatCache";
    } else if (this.toppings.includes('Group') && !this.toppings.includes('Meeting') && this.toppings.includes('Individual')) {
      cacheKey = "allGroups&Users_ChatCache";
    } else if (!this.toppings.includes('Group') && this.toppings.includes('Meeting') && this.toppings.includes('Individual')) {
      cacheKey = "allMeetings&Users_ChatCache";
    } else if (this.toppings.includes('Group') && this.toppings.includes('Meeting') && this.toppings.includes('Individual')) {
      cacheKey = "allGroups&Meetings&Users_ChatCache";
    }

    return cacheKey;
  }


  getMultiGroupMessageHistory() {
    this.multiGroupChatList = _.compact(this.multiGroupChatList);

    this.api.getMultiGroupMessageHistory(this.multiGroupChatList).subscribe(messages => {
      // console.log(messages['chatHistory'])
      if (_.flattenDeep(messages['chatHistory']).length) {
        this.chatCache.set(this.returnCacheKey(), []);

        this.chatMessages = [];
        let msg = [];

        messages['chatHistory'].forEach(function (chats, index) {
          if (chats.length) {
            msg.push(JSON.parse(JSON.stringify(chats.map(e => JSON.parse(e)))));
          }
        })

        this.chatCache.set(this.returnCacheKey(), _.flatten(msg).sort(this.sortChatHistoryByTimestamp('timestamp', 'asc')));
        this.chatMessages = JSON.parse(JSON.stringify(_.flatten(msg).sort(this.sortChatHistoryByTimestamp('timestamp', 'asc'))));

        this.scrollToBottom();
      } else {
        this.chatCache.set(this.returnCacheKey(), []);
      }
    })
  }


  sortChatHistoryByTimestamp(key, order = 'asc') {
    return function innerSort(a, b) {
      if (!a.hasOwnProperty(key) || !b.hasOwnProperty(key)) {
        // property doesn't exist on either object
        return 0;
      }

      const varA = (typeof a[key] === 'string')
        ? a[key].toUpperCase() : a[key];
      const varB = (typeof b[key] === 'string')
        ? b[key].toUpperCase() : b[key];

      let comparison = 0;
      if (varA > varB) {
        comparison = 1;
      } else if (varA < varB) {
        comparison = -1;
      }
      return (
        (order === 'desc') ? (comparison * -1) : comparison
      );
    };
  }


  scrollToBottom() {
    setTimeout(() => {
      if (this.chatWindow) {
        let scrollSelector = $(this.chatWindow.nativeElement).find('.ui-scrollpanel-content');
        $(scrollSelector).animate({ scrollTop: $(scrollSelector)[0].scrollHeight }, 'fast');
      }
    }, 0)
  }


  getMessageHistory(data: any) {
    this.dialogHandler.getMessageHistory(data).subscribe(messages => {
      if (messages.chatHistory.length) {

        // if ((this.chatUser == 'everyone' ? true : false) && this.chatType == 'meeting') {
        //   this.chatCache.set('everyoneChatCache', messages.chatHistory.map(e => JSON.parse(e)).map(chat => Object.assign({}, { time: moment(chat.timestamp).format("hh:mm A") }, chat)))
        //   this.updateChatMessageWithTranslatedVerion(messages, 'everyoneChatCache');
        // } else {
        this.chatCache.set(this.chatUser, messages.chatHistory.map(e => JSON.parse(e)).map(chat => Object.assign({}, { time: moment(chat.timestamp).format("hh:mm A") }, chat)))
        this.updateChatMessageWithTranslatedVerion(messages, this.chatUser);
        // }

        setTimeout(() => {
          if (this.chatWindow) {
            let scrollSelector = $(this.chatWindow.nativeElement).find('.ui-scrollpanel-content');
            $(scrollSelector).animate({ scrollTop: $(scrollSelector)[0].scrollHeight }, 'fast');
          }
        }, 100)
      } else {
        if (this.chatUser == "everyone") {
          this.chatCache.set('everyoneChatCache', []);
        } else {
          this.chatCache.set(this.chatUser, []);
        }
        this.chatMessages = [];
      }
    });
  }


  updateChatMessageWithTranslatedVerion(messages, user) {
    let self = this;

    this.api.getTranslatedMsg(this.dialogHandler.meetingUUID).subscribe((response) => {
      if (response['data'].length) {

        _.forEach(self.chatCache.get(user), function (chat, chatMessageIndex) {

          _.forEach(response['data'], function (translatedMsg, index) {
            // console.log(JSON.parse(translatedMsg))

            if (chat.messageID == JSON.parse(translatedMsg).messageID) {
              self.chatCache.get(user)[chatMessageIndex] = JSON.parse(translatedMsg);
            }
          })

          if (user != 'everyoneChatCache' || self.chatType != 'meeting') {
            self.chatMessages = JSON.parse(JSON.stringify(self.chatCache.get(user)));
          }
        })
      } else {
        self.chatMessages = JSON.parse(JSON.stringify(self.chatCache.get(user)));

        // if (self.chatType != 'meeting') {
        //   self.chatMessages = JSON.parse(JSON.stringify(self.chatCache.get(user)));
        // }
      }
    });
  }
}
