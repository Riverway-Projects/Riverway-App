import { Router } from "@angular/router";
import { Component, OnInit } from "@angular/core";
import { MatDialog, MatDialogRef, MatDialogConfig } from "@angular/material/dialog";

import { ApiService } from "./../service/api.service";
import { ContextService } from "./../service/context.service";
import { LoggerService } from "./../service/logger/logger.service";

import { ListDialogComponent } from "./../list-dialog/list-dialog.component";
// import { ScheduleConferenceComponent } from './../schedule-conference/schedule-conference.component';

// import * as _ from "lodash";

@Component({
  selector: "app-sidebar",
  templateUrl: "./sidebar.component.html",
  styleUrls: ["./sidebar.component.scss"]
})
export class SidebarComponent implements OnInit {

  constructor(
    private api: ApiService,
    private logger: LoggerService,
    public appContext: ContextService,
    private dialog?: MatDialog,
    private listDialogRef?: MatDialogRef<ListDialogComponent>,
    private router?: Router
  ) {
    // this.meetingModal();
    this.appContext.sidebarEvents.subscribe(data => {
      if (data == "")
        return;

      // if (data == 'audio' || data == 'video')
      //   this.showCallingModal(data);

      if (data == 'invite') {
        // this.invite()
      }

      if (data == 'open-list') {
        this.handleButtonClick('meeting')
      }
    })
  }

  ngOnInit() {
    this.appContext.scheduleMeetingTrigger.subscribe(data => {
      if (data == "")
        return;

      if (data == 'show') {
        this.scheduleMeeting()
      }
    })

    this.appContext.restartMeetingTrigger.subscribe(data => {
      if (data == "")
        return;

      if (data !== '') {
        this.handleListDialogClicks('restart-meeting', data, '')
      }
    })

    // this.appContext.meetingInviteTrigger.subscribe(data => {
    //   if (data == "")
    //     return;

    //   if (data !== '') {
    //     this.meetingInvite(data);
    //   }
    // })
  }


