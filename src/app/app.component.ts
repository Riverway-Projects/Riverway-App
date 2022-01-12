import { Component, Injector, OnInit, TemplateRef, ViewChild, ViewContainerRef } from '@angular/core';
import { ActivatedRoute, Event, Router, RoutesRecognized } from '@angular/router';

import { Platform } from '@angular/cdk/platform';

// import { Platform } from '@ionic/angular';
// import { SplashScreen } from '@ionic-native/splash-screen/ngx';
// import { StatusBar } from '@ionic-native/status-bar/ngx';

// import * as moment from 'moment';
// import * as DetectWebRTC from 'detectrtc';

import { NzNotificationService } from 'ng-zorro-antd/notification';
// import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';

import { ApiService } from './service/api.service';
import { RtcService } from './service/rtc.service';
import { LoggerService } from './service/logger/logger.service';
import { ContextService } from './service/context.service';
import { EventService } from './service/event.service';
import { TrackerEventService } from './service/tracker-event.service';
import { environment } from 'src/environments/environment';
@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss']
})

export class AppComponent implements OnInit {
  @ViewChild('meetingDialogsContainer', { read: ViewContainerRef }) meetingDialogsContainer;
  @ViewChild('screenShareContainer', { read: ViewContainerRef }) screenShareContainer;

  @ViewChild('template', { read: TemplateRef }) template: TemplateRef<any>;

  private visited;
  private otum;
  checkDataAvailable: Boolean = false;

  constructor(
    private platform: Platform,
    // private splashScreen: SplashScreen,
    // private statusBar: StatusBar,
    public appContext: ContextService,
    private api: ApiService,
    private event: EventService,
    private trackerEvent: TrackerEventService,

    private logger: LoggerService,
    private rtc: RtcService,
    private router: Router,
  ) {
    this.appContext.sidebarActive = false;
  }


  ngOnInit() {
    this.router.events.subscribe((event: Event) => {
      if (!!event && event instanceof RoutesRecognized) {
        const params = event.state.root.firstChild.queryParams;
        console.log("Inside routes recognized ... ", params);

        let otum = params.otum ? params.otum : params.otu;
        this.otum = otum;

        if (params.otu) {
          this.api.check(params.otu).subscribe((response: any) => {
            if (response['data']['eventData']) {
              this.appContext.eventData = response['data']['eventData'];
            }

            if (response["status"] == 2000) { // when there's no event present, so create one

            } else if (response["status"] == 2001) { // when there's event present, get event details and navigate to main page

            } else if (response["status"] == 2002) { // join after opening sharable link case.
              this.router.navigate(['/meeting']);
            } else if (response["status"] == 202) { // already joined and opens join link or refreshes page

            } else if (response["status"] == 201) {  // already created event but logout, show list of event or create

            }

            if (response['data']['userData']) {
              this.appContext.currentUser = response['data']['userData'];
              this.appContext.userToken = response['data']['userData']['token'];
              this.initializeData(response['data']['userData']);
            } else {

            }
            setTimeout(() => {
              $("#track-btn").click();
            }, 500)
          });
        } else {
          this.api.meetingCheck(otum).subscribe((data: any) => {
            console.log("meetingcheck ...", data);
            this.appContext.meetingCheckData = data;

            if (data.status != 'success') {
              this.appContext.showSnackBar("error", "Invalid Conference Code", 2000);
              this.router.navigate([""]);
            }

            if (data['user']['userUUID']) { // user exist case..

              this.api.getEvent().subscribe((data: any) => {
                this.appContext.eventData = data['data']['eventData'];
              });

              this.appContext.recentMeetings = data['allMeetings'];
              this.appContext.hostedMeetings = this.appContext.recentMeetings.filter(obj => obj.createdby == data['user']['userUUID']);
              this.appContext.ongoingMeetings = this.appContext.recentMeetings.filter(obj => obj.meetingEnded != 'true');

              delete data['user'].state; // Temporarily removing state key because value is ==> "[object Object]"   but expected ==> { micActive: true, videoActive:false } from response     
              this.appContext.currentUser = data['user'];

              if (data['usrToken'])
                this.appContext.userToken = data['usrToken'];
              else
                this.appContext.userToken = data['meetingToken']; // temporary.. should be fixed.

              this.initializeData(data['user']);
            } else {
              this.checkDataAvailable = true;
            }
          });
        }
      }
    });

    this.appContext.getMeetingsTrigger.subscribe(e => {
      this.updateMeetingsList();
    })

  }

