import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import * as moment from 'moment';

@Component({
  selector: 'app-auto-popup-chat',
  templateUrl: './auto-popup-chat.component.html',
  styleUrls: ['./auto-popup-chat.component.scss']
})
export class AutoPopupChatComponent implements OnInit {
  chatHandler;
  meetingHandler;

  autoPopupChatMessages = [];
  autoPopupChatMessage: string;

  isDropup: Boolean = false;
  showChatControls: Boolean = false;
  moment = moment;

  isMyMsg;
  everyoneChatCount;
  emojiCategoryExclude;

  @ViewChild('chatWriting') chatWriting: ElementRef;
  @ViewChild('autoPopupBody') autoPopupBody: ElementRef;

  constructor() { }

  ngOnInit(): void {
  }

  initializeAutopopupChat(meetingHandler, chatHandler) {
    this.meetingHandler = meetingHandler;
    this.chatHandler = chatHandler;
  }

  setDropdownValues(chat) {
    if (!chat.isMyMsg) {
      this.showChatControls = true;
      setTimeout(() => {
        this.chatWriting.nativeElement.focus();
      })
    }

    if (!chat.everyone) {
      this.chatHandler.selectedChatUser = chat.fromName;
      this.chatHandler.chatUser = chat.from;
    } else {
      this.chatHandler.selectedChatUser = "Everyone";
      this.chatHandler.chatUser = "everyone";
    }
  }

  clearTimeout() {
    clearTimeout(this.chatHandler.autoPopupChatTimeout);
  }

  addSetTimeout() {
    setTimeout(() => {
      this.autoPopupChatMessages.shift();

      if (!this.autoPopupChatMessages.length) {
        this.showChatControls = false;
      }
    }, 5000)
  }

  addEmoji(event) {
    const { autoPopupChatMessage } = this;
    this.autoPopupChatMessage = this.autoPopupChatMessage ? `${autoPopupChatMessage}${event.emoji.native}` : `${event.emoji.native}`;
  }
}
