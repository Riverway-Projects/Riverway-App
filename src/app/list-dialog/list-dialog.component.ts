import { Component, OnInit, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from "@angular/material/dialog";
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
  attendedMeetingsLength: string;

  constructor(@Inject(MAT_DIALOG_DATA) public data: any,
    public dialogRef: MatDialogRef<ListDialogComponent>,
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
  }

  joinMeeting(meetingUUID) {
    this.appContext.createJoinMeetingDialog.next({ meetingUUID });
    this.appContext.sidebarActive = false;
  }
}
