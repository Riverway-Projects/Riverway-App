import { Component, OnInit, ComponentFactoryResolver, Injector, ViewChild, ViewContainerRef, Output } from '@angular/core';
// import { TrackerEventService } from '../service/event.service';
import { EventService } from '../service/event.service';
import { RtcService } from '../service/rtc.service';
import { MarkeriwComponent } from '../markeriw/markeriw.component';
import { ContextService } from '../service/context.service';
import { globalNotification } from '../service/globalnotification.service';
import { LoggerService } from '../service/logger/logger.service';
// import { TrackerEventService } from '../service/tracker-event.service';
import { LocationEventService } from "../service/tracker-location.service";
import * as EventEmitter from 'events';

@Component({
  selector: 'app-marker',
  templateUrl: './marker.component.html',
  styleUrls: ['./marker.component.css']
})

// declare var google: any;

export class MarkerComponent  implements OnInit {
  @ViewChild("markerIWContainer", { read: ViewContainerRef }) markerIWContainer: any;
  @Output() initIW = new EventEmitter();

  div_: any;
  panes: any;
  infowindow_: any;
  infoWindow: any; // Bound to the CustomMarker
  model: any; // Holds the reference to individual elements of InfoWindow bound to this CustomMarker
  userData_: any; // Let's keep track of UserData for this CustomMarker
  map_: any;
  latLng_: any;
  isOpen;
  isSelf = false;
  locationPrev = null;
  infdiv;
  isLocChanged = false;
  panByMarker = null;
  firstMessage = true;
  rtcService;
  lastSeen = new Date();
  locationPrevTS: any;
  newMessageIcon = false;
  ismapidle = true;
  selfUserObj;
  selfUserMarker;
  newMessageCount = 0;
  newGroupMessageCount = 0;
  atcenter = false;

  constructor(private locservice: LocationEventService, private eventService: EventService, private rtc: RtcService,
    private _eventService: EventService,
    private resolver: ComponentFactoryResolver, private injector: Injector,
    private _appContext: ContextService, private _logger: LoggerService, private globalNotification: globalNotification
  ) {
    // super();
  }

  ngOnInit() {
    // console.log(this.markeriw);
    // setTimeout(() => {
    //   this.initCM(this._appContext['currentUser'])
    // }, 3000)
  }


