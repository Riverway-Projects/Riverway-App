import { Component, OnInit } from '@angular/core';
import { ViewContainerRef, ViewChild } from '@angular/core';
import { Meeting } from '../../controller/meeting';
import { Injector, } from '@angular/core';
import { ApiService } from '../../service/api.service';
import { ContextService } from "../../service/context.service";
import { RtcService } from '../../service/rtc.service';
import { ActivatedRoute } from '@angular/router';
import { LocalmediaService } from '../../service/localmedia.service';
import { Participant } from '../../controller/participant';
import {TestSetup} from '../testsetup'

@Component({
  selector: 'app-rtctest',
  templateUrl: './rtctest.component.html',
  styleUrls: ['./rtctest.component.scss'],
})
export class RtctestComponent implements OnInit {
  apiService: ApiService;
  appContext: ContextService;
  rtc: RtcService;
  pc: any;
  route: any;
  media: any;
  otum:any;
  constructor(public inject: Injector) {
    this.apiService = inject.get(ApiService);
    this.appContext = inject.get(ContextService);
    this.rtc = inject.get(RtcService);
    this.route = inject.get(ActivatedRoute);
    this.media = inject.get(LocalmediaService);
  }

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params.otum) {
        this.joinMeeting(params.otum);
      } else {
        this.startMeeting();
      }
    });

  }

  async startMeeting() {
    let test = new TestSetup(this.inject);
    let meetingc = <Meeting> await test.startMeetingSetup();
    console.log("meetingc ....",meetingc);
    meetingc.getOtum().subscribe((data) => {
      this.otum = `${location.href}?otum=${data.otum}`;
      console.log(this.otum);

    });
    meetingc.addMeetingPeerListener().subscribe((participant: Participant) => {
      console.log("participant ..received", participant.participant);
      document.getElementById("test").innerHTML = document.getElementById("test").innerHTML + '<br> ADD PEER <br>' + JSON.stringify(participant.participant);
    });


  }

  async joinMeeting(otum) {
    let test = new TestSetup(this.inject);
    let data = await test.joinMeetingSetup(otum);
    let meetingc = <Meeting>data['meeting'];
    let participants = data['participants'];
    //console.log("meetingc ....",meetingc);
    meetingc.addMeetingPeerListener().subscribe((participant: Participant) => {
      console.log("participant ..received", participant.participant);
      document.getElementById("test").innerHTML = document.getElementById("test").innerHTML + '<br> ADD PEER <br>' + JSON.stringify(participant.participant);
    });

  }

}
