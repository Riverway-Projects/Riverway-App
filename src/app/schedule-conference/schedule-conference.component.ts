import { Component, EventEmitter, Inject, Output } from '@angular/core';
import { MAT_DIALOG_DATA } from "@angular/material/dialog";
import { ContextService } from './../service/context.service';
import { ApiService } from "../service/api.service";
import * as moment from 'moment';

@Component({
  selector: 'app-schedule-conference',
  templateUrl: './schedule-conference.component.html',
  styleUrls: ['./schedule-conference.component.scss']
})
export class ScheduleConferenceComponent {
  @Output() hide = new EventEmitter<any>();

  date;
  minDate = new Date();
  display: Boolean = true;
  username: string = '';
  dateValue = `${new Date().getMonth() + 1}/${new Date().getDate()}/${new Date().getFullYear()}`;
  timeStartValue: string = moment().format("HH:mm")
  timeEndValue: string = moment().add(1, 'hours').format("HH:mm")
  showSchedule: Boolean = true;

  topic: string = '';
  link: string;
  meetingName: string;
  meetingHost: string;
  meetingUUID: string;
  copyMeetingUUID: string;
  startTime: string;
  endTime: string;
  showError: Boolean = false;
  showErrorMsg: string = '';


  constructor(@Inject(MAT_DIALOG_DATA) public data: any,
    public appContext: ContextService,
    private api: ApiService,
    // dialogRef: MatDialogRef<ScheduleConferenceComponent>,
  ) {
    this.username = data.username;
    this.showSchedule = data.openShare ? false : true;
    this.link = data.link;
    this.meetingName = data.meetingName;
    this.meetingHost = data.meetingHost;
    this.copyMeetingUUID = data.meetingUUID;
  }

  close() {
    this.hide.next();
  }

  meetingInvite(kind) {
    this.api.getMeetingOTMU({ meetingUUID: this.meetingUUID, eventUUID: this.appContext.eventData.eventUUID }).subscribe((otu: any) => {
      this.shareLink(kind, otu)
    });
  }

  shareLink(kind: string, otum: number) {
   /* let meetingLink = document.location.origin + "/joinconference?" + this.meetingOtu['OneTimeURL'].split('?')[1];
    let meetingTopic = this.meetingTopic.split('');
    let conferenceTopic = meetingTopic[0].toUpperCase() + meetingTopic.slice(1).join("");
    let hostName = this.appContext.allUsersObj[this.createdby].userName.split('');
    let host = hostName[0].toUpperCase() + hostName.slice(1).join("");
    let shareLinkTemplate = `*${host}* is inviting you to join *${conferenceTopic}*.\n\nJoin through web browser: ${meetingLink}\n\nJoin through QuickMeet iOS App: ${meetingLink.replace(/http(s)?/g, "QuickMeet")}\n\nJoin using Conference Code: *${this.meetingOtu['OneTimeURL'].split('otum:')[1]}*`;

    if (kind == "copy" || kind == "iOS") {
      var $temp = $("<textarea></textarea>");
      $("body").append($temp);
      $temp.val(shareLinkTemplate).select();
      document.execCommand("copy");
      $temp.remove();

      this.appContext.showSnackBar('success', `Link Copied To Clipboard`, 2000);
    } else if (kind == "whatsapp") {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareLinkTemplate)}`);
    } else if (kind == "twitter") {
      window.open(
        `https://twitter.com/intent/tweet?text=${encodeURIComponent(
          shareLinkTemplate
        )}`
      );
    } else if (kind == "gmail") {
      window.location.href = `mailto:?subject=&body=${encodeURIComponent(
        shareLinkTemplate
      )}`;
    }
    else if (kind == "sms") {
      window.location.href = `sms:?=&body=${encodeURIComponent(
        shareLinkTemplate
      )}`;
    } else if (kind == "link") {
      var $temp = $("<textarea></textarea>");
      $("body").append($temp);
      $temp.val(meetingLink).select();
      document.execCommand("copy");
      $temp.remove();
    } else if (kind == "code") {
      var $temp = $("<textarea></textarea>");
      $("body").append($temp);
      $temp.val(this.meetingOtu['OneTimeURL'].split('otum:')[1]).select();
      document.execCommand("copy");
      $temp.remove();
    } */
  }


  schedule() {
    let startTime;
    let endTime;
    this.showError = false;

    if (this.topic.trim().length == 0) {
      this.showError = true;
      this.showErrorMsg = 'Please enter topic';
      return;
    }

    if (!this.date) {
      this.showError = true;
      this.showErrorMsg = 'Please select date';
      return;
    }

    if (moment(this.timeStartValue).isValid()) {
      startTime = moment(this.timeStartValue).format('HH:mm')
    } else {
      startTime = this.timeStartValue
    }

    if (moment(this.timeEndValue).isValid()) {
      endTime = moment(this.timeEndValue).format('HH:mm')
    } else {
      endTime = this.timeEndValue
    }

    /* this.api.createMeeting(this.topic)
      .subscribe(data => {
        let meetingData = data['meetingData'];
        this.meetingUUID = meetingData.meetingUUID;
        this.meetingName = meetingData.meetingName;
        this.meetingHost = this.appContext.allUsersObj[meetingData.createdby].userName;
        this.startTime = startTime;
        this.endTime = endTime;

        this.api.updateMeetingDetails({ meetingTopic: this.topic, meetingUUID: this.meetingUUID, initiated: false, scheduleMeetDate: this.date, scheduleMeetStart: startTime, scheduleMeetEnd: endTime, type: "scheduled" })
          .subscribe(scheduleMeetingData => {
            this.showSchedule = false;
            this.appContext.getMeetingsTrigger.next('get');
          })
      }) */
  }

  OnDateChange(val) {
    this.date = moment(val).format("YYYY-MM-DD");
  }
}