  initCM(location, userData) {
    // this._logger.debug("UI", "Marker Initialize started.", { component: "Marker", userData: userData });

    this.isOpen = false;
    this.rtcService = this.rtc;
    this.map_ = this._appContext.map;
    this.div_ = null;
    userData.isSelf = true;
    if (userData.isSelf) {
      this.isSelf = userData.isSelf;
    }

    let factory = this.resolver.resolveComponentFactory(MarkeriwComponent);
    this.userData_ = userData;

    setTimeout(() => {
      // let marker = this.markerIWContainer.createComponent(factory);
      // const marker = factory.create(this.injector, [], null);
      // marker.instance.initIW(userData);

      // this.initIW.emit(userData);
      // this.infowindow_ = marker.instance.getTtexUserInfowindowContent();
      // this.infoWindow = marker.instance.model;
      console.log("infowindow_  =========== " + this.infowindow_)
    }, 6000)

    if (this.isSelf != true) {
      setInterval(() => {
        if (!this.isLocChanged && this.infdiv != undefined) {
          console.log('Not Received');
          this.infdiv.style = "display:none";
          let data: any = { userUUID: this.userData_['userUUID'], lastSeen: this.lastSeen, changed: true };
          this.eventService.lastSeenSubject.next(data);
        }
        this.isLocChanged = false;
      }, 50000);
    }

    this.locservice.userLocationUpdated(userData['userUUID']).subscribe((location) => {
      console.log(this.userData_['userUUID'], location.userUUID, location);
      if (location['device'] != undefined && this.isSelf == true) {
        if (location['device'].toLowerCase() == "android") {
          this._appContext.stopEmitLocation.next("hello");
        }
      }
      if (this.isSelf == true) return;
      // if(this.isSelf != true) {
      //   let l = JSON.stringify(location);
      //   console.log(l);
      //   $("#livelogs").html(l);
      //   $("#livelogs").show();
      // }
      this.lastSeen = new Date();
      let data: any = { userUUID: this.userData_['userUUID'], lastSeen: this.lastSeen, changed: false };
      this.eventService.lastSeenSubject.next(data);
      if (this.infdiv != undefined) {
        this.infdiv.style = "display:none";
      }
      this.isLocChanged = true;

      try {
        this.onLocationUpdate(location);
        if (this.atcenter == true) {
          this.placeAtCenter();
        }
        if (this.panByMarker == true) {
          if (this.isOpen) {
            this.markerPan(this.latLng_);
          }
          else {
            this.map_.panTo(this.latLng_);   //  error in calling panTo()
          }
        }
      }
      catch (err) {
        this._logger.error("UI", "Marker userLocationUpdated", { component: "Marker", errorMessage: 'Error at Location Update ', userUUID: userData['userUUID'] });
      }
    });

    // this.eventService.userRemovedFor(userData['userUUID']).subscribe((removeUser) => {
    //   this._logger.debug("UI", "User Removed, So Marker Removed", { component: "Marker", userData: removeUser, userUUID: removeUser['userUUID'] });

    //   try {
    //     this.onRemove();
    //   }
    //   catch (err) {
    //     this._logger.error("UI", "Marker userRemovedFor", { component: "Marker", errorMessage: 'Error at Remove', userUUID: removeUser['userUUID'] });
    //   }
    // });

    if (this.isSelf) {
      this.globalNotification.listenAcceptNotification.subscribe(data => {
        if (data['acceptType'] !== 'reject') {
          this.div_.style.zIndex = "10000";
          this.iwClickChat(this);
          this.markerPan(this.latLng_);
        }
      });
    }

    /*
    this.rtc.callRequestListenCM(userData['userUUID']).subscribe((callReq) => {
      this.bringToFront();
      this.panUser();
      this.iwClick(this);
    });

    this.rtc.groupCallListen().subscribe((callReq) => {
      if (this.isSelf) {
        this._appContext.groupCallTimeout = setTimeout(() => {
          this._appContext.groupCallCount++;
          this.infoWindow.model.call_accept_group_rejectPage.setAttribute('style', 'display:none;');
          // this.infoWindow.model.profilePage.setAttribute("style", "display: block;");

          if (this._appContext.groupCallCount > 0) {
            let span = document.createElement('span');
            span.className = "customerMarkerMessage_span";
            span.innerHTML = this._appContext.groupCallCount.toString();

            let i = document.createElement('i');
            i.className = "fas fa-phone";
            $(span).append(i);

            $(this.div_).find('.customMarkerMessage').css('display', 'block');
            $(this.div_).find('.customMarkerMessage').empty().append(span);
          }

          if (callReq.callMode == 'audio')
            $(`.userlist-icons-${this._appContext.currentUser['userUUID'].split('User:')[1]} .phone`).css('display', 'block');
          else
            $(`.userlist-icons-${this._appContext.currentUser['userUUID'].split('User:')[1]} .video`).css('display', 'block');
          this.globalNotification.hideNotification();
        }, 15000); // timeout to miss call.

        // this.div_.style.zIndex = "1";
        // this.iwClickChat(this);
        // this.markerPan(this.latLng_);
      }
    });

    this.rtc.newMessageListenCM(userData['userUUID']).subscribe((callReq) => {
      if (callReq['MsgType'] == "Group") {

        this._logger.debug("UI", "Marker New Group Message Received", { component: "Marker", userUUID: userData['userUUID'] });
        let selfUserMarker = this._appContext.hmark[this._appContext.currentUser['userUUID']];
        selfUserMarker.div_.style.zIndex = "1";

        if (selfUserMarker.infoWindow.model.chatPageGroup.style.display == 'block') {
          selfUserMarker.newGroupMessageCount = 0;
        } else {
          selfUserMarker.newGroupMessageCount++;
        }

        if (selfUserMarker.newGroupMessageCount > 0) {
          let span = document.createElement('span');
          span.className = "customerMarkerMessage_span";
          span.innerHTML = selfUserMarker.newGroupMessageCount.toString();

          let i = document.createElement('i');
          i.className = "fas fa-comment";
          $(span).append(i);

          $("#newMsg").css('display', 'block');
          $(selfUserMarker.div_).find('.customMarkerMessage').css('display', 'block');
          $(selfUserMarker.div_).find('.customMarkerMessage').empty().append(span);
          $(`.userlist-icons-${this._appContext.currentUser['userUUID'].split('User:')[1]} .message`).css('display', 'block');
        }

      } else {
        this._logger.debug("UI", "Marker New Message Received", { component: "Marker", userUUID: userData['userUUID'] });

        // if (this.firstMessage) {
        this.bringToFront();
        // this.panUser();
        // this.iwClick(this);
        // this.firstMessage = false;
        // } else {
        this.newMessageIcon = true;
        $("." + userData['userUUID'].split('User:')[1]).css('display', 'block');

        if (this.infoWindow.model.chatPage.style.display == 'block') {
          this.newMessageCount = 0;
        } else {
          this.newMessageCount++;
        }

        if (this.newMessageCount > 0) {
          let span = document.createElement('span');
          span.className = "customerMarkerMessage_span";
          span.innerHTML = this.newMessageCount.toString();

          let i = document.createElement('i');
          i.className = "fas fa-comment";
          $(span).append(i);

          $(".customMarker .customMarkerMessage-" + this.userData_['userUUID'].split('User:')[1]).css('display', 'block');
          $(".customMarker .customMarkerMessage-" + this.userData_['userUUID'].split('User:')[1]).empty().append(span);
          $("#newMsg").css('display', 'block');
          $(`.userlist-icons-${this.userData_['userUUID'].split('User:')[1]} .message`).css('display', 'block');
        }
      }
    });
    */

    this.map_.addListener('drag', function (e) {
      this.panByMarker = false;
    }.bind(this));

    // this.eventService.userDetailUpdatedFor(userData['userUUID']).subscribe((updateUser) => {
    //   this.userUpdated(updateUser);
    // });

    this._appContext.selfuserupdated.subscribe((updateUser) => {
      if (updateUser == undefined || updateUser == undefined) return;
      console.log(updateUser);
      this.userUpdated(updateUser);
    });

    this.eventService.panToUserSubject.subscribe((data: any) => {
      if (data.userUUID == this.userData_['userUUID']) {
        this.panByMarker = true;
        this.bringToFront();
        this.panUser();
        if (data.openMessage) {
          this.iwClick(this);
          $('.team_chat_view').click();
        }
      }
      else {
        this.panByMarker = false;

        if (this.div_)
          this.div_.style.zIndex = "10000";
      }
    });

    if (location) {
      // this.setMap(this.map_);
      this.setPosition(new google.maps.LatLng(location['latLng']['lat'], location['latLng']['lng']));
    }

    if (userData['lastLoc']) {
      // this.setMap(this.map_);
      let lastlocJson = JSON.parse(userData['lastLoc']);
      // console.log(lastlocJson)
      this.map_.setCenter(new google.maps.LatLng(lastlocJson['lat'], lastlocJson['lng']))
    }

    this.map_.addListener('zoom_changed', function () {
      if (this.div_ != undefined)
        this.div_.style.transition = '0s';
      this.ismapidle = false;
    }.bind(this));

    this.map_.addListener('idle', function () {
      this.ismapidle = true;
    }.bind(this));

    this.map_.addListener('center_changed', function () {
      if (this.div_ != undefined)
        this.div_.style.transition = '0s';
      this.ismapidle = false;
    }.bind(this));

    this._logger.debug("UI", "Marker Initialize Complete", { component: "Marker", userUUID: this.userData_['userUUID'] });
  }

