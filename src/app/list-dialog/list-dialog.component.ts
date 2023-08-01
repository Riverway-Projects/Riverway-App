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
  meetingList: any = {};
  showRenameGroup: boolean = false;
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

    this.appContext.checkAndEndTour('root');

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
}