  initializeData(data) {
    if (!data.hasOwnProperty('translate')) {
      this.appContext.currentUser['translate'] = false;
    } else {
      this.appContext.currentUser['translate'] = (data['translate'] === 'true');
    }
    if (!data.hasOwnProperty('translateLanguage')) {
      this.appContext.currentUser['translateLanguage'] = "en";
    }
    if (!data.hasOwnProperty('autoPopup')) {
      this.appContext.currentUser['autoPopup'] = false;
    } else {
      this.appContext.currentUser['autoPopup'] = (data['autoPopup'] === 'true');
    }
    if (!data.hasOwnProperty('autoPopupDelay')) {
      this.appContext.currentUser['autoPopupDelay'] = "5";
    }

    this.rtc.init(this.appContext.userToken);
    this.event.init(this.appContext.userToken);
    this.trackerEvent.eventInit(this.appContext.userToken);

    this.rtc.waitUntilConnected().subscribe((data) => {
      console.log("connect to rtc ..existing user")
      this.checkDataAvailable = true;
    })
    if (environment.environment == 'production' || environment.environment == 'testing')
      this.logger.loggerinit(this.appContext.userToken, data);
  }


  windowEvents() {
    this.appContext.isOnline = navigator.onLine;

    window.addEventListener('online', (event) => {
      this.appContext.isOnline = true;
      this.appContext.showSnackBar("success", "You are back online", 2000);

      if (this.appContext.currentUser) {
        if (this.appContext['currentMeeting']) {
          this.logger.info("UI", `The network connection got back for user=>'${this.appContext.currentUser.userName}' who was in meeting=>'${this.appContext['currentMeeting']['meetingName']}'`,
            { currentUser: this.appContext.currentUser, meetingData: this.appContext['currentMeeting'], eventData: { eventName: 'online' } },
            this.appContext['currentMeeting']['meetingUUID']);

          if (this.platform.ANDROID || this.platform.IOS) {
            // This changes is to set updating Grid UI in chrome on network back
            setTimeout(() => {
              this.appContext.meetingDialogsArray[0].instance.windowResize = "default";
              // this.appContext.meetingDialogsArray[0].instance.updateParticipantCardUI();
            }, 6000)
          }

          if (this.rtc.connected) {
            setTimeout(() => {
              // this.rtc.getScreenShare();
            }, 0);
          }

        } else {
          this.logger.info("UI", `The network connection got back for user=>'${this.appContext.currentUser.userName}`,
            { currentUser: this.appContext.currentUser, eventData: { eventName: 'online' } });
        }
      }
    });

    window.addEventListener('offline', (event) => {
      this.appContext.isOnline = false;
      this.appContext.isShowScreenShare = false;
      
      if (this.appContext?.screenshareStream?.stream) {
        this.appContext.screenshareStream.stream.getTracks().forEach(track => track.stop());
        this.appContext.screenshareStream = null;
      }

      if (this.appContext.currentMeeting && typeof this.appContext.currentMeeting.stopScreenShare == 'function') {
        this.appContext.currentMeeting.stopScreenShare();
      }

      this.appContext.showSnackBar("error", "You are offline", 2000);

      if (this.appContext.currentUser) {
        if (this.appContext['currentMeeting']) {
          this.logger.info("UI", `The network connection has been lost for user=>'${this.appContext.currentUser.userName}' who was in meeting=>'${this.appContext['currentMeeting']['meetingName']}'`,
            { currentUser: this.appContext.currentUser, meetingData: this.appContext['currentMeeting'], eventData: { eventName: 'offline' } },
            this.appContext['currentMeeting']['meetingUUID']);
        } else {
          this.logger.info("UI", `The network connection has been lost for user=>'${this.appContext.currentUser.userName}`,
            { currentUser: this.appContext.currentUser, eventData: { eventName: 'offline' } });
        }
      }
    });

    setTimeout(() => { }, 1000);

    document.addEventListener("visibilitychange", (event) => {
      if (this.appContext.currentUser) {
        if (this.appContext['currentMeeting']) {
          if (document.visibilityState === 'visible') {
            this.logger.info("UI", `User=>'${this.appContext.currentUser.userName}' switched back this site who was in meeting=>'${this.appContext['currentMeeting']['meetingName']}'.`,
              { 'currentUser': this.appContext.currentUser, meetingData: this.appContext['currentMeeting'], eventData: { eventName: 'visibilitychange', eventState: document.visibilityState } },
              this.appContext['currentMeeting']['meetingUUID']);
          } else {
            this.logger.info("UI", `User=>'${this.appContext.currentUser.userName}' switched away from this site who was in meeting=>'${this.appContext['currentMeeting']['meetingName']}'.`,
              { 'currentUser': this.appContext.currentUser, meetingData: this.appContext['currentMeeting'], eventData: { eventName: 'visibilitychange', eventState: document.visibilityState } },
              this.appContext['currentMeeting']['meetingUUID']);
            // 'User navigated to a new page, switched to other tab, closed the tab, minimized or closed the browser, OR, on mobile, switched from the browser to a different app.'
          }
        } else {
          // User not in meeting
          if (document.visibilityState === 'visible') {
            this.logger.info("UI", `User=>'${this.appContext.currentUser.userName}' switched back this site.`,
              { 'currentUser': this.appContext.currentUser, eventData: { eventName: 'visibilitychange', eventState: document.visibilityState } });
          } else {
            this.logger.info("UI", `User=>'${this.appContext.currentUser.userName}' switched away from this site.`,
              { 'currentUser': this.appContext.currentUser, eventData: { eventName: 'visibilitychange', eventState: document.visibilityState } });
            // 'User navigated to a new page, switched to other tab, closed the tab, minimized or closed the browser, OR, on mobile, switched from the browser to a different app.'
          }
        }
      }
    });

    window.addEventListener('keydown', (event) => {
      if (this.appContext.currentUser) {
        if (this.appContext['currentMeeting']) {
          if ((event.metaKey && (event.key == 'r' || event.key == 'R')) || (event.ctrlKey && (event.key == 'r' || event.key == 'R'))) {
            this.logger.info("UI", `User=>'${this.appContext.currentUser.userName}' who was in meeting=>'${this.appContext['currentMeeting']['meetingName']}' Reloaded the browser`,
              { 'currentUser': this.appContext.currentUser, meetingData: this.appContext['currentMeeting'], eventData: { eventName: 'keydown', eventDetails: event } });
          }
        } else {
          if ((event.metaKey && (event.key == 'r' || event.key == 'R')) || (event.ctrlKey && (event.key == 'r' || event.key == 'R'))) {
            this.logger.info("UI", `User=>'${this.appContext.currentUser.userName}' Reloaded the browser`,
              { 'currentUser': this.appContext.currentUser, eventData: { eventName: 'keydown', eventDetails: event } });
          }
        }
      }
      // window.location.reload();
    });

    window.addEventListener('beforeunload', (event) => {
      if (this.appContext.currentUser) {
        if (this.appContext['currentMeeting']) {

          for (let i = 0; i < this.appContext.meetingDialogsArray.length; i++) {
            if (this.appContext.meetingDialogsArray[i].instance.meetingDetails.meetingUUID == this.appContext['currentMeeting']['meetingUUID']) {
              this.appContext['closedBrowserTabManualy'] = true;

              this.logger.info("UI", `User=>'${this.appContext.currentUser.userName}' closed the browser tab/window manually who was in meeting=>'${this.appContext['currentMeeting']['meetingName']}'.`,
                { 'currentUser': this.appContext.currentUser, meetingData: this.appContext['currentMeeting'], eventData: { eventName: 'beforeunload', eventState: '' } },
                this.appContext['currentMeeting']['meetingUUID']);

              this.appContext.meetingDialogsArray[i].instance.closeDialog('leaveMeeting');
            }
          }

          /*this.appContext.meetingDialogsArray.filter(meeting => {
            if (meeting.instance.meetingDetails.meetingUUID == this.appContext['currentMeeting']['meetingUUID']) {
              this.appContext['closedBrowserTabManualy'] = true;

              this.logger.info("UI", `User=>'${this.appContext.currentUser.userName}' closed the browser tab/window manually who was in meeting=>'${this.appContext['currentMeeting']['meetingName']}'.`,
                { 'currentUser': this.appContext.currentUser, meetingData: this.appContext['currentMeeting'], eventData: { eventName: 'beforeunload', eventState: '' } },
                this.appContext['currentMeeting']['meetingUUID']);

              meeting.instance.closeDialog('leaveMeeting');
            }
          });*/

        } else {
          this.logger.info("UI", `User=>'${this.appContext.currentUser ? this.appContext.currentUser.userName : ''}' closed the browser tab/window manually.`, { 'currentUser': this.appContext.currentUser });
        }
      }
    });

    window.addEventListener('unload', (event) => {
      this.logger.info("UI", `User=>'${this.appContext.currentUser ? this.appContext.currentUser.userName : ''}' Unloaded the browser.`,
        { 'currentUser': this.appContext.currentUser, eventData: { eventName: 'unload', eventDetails: event } });
    })

    window.addEventListener('resize', (event) => {
      if (window.innerWidth < 992) {
        this.appContext.isMobile = true;
        this.appContext.sidebarActive = false;
      } else {
        this.appContext.isMobile = false;
      }
    });
  }


