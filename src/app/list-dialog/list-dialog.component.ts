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
  allEvents:any = {};
  showRenameGroup: boolean = false;
  showGroupMembers: boolean = false;
  groupName: string;
  attendedMeetingsLength: string;
  moment = moment

  constructor(@Inject(MAT_DIALOG_DATA) public data: any,
    public dialogRef: MatDialogRef<ListDialogComponent>,
    private api: ApiService,
    public appContext: ContextService) {
      console.log(data,"key data")
    this.allEvents.all = data?.data.all || [];
    this.title = data?.data.title;
    this.key = data?.data.key;
    this.list = data?.data.list || [];
    this.callback = data?.data.callback;
    this.meetingList.all = data?.data.all || null;
    this.meetingList.ongoing = data?.data.ongoing || null;
    this.meetingList.scheduled = data?.data.scheduled || null;
    this.meetingList.joined = data?.data.joined || null;
    this.meetingList.hosted = data?.data.hosted || null;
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

  removeUser(user: any) {
    this.showGroupMembers = false;
    // this.api.removeUser().subscribe((data) => {
    //   console.log(data)
    // });
  }
  eventStart(ev){
  this.dialogRef.close({event:'start',data:ev});
  }
}