  scheduleMeeting(event?, link?, invite?, topic?, creator?, meetingUUID?) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    document.getElementById('schedule-meet').click();
    this.appContext.sidebarActive = false;
  }

  createMeeting(event?) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    document.getElementById('startMeeting').click();
    this.appContext.sidebarActive = false;
    // this.appContext.createMeetingDialogTrigger.next('create');
  }

  openTrackerDialog() {
    // document.getElementById('track-btn').click();
    this.router.navigate(['/tracker'])
    this.appContext.sidebarActive = false;
  }
  subscriptionRoute(){
    this.router.navigate(['/subscription'])
    this.appContext.sidebarActive = false;
  }




  handleButtonClick(type) {
    try {
      this.appContext.sidebarActive = false;
      const dialogConfig = new MatDialogConfig();

      if (window.innerWidth > 800) {
        dialogConfig.height = "400px";
        dialogConfig.width = "650px";
      }
      dialogConfig.autoFocus = false;
      dialogConfig.panelClass = "list-dialog-dialog";

      let data: any = {};
      data.callback = this.handleListDialogClicks.bind(this);

      if (type == 'meeting') {
        data = {
          ...data,
          title: 'Meetings',
          key: 'meeting',
          all: this.appContext.meetingsList,
          hosted: this.appContext.hostedMeetingsList,
          ongoing: this.appContext.ongoingMeetingsList,
          scheduled: this.appContext.scheduledMeetingsList,
          joined: this.appContext.joinedMeetingsList,
        }
        dialogConfig.data = data;
        this.listDialogRef = this.dialog.open(ListDialogComponent, dialogConfig);
      }

      if (type == 'group') {
        data = {
          ...data,
          title: 'Groups',
          key: 'group',
          list: [this.appContext.eventData]
        }
        this.appContext['globalChatType'] = 'group';
        // this.appContext.globalChatTrigger.next("show");
        dialogConfig.data = data;
        this.listDialogRef = this.dialog.open(ListDialogComponent, dialogConfig);
      }

      if (type == 'chat') {
        data = {
          ...data,
          title: 'Chats',
          key: 'chat',
          list: this.appContext.allUsersObj
        }
        this.appContext['globalChatType'] = 'individual';
        this.appContext.globalChatTrigger.next("show");
      }

      if (type == 'settings') {
        data = {
          ...data,
          title: 'Settings',
          key: 'settings',
        }
        dialogConfig.data = data;
        this.dialog.open(ListDialogComponent, dialogConfig);
      }

      // this.listDialogRef.afterClosed().subscribe((data) => {
      // });

      // this.listDialogRef.afterOpened().subscribe(() => {
      // });
      if (this.appContext.currentUser) {
        this.logger.info("UI", `User=>'${this.appContext.currentUser.userName}' opened ${type}-list dialog from sidebar.`,
          { currentUser: this.appContext.currentUser }, this.appContext.currentMeeting ? this.appContext.currentMeeting['meetingUUID'] : '-');
      }
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside handleButtonClick() in sidebar.component", error);
    }
  }

  handleListDialogClicks(type, arg1, arg2) {
    this.logger.info("UI", `User=>'${this.appContext.currentUser.userName}' click on ${type} button for meeting=>"${arg1['meetingName']}" from ${arg2} in list-dialog triggered from sidebar.`,
      { currentUser: this.appContext.currentUser, clikedMeetingDetails: arg1, tabName: arg2 }, this.appContext.currentMeeting ? this.appContext.currentMeeting['meetingUUID'] : '-');

    switch (type) {
      case 'join-meeting':
        this.joinMeeting(arg1);
        this.listDialogRef.close();
        this.appContext.sidebarActive = false;
        this.appContext.isActiveInMeeting = true;
        break;
      case 'restart-meeting':
        if (this.listDialogRef.close)
          this.listDialogRef.close();
        this.restartMeeting(arg1)
        this.appContext.isActiveInMeeting = true;
        break;
      case 'meetingInvite':
        this.listDialogRef.close();
        this.appContext.meetingInviteTrigger.next(arg1);
        break;
      case 'navigateToMsg':
        this.listDialogRef.close();

        if (arg2 == 'chat') {
          this.appContext['globalChatType'] = 'group';
          this.appContext.globalChatTrigger.next("show");
        }
        break;
      case 'update-group-members':
        this.appContext.groupMembersTrigger.next("show");
        break;
      case 'edit-group':
        // this.listDialogRef.close();
        this.appContext.groupEditTrigger.next("show");
        break;
      case 'delete-group':
        this.listDialogRef.close();
        this.appContext.groupDeleteTrigger.next(arg1);
        break;
    }
  }

  logout() {
    this.api.leaveEvent().subscribe(e => {
      this.appContext.logoutUser();
      this.router.navigate(['/create'])
    })
  }

  joinMeeting(meetingDetails: any) {
    meetingDetails['type'] = "showJoinMeetingDialog";
    this.appContext.createJoinMeetingDialog.next(meetingDetails);
    this.appContext.sidebarActive = false;
  }

  restartMeeting(meetingDetails: any) {
    meetingDetails['type'] = "showJoinMeetingDialog";
    this.appContext.createJoinMeetingDialog.next(meetingDetails);
    this.appContext.sidebarActive = false;
  }
  taskManagementRoute(){
    this.router.navigate(['/taskManagement'])
    this.appContext.sidebarActive = false;
  }
  reportsRoute(){
    this.router.navigate(['/reports'])
    this.appContext.sidebarActive = false;
  }
  contactRoute(){
    this.router.navigate(['/contact'])
    this.appContext.sidebarActive = false;
  }
  termsAndConditionsRoute(){
    this.router.navigate(['/terms'])
    this.appContext.sidebarActive = false;
  }
  privacyRoute(){
    this.router.navigate(['/privacy'])
    this.appContext.sidebarActive = false;
  }
  faqRoute(){
    this.router.navigate(['/faq'])
    this.appContext.sidebarActive = false;
  }
  openMeetingsListDialogSidenav(){
    this.appContext.sidebarActive = false;
    const dialogConfig:any = new MatDialogConfig();

    if (window.innerWidth > 800) {
      dialogConfig.height = "400px";
      dialogConfig.width = "650px";
    }
    dialogConfig.autoFocus = false;
    dialogConfig.panelClass = "list-dialog-dialog";

    let data: any = {};

      data = {
        ...data,
        title: 'Meetings',
        key: 'meeting',
        all: this.appContext.meetingsList,
        hosted: this.appContext.hostedMeetingsList,
        ongoing: this.appContext.ongoingMeetingsList,
        scheduled: this.appContext.scheduledMeetingsList,
        joined: this.appContext.joinedMeetingsList,
      }
      dialogConfig.data = data;
 
  this.listDialogRef = this.dialog.open(ListDialogComponent, dialogConfig);
  }

}