  userUpdated(updateUser) {
    this._logger.debug("UI", "Marker User Detail Updated", { component: "Marker", userUUID: updateUser['userUUID'], userData: updateUser });
    this.div_.getElementsByTagName('img')[0].src = 'assets/img/user-prof-pic.png';
    try {
      if (updateUser['userimg'] && updateUser['userimg'] != "") {
        let img = this.sanitizeImage(updateUser['userimg']);
        this.div_.getElementsByTagName('img')[0].src = img;
      }
    }
    catch (err) {
      this._logger.error("UI", "Marker userDetailUpdatedForCM", { component: "Marker", errorMessage: 'Error', userUUID: updateUser['userUUID'] });
    }
  }

  setAtCenter() {
    this.atcenter = true;
  }

  bringToFront() {
    $("#customMarker").css('z-index', 0);
    if (this.div_)
      this.div_.style.zIndex = "10000";
  }

  // draw() {
  //   var projection, point;

  //   // setTimeout(() => {
  //   if (this.div_ && (projection = this.getProjection()) && (point = projection.fromLatLngToDivPixel(this.latLng_))) {
  //     //  console.log('drawn for:',this.latLng_);
  //     this.div_.style.left = point.x - 0 + 'px';
  //     this.div_.style.top = point.y - 0 + 'px';
  //   } else {
  //     this._logger.error("UI", "Marker draw", {
  //       component: "Marker", userUUID: this.userData_['userUUID'],
  //       errorMessage: "WARNING: CustomMarker draw is called before initialization!"
  //     });
  //   }
  //   // }, 7000)
  // };

