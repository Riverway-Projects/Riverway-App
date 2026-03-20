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
import { LocationEventService } from './service/tracker-location.service';
import { CommonService } from './service/common.service';
import { SubscriptionService } from './service/subscription.service';
import { environment } from 'src/environments/environment';
import { ToastrService } from 'ngx-toastr';
import { TrackerApiService } from './service/tracker-api.service';
import { MatDialog } from '@angular/material/dialog';
import { ContentPopupComponent } from './content-popup/content-popup.component';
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
  loading: boolean;

  constructor(
    private platform: Platform,
    // private splashScreen: SplashScreen,
    // private statusBar: StatusBar,
    public appContext: ContextService,
    private api: ApiService,
    private event: EventService,
    private trackerEvent: LocationEventService,
    private toaster: ToastrService,
    private logger: LoggerService,
    private rtc: RtcService,
    private common: CommonService,
    private router: Router,
    private trackerApi?: TrackerApiService,
    public dialog?: MatDialog,
    public subscriptionService?: SubscriptionService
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

        // Override event and user token from query params
        const { o, et, ut } = params;
        if (o == 'true') {
          localStorage.setItem("trackereventtoken", et);
          localStorage.setItem("trackertoken", ut);
          this.router.navigate([""]);
          location.reload();
          return;
        }

        if (params.otu) {
          let otumSp = otum.split(":")[1];
          console.log(otumSp, "params.otu")
          this.loading = true;
          this.api.bootstrap(otumSp).subscribe((response: any) => {
            this.loading = false;
            console.log(response, "respons")
            if (response['data']['eventData']) {
              this.appContext.eventData = response['data']['eventData'];
              console.log(this.appContext.eventData, "this.appContext.eventData checking")
            }

            if (response["statusCode"] == 2000) { // when there's no event present, so create one

            } else if (response["statusCode"] == 2001) { // when there's event present, get event details and navigate to main page

            } else if (response["statusCode"] == 2002) { // join after opening sharable link case.
              // this.router.navigate(['/meeting']);
              this.checkDataAvailable = true;
              setTimeout(() => {
                $("#track-btn").click();
              }, 500)
              // this.router.navigate([""]);
            } else if (response["statusCode"] == 202) { // already joined and opens join link or refreshes page


            } else if (response["statusCode"] == 201) {  // already created event but logout, show list of event or create

            }

            if (response['data']['userData']) {
              this.appContext.currentUser = response['data']['userData'];
              this.appContext.userToken = response['data']['userData']['token'];
              // this.api.getEvent().subscribe((data: any) => {
              //   this.appContext.eventData = data['data']['eventData'];
              //   this.appContext.eventToken = data['data']['token'];
              //   // this.trackerEvent.listeners(this.appContext.eventToken);
              //   // this.event.init(this.appContext.userToken);

              //   // this.router.navigate([""]);
              // });
              this.initializeData(response['data']['userData']);


            } else {
              this.loading = false;
              // setTimeout(() => {
              //   $("#track-btn").click();
              // }, 500)
              // this.router.navigate([""]);
            }
            this.router.navigate(['tracker']);

            this.api.getSubscription().subscribe((data: any) => {
              this.subscriptionService.subscription = data?.data?.subscription;
              this.subscriptionService.entitlement = data?.data?.entitlement;
              console.log(this.subscriptionService.subscription, "subscription data in app component")
            });

          }, err => {
            this.loading = false;
            if (err?.error == undefined) {
              this.toaster.error("some server issue please wait some time");
            }
            console.log(err?.error, "error checking in app")
            console.log(err?.error?.message, "eror check")
            if (err?.error?.message) {
              this.toaster.error(err?.error?.message);
            }

            if (err?.error?.statusCode == 401) {
              localStorage.clear();
              this.router.navigate([""]);
            }

            // this.loading = false;
            if (err?.error?.message == "Invalid request.") {
              localStorage.clear();
              this.router.navigate([""]);
            }
          }
          );
        } else {
          if (params?.ots || params?.taskId) {
            this.checkDataAvailable = true;
          }
          else {
            this.loading = true;
            this.api.bootstrap(otum).subscribe((data: any) => {
              this.loading = false;
              console.log("bootstrap ...", data);
              this.appContext.meetingCheckData = data;

              if (data.status != 'success') {
                this.toaster.error(data?.message)
                localStorage.clear();
                this.appContext.showSnackBar("error", "Invalid event Code", 2000);
                this.router.navigate([""]);
              }
              // if(data?.statusCode == 401){
              //   this.toaster.error(data?.message)
              // }
              if (data?.data?.userData?.userUUID) { // user exist case..

                // this.api.getEvent().subscribe((data: any) => {
                //   this.appContext.eventData = data['data']['eventData'];
                //   this.appContext.eventToken = data['data']['token']
                //   this.trackerEvent.listeners(this.appContext.eventToken);
                // });

                // this.appContext.recentMeetings = data['allMeetings'];
                // this.appContext.hostedMeetings = this.appContext.recentMeetings.filter(obj => obj.createdby == data['user']['userUUID']);
                // this.appContext.ongoingMeetings = this.appContext.recentMeetings.filter(obj => obj.meetingEnded != 'true');

                delete data?.data['userData'].state; // Temporarily removing state key because value is ==> "[object Object]"   but expected ==> { micActive: true, videoActive:false } from response     
                this.appContext.currentUser = data?.data['userData'];

                // if (data['usrToken'])
                //   this.appContext.userToken = data['usrToken'];
                // else
                //   this.appContext.userToken = data['meetingToken']; // temporary.. should be fixed.

                this.initializeData(data?.data['userData']);
                // setTimeout(()=>{
                const currentRoute = this.router.url;   // "/subscription"
                const lastPart = currentRoute.split('/').pop();
                console.log(lastPart, "currentUrl")
                if (lastPart === 'tracker') {
                  const ent = this.appContext?.currentUser?.entitlements;
                  const email = this.appContext?.currentUser?.email;

                  if (
                    ent?.planName === 'explore' &&
                    (
                      ent?.accessState === 'expired' || ent?.accessState === 'grace' ||
                      ent?.isGracePeriod === true
                    )
                  ) {

                    let dialogRef = this.dialog.open(ContentPopupComponent, {
                      data: this.appContext?.currentUser,
                      disableClose: true,
                      backdropClass: 'custom-dialog-backdrop',
                      panelClass: 'content-popup'
                    });

                    dialogRef.afterClosed().subscribe((result: any) => {
                      // your logic here
                    });
                  }
                  // if(this.appContext?.currentUser?.entitlements?.accessState == "expired" && this.appContext?.currentUser?.entitlements?.planName == 'explore' && this.appContext?.currentUser?.email == undefined){
                  //   // setTimeout(()=>{

                  //   // this.trackerApi.triggerVerifyEmail('show');
                  //   let dialogRef = this.dialog.open(ContentPopupComponent,
                  //     {
                  //       data: this.appContext?.currentUser,

                  //       //  panelClass: 'mapUnmapPopup'
                  //     });
                  //     dialogRef.afterClosed().subscribe((result:any) => {
                  //     //   if(result == 'login'){
                  //     //     this.trackerApi.triggerVerifyEmail('');
                  //     //   }
                  //     //   if(result == 'register'){
                  //     //     this.trackerApi.triggerVerifyEmail('show');
                  //     //   }


                  //     })
                  //   // },10000)
                  // }
                  // if(this.appContext?.currentUser?.entitlements?.isGracePeriod == true && this.appContext?.currentUser?.entitlements?.planName == 'explore' &&  this.appContext?.currentUser?.email == undefined){

                  //   let dialogRef = this.dialog.open(ContentPopupComponent,
                  //     {
                  //       data: this.appContext?.currentUser,
                  //       backdropClass: 'custom-dialog-backdrop', // Optional: style backdrop

                  //       panelClass: 'customer-settings-popup', 
                  //       //  panelClass: 'mapUnmapPopup'
                  //     });
                  //     dialogRef.afterClosed().subscribe((result:any) => {

                  //     })
                  // }
                  // if(this.appContext?.currentUser?.entitlements?.accessState == "expired" && this.appContext?.currentUser?.entitlements?.planName == 'explore' && this.appContext?.currentUser?.email){

                  //   let dialogRef = this.dialog.open(ContentPopupComponent,
                  //     {
                  //       data: this.appContext?.currentUser,
                  //       backdropClass: 'custom-dialog-backdrop', // Optional: style backdrop

                  //       panelClass: 'customer-settings-popup', 
                  //       //  panelClass: 'mapUnmapPopup'
                  //     });
                  //     dialogRef.afterClosed().subscribe((result:any) => {

                  //     })
                  // }

                }

                // },1000)

              } else {
                this.checkDataAvailable = true;
              }

              this.api.getSubscription().subscribe((data: any) => {
                this.subscriptionService.subscription = data?.data?.subscription;
                this.subscriptionService.entitlement = data?.data?.entitlement;
                console.log(this.subscriptionService.subscription, "subscription data in app component")
              });
            }, err => {
              this.loading = false;
              if (err?.error == undefined) {
                this.toaster.error("some server issue please wait some time");
              }
              console.log(err?.error, "error checking in app")
              console.log(err?.error?.message, "eror check")
              if (err?.error?.message) {
                this.toaster.error(err?.error?.message);
              }

              if (err?.error?.statusCode == 401) {
                localStorage.clear();
                this.router.navigate([""]);
              }

              // this.loading = false;
              if (err?.error?.message == "Invalid request.") {
                localStorage.clear();
                this.router.navigate([""]);
              }
            }
            );
          }

        }
      }
    });

    // this.common.setupPrereq.subscribe(data => {
    //   // alert("getEvent")
    //   this.api.getEvent().subscribe((eventData: any) => {
    //     this.appContext.eventData = eventData['data']['eventData'];
    //     this.appContext.eventToken = eventData['data']['token'] 
    //     this.appContext.currentUser = eventData['data']['userData'];
    //     this.appContext.userToken = eventData['data']['userData']['token'];
    //   });
    // })

    // this.appContext.getMeetingsTrigger.subscribe(e => {
    //   this.updateMeetingsList();
    // })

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

    // this.rtc.init(this.appContext.userToken);
    console.log(this.appContext, "listeners app component")
    // this.event.init(this.appContext.userToken);

    //udhay sir said remove it no need rtc socket in tracker
    // this.rtc.waitUntilConnected().subscribe((data) => {
    console.log("connect to rtc ..existing user")
    this.checkDataAvailable = true;
    // })
    // if (environment.environment != 'local'){
    this.logger.loggerinit(localStorage.getItem("trackertoken"), { user: data, eventData: this.appContext.eventData });
    setTimeout(() => {
      this.logger.info("UI", "bootstrap api response", data);
    }, 2000)
    // }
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

  updateMeetingsList() {
    this.api.meetingCheck(this.otum).subscribe((data: any) => {
      this.appContext.recentMeetings = data['allMeetings'] || []
      this.appContext.hostedMeetings = this.appContext.recentMeetings.filter(obj => obj.createdby == data['user']['userUUID']);
      this.appContext.ongoingMeetings = this.appContext.recentMeetings.filter(obj => obj.meetingEnded != 'true');
      this.appContext.scheduledMeetingsList = (data['allMeetings'] || []).filter(obj => obj.type == 'scheduled');
    })
  }

}
