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
import { TestSetup } from '../testsetup'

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
  otum: any;
  meetingc: any;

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
    this.meetingc = <Meeting>await test.startMeetingSetup();
    console.log("meetingc ....", this.meetingc.meeting);
    this.meetingc.getOtum().subscribe((otum) => {
      this.otum = `${location.href}?otum=${otum}`;
      console.log("=sadf", this.otum);
    });
    this.rtc.addMeetingPeerListener().subscribe((data) => {
      this.appContext.addToUIRTCTest('addMeetingPeer', data)
    });
    this.rtc.requestQueueListListener().subscribe(data => {
      this.appContext.addToUIRTCTest('requestQueueListListener', data)
    })
    this.rtc.hostNotAvailableListner().subscribe(data => {
      this.appContext.addToUIRTCTest('hostNotAvailable', data)
    })
    this.rtc.meetingNotAvailableListner().subscribe(data => {
      this.appContext.addToUIRTCTest('meetingNotAvailable', data)
    });
    this.rtc.newMessageListener().subscribe((data) => {
      console.log("received new msg", data);
      this.appContext.addToUIRTCTest('newMessage', data)
    })
    this.rtc.leaveMeetingListener('test').subscribe((data) => {
      console.log("leave meeting triggered", data);
      this.appContext.addToUIRTCTest('leaveMeeting', data)
    })
    // this.rtc.endMeetingListener().subscribe((data) => {
    //   console.log("end meeting triggered", data);
    //   this.appContext.addToUIRTCTest('endMeeting', data)
    // })
    this.rtc.screenShareListener().subscribe((data) => {
      console.log("screen share triggered", data);
      this.appContext.addToUIRTCTest('screenShare', data)
    })
    this.rtc.personalChatListener().subscribe((data) => {
      console.log("personal chat", data);
      this.appContext.addToUIRTCTest('personalChat', data)
    })
    this.rtc.userAdded().subscribe((data) => {
      console.log("userAdded", data);
      this.appContext.addToUIRTCTest('userAdded', data)
    })
  }

  async joinMeeting(otum) {
    let test = new TestSetup(this.inject);
    this.meetingc = await test.joinMeetingSetup(otum);
    let meetingcs = <Meeting>this.meetingc['meeting'];
    let participants = this.meetingc['participants'];
    //console.log("meetingc ....",meetingc);

    this.rtc.addMeetingPeerListener().subscribe((data) => {
      this.appContext.addToUIRTCTest('addMeetingPeer', data)
    });
    this.rtc.requestQueueListListener().subscribe(data => {
      this.appContext.addToUIRTCTest('requestQueueListListener', data)
    })
    this.rtc.hostNotAvailableListner().subscribe(data => {
      this.appContext.addToUIRTCTest('hostNotAvailable', data)
    })
    this.rtc.meetingNotAvailableListner().subscribe(data => {
      this.appContext.addToUIRTCTest('meetingNotAvailable', data)
    })
    this.rtc.newMessageListener().subscribe((data) => {
      console.log("received new msg", data);
      this.appContext.addToUIRTCTest('newMessage', data)
    })
    this.rtc.leaveMeetingListener('test').subscribe((data) => {
      console.log("leave meeting triggered", data);
      this.appContext.addToUIRTCTest('leaveMeeeting', data)
    })
    // this.rtc.endMeetingListener().subscribe((data) => {
    //   console.log("end meeting triggered", data);
    //   this.appContext.addToUIRTCTest('endMeeting', data)
    // })
    this.rtc.screenShareListener().subscribe((data) => {
      console.log("screen share triggered", data);
      this.appContext.addToUIRTCTest('screenShare', data)
    })
    this.rtc.personalChatListener().subscribe((data) => {
      console.log("personal chat", data);
      this.appContext.addToUIRTCTest('personalChat', data)
    })
    this.rtc.userAdded().subscribe((data) => {
      console.log("userAdded", data);
      this.appContext.addToUIRTCTest('userAdded', data)
    })
  }

  makeJoinRequest() {
    this.meetingc.makeJoinRequest();
  }

  message(msg) {
    this.rtc.newMessage(msg)
  }

  leaveMeeting(data) {
    // this.rtc.leaveMeeting(data)
  }

  endMeeting(data) {
    // this.rtc.endMeeting(data)
  }

  screenShare(data) {
    this.rtc.screenShare(data)
  }

  personalChat(msg) {
    this.rtc.personalChat(msg)
  }

  disconnect() {
    this.rtc.disconnect();
  }
}