  locationupdated(location) {
    if (location['device'] != undefined && this.isSelf == true) {
      if (location['device'].toLowerCase() == "android") {
        this._appContext.stopEmitLocation.next("hello");
      }
    }
    // if(this.isSelf != true) {
    //   let l = JSON.stringify(location);
    //   console.log(l);
    //   $("#livelogs").html(l);
    //   $("#livelogs").show();
    // }
    this.lastSeen = new Date();
    let data: any = { userUUID: this.userData_['userUUID'], lastSeen: this.lastSeen, changed: false };
    this.eventService.lastSeenSubject.next(data);
    if (this.infdiv != undefined) {
      this.infdiv.style = "display:none";
    }
    this.isLocChanged = true;
    try {
      // this.onLocationUpdate(location);

      if (this.panByMarker == true) {
        if (this.isOpen) {
          this.markerPan(this.latLng_);
        } else {
          this.map_.panTo(this.latLng_);
        }
      }
    }
    catch (err) {
      this._logger.error("UI", "UnExcepted error in Marker.component.ts inside locationupdated( )",
        { errorMessage: 'Error at Location Update ', currentUser: this._appContext['currentUser'] });
    }
  }

  panUser() {
    this._logger.debug("UI", "Marker panTo User", { component: "Marker", clientFunction: "panUser", userUUID: this.userData_['userUUID'] });

    if (this.isOpen) {
      this.markerPan(this.latLng_);
    }
    else {
      this.map_.setZoom(12);
      this.map_.panTo(this.latLng_);
    }
  }

  sanitizeImage(image) {
    return 'data:image/jpg;base64,' + image;
  }

  // onAdd() {
  //   try {
  //     setTimeout(() => {
  //       this._logger.debug("UI", "Marker onAdd Function Started.", { component: "Marker", clientFunction: "onAdd", userUUID: this.userData_['userUUID'] });

  //       $(".user_profile").hide();

