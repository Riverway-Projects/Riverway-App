import { Component, OnInit, ComponentFactoryResolver, ViewChild, ElementRef, AfterViewInit, ViewContainerRef } from '@angular/core';

import { ContextService } from "./../service/context.service";
import { RtcService } from "./../service/rtc.service";
import { ApiService } from "./../service/api.service";
import {CreatemeetingComponent} from './createmeeting/createmeeting.component';
import {LocalmediaService} from '../service/localmedia.service'

// import { MessageService } from 'primeng/api';
import { MeetingDialogComponent } from '../meeting-dialog/meeting-dialog.component';
import * as _ from "lodash";
import * as moment from 'moment';

@Component({
  selector: 'app-root-page',
  templateUrl: './root-page.component.html',
  styleUrls: ['./root-page.component.scss'],
  // providers: [MessageService]
})
export class RootPageComponent implements OnInit, AfterViewInit {
  @ViewChild("meetingContainer", { read: ViewContainerRef }) meetingContainer;
  @ViewChild("inputConferenceCode") inputConferenceCode;

  moment = moment;
  Number = Number;

  otp: number;
  subs = [];
  promptEvent: any;
  otmuInput: string = "";
  emailAddress: string = "";
  meetingDialogFactory: any;
  registerErrorMessage: string = '';
  registerError: Boolean = false;

  registerFlow: number = 0;
  ongoingMeetings: number = 0
  previousMeetings: number = 0

  showJoinOtumMeet: Boolean = false;
  isOkLoading: Boolean = false;
  showRegister: Boolean = false;
  showLoggedIn: Boolean = false;
  scannerEnabled: Boolean = true;
  isConfirmLoading: Boolean = false;
  showInstallBanner: Boolean = false;
  showconfirm: Boolean = false;
  showCreateMeetingTopic: Boolean = false;
  showjoinoptions: Boolean = false;
  meetingName;
  meetingUUID;
  checkdata;
  constructor(
    private rtc: RtcService,
    private api: ApiService,
    // private messageService: MessageService,
    private resolver: ComponentFactoryResolver,
    private localMedia:LocalmediaService,
    public appContext?: ContextService

  ) {

  }

  installPwa(): void {
    this.promptEvent.prompt();
  }

  ngOnInit(): void {
    window.addEventListener('beforeinstallprompt', event => {
      this.promptEvent = event;
    });

    this.meetingDialogFactory = this.resolver.resolveComponentFactory(MeetingDialogComponent);
  }

  ngAfterViewInit() {
    this.subs.map(sub => sub.unsubscribe());
    this.appContext.sendLogs('info', 1000, 'Root Page Initiated', {});
    let waitsubscribe = this.rtc.waitForConnectionTrigger.subscribe((data) => {
      console.log("wait for connection 1 ..",data);
      if (data === 'connected') {
        waitsubscribe.unsubscribe();
        // if (this.appContext.meetingData) {
        //   this.joinMeeting(this.appContext.meetingData.meetingUUID);
        // }
      }
    })
    console.log(this.rtc.waitForConnectionTrigger);
    this.rtc.waitForConnectionTrigger.subscribe((data) => {
      console.log("waitFor connection Trigger 2.")
          if (data === 'disconnected') {
           this.appContext.showSnackBar('warning', `Lost connection with server. Please check your Internet/Router.`, 2000);
          }
          if (data === 'connected') {
           this.appContext.showSnackBar('success', `Connected with server.`, 2000, 'rtc-connect');
          }
    });



  }

  ngOnDestroy() {
    this.subs.map(sub => sub.complete());
    this.subs = []
  }

  async meetingTopicInput(event) {
    console.log("event ...",event,event.videoKind);
    this.showCreateMeetingTopic = false;
  //  this.createMeetingDialog(event)
  this.appContext.localStream = await this.localMedia.getMedia(true, event.videoKind);
  let meetingDialogReference = this.meetingContainer.createComponent(this.meetingDialogFactory);
  let meetingDialogReferenceInstance = meetingDialogReference.instance;
  meetingDialogReferenceInstance.videoKind = event.videoKind;
  meetingDialogReferenceInstance.muteAudio = event.muteAudio;
  meetingDialogReferenceInstance.meetingTopic = event.meetingTopic;
  this.appContext.meetingDialogsArray.push(meetingDialogReference);
  return;
  }



