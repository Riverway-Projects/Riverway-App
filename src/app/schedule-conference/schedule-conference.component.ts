import { Component, OnInit, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from "@angular/material/dialog";
import { ContextService } from './../service/context.service';
import { ApiService } from "../service/api.service";
import * as moment from 'moment';

@Component({
  selector: 'app-schedule-conference',
  templateUrl: './schedule-conference.component.html',
  styleUrls: ['./schedule-conference.component.scss']
})
export class ScheduleConferenceComponent implements OnInit {

  private username = '';
  private dateValue = `${new Date().getMonth() + 1}/${new Date().getDate()}/${new Date().getFullYear()}`;
  private timeStartValue = moment().format("HH:mm")
  private timeEndValue = moment().add(1, 'hours').format("HH:mm")
  showSchedule = true;
  private date;
  private topic = '';
  private link;
  private meetingName;
  private meetingHost;
  private meetingUUID;
  private copyMeetingUUID;
  private startTime;
  private endTime;
  public showError = false;
  public showErrorMsg = '';
  

  constructor(@Inject(MAT_DIALOG_DATA) public data: any,
    public appContext: ContextService,
    private api: ApiService,
    private dialogRef: MatDialogRef<ScheduleConferenceComponent>,
  ) {
    this.username = data.username;
    this.showSchedule = data.openShare ? false : true;
    this.link = data.link;
    this.meetingName = data.meetingName;
    this.meetingHost = data.meetingHost;
    this.copyMeetingUUID = data.meetingUUID;
  }

  ngOnInit(): void {
  }

  close() {
    this.dialogRef.close();
    this.link = '';
  }

  shareLink(kind, isScheduled = false) {
    console.log("****share kind", kind);
    
    let meetingLink = this.link.replace(/\/app\?/, "/joinconference?")
      .replace(/staging3/g, "falcon")
      .replace(/otu=/g, "otum=");
    console.log("****meetingLink", meetingLink);
    

    let meetingTopic = this.meetingName.split('');
    let conferenceTopic = meetingTopic[0].toUpperCase() + meetingTopic.slice(1).join("");
    let hostName = this.meetingHost.split('');
    let host = hostName[0].toUpperCase() + hostName.slice(1).join("");
    let shareLinkTemplate = ``;

    if (this.appContext.scheduledMeetingsList[this.copyMeetingUUID] && this.appContext.scheduledMeetingsList[this.copyMeetingUUID].type == 'scheduled' || isScheduled) {
      let meetingObj = this.appContext.scheduledMeetingsList[this.copyMeetingUUID] ? this.appContext.scheduledMeetingsList[this.copyMeetingUUID] : {};
      shareLinkTemplate = `*${host}* is inviting you to join *${conferenceTopic}*.\n\n Scheduled For: *Date - ${meetingObj.scheduleMeetDate ? meetingObj.scheduleMeetDate: this.date}, Time - ${meetingObj.scheduleMeetStart ? meetingObj.scheduleMeetStart: this.startTime}* \n\nJoin through web browser: ${meetingLink}\n\nJoin through QuickMeet iOS App: ${meetingLink.replace(/http(s)?/g, "QuickMeet")}\n\n Join using Meeting Code: *${meetingLink.split(":")[2]}*`;
    } else {
      shareLinkTemplate = `*${host}* is inviting you to join *${conferenceTopic}*.\n\n Join through web browser: ${meetingLink}\n\n\n Join through QuickMeet iOS App: ${meetingLink.replace(/http(s)?/g, "QuickMeet")}\n\n\n Join using Meeting Code: *${meetingLink.split(":")[2]}*`;
    }

    if (kind == 'copy' || kind == "iOS") {
      let dummy = document.createElement("textarea");
      dummy.readOnly = true;
      dummy.contentEditable = 'true';
      document.body.appendChild(dummy);
      if (kind == "iOS") {
        shareLinkTemplate
      }
      dummy.value = shareLinkTemplate
      if (this.appContext.getBrowser().name === 'Safari') {
        let range = document.createRange();
        range.selectNodeContents(dummy);
        let selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        dummy.setSelectionRange(0, 999999);
        dummy.select();
      } else {
        dummy.select();
      }
      document.execCommand("copy");
      document.body.removeChild(dummy);
      this.appContext.showSnackBar('success', 'Link Copied to Clipboard', 2000);
    } else if (kind == 'whatsapp') {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareLinkTemplate)}`);
    } else if (kind == 'twitter') {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareLinkTemplate)}`)
    } else if (kind == 'gmail') {
      window.location.href = `mailto:?subject=&body=${encodeURIComponent(shareLinkTemplate)}`;
    }
  }

  schedule() {
    let startTime;
    let endTime;
    this.showError = false;

    if(this.topic.trim().length == 0) {
      this.showError = true;
      this.showErrorMsg = 'Please enter topic';
      return;
    }

    if(!this.date) {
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

    this.api.createMeeting(this.topic)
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
      })
  }

  OnDateChange(val) {
    this.date = moment(val).format("YYYY-MM-DD");
  }

  meetingInvite(kind) {
    this.api.getMeetingOTMU({ meetingUUID: this.meetingUUID, eventUUID: this.appContext.eventData.eventUUID }).subscribe((otu: any) => {
      let meetingLink = otu.OneTimeURL.replace(/\/app\?/, "/joinconference?");
      let meeting = this.appContext.meetingsList[this.meetingUUID];
      this.link = meetingLink
        .replace(/staging3/g, "falcon")
        .replace(/mutrack/g, "meet")
        .replace(/otu=/g, "otum=");
      this.shareLink(kind, true)
    });
  }
}
