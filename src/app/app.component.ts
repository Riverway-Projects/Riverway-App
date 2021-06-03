import { Component, Injector, OnInit, TemplateRef, ViewChild, ViewContainerRef } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Event, Router, RoutesRecognized } from '@angular/router';

import { filter } from 'rxjs/operators';

import { Platform } from '@ionic/angular';
import { SplashScreen } from '@ionic-native/splash-screen/ngx';
import { StatusBar } from '@ionic-native/status-bar/ngx';

import { Meeting } from './controller/meeting';
// import { ShowongoingDialogComponent } from './showongoing-dialog/showongoing-dialog.component';

import * as moment from 'moment';
// import * as DetectWebRTC from 'detectrtc';

import { NzNotificationService } from 'ng-zorro-antd/notification';
// import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';

import { ApiService } from './service/api.service';
import { RtcService } from './service/rtc.service';
import { LoggerService } from './service/logger/logger.service';
import { ContextService } from './service/context.service';
import { EventService } from './service/event.service';
import { environment } from 'src/environments/environment';
import 'node_modules/pinch-zoom-element/dist/pinch-zoom-min';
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
  checkDataAvailable: Boolean = false;

  constructor(
    private platform: Platform,
    private splashScreen: SplashScreen,
    private statusBar: StatusBar,
    public appContext: ContextService,

    private api: ApiService,
    private event: EventService,
    private logger: LoggerService,
    private rtc: RtcService,

    // private dialog: MatDialog,
    private notification: NzNotificationService,
    // private showOnGoingDialogRef?: MatDialogRef<ShowongoingDialogComponent>,

    private injector: Injector,
    private router: Router,
    private route: ActivatedRoute
  ) {
    // this.meetingf = new Meeting(injector);
    this.appContext.sidebarActive = false;
    this.initializeApp();
  }

  initializeApp() {
    this.platform.ready().then(() => {
      this.statusBar.styleDefault();
      this.splashScreen.hide();
    });
  }

  ngOnInit() {
    this.router.events.subscribe((event: Event) => {
      if (!!event && event instanceof RoutesRecognized) {
        const params = event.state.root.firstChild.queryParams;
        console.log("Inside routes recognized ... ", params);
        let otum = params.otum;

        this.api.meetingCheck(otum).subscribe((data: any) => {
          console.log("meetingcheck ...", data);
          this.appContext.meetingCheckData = data;

          if (data.status != 'success') {
            this.appContext.showSnackBar("error", "Invalid Conference Code", 2000);
            this.router.navigate([""]);
          }
          /*if (!data['user']['userUUID']) {
            if (params.otum) {
              console.log("Navigating to create ...with params otum", otum);
              // this.router.navigate([""]);
              //  this.router.navigate(["joinconference"], { queryParams: { otum: otum } });
              // this case moved to root component ... design issue .. to be corrected.
            } else {
              // this.router.navigate([""]);
            }
          }*/
          if (data['user']['userUUID']) {
            console.log("use exist case..");
            this.appContext.recentMeetings = data['usermeetings'];
            delete data['user'].state; // Temporarily removing state key because value is ==> "[object Object]"   but expected ==> { micActive: true, videoActive:false } from response     
            this.appContext.currentUser = data['user'];

            if (!data['user'].hasOwnProperty('translate')) {
              this.appContext.currentUser['translate'] = false;
            } else {
              this.appContext.currentUser['translate'] = (data['user']['translate'] === 'true');
            }
            if (!data['user'].hasOwnProperty('translateLanguage')) {
              this.appContext.currentUser['translateLanguage'] = "en";
            }
            if (!data['user'].hasOwnProperty('autoPopup')) {
              this.appContext.currentUser['autoPopup'] = false;
            } else {
              this.appContext.currentUser['autoPopup'] = (data['user']['autoPopup'] === 'true');
            }
            if (!data['user'].hasOwnProperty('autoPopupDelay')) {
              this.appContext.currentUser['autoPopupDelay'] = "5";
            }

            if (data['usrToken'])
              this.appContext.userToken = data['usrToken'];
            else
              this.appContext.userToken = data['meetingToken']; // temporary.. should be fixed.

            this.rtc.init(this.appContext.userToken);

            this.appContext.meetingCheckData = data;
            this.rtc.waitUntilConnected().subscribe((data) => {
              console.log("connect to rtc ..existing user")
              this.checkDataAvailable = true;
            })
            if (environment.environment == 'production' || environment.environment == 'testing')
              this.logger.loggerinit(data['usrToken'], data);
          } else {
            this.checkDataAvailable = true;
          }
        });
      }
    });

  }


  windowEvents() {
    this.appContext.isOnline = navigator.onLine;

    window.addEventListener('online', (event) => {
      this.appContext.isOnline = true;
      this.appContext.showSnackBar("success", "You are back online", 2000);

      if (this.appContext.currentUser) {
        if (this.appContext['currentMeeting']) {
          this.logger.info("UI", `The network connection got back for user=>${this.appContext.currentUser.userName} who was in meeting=>${this.appContext['currentMeeting']['meetingName']}`,
            { currentUser: this.appContext.currentUser, meetingData: this.appContext['currentMeeting'], eventData: { eventName: 'online' } },
            this.appContext['currentMeeting']['meetingUUID']);
        } else {
          this.logger.info("UI", `The network connection got back for user=>${this.appContext.currentUser.userName}`,
            { currentUser: this.appContext.currentUser, eventData: { eventName: 'online' } });
        }
      }
    });

    window.addEventListener('offline', (event) => {
      this.appContext.isOnline = false;
      this.appContext.showSnackBar("error", "You are offline", 2000);

      if (this.appContext.currentUser) {
        if (this.appContext['currentMeeting']) {
          this.logger.info("UI", `The network connection has been lost for user=>${this.appContext.currentUser.userName} who was in meeting=>${this.appContext['currentMeeting']['meetingName']}`,
            { currentUser: this.appContext.currentUser, meetingData: this.appContext['currentMeeting'], eventData: { eventName: 'offline' } },
            this.appContext['currentMeeting']['meetingUUID']);
        } else {
          this.logger.info("UI", `The network connection has been lost for user=>${this.appContext.currentUser.userName}`,
            { currentUser: this.appContext.currentUser, eventData: { eventName: 'offline' } });
        }
      }
    });

    setTimeout(() => { }, 1000);

    document.addEventListener("visibilitychange", (event) => {
      if (this.appContext.currentUser) {
        if (this.appContext['currentMeeting']) {
          if (document.visibilityState === 'visible') {
            this.logger.info("UI", `User=>${this.appContext.currentUser.userName} switched back this site who was in meeting=>${this.appContext['currentMeeting']['meetingName']}.`,
              { 'currentUser': this.appContext.currentUser, meetingData: this.appContext['currentMeeting'], eventData: { eventName: 'visibilitychange', eventState: document.visibilityState } },
              this.appContext['currentMeeting']['meetingUUID']);
          } else {
            this.logger.info("UI", `User=>${this.appContext.currentUser.userName} switched away from this site who was in meeting=>${this.appContext['currentMeeting']['meetingName']}.`,
              { 'currentUser': this.appContext.currentUser, meetingData: this.appContext['currentMeeting'], eventData: { eventName: 'visibilitychange', eventState: document.visibilityState } },
              this.appContext['currentMeeting']['meetingUUID']);
            // 'User navigated to a new page, switched to other tab, closed the tab, minimized or closed the browser, OR, on mobile, switched from the browser to a different app.'
          }
        } else {
          // User not in meeting
          if (document.visibilityState === 'visible') {
            this.logger.info("UI", `User=>${this.appContext.currentUser.userName} switched back this site.`,
              { 'currentUser': this.appContext.currentUser, eventData: { eventName: 'visibilitychange', eventState: document.visibilityState } });
          } else {
            this.logger.info("UI", `User=>${this.appContext.currentUser.userName} switched away from this site.`,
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
            this.logger.info("UI", `User=>${this.appContext.currentUser.userName} who was in meeting=>${this.appContext['currentMeeting']['meetingName']} Reloaded the browser`,
              { 'currentUser': this.appContext.currentUser, meetingData: this.appContext['currentMeeting'], eventData: { eventName: 'keydown', eventDetails: event } });
          }
        } else {
          if ((event.metaKey && (event.key == 'r' || event.key == 'R')) || (event.ctrlKey && (event.key == 'r' || event.key == 'R'))) {
            this.logger.info("UI", `User=>${this.appContext.currentUser.userName} Reloaded the browser`,
              { 'currentUser': this.appContext.currentUser, eventData: { eventName: 'keydown', eventDetails: event } });
          }
        }
      }
      // window.location.reload();
    });

    window.addEventListener('beforeunload', (event) => {
      if (this.appContext.currentUser) {
        if (this.appContext['currentMeeting']) {
          this.appContext.meetingDialogsArray.filter(meeting => {
            if (meeting.instance.meetingDetails.meetingUUID == this.appContext['currentMeeting']['meetingUUID']) {
              this.appContext['closedBrowserTabManualy'] = true;

              this.logger.info("UI", `User=>${this.appContext.currentUser.userName} closed the browser tab/window manually who was in meeting=>${this.appContext['currentMeeting']['meetingName']}.`,
                { 'currentUser': this.appContext.currentUser, meetingData: this.appContext['currentMeeting'], eventData: { eventName: 'beforeunload', eventState: '' } },
                this.appContext['currentMeeting']['meetingUUID']);

              meeting.instance.closeDialog('leaveMeeting');
            }
          });
        } else {
          this.logger.info("UI", `User=>${this.appContext.currentUser.userName} closed the browser tab/window manually.`, { 'currentUser': this.appContext.currentUser });
        }
      }
    });

    window.addEventListener('unload', (event) => {
      this.logger.info("UI", `User=>${this.appContext.currentUser.userName} Unloaded the browser.`,
        { 'currentUser': this.appContext.currentUser, eventData: { eventName: 'unload', eventDetails: event } });
    })

    window.addEventListener('resize', (event) => {
      if (window.innerWidth < 800) {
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
    if (window.innerWidth < 800) {
      this.appContext.isMobile = true;
      this.appContext.sidebarActive = false;
    }
    this.windowEvents();

    if (!sessionStorage.getItem('refresh')) {
      location.reload(true);
      sessionStorage.setItem('refresh', 'true')
    }
  }


  showGlobalNotification(data): void {
    let dataObj = JSON.parse(data);
    this.notification.template(this.template, { nzKey: dataObj.key, nzData: dataObj })
  }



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
  }



  globalTriggers() {
    this.appContext.joinEventTrigger.subscribe((data) => {
      if (data == "") return;
      //      this.check(null, {});
    });

    this.appContext.checkTrigger.subscribe((data) => {
      if (data == '') return;

      if (data.trim() == 'check') {
        //    this.check(null, null)
      }
    })

    this.appContext.getUsersTrigger.subscribe(data => {
      if (data == '')
        return

      if (data != '') {
        this.getUsersTrigger(data);
      }
    })

    this.appContext.getMeetingsTrigger.subscribe(data => {
      if (data == '')
        return

      if (data != '') {
        this.getMeetings(data);
      }
    })

    this.appContext.showNotification.subscribe(data => {
      if (data == '')
        return

      if (data != '') {
        this.showGlobalNotification(data);
      }
    })
  }


  getMeetings(type) {
    this.api.getAllMeetings().subscribe((meetings: any) => {
      let currentUserUUID = this.appContext.currentUser.userUUID;

      let meetingsObj = {};

      meetings.data.filter(meeting => !!meeting.meetingUUID).map(meeting => {
        meetingsObj[meeting.meetingUUID] = meeting;
      });

      this.appContext.meetingsArray = meetings.data.sort(function (a, b) { return b.timestamp - a.timestamp });
      this.appContext.recentMeetings = this.appContext.meetingsArray
        .filter(meeting => meeting.createdby === currentUserUUID && meeting.restart === 'true')
        .slice(0, 1)
        .map(m => {
          return { ...m, meetingCreatedTS: moment(parseInt(m.meetingCreatedTS)).format('MMM DD YYYY, h:mm A') }
        });

      this.appContext.ongoingMeetings = this.appContext.meetingsArray
        .filter(meeting => meeting.initiated === 'true')
        .slice(0, this.appContext.recentMeetings.length === 0 ? 2 : 1)
        .map(m => {
          let attendedMeetings = this.appContext.currentUser.attendedMeetings ? JSON.parse(this.appContext.currentUser.attendedMeetings) : [];
          return { ...m, meetingCreatedTS: moment(parseInt(m.meetingCreatedTS)).format('MMM DD YYYY, h:mm A'), rejoin: attendedMeetings.indexOf(m.meetingUUID) > -1 }
        });

      this.appContext.scheduledMeetingsArray = this.appContext.meetingsArray
        .filter(meeting => meeting.initiated === 'false' && meeting.type == "scheduled")
        .map(m => {
          return { ...m, meetingCreatedTS: moment(parseInt(m.meetingCreatedTS)).format('MMM DD YYYY, h:mm A') }
        });

      Object.keys(meetingsObj).map(meetingUUID => {
        this.appContext.getUsersTrigger.next(meetingUUID);
        let newObj = { ...meetingsObj[meetingUUID], meetingTopic: meetingsObj[meetingUUID].meetingName, meetingCreatedTS: moment(parseInt(meetingsObj[meetingUUID].meetingCreatedTS)).format('MMM DD YYYY, h:mm A') };

        this.appContext.meetingsList[meetingUUID] = newObj;
        this.appContext.meetingsList

        if (meetingsObj[meetingUUID].createdby === currentUserUUID) {
          this.appContext.hostedMeetingsList[meetingUUID] = newObj;
        }

        if (meetingsObj[meetingUUID].createdby !== currentUserUUID) {
          this.appContext.joinedMeetingsList[meetingUUID] = newObj;
        }

        if (meetingsObj[meetingUUID].type === 'scheduled') {
          this.appContext.scheduledMeetingsList[meetingUUID] = newObj;
        }

        if (meetingsObj[meetingUUID].initiated === 'true') {
          this.appContext.ongoingMeetingsList[meetingUUID] = newObj;
        } else {
          if (this.appContext.ongoingMeetingsList[meetingUUID]) {
            delete this.appContext.ongoingMeetingsList[meetingUUID];
          }
        }

        this.appContext.isMeetingsAvail = true;
      })

      if (type !== 'dont-open-dialog' && this.appContext.ongoingMeetings.length > 0) {
        this.appContext.ongoingMeetings[0].joinAnimation = true;
        this.handleDialogClicks('join-meeting', this.appContext.ongoingMeetings[0].meetingUUID);
      }
    })
  }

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

  handleDialogClicks(type, arg1) {
    switch (type) {
      case 'join-meeting':
        this.appContext.createJoinMeetingDialog.next({ meetingUUID: arg1, kind: 'refresh' });
        this.appContext.sidebarActive = false;
        break;
      case 'join-meeting-notification':
        this.appContext.createJoinMeetingDialog.next({ meetingUUID: arg1, kind: 'notification-join' });
        this.appContext.sidebarActive = false;
        break;
    }
  }
}
