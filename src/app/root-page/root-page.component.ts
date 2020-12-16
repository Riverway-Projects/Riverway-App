import { Component, OnInit, ComponentFactoryResolver, ViewChild, ElementRef, AfterViewInit, ViewContainerRef } from '@angular/core';

import { ContextService } from "./../service/context.service";
import { RtcService } from "./../service/rtc.service";
import { ApiService } from "./../service/api.service";

// import { MessageService } from 'primeng/api';
import { MeetingDialogComponent } from '../meeting-dialog/meeting-dialog.component';
import { uniq } from 'lodash';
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

  constructor(
    private rtc: RtcService,
    private api: ApiService,
    // private messageService: MessageService,
    private resolver: ComponentFactoryResolver,
    public appContext?: ContextService,

  ) {
    Object.keys(this.appContext.meetingsList).map(meetingUUID => {
      if (this.appContext.meetingsList[meetingUUID].restart == 'true' && this.appContext.meetingsList[meetingUUID].createdby === appContext.currentUser.userUUID) {
        this.previousMeetings++;
      }

      if (this.appContext.meetingsList[meetingUUID].initiated == 'true') {
        this.ongoingMeetings++;
      }
    })
  }

  installPwa(): void {
    this.promptEvent.prompt();
  }

  ngOnInit(): void {
    window.addEventListener('beforeinstallprompt', event => {
      this.promptEvent = event;
    });
    /*
    window.setInterval(() => {
      if (this.appContext.currentActiveMeeting) {
        Object.keys(this.appContext.currentActiveMeeting.participants).map(userUUID => {
          if (!this.appContext.allUsersObj[userUUID]) {
            return;
          }

          let peer = this.appContext.currentActiveMeeting.participants[userUUID].peer_connection;

          if (peer.connectionState === 'connected') {
            this.appContext.allUsersObj[userUUID].connectionActive = true;
          } else {
            this.appContext.allUsersObj[userUUID].connectionActive = false;
            return;
          }
        })
      }
    }, 2000);
    */
    this.meetingDialogFactory = this.resolver.resolveComponentFactory(MeetingDialogComponent);

    this.appContext.createJoinMeetingDialog.subscribe((data: any) => {
      if (!data.meetingUUID)
        return;

      if (data.kind === 'refresh') {
        this.createMeetingDialog('refresh', data.meetingUUID);
      } else {
        this.joinMeeting(data.meetingUUID);
      }
    })

    this.appContext.restartMeetingDialog.subscribe(data => {
      if (data == '')
        return;

      if (data != '') {
        this.restartMeetingDialog(data);
      }
    })

    this.appContext.createMeetingDialogTrigger.subscribe(data => {
      if (data == '')
        return;

      if (data != '') {
        this.createMeetingDialog(data, '');
      }
    })
  }

  ngAfterViewInit() {
    this.subs.map(sub => sub.unsubscribe());
    this.appContext.sendLogs('info', 1000, 'Root Page Initiated', {});
    this.subs.push(this.rtc.waitForConnection().subscribe((data) => {
      if (data === 'connected') {
        this.appContext.showSnackBar('success', `Connected with server.`, 2000, 'rtc-connect');
        this.rtcListeners();
        if (this.appContext.meetingData) {
          this.joinMeeting(this.appContext.meetingData.meetingUUID);
        }
      }

      if (data === 'disconnected') {
        this.appContext.showSnackBar('warning', `Lost connection with server. Please check your Internet/Router.`, 2000);
      }
    }))
  }

  ngOnDestroy() {
    this.subs.map(sub => sub.complete());
    this.subs = []
  }

  rtcListeners() {
    // TODO: GET meeting list update
    this.rtc.meetingRestartListener().subscribe(meetingData => {
      this.appContext.showNotification.next(JSON.stringify({
        title: `Meeting Restarted`,
        desc: `${this.appContext.allUsersObj[meetingData.createdby].userName} restarted ${meetingData.meetingTopic || meetingData.meetingName}`,
        btnText: 'Join',
        meetingData,
        type: 'restart-meeting',
        key: meetingData.meetingUUID
      }))

      this.appContext.playNotification('assets/audio/doorbell.mp3');

      // dont open dialog
      this.appContext.getMeetingsTrigger.next('dont-open-dialog');
    })

    this.rtc.userAdded().subscribe(data => {
      if (data["userUUID"] === this.appContext.currentUser.userUUID) {
        // this.showLoggedIn = true;
        this.appContext.verifyEmailTrigger.next("close");
        // if (this.appContext.currentActiveMeeting) {
        // this.appContext.addLogsToUI(`Session: disconnectUser`)
        // this.appContext.currentActiveMeeting.disconnectUser();
        // }

        // this.api.leaveEvent().subscribe(e => {
        //   this.appContext.addLogsToUI(`Session: leaveEvent`)
        //   localStorage.setItem('logged_out', 'true');
        //   location.reload();
        // })
        // return;
      }
    });
  }

  createMeetingDialog(type, meetingUUID?) {

    // this.rtc.waitForConnection().subscribe((data) => {
      // this.appContext.rtcServerConnected = true;

      if (type == 'create') {
        let meetingDialogReference = this.meetingContainer.createComponent(this.meetingDialogFactory);
        let meetingDialogReferenceInstance = meetingDialogReference.instance;
        meetingDialogReferenceInstance.showCreateMeetingTopic = true;
        this.appContext.meetingDialogsArray.push(meetingDialogReference);
        return;
      }

    // });
    /* this.api.getMeetingDetails(meetingUUID).subscribe((meetingData: any) => {
      if (meetingData.status == 'success' && meetingData.meetingData && meetingData.meetingData.initiated === 'false' && type !== 'restart') {
        this.appContext.getMeetingsTrigger.next('get');

        if(meetingData.meetingData.initiated == 'false' && meetingData.meetingData.type == "scheduled") {
          this.appContext.showSnackBar('warning', 'Meeting is not started by host yet.', 5000);
        } else {
          this.appContext.showSnackBar('error', 'Meeting has ended.', 2000);
        }
        return;
      }

      if (meetingData.status == 'success' && meetingData.meetingData) {
        let meetings = this.appContext.currentUser && this.appContext.currentUser.meetings ? JSON.parse(this.appContext.currentUser.meetings) : [];

        if (meetings.indexOf(meetingUUID) < 0 && type == 'refresh') {
          return;
        }
        // if there's meeting dialog already open for the current meeting.
        if (meetingUUID && this.appContext.meetingDialogs[meetingUUID]) {
          this.appContext.meetingDialogs[meetingUUID].display = true;
          // this.appContext.showSnackBar('success', 'Meeting already open', 2000);
          return;
        }

        let meetingDialogReference = this.appContext.meetingDialogsContainer.createComponent(this.meetingDialogFactory);
        let meetingDialogReferenceInstance = meetingDialogReference.instance;
        this.appContext.sendLogs('info', 1000, 'Create Meeting Dialog', { component: 'root-page', method: 'createMeetingDialog', data: { meetingUUID: meetingDialogReference.meetingUUID } });

        if (type === 'join' || type === 'restart' || type === 'refresh') {
          let meetingTopic = "";
          let meetingCreatedTS = "";
          let createdby = "";
          if (this.appContext.meetingsList[meetingUUID]) {
            meetingTopic = this.appContext.meetingsList[meetingUUID].meetingTopic;
            meetingCreatedTS = this.appContext.meetingsList[meetingUUID].meetingCreatedTS;
            createdby = this.appContext.meetingsList[meetingUUID].createdby;
          } else if (this.appContext.meetingData && this.appContext.meetingData.meetingUUID == meetingUUID) {
            meetingCreatedTS = this.appContext.meetingData.meetingCreatedTS;
            meetingTopic = this.appContext.meetingData.meetingName;
            createdby = this.appContext.meetingData.createdby;
          }

          meetingDialogReferenceInstance.join = true;
          meetingDialogReferenceInstance.meetingUUID = meetingUUID;
          meetingDialogReferenceInstance.meetingTopic = meetingTopic;
          meetingDialogReferenceInstance.meetingCreatedTS = meetingCreatedTS;
          meetingDialogReferenceInstance.createdby = createdby;

          if (type === 'restart')
            meetingDialogReferenceInstance.isBeingRestarted = true;

          // store all meetings dialogs open
          if (!this.appContext.meetingDialogs[meetingUUID]) {
            this.appContext.meetingDialogs[meetingUUID] = meetingDialogReferenceInstance;
            this.appContext.meetingDialogsArray.push(meetingDialogReference);
          }
        }
      }
    }) */

  }

  scheduleMeeting() {
    this.appContext.scheduleMeetingTrigger.next("show");
  }

  joinMeeting(meetingUUID) {
    this.appContext.sendLogs('info', 1000, 'Clicked on Join Meeting', { component: 'root-page', method: 'joinMeeting', data: {} });
    this.createMeetingDialog('join', meetingUUID);
  }

  openListofMeetings() {
    this.appContext.sidebarEvents.next('open-list');
  }

  restartMeeting(meetingUUID) {
    this.appContext.restartMeetingTrigger.next(meetingUUID);
  }

  restartMeetingDialog(meetingUUID) {
    this.createMeetingDialog('restart', meetingUUID);
  }

  meetingInvite(kind) {
    // this.api.getMeetingOTMU({ meetingUUID: this.meetingUUID, eventUUID: this.appContext.eventData.eventUUID }).subscribe((otu: any) => {
    //   this.shareLink(kind, otu)
    // });
  }

  shareLink(kind: string, otum: number) {
   // code
  }

  showJoinOTMUModal(): void {
    this.showJoinOtumMeet = true;
    setTimeout(() => { this.inputConferenceCode.nativeElement.focus(); },300);
  }

  otmuJoin() {
    if (this.otmuInput.trim().length > 0) {
      this.isConfirmLoading = true;

      this.api.meetingCheck(this.otmuInput.trim()).subscribe((data: any) => {
        this.isConfirmLoading = false;
        this.showJoinOtumMeet = false;
        this.otmuInput = '';

        if (data.status == 'success') {
          let meetingDialogReference = this.meetingContainer.createComponent(this.meetingDialogFactory);
          let meetingDialogReferenceInstance = meetingDialogReference.instance;
          meetingDialogReferenceInstance.showJoinMeetingBox = true;

          Object.assign(meetingDialogReferenceInstance, data['ongoing']);
          Object.assign(meetingDialogReferenceInstance, data['otuOwn']);
          Object.assign(meetingDialogReferenceInstance, data['ongoing']['meetingName']);
          Object.assign(meetingDialogReferenceInstance.meetingData, data);
          this.appContext.meetingDialogsArray.push(meetingDialogReference);
        }
      });

    }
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