  //       this.div_ = document.createElement('div');
  //       if (this.isSelf) {
  //         this.div_.className = "customMarkerSelf";
  //       }
  //       else {
  //         this.div_.className = "customMarker customMarker-" + this.userData_['userObject']['userUUID'].split('User:')[1];
  //       }
  //       var img = document.createElement('img');
  //       var infdiv = document.createElement('div');
  //       infdiv.className = "customMarkerInf";
  //       var msgdiv = document.createElement('div'); // to show new notification
  //       msgdiv.className = "customMarkerMessage customMarkerMessage-" + this.userData_['userObject']['userUUID'].split('User:')[1];
  //       this.infdiv = infdiv;
  //       img.src = this.userData_['userObject'].userimg ? this.sanitizeImage(this.userData_['userObject'].userimg) : "assets/img/user-prof-pic.png";
  //       $(img).css({ "width": "60px", "border-radius": "50%", "border": "6px solid blue" });

  //       var marker_img = document.createElement('img');
  //       marker_img.src = "assets/img/marker_img.png";
  //       marker_img.style.width = "110px";
  //       this.div_.style.display = 'none';
  //       this.div_.style.position = 'absolute';
  //       // this.div_.appendChild(marker_img);
  //       this.div_.appendChild(img);
  //       this.div_.appendChild(infdiv);
  //       this.div_.appendChild(msgdiv);
  //       this.div_.infowindow_ = this.infowindow_;
  //       this.div_.appendChild(this.infowindow_);
  //       var me = this;

  //       //to hide on click of close icon in InfoWindow
  //       $(this.infowindow_).find('.teambox_edit_close').click((e) => {
  //         // this.infowindow_.querySelector('.teambox_edit_close').addEventListener('click', (e) => {
  //         e.preventDefault();
  //         $(".chat_box").on("click", function () {
  //           $(".chat_box").css('z-index', 0);
  //           $(this).css('z-index', 1);
  //         })

  //         if (me.infowindow_.style.display == "block") {
  //           me.isOpen = false;
  //           me.infowindow_.style.display = "none";
  //           me.infoWindow.model.profilePage.setAttribute('style', 'display:none;');
  //           me.infoWindow.model.chatPage.setAttribute('style', 'display:none;');
  //           me.infoWindow.model.call_accept_rejectPage.setAttribute('style', 'display:none');
  //           me.infoWindow.model.videoPage.setAttribute('style', 'display:none');
  //           me.infoWindow.model.audioPage.setAttribute('style', 'display:none');
  //           me.infoWindow.model.chatPageGroup.setAttribute('style', 'display:none;');
  //           me.infoWindow.model.videoPageGroup.setAttribute('style', 'display:none;');
  //           me.infoWindow.model.audioPageGroup.setAttribute("style", "display:none;");

  //           // $("body").removeClass('bodynone');

  //           if (window.matchMedia('(max-width: 767px)').matches) {
  //             $('a.location_pin').css('display', 'flex');
  //           }
  //         } else {
  //           me.isOpen = true;
  //           me.infowindow_.style.display = "block";

  //           me.infoWindow.model.profilePage.setAttribute('style', 'display:block;');
  //           me.infoWindow.model.chatPage.setAttribute('style', 'display:none;');
  //           me.infoWindow.model.call_accept_rejectPage.setAttribute('style', 'display:none');
  //           me.infoWindow.model.videoPage.setAttribute('style', 'display:none');
  //           me.infoWindow.model.audioPage.setAttribute('style', 'display:none');
  //           me.infoWindow.model.chatPageGroup.setAttribute('style', 'display:none;');
  //           me.infoWindow.model.videoPageGroup.setAttribute('style', 'display:none;');
  //           me.infoWindow.model.audioPageGroup.setAttribute("style", "display:none;");

  //           me._appContext.groupCallCount = 0;
  //           $(me.div_).find('.customMarkerMessage').css('display', 'none');
  //           $(`.userlist-icons-${me._appContext.currentUser['userUUID'].split('User:')[1]} .phone`).css('display', 'none');
  //           $(`.userlist-icons-${me._appContext.currentUser['userUUID'].split('User:')[1]} .video`).css('display', 'none');

  //           me.markerPan(me.latLng_);
  //         }

