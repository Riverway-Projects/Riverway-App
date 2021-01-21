import { Component, OnInit } from "@angular/core";
import { ContextService } from "./../service/context.service";
import { ApiService } from "./../service/api.service";
import { RtcService } from "./../service/rtc.service";
import { Router } from "@angular/router";
import { MatDialog, MatDialogRef, MatDialogConfig } from "@angular/material/dialog";
import { ScheduleConferenceComponent } from './../schedule-conference/schedule-conference.component'
// import { CallingDialogComponent } from "./../calling-dialog/calling-dialog.component";
import { ListDialogComponent } from "./../list-dialog/list-dialog.component";

@Component({
  selector: "app-sidebar",
  templateUrl: "./sidebar.component.html",
  styleUrls: ["./sidebar.component.scss"]
})
export class SidebarComponent implements OnInit {

  schedule_conference;

  constructor(
    public appContext: ContextService,
    private api: ApiService,
    private rtc: RtcService,
    // private dialogCallingRef?: MatDialogRef<CallingDialogComponent>,
    private dialog?: MatDialog,
    private dialogRef?: MatDialogRef<ScheduleConferenceComponent>,
    private listDialogRef?: MatDialogRef<ListDialogComponent>,
    private router?: Router
  ) {
    // this.meetingModal();
    this.appContext.sidebarEvents.subscribe(data => {
      if (data == "")
        return;

      // if (data == 'audio' || data == 'video')
      //   this.showCallingModal(data);

      if (data == 'invite')
        this.invite()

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

    this.appContext.meetingInviteTrigger.subscribe(data => {
      if (data == "")
        return;

      if (data !== '') {
        this.meetingInvite(data);
      }
    })
  }

  invite() {
    this.api.generateOneTimeURL().subscribe((otu: any) => {
      let link = otu.OneTimeURL.replace(/\/app\?/, "/join?").replace(/staging3/g, "falcon").replace(/mutrack/g, "meet");
      this.scheduleMeeting(null, link, true)
    });
  }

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
    this.appContext.sidebarActive = false;
    const dialogConfig = new MatDialogConfig();

    dialogConfig.height = "400px";
    dialogConfig.width = "650px";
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
  }

  handleListDialogClicks(type, arg1, arg2) {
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
        this.meetingInvite(arg1);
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

  /* showCallingModal(type) {
    let isGroup = this.appContext.currentActivePath == "group";
    const dialogConfig = new MatDialogConfig();

    dialogConfig.autoFocus = true;
    dialogConfig.closeOnNavigation = true;
    dialogConfig.disableClose = true;
    dialogConfig.height = "400px";
    dialogConfig.width = "400px";

    let currentSelectedUser: any = this.appContext.currentSelectedUser;
    let name = isGroup ? "Group" : currentSelectedUser.userName;
    dialogConfig.data = {
      username: name,
      type,
      status: "Initializing . . ."
    };

    this.dialogCallingRef = this.dialog.open(CallingDialogComponent, dialogConfig);
    this.dialogCallingRef.afterClosed().subscribe((data) => {
      if (!isGroup) {
        if (data && data.status == 'reject') {
          this.router.navigate([
            `chat/${this.appContext.getCurrentSelectedUserIndex()}`
          ]);
          this.appContext.resetSingleConnection();
        }
      }
    });

    this.dialogCallingRef.afterOpened().subscribe(() => {
      this.appContext.callingDialogRef.componentInstance.status =
        "Initializing . . .";

      if (isGroup) {
        this.appContext.groupCallOngoing = true;
        this.router.navigate([
          `${type == "audio" ? "group/call" : "group/video"}`
        ]);
      }

      if (!isGroup) {
        if (type == "audio") {
          this.appContext.singleConnection.audioOnGoing = true;
          this.appContext.singleConnection.videoOnGoing = false;
        } else {
          this.appContext.singleConnection.audioOnGoing = false;
          this.appContext.singleConnection.videoOnGoing = true;
        }

        this.router.navigate([
          `${type == "audio" ? "call" : "video"}/${
          this.appContext.getCurrentSelectedUserIndex()
          }`
        ]);
      }
    });
  }

  joincall() {
    this.appContext.groupCallOngoing = true;
    this.router.navigate(["/group/video"]);
  }

  navigateToMsg(event, type) {
    event.preventDefault();
    event.stopPropagation();

    if (type == "group") {
      this.router.navigate([`group/chat`]);
    }

    if (this.appContext.currentActivePath == "ind") {
      this.router.navigate([`chat/${this.appContext.getCurrentSelectedUserIndex()}`]);
    }
  }*/

  joinMeeting(meetingUUID) {
    this.appContext.createJoinMeetingDialog.next({meetingUUID});
    this.appContext.sidebarActive = false;
  }

  restartMeeting(meetingUUID) {
    this.appContext.restartMeetingDialog.next(meetingUUID);
    this.appContext.sidebarActive = false;
  }

  meetingInvite(meetingUUID) {
    this.api.getMeetingOTMU({ meetingUUID, eventUUID: this.appContext.eventData.eventUUID }).subscribe((otu: any) => {
      let meetingLink = otu.OneTimeURL.replace(/\/app\?/, "/joinconference?");
      let meeting = this.appContext.meetingsList[meetingUUID];
      let meetingCreator = this.appContext.allUsersObj[meeting.createdby].userName;
      let link = meetingLink
        .replace(/staging3/g, "falcon")
        .replace(/mutrack/g, "meet")
        .replace(/otu=/g, "otum=");
      this.scheduleMeeting(null, link, true, meeting.meetingName, meetingCreator, meetingUUID)
    });
  }

}