  showMeetingDialog() {
this.showCreateMeetingTopic = true;
console.log("show meeting dialog..")
 }



  showJoinOTMUModal(): void {
    this.showJoinOtumMeet = true;
    setTimeout(() => { this.inputConferenceCode.nativeElement.focus(); },300);
  }

  otmuJoin() {
    if (this.otmuInput.trim().length == 10) {
      this.isConfirmLoading = true;

      this.api.meetingCheck(this.otmuInput.trim()).subscribe((data: any) => {
        this.isConfirmLoading = false;
        this.showJoinOtumMeet = false;
        this.otmuInput = '';
         this.checkdata = data;

        if (data.status == 'success') {
          this.meetingUUID = data['ongoing']['meetingUUID'];
          this.meetingName = data['ongoing']['meetingName']
        this.showconfirm = true;
        //this.showjoinoptions = true;
        console.log(data);

        }
      });

    }
  }

  joinReqApproved($event) {
    this.showconfirm = false;
    this.showjoinoptions = true;
  }

  joinReqRejected($event) {
    this.showjoinoptions = false;
    this.showconfirm = false;
  }

  async createMeetingDialogOtum(event) {
    console.log("event....fron join options",event);
      this.showjoinoptions = false;
      this.appContext.localStream = await this.localMedia.getMedia(true, event.videoKind);
    let meetingDialogReference = this.meetingContainer.createComponent(this.meetingDialogFactory);
    let meetingDialogReferenceInstance = meetingDialogReference.instance;
    meetingDialogReferenceInstance.videoKind = event.videoKind;
    meetingDialogReferenceInstance.muteAudio = event.muteAudio;

  //  Object.assign(meetingDialogReferenceInstance, this.checkdata['ongoing']);
    //Object.assign(meetingDialogReferenceInstance, this.checkdata['otuOwn']);
    Object.assign(meetingDialogReferenceInstance.meetingData, this.checkdata);
    this.appContext.meetingDialogsArray.push(meetingDialogReference);
  }

  otmuJoinCancel(): void {
    this.showJoinOtumMeet = false;
    this.otmuInput = "";
  }

  registerCancel() {
    this.emailAddress = '';
    this.otp = null;
    this.showRegister = false;
    setTimeout(() => {
      this.registerFlow = 0;
    }, 100);
  }

  scheduleMeeting() {

  }

  openListofMeetings(){

  }

  register() {
    this.isConfirmLoading = true;
    this.registerError = false;
    this.api.sendMail(this.emailAddress).subscribe((e: any) => {
      if (e.status == 200) {
        this.appContext.showSnackBar('info', 'OTP Sent', 2000);
        this.isConfirmLoading = false;
        this.registerFlow = 1;
      }
    })
  }

  registerOTPVerify() {
    this.isConfirmLoading = true;
    this.api.verifyEmailOTP(this.emailAddress, this.otp).subscribe((e: any) => {
      if (e.status) {
        this.appContext.showSnackBar('info', 'OTP Verify Success', 2000);
        this.api.updateUserDetails({ ...this.appContext.allUsersObj[this.appContext.currentUser.userUUID], verifiedemail: this.emailAddress })
          .subscribe(e => {
            this.isConfirmLoading = false;
            this.appContext.allUsersObj[this.appContext.currentUser.userUUID].verifiedemail = this.emailAddress;
            this.appContext.showSnackBar('info', 'Email Updated', 2000);
            this.registerFlow = 0;
            this.otp = null;
            this.emailAddress = '';
            this.showRegister = false;
          })
      } else {
        this.isConfirmLoading = false;
        this.registerError = true;
        this.registerErrorMessage = "Entered OTP is incorrect/ expired.";
        this.appContext.showSnackBar('error', "Error", 2000);
      }
    })
  }
}
