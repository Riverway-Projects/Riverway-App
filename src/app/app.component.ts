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
            // show error..
            return;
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
            this.appContext.currentUser = data['user'];

            if (data['usrToken'])
              this.appContext.userToken = data['usrToken'];
            else
              this.appContext.userToken = data['meetingToken']; // temporary.. should be fixed.

            this.rtc.init(this.appContext.userToken);
            this.logger.loggerinit(this.appContext.userToken, {});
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

    this.appContext.isOnline = navigator.onLine;

    if (!this.appContext.isOnline) {
      this.appContext.showSnackBar("error", "You are offline", 2000)
    }

    window.addEventListener('online', () => {
      this.appContext.isOnline = true;
      this.appContext.showSnackBar("success", "You are back online", 2000)
    });

    window.addEventListener('offline', () => {
      this.appContext.isOnline = false;
      this.appContext.showSnackBar("error", "You are offline", 2000)
    });

    // this.initSocketConnections();
  }


  ngAfterViewInit() {

    this.appContext.meetingDialogsContainer = this.meetingDialogsContainer;
    this.appContext.screenShareContainer = this.screenShareContainer;
    if (window.innerWidth < 800) {
      this.appContext.isMobile = true;
      this.appContext.sidebarActive = false;
    }
    window.addEventListener('resize', (event) => {
      if (window.innerWidth < 800) {
        this.appContext.isMobile = true;
        this.appContext.sidebarActive = false;
      } else {
        this.appContext.isMobile = false;
      }
    })
    if (!sessionStorage.getItem('refresh')) {
      location.reload(true);
      sessionStorage.setItem('refresh', 'true')
    }
  }


  showGlobalNotification(data): void {
    let dataObj = JSON.parse(data);
    this.notification.template(this.template, { nzKey: dataObj.key, nzData: dataObj })
  }


  // check(otu?, params?) {
  //   this.appContext.showLoader = true;
  //   this.api.check(otu).subscribe((data: any) => {
  //     // 2000 when there's no event present, so create one
  //     if (
  //       data["status"] == 2000 &&
  //       this.appContext.eventCreatorDetail !== null
  //     ) {
  //       this.appContext.showLoader = false;
  //       this.router.navigate(["/create"], { queryParams: { email: params ? params.email : undefined } });
  //       return;
  //     }

  //     // when there's event present, get event details and navigate to main page
  //     if (data["status"] == 2001) {
  //       this.api.getEvent().subscribe(data => {
  //         if (data['status'] === 200 && data["data"]["eventData"] && data["data"]["userData"]) {
  //           this.appContext.showLoader = false;
  //           this.appContext.eventData = data["data"]["eventData"];
  //           this.appContext.currentUser = data["data"]["userData"];
  //           this.appContext.allUsersObj[this.appContext.currentUser.userUUID] = data["data"]["userData"];
  //           this.appContext.socketToken = data["data"]["token"];
  //           this.initSocketConnections();
  //           this.getMeetings('');
  //           // this.groupchat.getGroupChatHistory();
  //           if (this.router.url !== '/')
  //             this.router.navigate(["/"]);

  //           this.appContext.sendLogs('info', 1000, 'getEvent', { component: 'app-component', method: 'getEvent', data: data });
  //         } else {
  //           alert("Internal Error Happened.\n\nTry refreshing again. If the problem persists again, please contact our helpdesk at support.riverway.in");
  //           // <a href='mailTo:support.riverway.in'>support.riverway.in</a>
  //           this.appContext.sendLogs('info', 1000, 'Failed to event-data & user-data from getEvent', { component: 'app-component', method: 'getEvent', data: data });
  //         }
  //       },
  //         error => {
  //           alert("Internal Error Happened.\n\nTry refreshing again. If the problem persists again, please contact our helpdesk at support.riverway.in");
  //           this.appContext.sendLogs('info', 1000, 'Failed to event-data & user-data from getEvent', { component: 'app-component', method: 'getEvent', data: error });
  //         });
  //       return;
  //     }

  //     // join after opening sharable link case.
  //     if (data["status"] == 2002) {
  //       this.appContext.showLoader = false;
  //       this.appContext.eventCreatorDetail = data["otuOwn"];
  //       this.appContext.eventData = data["data"]["eventData"];

  //       // show join page
  //       this.router.navigate([`/join`], { queryParams: { otu } });
  //       return;
  //     }

  //     // already joined and opens join link or refreshes page
  //     if (data["status"] == 202) {
  //       this.appContext.showLoader = false;
  //       this.appContext.eventCreatorDetail = data["otuOwn"];
  //       this.appContext.eventData = data["data"]["eventData"];
  //       this.appContext.currentUser = data["data"]["userData"];
  //       this.appContext.allUsersObj[this.appContext.currentUser.userUUID] = data["data"]["userData"];

  //       this.getMeetings('');
  //       if (data['data']['userData']['userUUID'] == data['otuOwn']['userUUID']) {
  //         this.initSocketConnections();
  //         // this.groupchat.getGroupChatHistory();
  //         // if (this.router.url !== '/')
  //         //   this.router.navigate([`/`]);
  //       } else {
  //         // show join page
  //         this.api.joinEvent(data['data']['eventData']['eventUUID']).subscribe(data => {
  //           this.api.getEvent().subscribe(data => {
  //             this.appContext.showLoader = false;
  //             this.appContext.eventData = data["data"]["eventData"];
  //             this.appContext.currentUser = data["data"]["userData"];
  //             this.appContext.allUsersObj[this.appContext.currentUser.userUUID] = data["data"]["userData"];
  //             this.appContext.socketToken = data["data"]["token"];
  //             this.initSocketConnections();
  //             // this.groupchat.getGroupChatHistory();
  //             this.appContext.showSnackBar('success', `Joined ${data['data']['eventData']['eventName']} as ${data['data']['userData']['userName']}`, 2000);
  //             // if (this.router.url !== '/')
  //             //   this.router.navigate(["/"]);
  //             this.appContext.sendLogs('info', 1000, 'getEvent', { component: 'app-component', method: 'getEvent', data: data });
  //           });
  //         })
  //       }
  //       return;
  //     }

  //     // already created event but logout, show list of event or create
  //     if (data["status"] == 201) {
  //       this.appContext.showLoader = false;
  //       this.appContext.eventList = data["eventList"].reverse();

  //       // show join page
  //       this.router.navigate([`/create`], { queryParams: { email: params ? params.email : undefined } });
  //       return;
  //     }

  //   });
  // }


  // checkMeeting(otum?) {
  //   this.appContext.showLoader = true;
  //   this.api.check().subscribe((data: any) => {
  //     // new user
  //     if (data.status == 2000) {
  //       this.api.getMeetingUUIDByOTMU(otum).subscribe((data: any) => {
  //         this.appContext.showLoader = false;
  //         this.appContext.eventData = data["data"]["eventData"];
  //         this.appContext.meetingData = data["data"]["meetingData"];
  //         this.appContext.meetingHost = data["data"]["otuOwn"];
  //         this.router.navigate([`/joinconference`], { queryParams: { otum } });
  //       });
  //     }

  //     // if already session exists.
  //     if (data.status == 2001) {
  //       this.api.getMeetingUUIDByOTMU(otum).subscribe((data: any) => {
  //         this.appContext.eventData = data["data"]["eventData"];
  //         this.appContext.meetingData = data["data"]["meetingData"];
  //         this.appContext.meetingHost = data["data"]["otuOwn"];
  //         this.api.joinMeeting(this.appContext.meetingData.meetingUUID).subscribe(joinedData => {
  //           this.api.getEvent().subscribe(data => {
  //             this.appContext.showLoader = false;
  //             this.appContext.eventData = data["data"]["eventData"];
  //             this.appContext.socketToken = data["data"]["token"];
  //             // this.initSocketConnections();
  //             if (this.router.url !== '/')
  //               this.router.navigate(["/"]);

  //             this.appContext.sendLogs('info', 1000, 'getEvent', { component: 'app-component', method: 'checkMeeting', data: data });
  //           });
  //         })
  //       });
  //     }
  //   })
  // }

  getUsersTrigger(meetingUUID?) {
    this.api[meetingUUID ? 'getAllUsersForMeeting' : 'getAllUsers'](meetingUUID || this.appContext.eventData.eventUUID)
      .subscribe(users => {
        let userList = users[meetingUUID ? "usersdata" : "usersData"];
        let filteredUsersObj = {};

        for (let user in userList) {
          // add any default data
          if (!this.appContext.allUsersObj[userList[user]["userUUID"]]) {/////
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


  initSocketConnections(userID?, meetingID?) {
    if (!this.rtc.connected) {
      //      this.rtc.init(userID, meetingID);
    }
    // if (!this.event.connected)
    //   this.event.init(this.appContext.socketToken);
    // if (!this.logger.connected)
    //   this.logger.loggerinit(this.appContext.token, this.appContext)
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
