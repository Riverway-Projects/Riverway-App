import { Component, EventEmitter, Inject, Output } from '@angular/core';
import { MAT_DIALOG_DATA } from "@angular/material/dialog";

import { ContextService } from './../service/context.service';
import { ApiService } from "../service/api.service";
import { Platform } from '@angular/cdk/platform';
import * as moment from 'moment';
import * as momentTZ from 'moment-timezone';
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
  timeStartValue: string = moment().format("hh:mm a")
  timeEndValue: string = moment().add(1, 'hours').format("hh:mm a")
  showSchedule: Boolean = true;

  topic: string = '';
  moment = moment;
  momentTZ = momentTZ;
  currentTZ = moment.tz(moment.tz.guess()).format('z')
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

  currentTime: String = moment().subtract(1, 'minute').format("HH:mm");
  currentDay: String = moment().format("DD");
  currentMonth: String = moment().format("MM");
  currentYear: String = moment().format("YYYY");

  selectedDay: String;
  selectedMonth: String;
  selectedYear: String;
  disableButton: Boolean = false

  allMeetingDetails = []


  constructor(@Inject(MAT_DIALOG_DATA) public data: any,
    public appContext: ContextService,
    private api: ApiService,
    public platform: Platform,
  ) {
    this.username = data.username;
    this.showSchedule = data.openShare ? false : true;
    this.link = data.link;
    this.meetingName = data.meetingName;
    this.meetingHost = data.meetingHost;
    this.copyMeetingUUID = data.meetingUUID;
    this.allMeetingDetails = this.appContext.meetingCheckData['allMeetings'] || [];

    console.log("+ MONET", moment())
    window.moment = momentTZ
  }

  calendarOptions: CalendarOptions = {};

  handleDateClick(test) {
    console.log(test.event._def.extendedProps)
  }

  showCalender() {
    this.showFullCalendar = true;
    this.api.meetingCheck("").subscribe((data: any) => {
      if(data.status == 'failed') {
        this.appContext.showSnackBar('error', 'Something went wrong. Please try again', 2000);
        return;
      }
      
      this.allMeetingDetails = data['allMeetings'] || [];
      this.renderItems();
    })

    setTimeout(() => {
      this.isCalendarReady = true;
    }, 100);
  }

  close() {
    this.hide.next(true);
  }

  handleTimeChange(event, type) {
    if (Number(event.target.value) <= 12) {
      let time = moment(`${event.target.value.length == 2 ? '' : event.target.value.length == 1 ? '0' : ''}${event.target.value}:00`, "hh:mm a").format("hh:mm a")
      if (type == 'start') {
        this.timeStartValue = time;
      } else {
        this.timeEndValue = time;
      }
    }
  }

  renderItems() {
    this.calendarOptions = {
      initialView: 'dayGridMonth',
      eventClick: this.handleDateClick.bind(this),
      events: this.allMeetingDetails.filter(m => m.type == 'scheduled').map(m => {
        return {
          id: m.meetingUUID,
          title: m.meetingName,
          start: moment(`${m.scheduleMeetDate} ${m.scheduleMeetStart}`, `YYYY-MM-DD HH:mm`).format(),
          end: moment(`${m.scheduleMeetDate} ${m.scheduleMeetEnd}`, `YYYY-MM-DD HH:mm`).format(),
          data: { ...m }
        }
      })
    };
  }

  schedule() {
    let startTime = ''
    let endTime = ''
    this.disableButton = true

    if (this.topic.trim().length == 0) {
      this.appContext.showSnackBar('error', `Please enter topic`, 2000);
      this.disableButton = false
      return;
    }

    if (!this.date) {
      this.appContext.showSnackBar('error', `Please select date`, 2000);
      this.disableButton = false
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

    if (startTime == null || startTime == '') {
      this.appContext.showSnackBar('error', `Start time can not be empty`, 2000);
      this.disableButton = false
      return
    }

    if (endTime == null || endTime == '') {
      this.appContext.showSnackBar('error', `End time can not be empty`, 2000);
      this.disableButton = false
      return
    }

    if (moment().diff(moment(`${this.selectedYear}-${this.selectedMonth}-${this.selectedDay}T${startTime}+05:30`), 'minutes') > 0) {
      this.appContext.showSnackBar('error', `Start time should be greater than or equal to current time.`, 2000);
      this.disableButton = false
      return
    }

    if (moment().diff(moment(`${this.selectedYear}-${this.selectedMonth}-${this.selectedDay}T${endTime}+05:30`), 'minutes') > (moment().diff(moment(`${this.selectedYear}-${this.selectedMonth}-${this.selectedDay}T${startTime}+05:30`), 'minutes')) && this.timeEndValue != '') {
      this.appContext.showSnackBar('error', `End time should be greater than start time.`, 2000);
      this.disableButton = false
      return
    }

    this.showError = false;
    this.showShare = false;

    this.api.createMeeting({ meetingName: this.topic })
      .subscribe(data => {
        let meetingData = data['meetingData'];
        this.meetingUUID = meetingData.meetingUUID;
        this.meetingName = meetingData.meetingName;
        this.startTime = startTime;
        this.endTime = endTime;
        this.appContext.inviteMeetingDetails = meetingData;

        this.appContext.showSnackBar('success', `Meeting Scheduled successfully..!`, 3000);

        let scheduleMeetingData = {
          meetingUUID: this.meetingUUID,
          initiated: false,
          scheduleMeetDate: this.date,
          scheduleMeetStart: moment.utc(moment(`${this.date} ${startTime}`, "YYYY-MM-DD HH:mm a")).format(),
          scheduleMeetEnd: moment.utc(moment(`${this.date} ${endTime}`, "YYYY-MM-DD HH:mm a")).format(),
          type: "scheduled",
          createdTZAbbr: this.currentTZ,
          createdTZ: moment.tz.guess(),
          isOnlyScreen: this.isOnlyScreen.toString()
        }

        this.api.updateMeetingDetails(scheduleMeetingData)
          .subscribe(tempD => {
            this.showSchedule = false;
            this.showShare = true;
            this.appContext.getMeetingsTrigger.next('get');
            this.disableButton = false
            this.allMeetingDetails.push({ ...meetingData, ...scheduleMeetingData })

            this.renderItems();
            this.otum = meetingData.meetingOTUM;
          })
      })
  }

  addToGoogEvent() {
    let startDate = moment.utc(moment(`${this.date} ${this.startTime}`, "YYYY-MM-DD HH:mm a")).format();
    let endDate = moment.utc(moment(`${this.date} ${this.endTime}`, "YYYY-MM-DD HH:mm a")).format();

    let template = this.appContext.copyInvite({
      otum: this.otum,
      meetingName: this.meetingName,
      meetingUUID: this.meetingUUID,
      kind: 'return-template',
      type: 'scheduled',
      start: this.startTime,
      date: moment(this.date).format("ll"),
      end: this.endTime,
      scheduleMeetStart: startDate,
      scheduleMeetEnd: endDate,
    })
    
    let googObj = {
      meetingName: this.meetingName,
      startTime: new Date(startDate).toISOString().replace(/(-|:|(\.\d{3}))/g, '').replace('Z', ''),
      endTime: new Date(endDate).toISOString().replace(/(-|:|(\.\d{3}))/g, '').replace('Z', ''),
      details: template
    };

    this.appContext.addEventToGoogleCalendar(googObj);
  }

  shareLink(kind) {
    this.appContext.copyInvite({
      otum: this.otum,
      meetingName: this.meetingName,
      meetingUUID: this.meetingUUID,
      kind,
      type: 'scheduled',
      start: this.startTime,
      date: moment(this.date).format("ll"),
      end: this.endTime,
      scheduleMeetStart: moment.utc(moment(`${this.date} ${this.startTime}`, "YYYY-MM-DD HH:mm a")).format(),
      scheduleMeetEnd: moment.utc(moment(`${this.date} ${this.endTime}`, "YYYY-MM-DD HH:mm a")).format(),
    })
  }

  OnDateChange(val) {
    this.date = moment(val).format("YYYY-MM-DD");
    this.selectedDay = moment(val).format("DD");
    this.selectedMonth = moment(val).format("MM");
    this.selectedYear = moment(val).format("YYYY");
  }

}