  //         google.maps.event.trigger(me, "click");
  //       })

  //       this.infowindow_.style.display = "none";

  //       this.panes = this.getPanes();
  //       this.panes.overlayLayer.appendChild(this.div_);
  //       this.panes.overlayMouseTarget.appendChild(this.div_);
  //       google.maps.event.addDomListener(img, 'click', function (event) {

  //         $(".chat_box").on("click", function () {
  //           $(".chat_box").css('z-index', 0);
  //           $(this).css('z-index', 1);
  //         })

  //         if (me.infowindow_.style.display == "block") {
  //           me.isOpen = false;
  //           me.infowindow_.style.display = "none";
  //           me.infoWindow.model.profilePage.setAttribute('style', 'display:none;');
  //           me.infoWindow.model.chatPage.setAttribute('style', 'display:none;');
  //           me.infoWindow.model.call_accept_rejectPage.setAttribute('style', 'display:none');
  //           me.infoWindow.model.videoPage.setAttribute('style', 'display:none');
  //           me.infoWindow.model.audioPage.setAttribute('style', 'display:none');
  //           me.infoWindow.model.chatPageGroup.setAttribute('style', 'display:none;');
  //           me.infoWindow.model.videoPageGroup.setAttribute('style', 'display:none;');
  //           me.infoWindow.model.audioPageGroup.setAttribute("style", "display:none;");

  //         } else {
  //           me.isOpen = true;
  //           me.infowindow_.style.display = "block";

  //           me.infoWindow.model.profilePage.setAttribute('style', 'display:block;');
  //           me.infoWindow.model.chatPage.setAttribute('style', 'display:none;');
  //           me.infoWindow.model.call_accept_rejectPage.setAttribute('style', 'display:none');
  //           me.infoWindow.model.videoPage.setAttribute('style', 'display:none');
  //           me.infoWindow.model.audioPage.setAttribute('style', 'display:none');
  //           me.infoWindow.model.chatPageGroup.setAttribute('style', 'display:none;');
  //           me.infoWindow.model.videoPageGroup.setAttribute('style', 'display:none;');
  //           me.infoWindow.model.audioPageGroup.setAttribute("style", "display:none;");

  //           $("." + this.userData_['userObject']['userUUID'].split('User:')[1]).css('display', 'none');

  //           me._appContext.groupCallCount = 0;
  //           $(me.div_).find('.customMarkerMessage').css('display', 'none');
  //           $(`.userlist-icons-${me._appContext.currentUser['userUUID'].split('User:')[1]} .phone`).css('display', 'none');
  //           $(`.userlist-icons-${me._appContext.currentUser['userUUID'].split('User:')[1]} .video`).css('display', 'none');

  //           me.markerPan(me.latLng_);
  //           // $("body").addClass('bodynone');
  //           if (window.matchMedia('(max-width: 767px)').matches) {
  //             // $('a.location_pin').css('display', 'none');
  //           }
  //         }

  //         google.maps.event.trigger(me, "click");
  //       }.bind(this));
  //     }, 6000)
  //   } catch (error) {
  //     this._logger.error("UI", "Angular exception handler inside onAdd() in merker.component", error, this._appContext.currentUser);
  //   }
  // }

  iwClick(me) {
    this._logger.debug("UI", "Marker info window clicked", { component: "Marker", clientFunction: "iwClick", userUUID: this.userData_['userUUID'] });
    if (!this.isOpen) {
      if (me.infowindow_.style.display == "block") {
        me.isOpen = false;
        me.infowindow_.style.display = "none";
      } else {
        $("." + this.userData_['userUUID'].split('User:')[1]).css('display', 'none');
        me.isOpen = true;
        me.infowindow_.style.display = "block";
        me.markerPan(me.latLng_);
      }

      google.maps.event.trigger(me, "click");
    }
  }

