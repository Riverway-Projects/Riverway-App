import { Component, EventEmitter, Inject, Output } from '@angular/core';
import { MAT_DIALOG_DATA } from "@angular/material/dialog";

import { ContextService } from './../service/context.service';
import { ApiService } from "../service/api.service";
import { Platform } from '@angular/cdk/platform';
import * as moment from 'moment';
import { CalendarOptions } from '@fullcalendar/angular';

@Component({
  selector: 'app-schedule-conference',
  templateUrl: './schedule-conference.component.html',
  styleUrls: ['./schedule-conference.component.scss']
})

export class ScheduleConferenceComponent {
  @Output() hide = new EventEmitter<any>();
  @Output() meetingData = new EventEmitter<any>();

  date;
  minDate = new Date();
  display: Boolean = true;
  username: string = '';
  dateValue = `${new Date().getMonth() + 1}/${new Date().getDate()}/${new Date().getFullYear()}`;
  timeStartValue: string = moment().format("HH:mm")
  timeEndValue: string = moment().add(1, 'hours').format("HH:mm")
  showSchedule: Boolean = true;

  topic: string = '';
  moment = moment;
  link: string;
  meetingName: string;
  meetingHost: string;
  meetingUUID: string;
  copyMeetingUUID: string;
  startTime: string;
  endTime: string;
  showError: Boolean = false;
  showErrorMsg: string = '';
  showShare = false;
  otum = ''
  isOnlyScreen = "true";
  showFullCalendar: Boolean = false;
  isCalendarReady: Boolean = false;

  allMeetingDetials = this.appContext.meetingCheckData['allMeetings'][0].type;


  constructor(@Inject(MAT_DIALOG_DATA) public data: any,
    public appContext: ContextService,
    private api: ApiService,
    public platform: Platform,
    // dialogRef: MatDialogRef<ScheduleConferenceComponent>,
  ) {
    this.username = data.username;
    this.showSchedule = data.openShare ? false : true;
    this.link = data.link;
    this.meetingName = data.meetingName;
    this.meetingHost = data.meetingHost;
    this.copyMeetingUUID = data.meetingUUID;
  }

  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    eventClick: this.handleDateClick.bind(this),
    // events: this.appContext.meetingCheckData['allMeetings'].filter(m => m.type == 'scheduled').map(m => {
    //   return { title: m.meetingName, date: m.scheduleMeetDate, ...m }
    // })
  };

  handleDateClick(test) {
    console.log(test.event._def.extendedProps)
    alert("clicked")
  }

  showCalender() {
    this.showFullCalendar = true;
    setTimeout(() => {
      this.isCalendarReady = true;
    }, 0);
  }

  close() {
    this.hide.next(true);
  }

  schedule() {
    var now = new Date();
    var nowTime = new Date((now.getMonth()+1) + "/" + now.getDate() + "/" + now.getFullYear() + " " + now.getHours()+":"+now.getMinutes());
    var userTime = new Date((now.getMonth() + 1) + "/" + now.getDate() + "/" + now.getFullYear() + " " + startTime);
    
    let startTime =nowTime.getTime() > userTime.getTime();
    let endTime;
    this.showError = false;
    this.showShare = false;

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

    this.api.createMeeting(this.topic)
      .subscribe(data => {
        let meetingData = data['meetingData'];
        this.meetingUUID = meetingData.meetingUUID;
        this.meetingName = meetingData.meetingName;
        this.startTime = startTime;
        this.endTime = endTime;

        this.appContext.showSnackBar('success', `Meeting Scheduled successfully..!`, 3000); 

        console.log("******data",this.allMeetingDetials);
        

        this.api.updateMeetingDetails({ meetingUUID: this.meetingUUID, initiated: false, scheduleMeetDate: this.date, scheduleMeetStart: startTime, scheduleMeetEnd: endTime, type: "scheduled", isOnlyScreen: this.isOnlyScreen.toString() })
          .subscribe(scheduleMeetingData => {
            this.showSchedule = false;
            this.showShare = true;
            this.appContext.getMeetingsTrigger.next('get');

            this.api.getMeetingOTMU({ meetingUUID: this.meetingUUID }).subscribe((data) => {
              this.otum = data['otum'];
            }); 
          })
      })
  }

  shareLink(kind) {
    this.appContext.copyInvite({ otum: this.otum, meetingName: this.meetingName, meetingUUID: this.meetingUUID, kind, type: 'scheduled', start: this.startTime, date: moment(this.date).format("ll"), end: this.endTime })
  }

  OnDateChange(val) {
    this.date = moment(val).format("YYYY-MM-DD");
  }


  
}
