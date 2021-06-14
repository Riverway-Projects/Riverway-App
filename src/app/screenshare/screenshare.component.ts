import { Component, OnInit, ViewChild, ElementRef, Input } from '@angular/core';
import { BehaviorSubject } from "rxjs";
import { ContextService } from "../service/context.service";
import { CommonService } from "../service/common.service";

@Component({
  selector: 'app-screenshare',
  templateUrl: './screenshare.component.html',
  styleUrls: ['./screenshare.component.scss']
})
export class ScreenshareComponent implements OnInit {
  @ViewChild('mic') mic: ElementRef;
  @ViewChild('micSlash') micSlash: ElementRef;

  @ViewChild('video') video: ElementRef;
  @ViewChild('videoSlash') videoSlash: ElementRef;

  @ViewChild('screenShare') screenShareElement: ElementRef;
  @ViewChild('screenSharePinch') screenSharePinch: ElementRef;
  @ViewChild('screenShareDialog') screenShareDialog: ElementRef;

  listenForView = new BehaviorSubject("");
  screenShareMaxMin = new BehaviorSubject("");

  names = [];
  display = true;
  isShowVideos = false;
  screenSharedBy = '';

  dialogHandler: any;
  meetingHandler: any;
  chatHandler: any;
  whiteboardHandler: any;
  isRotate = false;
  selfUser: any = {}

  constructor(public appContext: ContextService, public common: CommonService) {
    this.selfUser = this.appContext.selfUserRef;
  }

  ngOnInit(): void {
    // this.appContext.participantsSpeaking.subscribe(data => {
    //   $('#screen-share-videos').html('');
    //   this.names = [];
    //   data.map(userUUID => {
    //     this.names.push(this.appContext.allUsersObj[userUUID].userName);
    //     if (this.appContext.meetings.participants[userUUID] && this.appContext.meetings.participants[userUUID].video) {
    //       let div = document.createElement('div');
    //       let video = document.createElement('video');
    //       video.autoplay = true;
    //       video.muted = true;
    //       video.srcObject = this.appContext.meetings.participants[userUUID].video.srcObject;
    //       div.className = "video-container";
    //       $(video).appendTo(div)
    //       $('#screen-share-videos').append(div)
    //       this.appContext.meetings.participants[userUUID].video
    //     }
    //   })
    // });
  }

  ngAfterViewInit() {
    this.screenShareElement.nativeElement.srcObject = this.appContext.screenshareStream.stream;
    this.screenSharedBy = this.appContext.screenshareStream.user.userName
    // console.dir(this.screenShareDialog.nativeElement)
    if (document.querySelector('.screenshare-dialog .p-dialog-header-maximize')) {
      var maxIcon: HTMLElement = document.querySelector('.screenshare-dialog .p-dialog-header-maximize');
      maxIcon.click();
    }

    console.log("++++ dialogRef", this.appContext.selfUserRef)
  }

  // showConference(flag) {
  //   this.display = flag;
  //   this.screenShareMaxMin.next(flag)

  //   if (flag == true) {
  //     this.screenShareElement.nativeElement.play()
  //   }
  // }

  reset() {
    this.isRotate = !this.isRotate
  }

  toggleAV(type) {
    // this.common.toggleAVSubs.next(type)
    this.selfUser.toggleAV('audio')
  }

  minimizeScreen() {
    this.appContext.isShowScreenShare = false;
  }

  // initializeSharingHandler(dialogHandler, meetingHandler, chatHandler, whiteboardHandler) {
  //   this.dialogHandler = dialogHandler;
  //   this.meetingHandler = meetingHandler;
  //   this.chatHandler = chatHandler;
  //   this.whiteboardHandler = whiteboardHandler;
  // }

  // trigger(type) {
  //   if (type == 'mic' || type == 'mic-off') {
  //     this.meetingHandler.toggleMute();
  //     $(this.mic.nativeElement).toggleClass('d-none');
  //     $(this.micSlash.nativeElement).toggleClass('d-none');
  //   } else if (type == 'video' || type == 'video-off') {
  //     this.meetingHandler.toggleVideo();
  //     $(this.video['_elementRef'].nativeElement).toggleClass('d-none');
  //     $(this.videoSlash['_elementRef'].nativeElement).toggleClass('d-none');
  //   }
  // }

  // addStreamToElement(stream) {
  //   this.screenShareElement.nativeElement.srcObject = stream;
  //   $(".screenshare-dialog .ui-dialog-titlebar-maximize").click();
  // }

  // showVideos() {
  //   this.isShowVideos = !this.isShowVideos;
  // }
}