  ngAfterViewInit() {
    this.appContext.meetingDialogsContainer = this.meetingDialogsContainer;
    this.appContext.screenShareContainer = this.screenShareContainer;

    if (window.innerWidth < 992) {
      this.appContext.isMobile = true;
      this.appContext.sidebarActive = false;
    }
    this.windowEvents();

    if (!sessionStorage.getItem('refresh')) {
      location.reload(true);
      sessionStorage.setItem('refresh', 'true')
    }
  }

  /*
    getUsersTrigger(meetingUUID?) {
      this.api[meetingUUID ? 'getAllUsersForMeeting' : 'getAllUsers'](meetingUUID || this.appContext.eventData.eventUUID)
        .subscribe(users => {
          let userList = users[meetingUUID ? "usersdata" : "usersData"];
          let filteredUsersObj = {};
  
          for (let user in userList) {
            // add any default data
            if (!this.appContext.allUsersObj[userList[user]["userUUID"]]) {
              filteredUsersObj[userList[user]["userUUID"]] = {
                ...userList[user],
                isHost: false,
                micActive: true,
                videoActive: true,
                isSelf: false,
                pinned: false,
                connectionActive: false,
                currentVolume: 100
              };
            }
  
            var sdata = {
              eventId: this.appContext.eventData["eventUUID"],
              userUUID: userList[user]["userUUID"],
              eventName: this.appContext.eventData["eventName"],
              userName: userList[user]["userName"],
              source: "web"
            };
  
            this.event.userEventsSubscribe(sdata);
          }
  
          this.appContext.allUsersObj = { ...this.appContext.allUsersObj, ...filteredUsersObj };
          if (this.appContext.currentUser && this.appContext.currentUser.userUUID)
            this.appContext.currentUser = this.appContext.allUsersObj[this.appContext.currentUser.userUUID];
        });
    }*/


  showOnGoingMeetingsDialog() {
    /* const dialogConfig = new MatDialogConfig();

      dialogConfig.height = "400px";
      dialogConfig.width = "450px";
      dialogConfig.autoFocus = false;

      let data: any = {};
      data.callback = this.handleDialogClicks.bind(this);

      dialogConfig.data = data; */

    // this.showOnGoingDialogRef = this.dialog.open(ShowongoingDialogComponent, dialogConfig);

    /*this.showOnGoingDialogRef.afterClosed().subscribe((data) => {
    });

    this.showOnGoingDialogRef.afterOpened().subscribe(() => {

    });*/
  }

  updateMeetingsList() {
    this.api.meetingCheck(this.otum).subscribe((data: any) => {
      this.appContext.recentMeetings = data['allMeetings'] || []
      this.appContext.hostedMeetings = this.appContext.recentMeetings.filter(obj => obj.createdby == data['user']['userUUID']);
      this.appContext.ongoingMeetings = this.appContext.recentMeetings.filter(obj => obj.meetingEnded != 'true');
      this.appContext.scheduledMeetingsList = (data['allMeetings'] || []).filter(obj => obj.type == 'scheduled');
    });
  }

}
