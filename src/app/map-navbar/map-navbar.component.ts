import { FormArray, FormBuilder, FormControl, FormGroup, NgForm, Validators } from '@angular/forms';
import { Platform } from '@angular/cdk/platform';
import { Component, ComponentFactoryResolver, EventEmitter, Inject, Injector, Input, NgZone, OnInit, Output, ViewChild, ViewContainerRef } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { RtcService } from '../service/rtc.service';
import { ApiService } from '../service/api.service';
import { ContextService } from '../service/context.service';
import { LoggerService } from '../service/logger/logger.service';
import { EventService } from '../service/event.service';

// import { TrackerEventService } from '../service/tracker-event.service';
import { LocationEventService } from "../service/tracker-location.service";
import { globalNotification } from '../service/globalnotification.service';
// import { createGroupService } from '../service/creategroup.service';

import * as $ from 'jquery';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { environment } from '../../environments/environment';
import { PeertoPeerManager } from '../controller/peertopeermanager';
import { ChatComponent } from '../chat/chat.component';
import { FeatureComingSoonComponent } from '../feature-coming-soon/feature-coming-soon.component';
import { ImageCroppedEvent } from 'ngx-image-cropper';
import { TrackerApiService } from '../service/tracker-api.service';
import { ToastrService } from 'ngx-toastr';
import { Observable } from 'rxjs';
import { GoogleMapsAPIWrapper, MapsAPILoader } from '@agm/core';
import { GooglePlaceDirective } from 'ngx-google-places-autocomplete';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FeedbackModalComponent } from '../feedback-modal/feedback-modal.component';
import { ReportIssueComponent } from '../report-issue/report-issue.component';


export interface JavaScriptInterface {
  statLocationStreaming(token, userid, eventid),
  stopLocationStreaming()
}
declare var android: JavaScriptInterface;
declare var openLinkChrome: any;
declare var openLinkFirefox: any;

@Component({
  selector: 'map-navbar',
  templateUrl: './map-navbar.component.html',
  styleUrls: ['./map-navbar.component.scss', '../map/style-iw.css']
})
export class MapNavbarComponent implements OnInit {
  showInstallButton = true;
  appPromptEvent;
  @Input() userListData;
  @Input() mapnavloc;
 
  @Output() mapNavUserListDropdown = new EventEmitter<any>();
  @Output() showAllMarkersEmit =  new EventEmitter<any>();
  @Output() configaddressclose = new EventEmitter<any>();
  // title = "TTEX";
  logo_url = "https://resource.riverway.in/static/images/ttlogo.png";
  personname;
  values;
  usersList = {};
  EVENTNAME = "";
  MEMBERSCOUNT: string | number = "..";
  SHARE_URL;
  userObj;
  eventObj;
  username = null;
  eventname = null;
  profilePicErr;
  searchText = "";
  _appContext;
  bsModalRef: BsModalRef;
  isDesktop;
  isChecked;
  notificationData: any;
  // scrollMapSideNav:boolean = true;
  scrollMapSideNav;
  @ViewChild("chatContainer", { read: ViewContainerRef }) chatContainer: any;
 
  chatComponentReference: any;
  chatComponentFactory: any;
  currentUser: any = {
    translate: ""
  };
  newMeeting: Boolean;
  userAddedToGroupShow:boolean = false;
  useraddedfitboundshow: boolean = false;
  showCopyConfirm = false;
  navUserListData: any[] = [];
  constructor(private _event: EventService, private _location: LocationEventService, public appContext: ContextService,
    private _logger: LoggerService, private _sanitizer: DomSanitizer, public platform: Platform, private _api: ApiService,
    // private createGroupService: createGroupService, 
    private globalNotification: globalNotification, private rtcService: RtcService,
    public resolver: ComponentFactoryResolver,private inject: Injector,
    private logger: LoggerService,public dialog: MatDialog,public _TrackerService: TrackerApiService) {

    this.notificationData = { caller: null, type: null, callType: null };
    this.userObj = appContext.currentUser;
    this.eventObj = appContext.eventData;
    this._appContext = appContext;
    this.isDesktop = !this.platform.ANDROID && !this.platform.IOS ? true : false;

    if (this.eventObj?.eventName) {
      this.EVENTNAME = this.eventObj['eventName'].toUpperCase();
    }
    this._logger.info("UI", 'Inside Map Navbar Component constructor', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });

    appContext.eventName.subscribe((event) => {
      setTimeout(() => {
        if (event['eventName']) {
          console.log("Event Name update Nav bar socket", event);
          this.EVENTNAME = event['eventName'].toUpperCase();
          this._logger.info("UI", 'Event Name Update Received', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
        }
      }, 10);
    });
    // this._trackerUsers.userAddedOn().subscribe((res:any) =>{
    //   console.log(res,"user reciving new");
    //   this._appContext.userDict[res['userUUID']] = res;
    //   let userObj = res;
    //   let userUUID = userObj['userUUID'];
    //   this.usersList[userUUID] = userObj;
    //   this.usersList[userUUID].uniqName = userObj.userUUID.split('User:')[1];
    //   this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);
    //   this._logger.info("UI", 'User Added Received', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
    //   // this.userAddedAudio();
    //  })
    // this._event.userAddedtoGroupFromSocket().subscribe((res:any)=>{
    //     let userObj = res;
    //     let userUUID = userObj['userUUID'];
    //     this.usersList[userUUID] = userObj;
    //     this.usersList[userUUID].uniqName = userObj.userUUID?.split('User:')[1];
    //     this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);
    //     this._location.userRoomSubscribe(userUUID).subscribe(this.updateUserLocation.bind(this));
    //     this._logger.info("UI", 'User Added Received', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });

    // })
    // this._location.disconnectSocket().subscribe((res:any)=>{
    //   this._logger.error("UI","location socket disconnected",res)
        
    //         if(res?.reason == "user left"){
    //          delete this.usersList[res?.userUUID];
    //          this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);
    //         }
    // })
    this._event.userDetailsUpdateFromSocket().subscribe((res:any)=>{
        this.userListData[res?.userUUID].userName = res?.userName ? res?.userName:this.userListData[res?.userUUID].userName;
        this.userListData[res?.userUUID].userProfile = res?.userProfile ? res?.userProfile:this.userListData[res?.userUUID].userProfile;
        this.userListData[res?.userUUID].usermobile = res?.usermobile ? res?.usermobile:this.userListData[res?.userUUID].usermobile;
        this.userListData[res?.userUUID].useremail = res?.useremail ? res?.useremail:this.userListData[res?.userUUID].useremail;
      this.userListData[res?.userUUID].uniqName = res?.userUUID?.split('User:')[1];
    })
    this._event.eventDetailsUpdateFromSocket().subscribe((res:any)=>{
      console.log(res,"event details")
        if (res['eventUUID'] == this.eventObj['eventUUID']) {
          this._logger.info("UI", 'Event Update Received', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
          console.log("event Details updated");
          if(res?.eventName){
          this.appContext.eventData['eventName'] = res?.eventName ? res?.eventName:this.appContext.eventData['eventName'];
          this.eventObj['eventName'] = this.appContext.eventData['eventName'];
          this.EVENTNAME = this.appContext.eventData['eventName'].toUpperCase();
          }

        }
    })
    
    // this._event.userRemovedFromSocket().subscribe((res:any)=>{
    //   console.log(res,"res user remove")
    //   let userObj = res['userObject'];
    //     let userUUID = userObj['userUUID'];
    //     this._location.userRoomUnSubscribe(this.usersList[userUUID].userUUID,this.usersList[userUUID].locationHandler);
    //     delete this.usersList[userUUID];
    //     this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);
    //     this._logger.info("UI", 'User Removed Received', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
        
    //   })
    //   this._TrackerService.userControlObs.subscribe(res=>{
    //     if(res === true){
    //       this.useraddedfitboundshow = true;
    //     }else{
    //       this.useraddedfitboundshow = false;
    //     }
    //   })
    // appContext.userListUpdated.subscribe((userList: any) => {
    //   if (userList == "") return;
    //   this._logger.info("UI", 'User List Update Received', { eventObj: this.eventObj, userObj: this.userObj, userList: userList, component: "Navbar" });
    //   this.usersList = {};
    //   for (let user in userList) {
    //     this.usersList[userList[user]['userUUID']] = userList[user];
    //     this.usersList[userList[user]['userUUID']].uniqName = userList[user].userUUID.split('User:')[1];
    //   }
    //   this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);
    // });


    // _event.eventUpdated().subscribe((updatedEventDetails: any) => {
    //   console.log(updatedEventDetails);
    //   if (updatedEventDetails['eventUUID'] == this.eventObj['eventUUID']) {
    //     this._logger.info("UI", 'Event Update Received', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
    //     console.log("event Details updated");
    //     this.eventObj = updatedEventDetails;
    //     this.EVENTNAME = updatedEventDetails['eventName'].toUpperCase();
    //     console.log(updatedEventDetails);
    //   }
    // });

    // _event.userAdded().subscribe((newUser: any) => {
    //   let userObj = newUser['userObject'];
    //   let userUUID = userObj['userUUID'];
    //   this.usersList[userUUID] = userObj;
    //   this.usersList[userUUID].uniqName = userObj.userUUID.split('User:')[1];
    //   this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);
    //   this._logger.info("UI", 'User Added Received', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
    //   this.userAddedAudio();
    // });

    // _event.userRemoved().subscribe((removedUser: any) => {
    //   let userObj = removedUser['userObject'];
    //   let userUUID = userObj['userUUID'];
    //   delete this.usersList[userUUID];
    //   this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);
    //   this._logger.info("UI", 'User Removed Received', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
    //   this.userRemovedAudio();
    // });

    // _event.userDetailUpdated().subscribe((updatedUser: any) => {
    //   console.log("*** update user - front end ***");
    //   console.log(updatedUser);
    //   this.appContext.currentUser = updatedUser;
    //   this.usersList[updatedUser['userUUID']] = updatedUser;
    //   this.usersList[updatedUser['userUUID']].uniqName = updatedUser.userUUID.split('User:')[1];
    //   if (this.userObj['userUUID'] == updatedUser['userUUID']) {
    //     this.userObj = updatedUser;
    //   }
    //   this._logger.info("UI", 'User Details Updated', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
    // });

    this.globalNotification.listenShowNotification.subscribe(data => {
      this.notificationData = data;
      $('.global-notifications-container .global-notifications').addClass('show-notification');
    })

    this.globalNotification.listenHideNotification.subscribe(data => {
      this.notificationData = {};
      $('.global-notifications-container .global-notifications').removeClass('show-notification');
    })

    // this.rtcService.removeUserFromEventListen().subscribe(data => {
    //   this.exitEvent();
    // })

  }

  hideNotification() {
    this.globalNotification.hideNotification();
  }

  acceptCall(type) {
    this.globalNotification.acceptCall({ acceptType: type, notificationData: this.notificationData });
  }

  removeUserFromEvent(userUUID) {
    // this.rtcService.removeUserFromEvent(userUUID);
  }

  installPWA() {
    this.appPromptEvent.prompt();

    // check if user accepted or not.
    this.appPromptEvent.userChoice.then((outcome) => {
      console.log(outcome)
      if (outcome.outcome == "accepted") {
        this.showInstallButton = false;
      }
    });
  }
//customer seetings popup function start
customerSeetingsPopupFun(){
  this.dialog.open(CustomerSettingsPopup,
    {
      width:'600px',
      height:'350px',
      panelClass: 'customer-settings-popup',
    });

}

//customer seetings popup function end
//Company Settings Popup Function Start

companySettingsPopupFun(){
 let dialogRef = this.dialog.open(CompanySettingsPopup,
    {
      width:'600px',
      height:'500px',
      panelClass: 'customer-settings-popup', 
      data: this.mapnavloc
    });
    dialogRef.afterClosed().subscribe((result:any) => {
      if(result?.events == 'submit'){
        // this.configaddressclose.emit();
       
      }
      })

}
//Company Settings Popup Function End
//company config address start
companyaddressPopupFun(){
 let dialogRef =  this.dialog.open(CompanyAddressPopup,
    {
      width:'600px',
      height:'500px',
      panelClass: 'customer-address-popup', 
      data:this.mapnavloc
    });
    dialogRef.afterClosed().subscribe((result:any) => {
      // if(result?.events == 'closeconfigaddr'){
        // this.configaddressclose.emit();
       
      // }
      })
}

//config config address end
  ngOnInit() {
    // console.log(this.userListData,"userlist map-nav")
    // document.addEventListener('visibilitychange', () => {
    //   if (document.hidden) {
    //   } else {
    //     // this.getAllusers();
    //   }
    // });
    // promt user to install app.
    window.addEventListener('beforeinstallprompt', (event: any) => {
      this.appPromptEvent = event;
      this.showInstallButton = true;
    });
    // this._api.getAllUsers().subscribe((users) => {
      // let userList = this.userListData;
      // console.log(this.userListData,"user map-nav")
      // // this._logger.info("UI", "getAllusers api response", { component: "map", userUUID: this._appContext.currentUser['userUUID'],data:users});
      //   // this.usersList = {};
      // for (let user in userList) {
      //   this.usersList[userList[user]['userUUID']] = userList[user];
      //   // this.usersList[userList[user]['userUUID']]['lastLoc'] = JSON.stringify(userList[user]?.lastLocation);
  
      //   this.usersList[userList[user]['userUUID']].uniqName = userList[user].userUUID.split('User:')[1];
      //   this._location.userRoomSubscribe(userList[user].userUUID).subscribe(this.updateUserLocation.bind(this));
      // }
      // this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);
     
    // })
    this._logger.info("UI", 'Narbar Initialize started.', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
    this._TrackerService.headerDialogMin.subscribe(res=>{
      console.log(res,"check dailog res")
      this.scrollMapSideNav = res;
    })
    $(document).ready(function () {
      if ($(".p-dialog-maximized").length) {
        $(".member_log").toggle();
      } else {
        $(".member_log").toggle();
      }
      $("#ckbCheckAll").click(function () {
        $(".checkbox").prop('checked', $(this).prop('checked'));
      });
      $(".buttonClass").on("click", function () {
        var checkedIds = $(".checkbox:checked").map(function () {
          return this.id;
        }).toArray();
        console.log(checkedIds.join(", "));
      });
      $(".member_tx").click(function () {
        $(".member_log").toggleClass("member_bg");
        $(".member_log_info").slideToggle("slow");
      });

      $("#display_members").click(function () {

        $("#showmembers").slideToggle("slow");
        $("#display_members").toggleClass('active');
        $("#get_direction_content").hide("slow");
        $("#get_directions").removeClass("active");
        $('#isShowGeoFenceModalBox').removeClass('show in');
        $("#geofenceiconclick").removeClass('active');
        $("#share_modal_id").removeClass('active');
        $('#share_media_modal').removeClass('show in');
        $('#share_media_modal').css('display', 'none');
        $("#feedback_rating").removeClass("active");
        $("#get_feedback_rating").hide("slow");
        $(".modal.fade.show.in").removeClass('show in');
      });

      $("#get_directions").click(function (event) {
        event.stopPropagation();
        $("#get_directions").toggleClass("active1");
        $("#get_direction_content").slideToggle("slow");
        $(".team_search").hide("slow");
        $("#display_members").removeClass('active');
        $('#isShowGeoFenceModalBox').removeClass('show in');
        $("#geofenceiconclick").removeClass('active');
        $("#share_modal_id").removeClass('active');
        $('#share_media_modal').removeClass('show in');
        $('#share_media_modal').css('display', 'none');
        $("#feedback_rating").removeClass("active");
        $("#get_feedback_rating").hide("slow");
        $('#isShowGetDirection').removeClass('show in');
        $('#isShowManageDirection').removeClass('show in');
      });

      $("#feedback_rating").click(function () {
        $("#feedback_rating").toggleClass("active");
        $("#get_feedback_rating").slideToggle("slow");
        $("#get_direction_content").hide("slow");
        $("#get_directions").removeClass("active");
        $(".team_search").hide("slow");
        $("#display_members").removeClass('active');
        $('#isShowGeoFenceModalBox').removeClass('show in');
        $("#geofenceiconclick").removeClass('active');
        $("#share_modal_id").removeClass('active');
        $('#share_media_modal').removeClass('show in');
        $('#share_media_modal').css('display', 'none');
        $('#isFeedbackModal').removeClass('show in');
        $('#isReportIssueModal').removeClass('show in');

      })

      // $("#memCount").click(function(){
      //   $(".team_search").slideToggle("slow");
      //   $("#display_members").toggleClass('active');
      // })

      $("#cancelBtn").click(() => {
        let isActive = $('#display_members').hasClass('active');
        if (isActive) {
          $("#display_members").toggleClass("active")
        }
        $(".team_search").slideToggle("slow");
      })

      $(".modal_close").click(function () {
        $("#dp_change_modal").css("display", "none");
        $('#share_media_modal').css("display", "none");
        let isActive = $('#share_modal_id').hasClass('active');
        if (isActive) {
          $("#share_modal_id").removeClass('active');
          $('#share_media_modal').removeClass('show in');
        }
      });

      $("#group_rtc").click(function () {
        $("#group_rtc").toggleClass("active");
        $("#mydrop").toggleClass("open");
      })

      $("#get_directions").click(function () {
        $(".get_direction_content").slideToggle("slow");
        // $("#get_directions").toggleClass('active');
      });

      $("#get_directions").click(function () {
        // let isActive = $('#share_modal_id').hasClass('active');
        // if(isActive){
        //   $("#share_modal_id").toggleClass('active');
        //   $('#share_media_modal').css('display', 'none');
        // }

        // if($("#display_members").hasClass('active')){
        //   $("#display_members").toggleClass('active');
        //   $(".team_search").slideToggle();
        // }

        $("#get_directions").toggleClass("active");
        $("#get_direction_content").toggleClass("open");
      });
      // chat box open close
      $(".chatlink").click(function () {
        $("#newchat_box").toggleClass('active');
        $(".team_search").slideToggle("slow");
        $("#display_members").toggleClass('active');
      });
      $("#close_chat").click(function () {
        $("#newchat_box").removeClass('active');
      });
      // chat box open close
      // Audio box open close
      $(".phonelink").click(function () {
        $(".audio-video-call-wrapper").toggleClass('active');
        $(".team_search").slideToggle("slow");
        $("#display_members").toggleClass('active');
      });
      $(".arrow-right-top").click(function () {
        $(".audio-video-call-wrapper").removeClass('active');
      });
      // Audio box open close
      // video box open close
      $(".videolink").click(function () {
        $(".video-call-wrapper").toggleClass('active');
        $(".team_search").slideToggle("slow");
        $("#display_members").toggleClass('active');
      });
      $(".arrow-right-top-video").click(function () {
        $(".video-call-wrapper").removeClass('active');
      });
      // video box open close

      $(".grpaudio").click(function () {
        $(".team_call_list").css("display", "block");
      }.bind(this));

      $(".menu_btn").click(function () {
        $("body").toggleClass("overflow_body");
        $(".menu_holder_ul").toggleClass("show_parent_menu");
        $(".menu_head .menu_holder_ul  ul").toggleClass("show_menu");

        $('.modal.fade').removeClass('show in');
        $('.header_dropdown').removeClass('active');
        $(".team_search").css("display", "none");
        $(".tips_popup").css("display", "none");
        $("#get_direction_content").css("display", "none");
        $("#get_feedback_rating").css("display", "none");
        $("#join_team_modal_join").css("display", "none");



        // if(".show_parent_menu ul.show_menu"){
        //   $(".navclass").css("z-index", "999999");
        // }else{
        //   $(".navclass").css("z-index", "999");
        // }
        if (!$(this).hasClass("active")) {
          setTimeout(() => {
            $(this)
              .find("img")
              .attr("src", "/assets/img/orange_button.png");
            $(this).addClass("active");
          }, 100);
        } else {
          $(this)
            .find("img")
            .attr("src", "/assets/img/menu_icon.png");
          $(this).removeClass("active");
        }
      });


      $(".menu_holder_ul ul").click(e => {
        e.stopPropagation();
      });

      $(".menu_holder_ul").click(e => {
        $(".menu_btn").click();
      });

    }.bind(this));


    // $(window).on('resize', function(){
    //   if(window.innerHeight > window.innerWidth) {
    //     $('html').addClass('landscape_html');
    //     console.log("this is lansacpe");
    //   } else {
    //     console.log("portrate");
    //     $('html').removeClass('landscape_html');
    //   }
    // });
    jQuery(window).bind('orientationchange', function (e) {
      switch (window.orientation) {
        case 0:
          $('.landscape_mode_wrapper').css('display', 'none');
          // The device is in portrait mode now
          break;

        case 180:
          $('.landscape_mode_wrapper').css('display', 'none');
          // The device is in portrait mode now
          break;

        case 90:
          // The device is in landscape now
          $('.landscape_mode_wrapper').css('display', 'block');
          break;

        case -90:
          // The device is in landscape now
          $('.landscape_mode_wrapper').css('display', 'block');
          break;
      }
    });
    // Detech User agent start
    var isMobile = {
      Android: function () {
        return navigator.userAgent.match(/Android/i);
      },
      BlackBerry: function () {
        return navigator.userAgent.match(/BlackBerry/i);
      },
      iOS: function () {
        return navigator.userAgent.match(/iPhone|iPad|iPod/i);
      },
      Opera: function () {
        return navigator.userAgent.match(/Opera Mini/i);
      },
      Windows: function () {
        return navigator.userAgent.match(/IEMobile/i) || navigator.userAgent.match(/WPDesktop/i);
      },
      any: function () {
        return (isMobile.Android() || isMobile.BlackBerry() || isMobile.iOS() || isMobile.Opera() || isMobile.Windows());
      }
    };
    var isChrome = {
      get: function () {
        console.log('navigator', navigator.userAgent, navigator.userAgent.includes('Chrome'));
        return navigator.userAgent.includes('Chrome');
      }
    };

    if (isMobile.iOS()) {
      $('html').addClass("ios-mobile");
    }
    if (isMobile.Android()) {
      $('#companionapp').show();
    } else {
      $('#companionapp').hide();
    }

    if (!isChrome.get()) {
      $('#companionapp').hide();
    }
    // Detech user agent end here
    // this._api.generateOneTimeURL().subscribe((otu) => {
    //   this.SHARE_URL = otu['OneTimeURL'];
    //   console.log(window['urlstring']);
    //   window['urlstring'] = this.SHARE_URL;
    // });
  }
  ngOnChanges() {
    
    this.MEMBERSCOUNT = Object.keys(this.userListData).length;
  }


  //after copy link free trial popup start
onCopyLinkClick() {
  this.copyURL(1);
  this.showTipScreen();
  this.closeModalWithComponent('isCloseSocialShare')
  // this.showCopyConfirm = true;
}
/** Handles modal close/back logic */
onModalCloseOrBack() {
  if (this.showCopyConfirm) {
    // If user is on the secondary view, just go back
    this.showCopyConfirm = false;
  } else {
    // If user is already on the main view, close the modal
    this.closeModalWithComponent('isCloseSocialShare');
  }
}
submitShare() {
  // Your final action on submit
  this.closeModalWithComponent('isCloseSocialShare');
}
cancelCopyConfirm() {
  this.showCopyConfirm = false; // back to normal view
}
  // after copy link free trial popup end
  updateUserLocation(location:any){
    // this.usersList[location.userUUID].lastLoc = location?.lastLoc;
    // this.usersList[location.userUUID].currentTS = location?.currentTS;
    let loc = JSON.parse(location?.lastLoc);
    this.usersList[location.userUUID].lastLocation ??= {}; // initialize if undefined
    Object.assign(this.usersList[location.userUUID].lastLocation, {
      lat: loc?.lat,
      lng: loc?.lng,
      timestamp: location?.locTS,
      utcTS: location?.utcTS
    });
    
 }
  userAddedAudio() {
    // let audio = new Audio();
    // audio.src = "assets/audio/userAdd.ogg";
    // audio.load();
    // audio.play();
  }

  getBackground(image) {
    return this._sanitizer.bypassSecurityTrustUrl(image);
  }

  createGroup() {
    // this.createGroupService.show();
    $(".menu_btn").click();
  }

  userRemovedAudio() {
    let audio = new Audio();
    audio.src = "assets/audio/userRemove.ogg";
    audio.load();
    audio.play();
  }

  panUser(userUUID, event?, openMessage?) {
    event.stopPropagation();
    this._logger.info("UI", 'panUser Function called', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
    if (event && event.target.id == 1) {
      $('.menu_btn').trigger("click");
    }
    else {
      $(".team_search").slideToggle("slow");
      $("#display_members").toggleClass('active');
    }
    this._event.panToUserSubject.next({ userUUID, openMessage });
  }

  showShareModal() {
    let isActive = $('#share_modal_id').hasClass('active');
    if (!isActive) {
      $("#share_modal_id").toggleClass('active');
      $('#share_media_modal').toggleClass('show in');
      $("#get_direction_content").hide("slow");
      $("#get_directions").removeClass("active");
      $('#isShowGeoFenceModalBox').removeClass('show in');
      $("#geofenceiconclick").removeClass('active');
      $(".team_search").hide("slow");
      $("#display_members").removeClass('active');

      this._logger.info("UI", 'Show Share Modal - Sending OTU Request.', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
      if (!this.SHARE_URL) {
        // this._api.generateOneTimeURL().subscribe((otu) => {
          $('.screen_loder_wrapper').css('display', 'none');
          this._logger.info("UI", 'OTU Received.', { eventObj: this.eventObj, userObj: this.userObj, otu: this.appContext.eventData['otuUrl'], component: "Navbar" });
          this.SHARE_URL = window.origin + '/app?' + this.appContext.eventData['otuUrl'].split('?')[1];
          if (this.userObj['userName'] && this.eventObj['eventName']) {
            $('#share_media_modal').css('display', 'block');
          }
          else {
            console.log("No username or event name entered");
          }
        // });
      } else {
        $('#share_media_modal').css('display', 'block');
      }
    }
    else {
      // $("#share_modal_id").toggleClass('active');
      // $('#share_media_modal').css('display', 'none');
    }
  }

  showDpChangeModal() {
    this._logger.info("UI", 'showDpChangeModal called', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
    $("#dp_change_modal").css("display", "block");
  }

  exitEvent() {
    if(this.appContext?.eventData?.eventUUID){
      let ed = {
        eventUUID:this.appContext?.eventData?.eventUUID
      }
      console.log(ed,"ed checking")
      this._TrackerService.exitGroup(ed).subscribe((res:any)=>{
        this._logger.info("UI","exitGroup API response",{ component: "header logout",eventUUID: this.appContext.eventData['eventUUID'],userUUID: this.appContext.currentUser?.userUUID,data:res});
        console.log(res,"exit group response")
        this._event.disconnectSocketfromclient();
        this._location.disconnectSocketfromclient();
        localStorage.clear();
        location.reload();
        
      },err=>{
        this._logger.error("UI","exitGroup API error",{ component: "header",eventUUID: this.appContext.eventData['eventUUID'],userUUID: this.appContext.currentUser['userUUID'],error:err?.error});
      })
    }else{
      localStorage.clear();
      location.reload();
    }
  }

  geofenceModal() {
    let isActive = $('.geo_fence_modal_content').hasClass('active');
    if (!isActive) {
      $(".geo_fence_modal_content").toggleClass('active');
    }
    $("#join_team_modal").css("display", "block");
  }

  disableDrawfence() {
    $("#geofenceicon").css("display", "flex");
    $("#disablegeofenceicon").css("display", "none");

  }

  showTipscreen() {
    this.appContext.tipScreenTrigger.next("show");
    $(".menu_btn").click();
    $(".header_sub").css("pointer-events", "none");
  }

  editEventName(eventName) {
    $(".screen_loder_wrapper").css('display', 'block');
    this._logger.info("UI", 'Event Name Edited', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
    let eventObj = this.appContext.eventData;
    eventObj['eventName'] = eventName;
    console.log('Update event Details');
    let eventdetailsReq = {eventName:eventName}
    this._api.updateEventDetails(eventdetailsReq).subscribe((res:any) => {
      this.appContext.eventData['eventName'] = eventName;
      this.appContext.allEvents = this.appContext.allEvents.map(item => {
        if (item.eventUUID === res?.data?.eventUUID) {
          return {
            ...item,
            eventName: res?.data?.eventName
          };
        }
        return item;
      });
      this._logger.info("UI", 'Event Name Updated Response Received.', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
      $(".screen_loder_wrapper").css('display', 'none');

    });
  }

  shareLinkMedia(media) {
    this._logger.info("UI", 'Sharing Link', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
    var ua = navigator.userAgent.toLowerCase();
    let isActive = $('#share_modal_id').hasClass('active');
    if (media == 'whatsapp') {
      if (isActive) {
        $("#share_modal_id").toggleClass('active');
      }
      this._logger.info("UI", 'Sharing Link Through Whatsapp', { eventObj: this.eventObj, userObj: this.userObj, shareMedium: "whatsapp", component: "Navbar" });
      const message = 
  `You are invited to join *${this.EVENTNAME}* 🎉\n\n`
  + `Tap the link below to join the group:\n`
  + `${this.SHARE_URL}`;
      window.location.href = "whatsapp://send?text=" + encodeURIComponent(message);
     
    }
    else if (media == 'sms') {
      if (isActive) {
        $("#share_modal_id").toggleClass('active');
      }
      this._logger.info("UI", 'Sharing Link Through SMS', { eventObj: this.eventObj, userObj: this.userObj, shareMedium: "sms", component: "Navbar" });
      let url;
      let text = this.EVENTNAME + " - " + "let's stay in sync: " + this.SHARE_URL;
      if (ua.indexOf("iphone") > -1 || ua.indexOf("ipad") > -1)
        url = "sms:;&body=" + encodeURIComponent(text);
      else
        url = "sms:?&body=" + encodeURIComponent(this.EVENTNAME + " - " + "let's stay in sync: " + this.SHARE_URL);
      // $("#share_modal_id").toggleClass('active');
      window.location.href = url;
    }else if(media == 'mail'){
      const subject = `${this.EVENTNAME} - Join the Tracker`;
  const body = `Hi,\n\nPlease join ${this.EVENTNAME} using the link below:\n\n${this.SHARE_URL}\n\nThanks,\nTeam`;

  if (!this.platform.ANDROID && !this.platform.IOS) {
    // Desktop (Gmail web)
    window.open(
      `https://mail.google.com/mail/u/0/?fs=1&tf=cm&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    );
  } else {
    // Mobile (default mail apps)
    window.open(
      `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    );
  }
    }
    $('#share_media_modal').css('display', 'none');
  }


  shareLink(kind: string) {
    try {
      // let meetingLink = document.location.origin + "/joinconference?otum=" + this.otum;
      // let conferenceTopic = _.capitalize(this.meetingName);
      // let shareLinkTemplate = `*${this.appContext.currentUser.userName}* is inviting you to join *${conferenceTopic}*.\n\nJoin through web browser: \n${meetingLink}\n\nJoin through QuickMeet iOS App: \n${meetingLink.replace(/http(s)?/g, "QuickMeet")}\n\nJoin using Conference Code: *${this.otum}*`;

      if (kind == "copy-clipboard" || kind == "iOS") {
        // let $temp = $("<textarea></textarea>");
        // $("body").append($temp);
        // $temp.val(shareLinkTemplate).select();
        // document.execCommand("copy");
        // $temp.remove();

        // this.appContext.showSnackBar('success', `Link Copied To Clipboard`, 2000);
      }
      else if (kind == "whatsapp") {
        const message = 
        `You are invited to join *${this.EVENTNAME}* 🎉\n\n`
        + `Tap the link below to join the group:\n`
        + `${this.SHARE_URL}`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`);
      }
      else if (kind == "twitter") {
        window.open(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(
            this.SHARE_URL
          )}`
        );
      } else if (kind == "gmail") {
        const subject = `${this.EVENTNAME} - Join the Tracker`;
  const body = `Hi,\n\nPlease join ${this.EVENTNAME} using the link below:\n\n${this.SHARE_URL}\n\nThanks,\nTracker Team`;
        if (!this.platform.ANDROID && !this.platform.IOS) {
          // window.open(`https://mail.google.com/mail/u/0/?fs=1
          // &body=${encodeURIComponent( this.SHARE_URL)}&tf=cm`);
          window.open(
            `https://mail.google.com/mail/u/0/?fs=1&tf=cm` +
            `&subject=${encodeURIComponent(subject)}` +
            `&body=${encodeURIComponent(body)}`
          );
          // &su=*${this.appContext.currentUser.userName}* is inviting you to join *${conferenceTopic}*
        } else if (this.platform.ANDROID || this.platform.IOS) {
          // const subject = `${this.EVENTNAME} - Join the Tracker`;
          // const body = `You are invited to join ${this.EVENTNAME}.\n\nClick the link below to join:\n${this.SHARE_URL}\n\nThanks.`;
          
          window.open(
            `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
          );
        }
      }
      else if (kind == "sms") {
        window.open(`sms:?=&body=${encodeURIComponent(
          this.SHARE_URL
        )}`);
      } else if (kind == "copy-link") {
        var $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val( this.SHARE_URL).select(); 
        document.execCommand("copy");
        $temp.remove();
        this.appContext.showSnackBar('success', `Invite Copied To Clipboard`, 2000);
      } else if (kind == "copy-code") {
        var $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(this.SHARE_URL).select();
        document.execCommand("copy");
        $temp.remove();
        this.appContext.showSnackBar('success', `Conference Code Copied To Clipboard`, 2000);
      }

      this.logger.info("UI", `User=>'${this.appContext.currentUser.userName}' Shared a invite through ${kind} in the meeting => '${this.SHARE_URL}'`,
        { meetingData: this.appContext.currentMeeting, currentUser: this.appContext.currentUser, shareLinkTemplate:  this.SHARE_URL },
        this.appContext.currentMeeting['meetingUUID']);
    } catch (error) {
      this.logger.error("UI", "Angular exception handler inside shareLink() in meeting-dialog.component", error);
    }
  }

  androidCheck() {
    if (!this.checkChrome()) {
      setTimeout(() => {
        let urlAndroid = encodeURI("qt://open?status=close");
        new openLinkFirefox(urlAndroid, environment.apiURL);
      }, 100);
    }
    else {
      setTimeout(() => {
        let urlAndroid = "qt://open?status=close";
        window.open(encodeURI(urlAndroid), "_blank");
      }, 100);
    }
  }

  checkChrome() {
    var isChrome = /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor);
    return isChrome;
  }

  copyURL(source?) {
    
    let isActive = $('#share_modal_id').hasClass('active');
    // if (source) {
    //   $('#share_media_modal').css('display', 'none');
    //   $('.alert').css('display', 'block');

    //   setTimeout(() => {
    //     $('.alert').css('display', 'none');
    //   }, 2000)
    //   if (isActive) {
    //     $("#share_modal_id").toggleClass('active');
    //   }
    // }

    let dummy = document.createElement('input')
    document.body.appendChild(dummy);
    dummy.value = this.SHARE_URL;
    if (this.isiOS()) {
      var range,
        selection;
      range = document.createRange();
      range.selectNodeContents(dummy);
      selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      dummy.setSelectionRange(0, 999999);
      this._logger.info("UI", 'Sharing Link Through Copy. Link Copied.IOS.', { eventObj: this.eventObj, userObj: this.userObj, shareMedium: "copy", component: "Navbar" });

    } else {
      dummy.select();
      this._logger.info("UI", 'Link Copied to clipboard from map-navbar.component', { eventObj: this.eventObj, userObj: this.userObj, shareMedium: "copy", component: "Navbar" });
    }
    document.execCommand('copy');
    document.body.removeChild(dummy);
    console.log("SHARE LINK: ", this.SHARE_URL);
  }

  isiOS() {
    return navigator.userAgent.match(/ipad|iphone/i);
  }

  getText(event: any) {
    let eventname = event.target.value;
    if (eventname == undefined) return;
    this.EVENTNAME = this.EVENTNAME.toUpperCase();
    eventname = eventname.toUpperCase();
    if (eventname != '' && this.EVENTNAME != eventname) {
      this.editEventName(eventname);
    }
  }

  navbarEventEdit(event: any) {
    let navbarEvent = event.target.value;
    $("#navbarEventName").val("");
    setTimeout(() => {
      $('#navbarEventName').val(navbarEvent);
    }, 1);
  }

  handleKeyUp(event: any) {
    if (event.keyCode == 13) {
      $('#navbarEventName').blur();
    }
    this.values = event.target.value;
  }

  panAllUsers() {
    this._logger.info("UI", 'Show All Markers On Map Called.', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
    this.appContext.panAllUsers.next("pan");
  }

  changeProfilePicture(d: NgForm) {

    let profilePicURL = d.value.profilePic;
    if (!profilePicURL) {
      this.profilePicErr = true;
      this._logger.info("UI", 'Change Profile Picture. Error.', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
    }
    else {
      let userObj = this.appContext.currentUser;
      userObj['userimg'] = profilePicURL;
      this._logger.info("UI", 'Change Profile Picture. ', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
      this._api.updateUserDetails(userObj).subscribe(() => {
        this._logger.info("UI", 'Change Profile Picture Update Response Received. ', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
      });


      $("#dp_change_modal").css("display", "none");
    }
  }

  joinGroup() {
    $('.menu_btn').trigger("click");
    $('#showmembers').css('display','block');
    // this._appContext.showGroupList.next("show");
  }

  getApp() {
    this.comingSoonPopup();
   // $('.menu_btn').trigger("click");
    //  setTimeout(function() {
    //  $('#get_app').toggleClass('show in');
    //  }, 3000);
  }

  getusertraveltarget() {
    $('#user-venue-card').toggle();
    $("#get_directions").toggleClass('active');
    $("#get_direction_content").toggleClass("open");
  }

  setusertraveltarget(uuid) {
    this.appContext.mapDirections.setusertraveltarget(uuid);
  }

  comingSoonPopup(){
    this.dialog.open(FeatureComingSoonComponent,
      {
        width:'400px',
        height:'300px',
        panelClass: 'feature-coming-popup',
       
      }); 
  }
  // makeRTC(userUUID, rtcType) {
  //   console.log(userUUID, rtcType,"userUUID, rtcType checking")
  //   $(".team_search").slideToggle("slow");
  //   $("#display_members").toggleClass('active');
  //   // this._appContext.makeRTCListen.next({ callType: rtcType, userUUID: userUUID });
  //   this._appContext.makeRTCListen = { callType: rtcType, userUUID: userUUID };
  //   this._appContext.chatboxModal = true;
  //   try {
  //     this.currentUser['userUUID'] = this.appContext.currentUser['userUUID'];
  //     // this.currentUser['userUUID'] = userUUID.value.userUUID;
  //     this.chatComponentFactory = this.resolver.resolveComponentFactory(ChatComponent);
  //     this.chatComponentReference = this.chatContainer.createComponent(this.chatComponentFactory).instance;
  //     this.chatComponentReference.initializeChatHandler(this,'');

  //     this.chatComponentReference.chatUser = "everyone";
  //     this.chatComponentReference.chatUserselected = "everyone";
  //     this.chatComponentReference.selectedChatUser = "Select User";
  //     this.chatComponentReference.loadChatHistory();

  //     if (window.innerWidth > 1090) {
  //       setTimeout(() => {
  //         let offset = $(".meeting-dialog-close-icon").offset();
  //         if (offset)
  //           this.chatComponentReference.chatWindow.nativeElement.style.transform = `translate3d(${offset.left + 65}px, 10%, 0px)`;
  //       }, 1000);
  //     }

  //     this.appContext.peermanager = new PeertoPeerManager(this.inject);
  //     if (this.newMeeting == true) {
  //       // this.startMeeting();
  //     } else {
  //       // this.joinMeeting();
  //     }
  //   } catch (error) {
  //     this.logger.error("UI", "Angular exception handler inside ngAfterViewInit() in meeting-dialog.component", error, "this.meetingDetails.meetingUUID");
  //   }
  // }
  // ngAfterViewInit() {
  //   try {
  //     this.currentUser['userUUID'] = this.appContext.currentUser['userUUID'];
  //     this.chatComponentFactory = this.resolver.resolveComponentFactory(ChatComponent);
  //     this.chatComponentReference = this.chatContainer.createComponent(this.chatComponentFactory).instance;
  //     this.chatComponentReference.initializeChatHandler(this,'map');

  //     this.chatComponentReference.chatUser = "everyone";
  //     this.chatComponentReference.chatUserselected = "everyone";
  //     this.chatComponentReference.selectedChatUser = "Select User";
  //     this.chatComponentReference.loadChatHistory();

  //     if (window.innerWidth > 1090) {
  //       setTimeout(() => {
  //         let offset = $(".meeting-dialog-close-icon").offset();
  //         if (offset)
  //           this.chatComponentReference.chatWindow.nativeElement.style.transform = `translate3d(${offset.left + 65}px, 10%, 0px)`;
  //       }, 1000);
  //     }

  //     this.appContext.peermanager = new PeertoPeerManager(this.inject);
  //     if (this.newMeeting == true) {
  //       // this.startMeeting();
  //     } else {
  //       // this.joinMeeting();
  //     }
  //   } catch (error) {
  //     this.logger.error("UI", "Angular exception handler inside ngAfterViewInit() in meeting-dialog.component", error, "");
  //   }

  // }
  privateChat(item,chat) {
    if (item.value.userUUID != this.currentUser['userUUID']) {
      if (!this.chatComponentReference.showChatWindow) {
        this.chatComponentReference.showChatWindow = !this.chatComponentReference.showChatWindow;
        setTimeout(() => {
          $("#collapseExample .mat-form-field-wrapper").addClass("padding-bottom-0");
          if (!$(this.chatComponentReference.chatWindow.nativeElement).find('.fa-check-square-o').length) {
            $(this.chatComponentReference.chatWindow.nativeElement).find('.mat-select-value-text').prepend('<i class="fa fa-check-square-o"></i>');
          }
          if (window.innerWidth < 680) {
            this.chatComponentReference.fullScreenMode();
          }
        }, 300)

        setTimeout(() => {
          $(this.chatComponentReference.chatWindow.nativeElement).find(".separator").not(':first').hide();
        }, 100)
      }
      this.chatComponentReference.chatUser = item.value.userUUID;
      this.chatComponentReference.selectedChatUser = item.value.userName;
      this.chatComponentReference.chatUserselected = null;
      this.chatComponentReference.loadChatHistory();
    }
  }
  getcommonvenue() {
    $("#get_directions").toggleClass('active');
    $("#get_direction_content").toggleClass("open");
    $('#venue-card').toggle();
  }

  toggleallotherdirections() {
    this.appContext.mapDirections.toggleallotherdirections();
  }

  toggleselfdirections() {
    this.appContext.mapDirections.toggleselfdirections();
  }

  ToggleVenue(ToogleName) {
    const GroupVenueBlock = document.getElementById('GroupVenueBlock');
    const MyVenueBlock = document.getElementById('MyVenueBlock');
    if (ToogleName == 'GroupVenueBlock') {
      console.log("fff");
      GroupVenueBlock.classList.add('show');
      MyVenueBlock.classList.remove('show');
      MyVenueBlock.classList.add('hide');
    }
    if (ToogleName == 'MyVenueBlock') {
      console.log("yyy");
      MyVenueBlock.classList.add('show');
      GroupVenueBlock.classList.remove('show');
      GroupVenueBlock.classList.add('hide');
    }
  }

  groupMemberSelected() {
    console.log(this);
  }

  pickupFriendNameValue: string = '';
  count: number = 0;

  pickupFriendName(event: any) {
    const pickupFriendId = this.pickupFriendNameValue = event.target.value;
    if (this.count != 0) {
      console.log("ff");
      document.querySelector('.venues-friend li.show').classList.remove('show');
      this.count++;
    }
    document.querySelector('#venuesFriendList').classList.add('venuesFriendListActive');
    document.getElementById(pickupFriendId).classList.add('show');
  }

  // makeRTC(userUUID, rtcType) {
  //   $(".team_search").slideToggle("slow");
  //   $("#display_members").toggleClass('active');
  //   this._appContext.makeRTCListen.next({callType: rtcType, userUUID: userUUID});
  // }

  //Remove active class from get direaction
  hideDireactionSubMenu() {
    event.stopPropagation();
    if (window.innerWidth < 768) {
      document.getElementById('get_direction_content').setAttribute("style", "display:none");
      document.getElementById('get_directions').classList.remove('active');
    }
    else {
      document.getElementById('get_directions').classList.remove('active');
      document.getElementById('get_direction_content').setAttribute("style", "display:none");
    }
  }

  //Remove active class from get direaction
  hideFeedbackSubMenu() {
    event.stopPropagation();
    if (window.innerWidth < 768) {
      document.getElementById('get_feedback_rating').setAttribute("style", "display:none");
      document.getElementById('feedback_rating').classList.remove('active');
    }
    else {
      document.getElementById('feedback_rating').classList.remove('active');
      document.getElementById('get_feedback_rating').setAttribute("style", "display:none");
    }
  }

  // Open Modal component
  openModalWithComponent(ModalStatusCall) {
    $('.modal.fade.show.in').removeClass('show in');

    // Get Direction Modal CallGroupMembers
    if (ModalStatusCall === "GroupMembers") {
      this._appContext.showGroupList.next("show");
      $('#display_members').toggleClass('show in');
    }
    if (ModalStatusCall === "GetDirection") {
      $('#isShowGetDirection').toggleClass('show in');
     this.comingSoonPopup();
    }
    // Manage Direction Modal Call
    if (ModalStatusCall === "ManageDirection") {
      $('#isShowManageDirection').toggleClass('show in');
      this.comingSoonPopup();
    }
    // ShareSocialMedia Modal Call
    if (ModalStatusCall === "ShareMediaModal") {
      $('#share_media_modal').toggleClass('show in');
      $("#share_modal_id").toggleClass("active");

      $("#get_directions").removeClass("active");
      $("#get_direction_content").hide("slow");
      $(".team_search").hide("slow");
      $("#display_members").removeClass('active');
      $('#isShowGeoFenceModalBox').hide("slow");
      $("#geofenceiconclick").removeClass('active');
      $("#feedback_rating").removeClass("active");
      $("#get_feedback_rating").hide("slow");
    }
    // Geo Fency Modal Call
    if (ModalStatusCall === "GeoFenceModalBox") {
      $(".modal").css("display", "block");
      $("#join_team_modal").addClass('modal-shadow');
      
      $('#isShowGeoFenceModalBox').toggleClass('show in');
      $("#get_directions").removeClass("active");
      $("#get_direction_content").hide("slow");
      $(".team_search").hide("slow");
      $("#display_members").removeClass('active');
      $("#geofenceiconclick").addClass('active');
      $("#share_modal_id").removeClass('active');
      $('#share_media_modal').removeClass('show in');
      $("#feedback_rating").removeClass("active");
      $("#get_feedback_rating").hide("slow");
    }

    // Manage Direction Modal Call
    if (ModalStatusCall === "isFeedbackModal") {
      // $('#isFeedbackModal').toggleClass('show in');
      
      // this._appContext.feedbackModal = true;
      // this.comingSoonPopup();
      let data ={
        type:'admin',
        name:this.appContext?.currentUser?.userName,
        phone:this.appContext?.currentUser?.phone,
        email:this.appContext?.currentUser?.email,
        token:''
      }
      this.dialog.open(FeedbackModalComponent, {
        data:data,
          // panelClass: "review-coming-popup",
    
          });
    }

    // Manage Direction Modal Call
    if (ModalStatusCall === "isReportIssueModal") {
      // $('#isReportIssueModal').toggleClass('show in');
      // this._appContext.reportIssueModal = true;
      // this.comingSoonPopup();
      let data ={
        type:'admin',
        name:this.appContext?.currentUser?.userName,
        phone:this.appContext?.currentUser?.phone,
        email:this.appContext?.currentUser?.email,
        token:''
      }
      this.dialog.open(ReportIssueComponent, {
        data:data,
        // panelClass: "review-coming-popup",
  
        });
    }

  }

  // Hide Modal
  closeModalWithComponent(ModalStatusCloseCall) {
    // Manage show/hide direaction handle
    if (ModalStatusCloseCall === "isCloseSocialShare") {
      $('#share_media_modal').toggleClass('show in');
      $("#share_modal_id").removeClass("active");
    }
  }

  //Manage hide/show tips screens
  showTipScreen() {
    $(".tips_popup").show();
    //  $(".header_sub").css("pointer-events","none");
  }
  setMarkersPos(item){
    console.log(item,"dropdown data");
    this.mapNavUserListDropdown.emit(item);
  }
  showAllMarkers(){
    this.showAllMarkersEmit.emit();
  }
}

//customer settings popup start
@Component({
  selector: 'customer-settings',
  templateUrl: './customerSettings-popup.html',
  styleUrls: ['./map-navbar.component.scss', '../map/style-iw.css']
})

export class CustomerSettingsPopup implements OnInit {
  globalCustomMarker: FormGroup;
  selectRider = ['Rider 1', 'Rider 2', 'Rider 3', 'Rider 4'];
  selectUser = ['Rider', 'Destination'];
  isSelected = false;
  currentimg = "";
  currentMarker = [
    {
      value: 'Rider',
      img: '../../assets/img/rider-destination.svg'
    },
    {
      value: 'Destination',
      img: '../../assets/img/customer-destination.svg'
    }
  ];
//seasons marker data start
  selectSeasonsMarkerData = [
    {
      id:1,
      imgUrl: "../../assets/img/custom-marker/Weather/Asset-102.svg",
      isSelected:true
    },
    {
      id:2,
      imgUrl: "../../assets/img/custom-marker/Weather/Asset-103.svg",
      isSelected:false
    },
    {
      id:3,
      imgUrl: "../../assets/img/custom-marker/Weather/Asset-104.svg",
      isSelected:false
    },
    {
      id:4,
      imgUrl: "./../assets/img/custom-marker/Weather/Asset-105.svg",
      isSelected:false
    },
    {
      id:5,
      imgUrl: "./../assets/img/custom-marker/Weather/Asset-106.svg",
      isSelected:false
    },
    {
      id:6,
      imgUrl: "./../assets/img/custom-marker/Weather/Asset-107.svg",
      isSelected:false
    },
    {
      id:7,
      imgUrl: "./../assets/img/custom-marker/Weather/Asset-108.svg",
      isSelected:false
    },
    {
      id:8,
      imgUrl: "./../assets/img/custom-marker/Weather/Asset-109.svg",
      isSelected:false
    },
    {
      id:9,
      imgUrl: "./../assets/img/custom-marker/Weather/Asset-110.svg",
      isSelected:false
    },
    {
      id:10,
      imgUrl: "./../assets/img/custom-marker/Weather/Asset-111.svg",
      isSelected:false
    },
    {
      id:11,
      imgUrl: "./../assets/img/custom-marker/Weather/Asset-112.svg",
      isSelected:false
    },
    {
      id:12,
      imgUrl: "./../assets/img/custom-marker/Weather/Asset-113.svg",
      isSelected:false
    }
    
  ];
//seasons marker data end
//food & drink data start
selectFoodAndDrinkMarkerData = [
  {
    id:1,
    imgUrl: "../../assets/img/custom-marker/Food/Asset-130.svg",
    isSelected:true
  },
  {
    id:2,
    imgUrl: "../../assets/img/custom-marker/Food/Asset-131.svg",
    isSelected:false
  },
  {
    id:3,
    imgUrl: "../../assets/img/custom-marker/Food/Asset-132.svg",
    isSelected:false
  },
  {
    id:4,
    imgUrl: "../../assets/img/custom-marker/Food/Asset-133.svg",
    isSelected:false
  },
  {
    id:5,
    imgUrl: "../../assets/img/custom-marker/Food/Asset-134.svg",
    isSelected:false
  },
  {
    id:6,
    imgUrl: "../../assets/img/custom-marker/Food/Asset-135.svg",
    isSelected:false
  },
  {
    id:7,
    imgUrl: "../../assets/img/custom-marker/Food/Asset-136.svg",
    isSelected:false
  },
  {
    id:8,
    imgUrl: "../../assets/img/custom-marker/Food/Asset-137.svg",
    isSelected:false
  },
  {
    id:9,
    imgUrl: "../../assets/img/custom-marker/Food/Asset-138.svg",
    isSelected:false
  },
  {
    id:10,
    imgUrl: "../../assets/img/custom-marker/Food/Asset-139.svg",
    isSelected:false
  },
  {
    id:11,
    imgUrl: "../../assets/img/custom-marker/Food/Asset-140.svg",
    isSelected:false
  },
  {
    id:12,
    imgUrl: "../../assets/img/custom-marker/Food/Asset-141.svg",
    isSelected:false
  },  {
    id:13,
    imgUrl: "../../assets/img/custom-marker/Food/Asset-142.svg",
    isSelected:false
  },  {
    id:14,
    imgUrl: "../../assets/img/custom-marker/Food/Asset-143.svg",
    isSelected:false
  },  {
    id:15,
    imgUrl: "../../assets/img/custom-marker/Food/Asset-144.svg",
    isSelected:false
  }
];
//food & drink data end
//travel & places data start
selectTravelAndPlacesMarkerData = [
  {
    id:1,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-114.svg",
    isSelected:true
  },
  {
    id:2,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-115.svg",
    isSelected:false
  },
  {
    id:3,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-116.svg",
    isSelected:false
  },
  {
    id:4,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-117.svg",
    isSelected:false
  },
  {
    id:5,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-118.svg",
    isSelected:false
  },
  {
    id:6,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-119.svg",
    isSelected:false
  },
  {
    id:7,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-120.svg",
    isSelected:false
  },
  {
    id:8,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-121.svg",
    isSelected:false
  },
  {
    id:9,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-122.svg",
    isSelected:false
  },
  {
    id:10,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-123.svg",
    isSelected:false
  },
  {
    id:11,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-124.svg",
    isSelected:false
  },
  {
    id:12,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-125.svg",
    isSelected:false
  },  {
    id:13,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-126.svg",
    isSelected:false
  },  {
    id:14,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-127.svg",
    isSelected:false
  },  {
    id:15,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-128.svg",
    isSelected:false
  },  {
    id:16,
    imgUrl: "../../assets/img/custom-marker/Travel/Asset-129.svg",
    isSelected:false
  }
  
];
//travel & places data end
//shopping data start
selectShoppingMarkerData = [
  {
    id:1,
    imgUrl: "../../assets/img/custom-marker/Shopping/Asset-147.svg",
    isSelected:false
  },
  {
    id:2,
    imgUrl: "../../assets/img/custom-marker/Shopping/Asset-148.svg",
    isSelected:false
  },
  {
    id:3,
    imgUrl: "../../assets/img/custom-marker/Shopping/Asset-149.svg",
    isSelected:false
  },
  {
    id:4,
    imgUrl: "../../assets/img/custom-marker/Shopping/Asset-150.svg",
    isSelected:false
  },
  {
    id:5,
    imgUrl: "../../assets/img/custom-marker/Shopping/Asset-151.svg",
    isSelected:false
  },
  {
    id:6,
    imgUrl: "../../assets/img/custom-marker/Shopping/Asset-152.svg",
    isSelected:false
  },
  {
    id:7,
    imgUrl: "../../assets/img/custom-marker/Shopping/Asset-153.svg",
    isSelected:false
  },
  {
    id:8,
    imgUrl: "../../assets/img/custom-marker/Shopping/Asset-154.svg",
    isSelected:false
  },
  {
    id:9,
    imgUrl: "../../assets/img/custom-marker/Shopping/Asset-155.svg",
    isSelected:false
  }
];
//shopping data end
//delivery data start
selectDeliveryMarkerData = [
  {
    id:1,
    imgUrl: "../../assets/img/custom-marker/Delivery/Asset-165.png",
    isSelected:false
  },
  {
    id:2,
    imgUrl: "../../assets/img/custom-marker/Delivery/Asset-166.png",
    isSelected:false
  },
  {
    id:3,
    imgUrl: "../../assets/img/custom-marker/Delivery/Asset-167.png",
    isSelected:false
  },
  {
    id:4,
    imgUrl: "../../assets/img/custom-marker/Delivery/Asset-168.png",
    isSelected:false
  },
  {
    id:5,
    imgUrl: "../../assets/img/custom-marker/Delivery/Asset-169.png",
    isSelected:false
  },
  {
    id:6,
    imgUrl: "../../assets/img/custom-marker/Delivery/Asset-170.png",
    isSelected:false
  },
  {
    id:7,
    imgUrl: "../../assets/img/custom-marker/Delivery/Asset-171.png",
    isSelected:false
  },
  {
    id:8,
    imgUrl: "../../assets/img/custom-marker/Delivery/Asset-172.png",
    isSelected:false
  },
  {
    id:9,
    imgUrl: "../../assets/img/custom-marker/Delivery/Asset-173.png",
    isSelected:false
  }
];
//delivery data end
  allUsersData = [];
  constructor(private _api: TrackerApiService,public _appContext: ContextService,
    private formBuilder: FormBuilder) { }

  ngOnInit() {
    this.globalCustomMarkerForm();
    this.getAllusersBasedOnEventId();
  }
  globalCustomMarkerForm(){
    this.globalCustomMarker = this.formBuilder.group({
      'selectRider':    [null, [Validators.required]],
      'selectUser': [null, [Validators.required]]
   });
   console.log(this.globalCustomMarker.value,"this.globalCustomMarker initial")
  }
  submit(){
    console.log(this.globalCustomMarker.value,"submit checking")
  }
  getAllusersBasedOnEventId(){
    this.allUsersData = [];
    this._api.getAllUsers().subscribe((users) => {
      let user = users['data'];
      for(let i = 0; i < user?.length;i++){
        console.log(this._appContext?.eventData,user[i]?.userUUID,"match")
        if(this._appContext?.eventData?.eventCreator === user[i]?.userUUID){
          
        }else{
          
          user[i]['selected'] = false;
          this.allUsersData.push(user[i]);
          console.log(user[i],"user[i]")
          // this.allUsersData['selected'] = false;

        }
      console.log(this.allUsersData,"report all users");
      
      }
      
  
      })
  }
  //seasons marker selection function start
  selectMarkerFun(item){
   for(let i = 0;i < this.selectSeasonsMarkerData?.length;i++){
    if(this.selectSeasonsMarkerData[i].id === item?.id){
      this.selectSeasonsMarkerData[i].isSelected = true;
    }else{
      this.selectSeasonsMarkerData[i].isSelected = false;
    }
   }
  }
  //seasons marker selection function end
  //food & drink marker selection function start
  selectFoodMarkerFun(item){
    for(let i = 0;i < this.selectFoodAndDrinkMarkerData?.length;i++){
     if(this.selectFoodAndDrinkMarkerData[i].id === item?.id){
       this.selectFoodAndDrinkMarkerData[i].isSelected = true;
     }else{
       this.selectFoodAndDrinkMarkerData[i].isSelected = false;
     }
    }
   }
   //food & drink marker selection function end  
  //travel & places marker selection function start
  selectTravelMarkerFun(item){
    for(let i = 0;i < this.selectTravelAndPlacesMarkerData?.length;i++){
     if(this.selectTravelAndPlacesMarkerData[i].id === item?.id){
       this.selectTravelAndPlacesMarkerData[i].isSelected = true;
     }else{
       this.selectTravelAndPlacesMarkerData[i].isSelected = false;
     }
    }
   }
   //travel & places marker selection function end    
  //shopping marker selection function start
  selectShoppingMarkerFun(item){
    for(let i = 0;i < this.selectShoppingMarkerData?.length;i++){
     if(this.selectShoppingMarkerData[i].id === item?.id){
       this.selectShoppingMarkerData[i].isSelected = true;
     }else{
       this.selectShoppingMarkerData[i].isSelected = false;
     }
    }
   }
  //shopping marker selection function  end
  //Delivery marker selection function start
  selectDeliveryMarkerFun(item){
    for(let i = 0;i < this.selectDeliveryMarkerData?.length;i++){
     if(this.selectDeliveryMarkerData[i].id === item?.id){
       this.selectDeliveryMarkerData[i].isSelected = true;
     }else{
       this.selectDeliveryMarkerData[i].isSelected = false;
     }
    }
   }
  //Delivery marker selection function  end         
//upload image start here
imageChangedEvent: any = '';
  croppedImage: any = '';
  AccountOlddata: any;
  base64profilephoto: any;
  imageFormat: string = '';

  profilephotoobj: {  userPhoto: string };
 

  cropImage: boolean = false;
  selectImg(item){
    console.log(this.globalCustomMarker?.value?.selectUser,"this.globalCustomMarker?.value?.selectUser")
    this.currentimg = item?.img;
  }
  fileChangeEvent(event: any): void {
    this.imageChangedEvent = event;
    this.cropImage = true;
    const file: File = event.target.files[0];
    var pattern = "image/*";
    var reader = new FileReader();
    const fileType = file.type;
    if (!file.type.match(pattern)) {
      this.cropImage = false;
      return;
    }
    this.imageFormat = fileType.substr(fileType.lastIndexOf('/') + 1);
  }

  onFileDropped($event) {
    // this.prepareFilesList($event);
    this.cropImage = true;
  }

  imageCropped(event: ImageCroppedEvent) {
    // console.debug("*****************");

    // console.debug(file);

    this.croppedImage = event.base64;
    console.debug(this.croppedImage);
    // this.base64profilephoto= this.croppedImage.split(',')[1];
    // console.debug(this.base64profilephoto);    
    // console.debug(event, "image check");
  }


  imageLoaded() {
    // show cropper

  }
  cropperReady() {
    // cropper ready
  }
  loadImageFailed() {
    // show message
  }
  apply() {
    if (this.croppedImage != "") {
     

      this.profilephotoobj = {
        userPhoto: this.croppedImage
      }
      // this.dialogRef.close({ events: 'editProfile',data: this.profilephotoobj})

    }

    else {
      // this.dialogRef.close();
    }
    this.cropImage = false;
  }
//upload image end here
cancelUpload(){
  this.croppedImage = '';
  this.cropImage = false;
}

}

//customer settings popup end

//Company Settings Popup Start
@Component({
  selector: 'company-settings',
  templateUrl: './companySettings-popup.html',
  styleUrls: ['./map-navbar.component.scss', '../map/style-iw.css']
})

export class CompanySettingsPopup implements OnInit {
  companySettingsForm: FormGroup;
  IsNonEditableCompany = false;
  editButton = false;
  allUsersData = [];
  selectedFile: File | null = null;
  errorMessage: string  = '';
  companyDetailsData = null;
  // currentAddres ={addr:null,lat:null,lon:null};
  // currentAddresses: { addr: string, lat: number, lon: number, primary?: boolean }[] = [];
  off = "off";
  noAddressFound: boolean = false;
  currentAddres ={addr:null,lat:null,lon:null};
  currentPosition;
  autocompleteOptions;
  @ViewChild("placesRef") placesRef : GooglePlaceDirective;
//   updateButtonShow:boolean;
//   allEventsData = [];
//   ridersList = [];
// eventData;
nearbyPlaces: any[] = [];
loading:boolean = false;
  constructor(private _api: TrackerApiService,public _appContext: ContextService,
    private formBuilder: FormBuilder,private toastr: ToastrService,
    private logger: LoggerService, @Inject(MAT_DIALOG_DATA) public data: any, 
    public dialogRef: MatDialogRef<CompanySettingsPopup>,
    private gmapsApi?: GoogleMapsAPIWrapper,private mapsAPILoader?: MapsAPILoader, 
    private router?: Router,private http?:HttpClient, private ngZone?: NgZone) { }
  ngOnInit() {
    
    this.companySettingsFormVal();
    this.getcompanyDetails();
    console.log(this.data,"data map-na")
this.initializeLocation(this.data?.coords?.latitude,this.data?.coords?.longitude);

  }
  ngOnchanges(){
    this.initializeLocation(this.data?.coords?.latitude,this.data?.coords?.longitude);
  }
  initializeLocation(lat?: number, lng?: number) {

    // If no lat/lng → No bias (normal global search)
    if (!lat || !lng) {
      console.log("⚠️ No location bias applied");
      this.autocompleteOptions = {
        strictBounds: false
      };
      return;
    }
  
    const OFFSET = 0.1;
  
    const bounds = new google.maps.LatLngBounds(
      new google.maps.LatLng(lat - OFFSET, lng - OFFSET),
      new google.maps.LatLng(lat + OFFSET, lng + OFFSET)
    );
  
    this.autocompleteOptions = {
      location: new google.maps.LatLng(lat, lng),
      radius: 60000,
      bounds: bounds,
      strictBounds: false,
    };
  
    console.log("✅ Using location:", lat, lng);
  }
  

 

  getcompanyDetails(){
    console.log( this._appContext?.eventData," this._appContext?.eventData")
    // this._api.getCompanyDetails().subscribe((res:any)=>{
      // console.log(res,"company res");
      // this.logger.info("UI","getting the company details from API",{eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res})
      this.companyDetailsData = this._appContext?.eventData;
      this.companySettingsForm.controls['comName']?.setValue(this.companyDetailsData?.comName ? this.companyDetailsData?.comName : null);
      this.companySettingsForm.controls['comDesc']?.setValue(this.companyDetailsData?.comDesc ? this.companyDetailsData?.comDesc : null);
      this.companySettingsForm.controls['comPhone']?.setValue(this.companyDetailsData?.comPhone ? this.companyDetailsData?.comPhone : null);
      this.companySettingsForm.controls['comEmail']?.setValue(this.companyDetailsData?.comEmail ? this.companyDetailsData?.comEmail : null);
      this.companySettingsForm.controls['comAddr']?.setValue(this.companyDetailsData?.comAddr ? this.companyDetailsData?.comAddr : null);
      this.croppedImage = this.companyDetailsData?.comLogo ? this.companyDetailsData?.comLogo : "";
      this.currentAddres['addr'] = this.companyDetailsData?.comAddr ? this.companyDetailsData?.comAddr : null;
      this.currentAddres['lat'] = this.companyDetailsData?.comLat ? this.companyDetailsData?.comLat : null;
      this.currentAddres['lon'] = this.companyDetailsData?.comLon ? this.companyDetailsData?.comLon : null;
      
      // this.companySettingsForm.controls['comLogo']?.setValue(this.companyDetailsData?.comLogo ? this.companyDetailsData?.comLogo : null);
    // },
    // err=>{
    //   console.log(err,"get company error");
    //   this.logger.error("UI","getTaskAssignData API error",{eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error});
    // }
    // )
  }
  companySettingsFormVal(){
    let emailregex: RegExp = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
    let mobNumberPattern: RegExp = /^((\\+91-?)|0)?[0-9]{10}$/
    this.companySettingsForm = this.formBuilder.group({
      'comName': [null,  [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(32)
      ]
    ],
      'comDesc':[null,  [
        Validators.required,
        Validators.maxLength(300)
      ]
    ],
      'comPhone': [null, [Validators.required, Validators.pattern(mobNumberPattern)]],
      'comEmail': [null, [Validators.required, Validators.pattern(emailregex)]],
     'comAddr': [null,  [
      Validators.required,
      Validators.maxLength(1000)
    ]
  ],
      // 'comLogo':[null,Validators.required]
   });
  }



// till here is correct
  // get comLogo() {
  //   return this.companySettingsForm.get('comLogo') as FormControl
  // }
  get comName() {
    return this.companySettingsForm.get('comName') as FormControl
  }
  get comDesc() {
    return this.companySettingsForm.get('comDesc') as FormControl
  }
  get comPhone() {
    return this.companySettingsForm.get('comPhone') as FormControl
  }
  get comEmail() {
    return this.companySettingsForm.get('comEmail') as FormControl
  }
  get comAddr() {
    return this.companySettingsForm.get('comAddr') as FormControl
  }
 
  getErrorEmail() {
    return this.companySettingsForm.get('comEmail').hasError('required') ? 'Email is required' :
      this.companySettingsForm.get('comEmail').hasError('pattern') ? 'Not a valid emailaddress' :
        this.companySettingsForm.get('comEmail').hasError('alreadyInUse') ? 'This emailaddress is already in use' : '';
  }

  companySubmit(){
      this.IsNonEditableCompany = true;
    this.editButton = true;
  }
  editCompanyDeatils() {
    this.IsNonEditableCompany = false;
    this.editButton = false;
  }
 
//upload image start here
imageChangedEvent: any = '';
  croppedImage: any = '';
  AccountOlddata: any;
  base64profilephoto: any;
  imageFormat: string = '';
  profilephotoobj: {  userPhoto: string };
  cropImage: boolean = false;
  handleAddressChange(address: any) {
    console.log(address,"address")
    this.noAddressFound = false;
    this.finaladdrshow = false;
    let addr = address?.name ? address?.name +',':'';
    let final = addr + address.formatted_address;
    this.currentAddres.addr = final;
    this.currentAddres.lat = address.geometry.location.lat();
    this.currentAddres.lon = address.geometry.location.lng();
    this.companySettingsForm.controls['comAddr'].setValue(final);
    // this.companySettingsForm.controls['lat'].setValue(this.currentAddres.lat.toString());
    // this.companySettingsForm.controls['lon'].setValue(this.currentAddres.lon.toString());
    // placesRef.reset();
  }
  query: string = '';
  finaladdrshow:boolean = false;
  handleInputChange(input: any,placesRef: any): void {
    console.log("handleInputChange")
    this.finaladdrshow = true;
    this.query = input.target.value;
    if(placesRef?.place != undefined){
    }
  
    if(this.currentAddres.addr == this.companySettingsForm.value.comAddr){
      console.log("match")
      this.finaladdrshow = false;
    }else{
      console.log("not match")
        if (input.isTrusted) {
        this.triggerDropdown();
       
        }
      
    }
    
  }


  // Trigger the dropdown manually after paste
  onPaste(event: ClipboardEvent,placesRef): void {
    console.log("paste")
    this.noAddressFound = true;
    this.finaladdrshow = true;
    const inputElement = event.target as HTMLInputElement
    const autocomplete = new google.maps.places.Autocomplete(inputElement);
    google.maps.event.addListener(autocomplete, 'place_changed', () => {
      const place = autocomplete.getPlace();
      // this.invokeEvent(place);
      this.handleAddressChange(place);
    });
  }
   
  // Manually trigger dropdown display
  triggerDropdown(): void {
    console.log("triggerDropdown")
    if(this.currentAddres?.addr == null || this.currentAddres?.addr == undefined || this.currentAddres?.addr == ""){
     console.log("triggerDropdown if")
      this.finaladdrshow = true;
    }
   
    const inputElement = document.querySelector(
      'input[ngx-google-places-autocomplete]'
    ) as HTMLInputElement;
    if (inputElement) {
      const event = new Event('input', { bubbles: true });
      inputElement.dispatchEvent(event);
    }
  }
  // selectImg(item){
  //   console.log(this.companySettingsForm?.value?.selectUser,"this.globalCustomMarker?.value?.selectUser")
  //   // this.currentimg = item?.img;
  // }
  fileChangeEvent(event: any): void {
    const file1 = event.target.files[0];
    if (file1) {
      if (file1.size > 100 * 1024) { // 100 KB
        this.errorMessage = 'Logo size should be less than 100 KB.';
        this.selectedFile = null;

      } else {
        this.errorMessage = '';
        this.selectedFile = file1;
      }
    }
    this.imageChangedEvent = event;
    this.cropImage = true;
    const file: File = event.target.files[0];
    var pattern = "image/*";
    var reader = new FileReader();
    const fileType = file.type;
    if (!file.type.match(pattern)) {
      this.cropImage = false;
      return;
    }
    this.imageFormat = fileType.substr(fileType.lastIndexOf('/') + 1);
  }

  onFileDropped($event) {
    // this.prepareFilesList($event);
    this.cropImage = true;
  }

  imageCropped(event: ImageCroppedEvent) {
    // console.debug("*****************");

    // console.debug(file);

    this.croppedImage = event.base64;
    // this.companySettingsForm.controls['comLogo']?.setValue(this.croppedImage ? this.croppedImage : null);
    console.debug(this.croppedImage);
    // this.base64profilephoto= this.croppedImage.split(',')[1];
    // console.debug(this.base64profilephoto);    
    // console.debug(event, "image check");
  }


  imageLoaded() {
    // show cropper

  }
  cropperReady() {
    // cropper ready
  }
  loadImageFailed() {
    // show message
  }
  cancelImage(){
    this.cropImage = false;
    this.errorMessage = ""
    this.croppedImage = ""
  }
  apply() {
    console.log(this.companySettingsForm.value, "this.companySettingsForm");
    this.loading = true;
    let addCompanyData = this.companySettingsForm.value;
    addCompanyData['comLogo'] = this.croppedImage ? this.croppedImage:"";
    addCompanyData['comAddr'] = this.currentAddres?.addr ? this.currentAddres?.addr:this.companyDetailsData?.address?.address;
    addCompanyData['comLat'] = this.currentAddres?.lat ? `${this.currentAddres?.lat}`:this.companyDetailsData?.address?.lat;
    addCompanyData['comLon'] = this.currentAddres?.lon ? `${this.currentAddres?.lon}`:this.companyDetailsData?.address?.lon;
    // addCompanyData['comAddr'] = this.currentAddres?.addr ? this.currentAddres?.addr:"";
    this._api.sendCompanyDetails(addCompanyData).subscribe((res:any)=>{
      this.loading = false;
      this.logger.info("UI","sending the company details to API sucessfully",{eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res})
      console.log(res,"company setting res")
      this._appContext.eventData['comLogo'] = addCompanyData['comLogo'];
      this._appContext.eventData['comAddr'] = addCompanyData['comAddr'] ?  addCompanyData['comAddr']:this._appContext.eventData['comAddr'];
      this._appContext.eventData['comLat'] = addCompanyData['comLat']  ?  addCompanyData['comLat']:this._appContext.eventData['comLat'];
      this._appContext.eventData['comLon'] = addCompanyData['comLon']  ?  addCompanyData['comLon']:this._appContext.eventData['comLon'];
      this._appContext.eventData['comName'] = addCompanyData['comName'];
      this._appContext.eventData['comDesc'] = addCompanyData['comDesc'];
      this._appContext.eventData['comPhone'] = addCompanyData['comPhone'];
      this._appContext.eventData['comEmail'] = addCompanyData['comEmail'];
      console.log(addCompanyData,"addCompanyData")
      console.log(this._appContext.eventData,"this._appContext.eventData")
   
      const apiAddressId = res?.statusCode?.addressId;

      if (!apiAddressId) {
        console.warn("⚠️ No addressId from API, skipping configAddress update");
      } else {
        this._appContext.eventData['addressId'] = apiAddressId;
        // ✅ Prepare address object
        const addressObj = {
          addressId: apiAddressId,
          userUUID: this._appContext.currentUser?.userUUID,
          lat: addCompanyData['comLat'],
          lon: addCompanyData['comLon'],
          address: addCompanyData['comAddr'],
          eventUUID: this._appContext.eventData?.eventUUID,
          createdAt: new Date().getTime().toString()
        };
      

        // ✅ Ensure array exists
        if (!this._appContext.configAddress || this._appContext.configAddress?.length == 0) {
          this._appContext.configAddress = [];
          addressObj['primary'] = "true";
        }else{
           addressObj['primary'] = "false";
        }

        // ✅ Find existing address
        const index = this._appContext.configAddress.findIndex(
          (item: any) => item.addressId === apiAddressId
        );

        if (index !== -1) {
          // 🔁 UPDATE
          this._appContext.configAddress[index] = {
            ...this._appContext.configAddress[index],
            ...addressObj
          };

          console.log("✅ Address updated");

        } else {
          // if (!this._appContext.configAddress || this._appContext.configAddress?.length == 0) {
          this._appContext.configAddress.unshift(addressObj);

          console.log("✅ Address added");
          // }
        }

        // ✅ PRIMARY handling (only one true)
        // this._appContext.configAddress.forEach((addr: any) => {
        //   addr.primary = addr.addressId === apiAddressId ? "true" : "false";
        // });

        // 🔥 IMPORTANT: trigger UI update
        this._appContext.configAddress = [...this._appContext.configAddress];

        console.log("✅ Final configAddress:", this._appContext.configAddress);
      }
      this.toastr.info(res?.message);
      this.dialogRef.close({events:"submit"})

      
    }, err=>{
      this.loading = false;
      console.log(err,"get company error");
      this.logger.error("UI","sending the company details",{eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error});
    })

  }
  
//upload image end here
cancelUpload(){
  this.croppedImage = '';
  this.cropImage = false;
  if(!this._appContext.eventData?.comAddr){
    this.toastr.info("please register company details")
  }
    this.dialogRef.close();
}
closepopup(){
  if(!this._appContext.eventData?.comAddr){
    this.toastr.info("please register company details")
  }
    this.dialogRef.close();
}
redirectHome(){
  location.reload();
}
}


//Company Settings Popup End

//Company address Popup Start
@Component({
  selector: 'company-address-settings',
  templateUrl: './company-address-popup.html',
  styleUrls: ['./map-navbar.component.scss', '../map/style-iw.css']
})

export class CompanyAddressPopup implements OnInit {
  companyAddressForm: FormGroup;
  noAddressFound: boolean = false;
  currentAddres ={addr:null,lat:null,lon:null};
  currentPosition;
  autocompleteOptions;
  primaryvalue:boolean = false;
  addresslistdata:any[] = [];
  conditionbutton:boolean = false;
  currentindex = null;
  isLocationDenied: boolean;
  loading: boolean;
  constructor(public dialogRef: MatDialogRef<CompanyAddressPopup>,private _api: TrackerApiService,public _appContext: ContextService,
    private formBuilder: FormBuilder,private toastr: ToastrService,
    private logger: LoggerService, @Inject(MAT_DIALOG_DATA) public data: any, 
    private gmapsApi?: GoogleMapsAPIWrapper,private mapsAPILoader?: MapsAPILoader,
    private http?:HttpClient) { }
  ngOnInit() {

    this.companySettingsFormVal();
    // this.getaddressdetails();
    this.initializeLocation(this.data?.coords?.latitude,this.data?.coords?.longitude);
      
  }
  ngOnchanges(){
    this.initializeLocation(this.data?.coords?.latitude,this.data?.coords?.longitude);
  }
  initializeLocation(lat?: number, lng?: number) {

    // If no lat/lng → No bias (normal global search)
    if (!lat || !lng) {
      console.log("⚠️ No location bias applied");
      this.autocompleteOptions = {
        strictBounds: false
      };
      return;
    }
  
    const OFFSET = 0.1;
  
    const bounds = new google.maps.LatLngBounds(
      new google.maps.LatLng(lat - OFFSET, lng - OFFSET),
      new google.maps.LatLng(lat + OFFSET, lng + OFFSET)
    );
  
    this.autocompleteOptions = {
      location: new google.maps.LatLng(lat, lng),
      radius: 60000,
      bounds: bounds,
      strictBounds: false,
    };
  
    console.log("✅ Using location:", lat, lng);
  }
  
  

//  getaddressdetails(){
//   this._api.getaddressDetails().subscribe((res:any)=>{
//     console.log(res,"get address");
//     this.addresslistdata = res?.data;
//     this._appContext!.configAddress = res?.data;
//     this.logger.info("UI","get address details",res);
//   },
//   err=>{
//     this.toastr.error(err?.error?.message);
//     this.logger.error("UI","get address details API error",err?.error);
//   }
//   )
//  }
  companySettingsFormVal(){
    let emailregex: RegExp = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
    let mobNumberPattern: RegExp = /^((\\+91-?)|0)?[0-9]{10}$/
    this.companyAddressForm = this.formBuilder.group({
      'address': [null, Validators.required],
      'lat':[null, Validators.required],
      'lon': [null, Validators.required],
      'primary': [false,[]],
     
   });
   
  
  }
 
  get address() {
    return this.companyAddressForm.get('address') as FormControl
  }
  get lat() {
    return this.companyAddressForm.get('lat') as FormControl
  }
  get lon() {
    return this.companyAddressForm.get('lon') as FormControl
  }
  get primary() {
    return this.companyAddressForm.get('primary') as FormControl
  }
 

  @ViewChild("placesRef") placesRef : GooglePlaceDirective;
  handleAddressChange(address: any) {
    console.log(address,"address")
    this.noAddressFound = false;
    this.finaladdrshow = false;
    let addr = address?.name ? address?.name +',':'';
    let final = addr + address.formatted_address;
    this.currentAddres.addr = final;
    this.currentAddres.lat = address.geometry.location.lat();
    this.currentAddres.lon = address.geometry.location.lng();
    this.companyAddressForm.controls['address'].setValue(final);
    this.companyAddressForm.controls['lat'].setValue(this.currentAddres.lat.toString());
    this.companyAddressForm.controls['lon'].setValue(this.currentAddres.lon.toString());
    // placesRef.reset();
  }
  query: string = '';
  finaladdrshow:boolean = false;
  handleInputChange(input: any,placesRef: any): void {
    this.finaladdrshow = true;
    this.query = input.target.value;
    if(placesRef?.place != undefined){
    }
  
    if(this.currentAddres.addr == this.companyAddressForm.value.address){
      this.finaladdrshow = false;
    }else{
        if (input.isTrusted) {
        this.triggerDropdown();
        }
      
    }
    
  }
  
  // Trigger the dropdown manually after paste
  onPaste(event: ClipboardEvent,placesRef): void {
    console.log("paste")
    this.noAddressFound = true;
    this.finaladdrshow = true;
    const inputElement = event.target as HTMLInputElement
    const autocomplete = new google.maps.places.Autocomplete(inputElement);
    google.maps.event.addListener(autocomplete, 'place_changed', () => {
      const place = autocomplete.getPlace();
      // this.invokeEvent(place);
      this.handleAddressChange(place);
    });
  }
   
  // Manually trigger dropdown display
  triggerDropdown(): void {
    if(this.currentAddres?.addr == null || this.currentAddres?.addr == undefined || this.currentAddres?.addr == ""){
      this.finaladdrshow = true;
    }
   
    const inputElement = document.querySelector(
      'input[ngx-google-places-autocomplete]'
    ) as HTMLInputElement;
    if (inputElement) {
      const event = new Event('input', { bubbles: true });
      inputElement.dispatchEvent(event);
    }
  }
  addressconfig(){
    this.loading = true;
    console.log(this.companyAddressForm.value,"this.companyAddressForm.controls")
    this.companyAddressForm.value.primary = this.companyAddressForm.value.primary ? this.companyAddressForm.value.primary:false;
    if(this.companyAddressForm.value.primary == false && this._appContext.configAddress?.length == 0){
     
      this.toastr.error("Please mark one address as primary.")
      this.loading = false;
        return;
    }
    this.addAddressAPI();
  }
  
  addAddressAPI() {

    this.logger.info("UI", "add address req Input", this.companyAddressForm.value);
    this.loading = true;
  
    this._api.addconfigaddress(this.companyAddressForm.value).subscribe(
      (res: any) => {
  
        console.log(res, "config address res");
        this.loading = false;
  
        this.logger.info("UI", "add address response", res);
  
        if (res?.statusCode == 200) {
  
          this.toastr.info(res?.message);
  
          // ✅ Ensure array exists
          if (!this._appContext.configAddress) {
            this._appContext.configAddress = [];
          }
  
          // ✅ If new one is primary → reset others
          if (this.companyAddressForm.value?.primary === true) {
            this._appContext.configAddress.forEach((addr: any) => {
              addr.primary = false;
            });
          }
  
          // ✅ Prepare new address object
          const addAddress = {
            addressId: res?.data?.addressId,
            address: this.companyAddressForm.value.address,
            lat: this.companyAddressForm.value.lat,
            lon: this.companyAddressForm.value.lon,
            primary: this.companyAddressForm.value.primary ? "true" : "false",
            userUUID: this._appContext.currentUser?.userUUID,
            eventUUID: this._appContext.eventData?.eventUUID,
            createdAt: new Date().getTime().toString()
          };
  
          // ✅ ADD (top insert optional)
          this._appContext.configAddress.unshift(addAddress);
  
          // 🔥 IMPORTANT → trigger UI update
          this._appContext.configAddress = [...this._appContext.configAddress];
  
          console.log("✅ Updated configAddress:", this._appContext.configAddress);
  
          // ✅ Reset form
          this.companyAddressForm.reset();
          this.primaryvalue = false;
        }
  
      },
      (err) => {
  
        this.loading = false;
  
        this.toastr.error(err?.error?.message);
  
        this.logger.error("UI", "add address error", {
          data: this.companyAddressForm.value,
          err: err?.error
        });
      }
    );
  }
  editAddress(data,ind){
    this.companyAddressForm.reset();
   
    this.currentindex = ind;
    this.conditionbutton = true;
    this.companyAddressForm.controls['address'].setValue(data?.address);
    this.companyAddressForm.controls['lat'].setValue(data?.lat);
    this.companyAddressForm.controls['lon'].setValue(data?.lon);
    let bval = Boolean(data?.primary)
    console.log(data?.primary,bval,"bval");
    this.companyAddressForm.controls['primary'].setValue(data?.primary);
    console.log(data,"data checking")
console.log(this.companyAddressForm.value,"this.companyAddressForm.value")
    this.currentAddres.addr = data?.address;
    this.currentAddres.lat = data?.lat;
    this.currentAddres.lon = data?.lon;
  if(data?.primary == "true"){
    this.companyAddressForm.controls['primary'].setValue(true);
  }else if(data?.primary == "false"){
    this.companyAddressForm.controls['primary'].setValue(false);
  }
    if(data?.address != ""){
      this.finaladdrshow = false;
    }
  }
 
  
  updateaddressconfig() {
    this.loading = true;
    let updateaddress = this.companyAddressForm.value;
    // 👉 PRIMARY LOGIC ONLY
    if (String(updateaddress.primary) === "true") {
      // Make all others false
      this._appContext?.configAddress.forEach((addr, index) => {
        addr.primary = index === this.currentindex ? "true" : "false";
      });
  
    } else {
  
      // Check if at least one primary exists (excluding current)
      const hasOtherPrimary = this._appContext?.configAddress.some(
        (addr, index) =>
          index !== this.currentindex && String(addr.primary) === "true"
      );
  
      // ❌ Block only if no primary left
      if (!hasOtherPrimary) {
        this.toastr.error("At least one primary address is required");
        this.loading = false;
        return;
      }
  
      // Otherwise allow
      this._appContext.configAddress[this.currentindex].primary = "false";
    }
  
    // 👉 Always allow address update
    updateaddress['addressId'] =
    this._appContext.configAddress[this.currentindex]['addressId'];
  this.logger.info("UI","update config address req input",updateaddress)
    this._api.updateconfigaddress(updateaddress).subscribe(
      (res: any) => {
        this.loading = false;
        this.logger.info("UI","update config address response",res);
        // ✅ Always update address fields
        this._appContext.configAddress[this.currentindex]['address'] = updateaddress.address;
        this._appContext.configAddress[this.currentindex]['lat'] = updateaddress.lat;
        this._appContext.configAddress[this.currentindex]['lon'] = updateaddress.lon;
        const currentEventAddressId = this._appContext?.eventData?.addressId;

        if (this._appContext.configAddress[this.currentindex]['addressId'] === currentEventAddressId) {
          this._appContext.eventData['comAddr'] = updateaddress.address;
          this._appContext.eventData['comLat'] = updateaddress.lat;
          this._appContext.eventData['comLon'] = updateaddress.lon;
        
          console.log("✅ eventData updated (matched addressId)");
        }
        this.companyAddressForm.reset();
        this.conditionbutton = false;

      },
      (err) => {
        this.loading = false;
        this.toastr.error(err?.error?.message);
      }
    );
  }
  canceladdressconfig(){
    this.conditionbutton = false;
    this.companyAddressForm.reset();
    this.primaryvalue = false;
  }
  
  deleteAddress(item, ind) {
    this.loading = true;
  
    // ✅ Case 1: Only one address → block delete
    if (this._appContext.configAddress?.length == 1) {
      this.toastr.error('At least one primary address is required. Please add another address before deleting.');
      this.loading = false;
      return;
    }
  
    // ✅ Case 2: If deleting PRIMARY → block delete (only toast)
    if (String(item?.primary) === "true") {
      this.toastr.error('Please select another primary address before deleting this one.');
      this.loading = false;
      return;
    }
    let del = { addressId: item?.addressId };
  this.logger.info("UI","delete company config address request input",del);
    this._api.deleteconfigaddress(del).subscribe(
      (res: any) => {
        this.loading = false; 
        this._appContext.configAddress.splice(ind, 1);
        this.toastr.success('Address deleted successfully');
        this.logger.info("UI","delete company config address response",res);
      },
      err => {
        this.loading = false;
        this.toastr.error(err?.error?.message || 'Delete failed');
      }
    );
  }
  closeInfo(){
    this.dialogRef.close({events:"closeconfigaddr"})
    let selectedfinalpickupaddressValue = this._appContext.configAddress.filter(option => String(option.primary) == "true");
  this._appContext.selectedpickupaddressValue = selectedfinalpickupaddressValue[0];
  console.log(this._appContext.configAddress,selectedfinalpickupaddressValue,"config address checking")
  }

}


//Company address Popup End