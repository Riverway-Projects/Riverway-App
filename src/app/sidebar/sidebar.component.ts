import { Router } from "@angular/router";
import { Component, OnInit } from "@angular/core";
import { MatDialog, MatDialogRef, MatDialogConfig } from "@angular/material/dialog";

import { ApiService } from "./../service/api.service";
import { ContextService } from "./../service/context.service";
import { LoggerService } from "./../service/logger/logger.service";

import { ListDialogComponent } from "./../list-dialog/list-dialog.component";
// import { ScheduleConferenceComponent } from './../schedule-conference/schedule-conference.component';

import * as _ from "lodash";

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

  /*invite() {
    this.api.generateOneTimeURL().subscribe((otu: any) => {
      let link = otu.OneTimeURL.replace(/\/app\?/, "/join?").replace(/staging3/g, "falcon").replace(/mutrack/g, "meet");
      this.scheduleMeeting(null, link, true)
    });
  }*/

  scheduleMeeting(event?, link?, invite?, topic?, creator?, meetingUUID?) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    document.getElementById('schedule-meet').click();
    this.appContext.sidebarActive = false;

    // const dialogConfig = new MatDialogConfig();

    // dialogConfig.height = "450px";
    // dialogConfig.width = "450px";
    // dialogConfig.autoFocus = false;

    // dialogConfig.data = {
    //   ref: this.dialogRef,
    //   openShare: invite ? true : false,
    //   link: link,
    //   meetingName: topic || '',
    //   meetingHost: creator || '',
    //   meetingUUID: meetingUUID || null
    // }

    // this.dialogRef = this.dialog.open(ScheduleConferenceComponent, dialogConfig);
    // this.dialogRef.afterClosed().subscribe((data) => {
    // });

    // this.dialogRef.afterOpened().subscribe(() => {

    // });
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

  handleButtonClick(type) {
    try {
      this.appContext.sidebarActive = false;
      const dialogConfig = new MatDialogConfig();

      if (window.innerWidth < 800) {
        dialogConfig.height = "80%";
        dialogConfig.width = "90%";
      } else {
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
        this.logger.info("UI", `User=>${this.appContext.currentUser.userName} opened ${type}-list dialog from sidebar.`,
          { currentUser: this.appContext.currentUser }, this.appContext.currentMeeting ? this.appContext.currentMeeting['meetingUUID'] : '-');
      }
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside handleButtonClick() in sidebar.component", error);
    }
  }

  handleListDialogClicks(type, arg1, arg2) {
    this.logger.info("UI", `User=>${this.appContext.currentUser.userName} click on ${type} button for meeting=>"${arg1['meetingName']}" from ${arg2} in list-dialog triggered from sidebar.`,
      { currentUser: this.appContext.currentUser, clikedMeetingDetails: arg1, tabName: arg2 }, this.appContext.currentMeeting ? this.appContext.currentMeeting['meetingUUID'] : '-');

    switch (type) {
      case 'join-meeting':
        this.joinMeeting(arg1);
        this.listDialogRef.close();
        this.appContext.sidebarActive = false;
        break;
      case 'restart-meeting':
        if (this.listDialogRef.close)
          this.listDialogRef.close();
        this.restartMeeting(arg1)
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
        // this.router.navigate(['/group']);
        // this.navigateToMsg(arg1, arg2);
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


}