  iwClickChat(me) {
    this._logger.debug("UI", "SelfMarker info window clicked", { component: "Marker", clientFunction: "iwClickChat", userUUID: this.userData_['userUUID'] });

    if (!this.isOpen) {
      me.isOpen = true;
      me.infowindow_.style.display = "block";
      me.markerPan(me.latLng_);
      google.maps.event.trigger(me, "click");
    }
  }

  onRemove() {
    this._logger.debug("UI", "Marker onRemove", { component: "Marker", clientFunction: "onRemove", userUUID: this.userData_['userUUID'] });

    this.div_.parentNode.removeChild(this.div_);
    this.div_ = null;
  };

  addInfoWindow(map) {
    this._logger.debug("UI", "Marker addInfoWindow", { component: "Marker", clientFunction: "addInfoWindow", userUUID: this.userData_['userUUID'] });

    this.infowindow_.close();
    this.infowindow_.open(map, this);
  }

  onLocationUpdate(location) {
    // if (!this.getMap()) {
    //   this.setMap(this.map_);
    // }
    if (this.locationPrev) {
      if ((this.locationPrev['latitude'] == location['coords']['latitude']) && (this.locationPrev['longitude'] == location['coords']['longitude'])) {
        this.div_.style.transition = '0s';
      }
      else {
        if (this.ismapidle == true) {
          this.div_.style.transition = this.setTransitionTime(location);
        }
        else {
          this.div_.style.transition = '0s';
        }
      }
    }
    this.locationPrev = location['coords'];
    this.locationPrevTS = new Date();
    // console.log('Setting position',location.userUUID,location['latLng']);
    this.setPosition(new google.maps.LatLng(location['coords']['latitude'], location['coords']['longitude']));
  }

  setTransitionTime(location) {
    return '3s';
    if (this.locationPrevTS != undefined && location['currentTS'] != undefined) {

      let nowt = new Date();
      let timegap = Math.abs(this.locationPrevTS.getTime() - nowt.getTime());
      console.log(timegap);
      if (timegap < 0 || timegap > 3000) {
        return '1s';
      } else {

        timegap = timegap / 1000;
        let timegapstr = timegap.toFixed(1).trim();
        // if(timegapstr.startsWith('0.') == true) {
        //
        //    timegapstr = timegapstr.substring(1,timegapstr.length) + 's';
        //    console.log(timegapstr);
        // }
        // else {
        timegapstr = timegapstr + 's';
        // }
        console.log(timegapstr);
        return timegapstr;
      }
    }
    return '1.3s';

  }

  getPosition() {
    return this.latLng_;
  };

  setPosition(latLng_) {
    this.latLng_ = latLng_;
    // if (this.getMap()) { // is the marker added to the map
    //   this.draw(); // FORCE Re-Drawing the marker for the new location
    // }
    // this.setMap(this.map_);
    // this.infoWindow.setPosition(latLng_);
  };

  markerPan = function (latLng) {
    this._logger.debug("UI", "Marker markerPan", { component: "Marker", clientFunction: "markerPan", userUUID: this.userData_['userUUID'] });

    var center = latLng; // a
    // console.log(center);
    var offsetX = 0.43; // move center one half map width left
    var offsetY = 0.28; // move center one quarter map height down
    var span = this.map.getBounds().toSpan(); // a latLng - # of deg map
    var newCenter = {
      lat: center.lat() + span.lat() * offsetY,
      lng: center.lng() + span.lng() * offsetX
    };
    this.map.panTo(newCenter);
  };

  getCMInfoWindow() {
    return this.infoWindow;
  }

  placeAtCenter() {
    //  console.log("placeatcenter",this.latLng_);
    this.map_.setZoom(17);
    this.map_.panTo(this.latLng_);
  }

  panAndDisplayIW() {
    this._logger.debug("UI", "Marker panAndDisplayIW", { component: "Marker", clientFunction: "panAndDisplayIW", userUUID: this.userData_['userUUID'] });

    this.bringToFront();
    this.panUser();
    this.iwClick(this);
  }

}
