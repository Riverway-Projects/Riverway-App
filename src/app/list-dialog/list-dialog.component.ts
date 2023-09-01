import { Component, OnInit, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from "@angular/material/dialog";
import * as moment from 'moment';

import { ApiService } from "./../service/api.service";
import { ContextService } from "./../service/context.service";

@Component({
  selector: 'app-list-dialog',
  templateUrl: './list-dialog.component.html',
  styleUrls: ['./list-dialog.component.scss']
})
export class ListDialogComponent implements OnInit {

  list = [];
  key;
  title;
  callback;
  groupMembers = [];
  meetingList: any = {};
  showRenameGroup: boolean = false;
  showGroupMembers: boolean = false;
  groupName: string;
  attendedMeetingsLength: string;
  moment = moment

  constructor(@Inject(MAT_DIALOG_DATA) public data: any,
    public dialogRef: MatDialogRef<ListDialogComponent>,
    private api: ApiService,
    public appContext: ContextService) {

    this.title = data.title;
    this.key = data.key;
    this.list = data.list || [];
    this.callback = data.callback;
    this.meetingList.all = data.all || null;
    this.meetingList.ongoing = data.ongoing || null;
    this.meetingList.scheduled = data.scheduled || null;
    this.meetingList.joined = data.joined || null;
    this.meetingList.hosted = data.hosted || null;
  }

  ngOnInit(): void {
    if (this.appContext.meetingCheckData.attendedMeetings) {
      this.attendedMeetingsLength = `(${this.appContext.meetingCheckData.attendedMeetings.length})`;
    }

    this.appContext.groupEditTrigger.subscribe(data => {
      if (data == "show") {
        this.showRenameGroup = true;
        this.groupName = this.appContext.eventData['eventName'];
      }
    });

    this.appContext.groupMembersTrigger.subscribe(data => {
      if (data == "show") {
        this.showGroupMembers = true;

        this.api.getAllUsers(this.appContext.eventData['eventUUID']).subscribe((users) => {
          this.groupMembers = users['usersData'];
        });
      }
    });

    this.showGroupMembers = false;
    this.showRenameGroup = false;
  }

  joinMeeting(meetingUUID) {
    this.appContext.createJoinMeetingDialog.next({ meetingUUID });
    this.appContext.sidebarActive = false;
  }

  renameGroup() {
    this.appContext.eventData['eventName'] = this.groupName;
    this.api.updateEventDetails(this.appContext.eventData).subscribe((data) => {
      if (data['status'] == "success") {
        this.showRenameGroup = false;
        this.appContext.showSnackBar('success', `Group Renamed sucessfully`, 2000);
      }
    });
  }
  closepopup(){
    this.appContext.sidebarEvents.next("");
    this.dialogRef.close();
  }
  removeUser(user: any) {
    this.showGroupMembers = false;
    // this.api.removeUser().subscribe((data) => {
    //   console.log(data)
    // });
  }
}
