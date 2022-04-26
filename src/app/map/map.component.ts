import {
  Component, Injectable, OnInit, Sanitizer, HostBinding, Input, ComponentFactoryResolver,
  Injector, HostListener, ViewChild, ElementRef, Output, EventEmitter, ViewContainerRef
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

import { ContextService } from "../service/context.service";
import { LoggerService } from '../service/logger/logger.service';
import { TrackerApiService } from '../service/tracker-api.service';
import { EventService } from '../service/event.service';
// import { TrackerEventService } from '../service/tracker-event.service';
// import { createGroupService } from '../service/creategroup.service';
import { LocationService } from '../service/location.service';
import { LocationemitService } from '../service/locationemit.service';
import { LocationEventService } from "../service/tracker-location.service";

import * as $ from 'jquery';
import { MarkerComponent } from '../marker/marker.component';

import { environment } from '../../environments/environment';










// declare var openLinkChrome: any;
// declare var openLinkFirefox: any;
declare var android: JavaScriptInterface;

interface JavaScriptInterface {
  statLocationStreaming(token, userid, eventid),
  stopLocationStreaming()
}

@Injectable()
export class createGroupService {

  @Output() change: EventEmitter<boolean> = new EventEmitter();
  @ViewChild("chatContainer", { read: ViewContainerRef }) chatContainer: any;
  show() {
    this.change.emit(true);
  }
}


@Component({
  selector: 'app-google-map',
  templateUrl: './map.component.html',
  styleUrls: ['./map.component.scss', './style-iw.css']
})
export class MapComponent {
  @Input('device') device: boolean = false;
  @Output() hide = new EventEmitter<boolean>();
  @Output() initMarker = new EventEmitter<any>();

  @ViewChild('map') mapRef: ElementRef;
  @ViewChild("markerContainer", { read: ViewContainerRef }) markerContainer: any;

  marker: any;
  zoom: number;

  eventObj: any;
  userObj: any;
  locationupdateid;
  androidtimer: any;
  hmark = {};
  bounds = null;
  directions;
  token;
  // searchText;
  apiURL;
  alertDict = {};

  first: Boolean = true;
  display: Boolean = true;
  showTip: Boolean = false;
  errorval: Boolean = false;
  errorFlag: Boolean = true;
  showMarker: Boolean = false;
  showCreate: Boolean = false;
  androidloc: Boolean = false;

  public map: google.maps.Map;
  lobservable: any;
  infowindow: any;

  @HostBinding('class.is-open')
  isOpen = false;


  constructor(private _api: TrackerApiService, public sanitizer: Sanitizer,
    private _appContext: ContextService, 
    private _logger: LoggerService, private _sanitizer: DomSanitizer,
    private resolver: ComponentFactoryResolver, private injector: Injector,
    private emitservice: LocationemitService, public createGroupService: createGroupService,
    private _locationservice: LocationService, private locservice: LocationEventService,
    private trackerEventService: EventService, private _event: EventService,
  ) {

    this._appContext['lastandroidUpdatedTime'] = 0;
    this.eventObj = this._appContext.eventData;
    this.userObj = this._appContext.currentUser;
    this.token = this._appContext.socketToken;
    console.log(this.token,"this.token")
    this.apiURL = environment.apiURL;

    if (this.eventObj && !this.eventObj['eventName']) {
      $('#map').css('display', 'none');
      this.showCreate = true;
    }

    this._appContext.tipScreenTrigger.subscribe((data) => {
      if (data == "hide") {
        this.showTip = false;
      }
      else if (data == "show") {
        this.showTip = true;
      }
    });
    this.lobservable = this._locationservice.getObservable();

    this.trackerEventService.publishGfAg(this._appContext.currentUser['userUUID']).subscribe((data) => {
      console.log(data);
      this.trackerEventService.publishGF(data);
    });
  }




  // ngOnInit() {
  /* 
  $('#appsrc').click(function () {
    document.getElementsByClassName('floating_msg_bg')[0].setAttribute('style', 'display: none;');
  });

  document.getElementById('join_team_modal').addEventListener('click', function (e) {
    $("#join_team_modal").css("display", "none");
  }.bind(this));
*/

  /*
  let zoom = localStorage.getItem('cZoom'); // store the current zoom level in LS.

  var mapOptions = {
    zoom: parseInt(zoom) || 12,
    enableHighAccuracy: false,
    timeout: 10000,
    maximumAge: 0,
    streetViewControl: false,
    clickableIcons: false,
    mapTypeControl: false,
    center: new google.maps.LatLng(13.0827, 80.2707),
    zoomControl: true,
    zoomControlOptions: {
      position: google.maps.ControlPosition.RIGHT_CENTER
    },
  };
  this._logger.debug("UI", "Google Map Options", { component: "Map", googleMapsOptions: mapOptions, clientFunction: "ngOnInit" });

  this.map = new google.maps.Map(document.getElementById('map'), mapOptions);
  this._appContext['googleMap'] = this.map;

  google.maps.event.addListener(this.map, 'zoom_changed', (event) => {
    localStorage.setItem('cZoom', this.map.getZoom().toString());
  });

  google.maps.event.addListener(this.map, 'center_changed', () => {
    // this._appContext.mapCenter[0] = this.map.getCenter().lat();
    // this._appContext.mapCenter[1] = this.map.getCenter().lng();
  });
  */

  // }

  location: Object = { lat: 13.0827, lng: 80.2707 };

  ngAfterViewInit() {
    // setTimeout(() => {
    /*this.map = new google.maps.Map(this.mapRef.nativeElement, {
      zoom: 17,
      streetViewControl: false,
      mapTypeControl: false,

      // zoom,
      // minZoom: zoom - 3,
      // maxZoom: zoom + 3,
      // restriction: {
      //   latLngBounds: {
      //     north: -10,
      //     south: -40,
      //     east: 160,
      //     west: 100,
      //   },
      // },

      // heading: 90,
      // center: this.location,
      // mapTypeId: 'terrain' // 'satellite', 'hybrid', 'terrain', 'roadmap'(Default)
    });*/
    // this.marker = new google.maps.Marker({
    //   position: this.location,
    //   map: this.map
    // });

    // var src = 'https://developers.google.com/maps/documentation/javascript/examples/kml/westcampus.kml';
    var src = 'https://www.google.com/maps/d/u/0/kml?forcekml=1&mid=1SWabjfZmN6bHHcBOkwieBZupusIrwhiL';

    // var kmlLayer = new google.maps.KmlLayer(src, {
    //   suppressInfoWindows: false,
    //   preserveViewport: true,
    //   map: this.map
    // });

    // var kmlLayer = new google.maps.KmlLayer({
    //   url: 'https://www.google.com/maps/d/u/0/kml?forcekml=1&mid=1SWabjfZmN6bHHcBOkwieBZupusIrwhiL'
    // });
    // kmlLayer.setMap(this.map);


    // google.maps.event.addListener(kmlLayer, 'defaultviewport_changed', function () {
    //   var bounds = kmlLayer.getDefaultViewport();
    //   this.map.setCenter(bounds.getCenter());
    // });

    // }, 2000)
    // }







    // ngOnInit() {
    this._logger.debug("UI", "Initialize Map Component", { component: "Map", });

    this.createGroupService.change.subscribe(isOpen => {
      this.showCreate = false;
      setTimeout(() => {
        this.showCreate = isOpen;
      }, 1);
    });

    $('#appsrc').click(function () {
      document.getElementsByClassName('floating_msg_bg')[0].setAttribute('style', 'display: none;');
    });

    // this._appContext.markerTrigger.subscribe((response) => {
    //   if (response == 'show' && !this.showMarker) {
    //     this.showMarker = true;
    //   }
    // });

    // document.getElementById('join_team_modal').addEventListener('click', function (e) {
    //   $("#join_team_modal").css("display", "none");
    // }.bind(this));

    let zoom = localStorage.getItem('cZoom'); // store the current zoom level in LS.
    var mapOptions = {
      zoom: parseInt(zoom) || 15,
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 0,
      streetViewControl: false,
      clickableIcons: false,
      mapTypeControl: false,
      center: new google.maps.LatLng(13.0827, 80.2707), // Default latitude-longtitude points to chennai.     (banglore =>  12.9955039,77.6846847 )
      zoomControl: true,
      zoomControlOptions: {
        position: google.maps.ControlPosition.RIGHT_CENTER
      },
    };
    //      this._logger.debug(2002, "Google Map Options", { component: "Map", googleMapsOptions: mapOptions, clientFunction: "ngOnInit" });

    this.map = new google.maps.Map(this.mapRef.nativeElement, mapOptions);
    this._appContext.map = this.map;

    google.maps.event.addListener(this.map, 'zoom_changed', (event) => {
      localStorage.setItem('cZoom', this.map.getZoom().toString());
    });

    google.maps.event.addListener(this.map, 'center_changed', () => {
      this._appContext.mapCenter[0] = this.map.getCenter().lat();
      this._appContext.mapCenter[1] = this.map.getCenter().lng();
    });

    this._appContext.panAllUsers.subscribe((panusers) => {
      if (panusers == "pan") {
        this._logger.debug("UI", "PanAllUsers Subscribe", { component: "Map", clientFunction: "ngOnInit" })
        this.panAllUsersInMap();
      }
    });
    /*
    this._appContext.makeRTCListen.subscribe((rtcData: any) => {
      this._logger.debug("UI", "makeRTCListen Subscribe", { component: "Map", clientFunction: "ngOnInit" })

      if (rtcData) {
        switch (rtcData.callType) {
          case "audio": {
            let customMInstance = this._appContext.hmark[rtcData.userUUID];
            customMInstance.panAndDisplayIW();
            let infowinInstance = customMInstance.getCMInfoWindow();
            infowinInstance.makeAudioCall(rtcData.userUUID);
            break;
          }
          case "video": {
            let customMInstance = this._appContext.hmark[rtcData.userUUID];
            customMInstance.panAndDisplayIW();
            let infowinInstance = customMInstance.getCMInfoWindow();
            infowinInstance.makeVideoCall(rtcData.userUUID);
            break;
          }
          case "chat": {
            let customMInstance = this._appContext.hmark[rtcData.userUUID];
            customMInstance.panAndDisplayIW();
            let infowinInstance = customMInstance.getCMInfoWindow();
            infowinInstance.makeChat();
            break;
          }
          default: {
            console.log("undefined call type");
            break;
          }
        }
      }
    });
    */

    this._event.userAdded().subscribe((newUser: any) => {
      if (newUser['userObject']['userUUID'] != this.userObj.userUUID && !this._appContext.hmark[newUser['userObject']['userUUID']]) {
        this._logger.debug("UI", "New User Added to the group.", { newUser: newUser, component: "Map" });
        newUser['eventObject'] = this.eventObj;
        let marker = this.createCM(null, newUser);
        this._appContext.hmark[newUser['userObject']['userUUID']] = marker;
        this._appContext.userDict[newUser['userObject']['userUUID']] = newUser['userObject'];
      }
    }, error => {
      this._logger.debug("UI", "New User Added Error", { component: "Map" });
    });

    this._event.userRemoved().subscribe((removeUser: any) => {
      this._logger.debug("UI", "Removed User", { removeUser: removeUser, component: "Map" });
      delete this._appContext.hmark[removeUser['userObject']['userUUID']];
      delete this._appContext.userDict[removeUser['userObject']['userUUID']];
    });

    this._event.userDetailUpdated().subscribe((updatedDet) => {
      if (updatedDet['userUUID'] == this.userObj['userUUID']) {
        this._logger.debug("UI", "Received User Details Update", { updatedUserDet: updatedDet, component: "Map" });
        this.userObj = updatedDet;
      }
      this._appContext.userDict[updatedDet['userUUID']] = updatedDet;
    });

    this._event.eventUpdated().subscribe((updatedEventDetails: any) => {
      if (updatedEventDetails['eventUUID'] == this.eventObj['eventUUID']) {
        this._logger.debug("UI", "Received Event Details Change", { updatedEventDetails: updatedEventDetails, component: "Map" });
        this._appContext.eventName.next(updatedEventDetails);
      }
    });



    this._api.getAllUsers(this._appContext.eventData['eventUUID']).subscribe((users) => {
      let userList = users['usersData'];
      this._logger.debug("UI", "Get All Users Response Data:", { component: "Map", userList: userList });

      for (let user in userList) {
        if (userList[user]['userUUID'] != this.userObj['userUUID']) {
          var sdata = { eventId: this._appContext.eventData['eventUUID'], userUUID: userList[user]['userUUID'], eventName: this._appContext.eventData['eventName'], userName: userList[user]['userName'], source: "web" }
          if (this._appContext.iotadmin == true) {
            this.locservice.userEventsSubscribe(sdata);
            this._event.userEventsSubscribe(sdata);
          }
          let latLng1 = null;
          if (userList[user]['lastLoc'] && !this.errorval) {
            let lastLoc = JSON.parse(userList[user]['lastLoc']);
            latLng1 = { latLng: { lat: lastLoc['lat'], lng: lastLoc['lng'] } };
            let marker = this.createCM(latLng1, { userObject: userList[user], sanitizer: this._sanitizer });
            this._appContext.hmark[userList[user]['userUUID']] = marker;
          }
          else {
            let marker = this.createCM(null, { userObject: userList[user], sanitizer: this._sanitizer });
            this._appContext.hmark[userList[user]['userUUID']] = marker;
          }

        }
        this._appContext.userDict[userList[user]['userUUID']] = userList[user];
      }
      this._appContext.userListUpdated.next(userList);

    })


    this._appContext.stopEmitLocation.subscribe((data) => {
      if (data == "") return;
      clearInterval(this.locationupdateid);
      this._appContext.lastandroidUpdatedTime = new Date().getTime();
      this._logger.debug("UI", "Stop Emitting Location: Android Location Received", { component: "Map" })
    });

    if (this.userObj['userName'] && this.eventObj['eventName']) {
      $('#map').css('display', 'block');
      //  if(!this.device){
      this.userMapSocketLoad(this.eventObj, this.userObj);
      //}
      this.showCreate = false;
    }
    this.drawEventMarker();

    // this.locservice.locationInit();
  }

  dialogMaximized(event) {
    let isMaximized = event.maximized;
    $(".member_log").toggle();
  }

  close() {
    this.hide.emit(true);
  }


  panAllUsersInMap() {
    this._logger.debug("UI", "panAllUserInMap function", { component: "Map", clientFunction: "panAllUsersInMap" })
    console.log('Pan All Users In Map Called');
    var bounds = new google.maps.LatLngBounds();
    let offset = 0.1;
    for (var key in this._appContext.hmark) {
      if (this._appContext.hmark[key].latLng_ != undefined) {
        bounds.extend(this._appContext.hmark[key].latLng_);
      }
    }
    var center = bounds.getCenter();
    bounds.extend(new google.maps.LatLng(center.lat() + offset, center.lng() + offset));
    bounds.extend(new google.maps.LatLng(center.lat() - offset, center.lng() - offset));
    this.bounds = bounds;
    this.map.fitBounds(bounds);
  }


  initMap() {
    if (this.userObj['deviceId'] != undefined) {
      this._logger.debug("UI", "User Has a Device,Not Emitting, Not plotting self marker", { component: "Map" });
      console.log(this.userObj);
      //  let lastLoc = JSON.parse(this.userObj['lastLoc']);
      let latLng1 = null;
      if (this.userObj['lastLoc'] != undefined) {
        let lastLoc = JSON.parse(this.userObj['lastLoc']);
        latLng1 = { latLng: { lat: lastLoc['lat'], lng: lastLoc['lng'] } };
        console.log(latLng1);
      }
      let marker = this.createCM(latLng1, { userObject: this.userObj, sanitizer: this._sanitizer });
      this._appContext.hmark[this.userObj['userUUID']] = marker;
      return;
    }
    if (navigator.geolocation) {
      this._logger.debug("UI", "Navigator Geolocation Allowed", { component: "Map" });
      this.lobservable.subscribe((pos) => this.success(pos), this.error.bind(this));

    } else {
      this._logger.error("UI", "Navigator Geolocation Not Allowed/Not Present", { component: "Map" });
      alert("Geolocation is not supported by this browser.");
    }

  }


  success(location) {
    console.log("++++++success");
    this._logger.debug("UI", "Received Self User Location Successfully.", { clientFunction: "success", component: "Map", latLng: { lat: location.coords.latitude, lng: location.coords.longitude } });
    this.first = false;
    this.errorFlag = true;
    let latLng1 = { latLng: { lat: location.coords.latitude, lng: location.coords.longitude }, userUUID: this.userObj['userUUID'] };
    let latLng = new google.maps.LatLng(location.coords.latitude, location.coords.longitude);
    // console.log(this.markerComponent);
    this.map.setCenter(latLng);

    let marker = this.createCM(latLng1, { userObject: this.userObj, sanitizer: this._sanitizer, isSelf: true });
    this._appContext.hmark[this.userObj['userUUID']] = marker;

    this.initMarker.emit({ latitudeLongitude: latLng1, userObject: this.userObj, sanitizer: this._sanitizer, isSelf: true });
    //this.sendUserLocationOnInterval();
    this.emitservice.start();
    // if(this.userObj.hasOwnProperty('androidCheck'))
    // {
    //   if(!this.userObj['androidCheck']) {
    //     this._logger.debug(2016, "Check if device is android", { clientFunction:"success", component: "Map"});
    //     this.androidCheck();
    //   }
    // }
    // else {
    // this._logger.debug(2016, "Check if device is android", { clientFunction:"success", component: "Map"});
    this.androidCheck();
    this._appContext.currentlocation.next(location);
    // }
    // if(this._appContext.isAndroid) {
    //   this._logger.debug(2017, "Web to Android Trigger to Stream Location through Android App", { clientFunction:"success", component: "Map"});
    //   android.statLocationStreaming(this._appContext.socketToken, this.userObj['userUUID'], this.eventObj['eventUUID']);
    // }
  }



  androidCheck() {
    var ua = navigator.userAgent.toLowerCase();
    var isAndroid = ua.indexOf("android") > -1; //&& ua.indexOf("mobile");
    if (isAndroid) {
      // this.sendUserLocationOnInterval();
      this._appContext.isAndroid = true;
      // let ans = confirm("Stream location through QT Companion App. Press 'ok' button to continue.");

      let userObj = this._appContext.currentUser;
      userObj['androidCheck'] = true;
      this._api.updateUserDetails(userObj).subscribe(() => console.log("Updated user details"));
      if (!this.checkChrome()) {
        // setTimeout(()=>{
        //   this._logger.debug(2018, "Open Android App from Firefox Browser", { clientFunction:"androidCheck", component: "Map"});
        //   let urlAndroid = "qt://open?status=start&eventid="+this.eventObj['eventUUID']+"&userid="+this.userObj['userUUID']+"&token="+this._appContext.socketToken;
        //   new openLinkFirefox(urlAndroid, this.apiURL);
        // }, 2000);
        // let urlAndroid = "https://astro4.riverway.in/android?status=start&eventid="+this.eventObj['eventUUID']+"&userid="+this.userObj['userUUID']+"&token="+this._appContext.socketToken;
        // let urlAndroid = "qt://open?status=start&eventid="+this.eventObj['eventUUID']+"&userid="+this.userObj['userUUID']+"&token="+this._appContext.socketToken;
        // $('#appsrc').attr("href", encodeURI(urlAndroid));
        // document.getElementsByClassName('floating_msg_bg')[0].setAttribute('style', 'display: block;');
      }
      else {
        // setTimeout(()=>{
        //   this._logger.debug(2019, "Open Android App from Chrome Browser", { clientFunction:"androidCheck", component: "Map"});
        //   let urlAndroid = "intent://open?status=start&eventid="+this.eventObj['eventUUID']+"&userid="+this.userObj['userUUID']+"&token="+this._appContext.socketToken+"/#Intent;scheme=qt;package=com.riverway.qtcompanion;end";
        //   window.open(encodeURI(urlAndroid), "_blank")
        // }, 2000);
        // let urlAndroid1 = "intent://open?status=start&eventid="+this.eventObj['eventUUID']+"&userid="+this.userObj['userUUID']+"&token="+this._appContext.socketToken+"&env=devzone"+"/#Intent;scheme=qt;package=com.riverway.qtcompanion;end";

        // let urlAndroid1 = "qt://open?status=start&eventid="+this.eventObj['eventUUID']+"&userid="+this.userObj['userUUID']+"&token="+this._appContext.socketToken;
        let urlAndroid = encodeURI("/android?status=start&eventid=" + this.eventObj['eventUUID'] + "&userid=" + this.userObj['userUUID'] + "&token=" + this._appContext.socketToken + "&env=" + environment.environment);
        $('#getcompapp').attr("href", urlAndroid);
        // alert(urlAndroid);
        this._logger.debug("UI", "Open Android App from Chrome Browser", { clientFunction: "androidCheck", component: "Map", androidLink: urlAndroid });

        // document.getElementById('getcompapp android_notify').setAttribute('style', 'display: block;');
      }

    }
  }

  checkChrome() {
    var isChrome = /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor);
    return isChrome;
  }


  enableGPSMsg() {
    document.getElementsByClassName('floating_msg_bg')[0].setAttribute('style', 'display: none;');
  }

  closeAndroidMessage() {
    document.getElementsByClassName('floating_msg_bg android_notify')[0].setAttribute('style', 'display: none;');
  }

  error() {
    this._logger.debug("UI", "error fetching location", { clientFunction: "error", component: "Map" });

    if (this.errorFlag) {
      document.getElementsByClassName('floating_msg_bg')[0].setAttribute('style', 'display: block;');
      this._api.getIP().subscribe(data => {
        this._api.getLocFromIP(data['ip']).subscribe(data => {
          // let latLng1 = { latLng: { lat: location.coords.latitude, lng: location.coords.longitude }, userUUID: this.userObj['userUUID'] };
          let latLng = new google.maps.LatLng(data['lat'], data['lon']);
          this.map.setCenter(latLng);
          this.map.setZoom(12);
        });
      });
      this.errorFlag = false;
      //  this.sendUserLocationOnInterval();
    }
    this.errorval = true;
  };

  createCM(latLng, userDetails) {
    this._logger.debug("UI", "Create custom marker Object", { clientFunction: "createCM", component: "Map" });

    let factory = this.resolver.resolveComponentFactory(MarkerComponent);
    let marker = this.markerContainer.createComponent(factory);
    // let marker = factory.create(this.injector, [], null);
    marker.instance.initCM(latLng, userDetails);
    return marker.instance;
  }

  userMapSocketLoad(data, userinfo) {
    this._logger.debug("UI", "load user/event socket", { clientFunction: "userMapSocketLoad", component: "Map" });

    this.initMap();

    this._appContext.eventName.next(data);
    //  this._api.getGFList_ForSocketServiceSubscribe().subscribe((gfdata) => {
    //      var gfdata = {};
    //  var sdata = {gfList:gfdata, eventId: data['eventUUID'], userId: userinfo['userUUID'],eventName: data['eventName'], userName: userinfo['userName'],source:"web" }
    var sdata = { eventId: data['eventUUID'], userUUID: userinfo['userUUID'], userId: userinfo['userUUID'], eventName: data['eventName'], userName: userinfo['userName'], source: "web" }
    //    if(this._appContext.iotadmin !=true)  this._event.groupEventsSubscribe(sdata);
    console.log(sdata);
    if (this._appContext.iotadmin != true) {
      // this.locservice.groupEventsSubscribe(sdata);
      console.log(sdata);
      this._event.groupEventsSubscribe(sdata);
      this.locservice.userEventsSubscribe(sdata);
      this._event.userEventsSubscribe(sdata);
    }
    //});


  }

  ngOnDestroy() {
    this._logger.debug("UI", "ngOnDestroy function", { clientFunction: "ngOnDestroy", component: "Map" });
    // if (this.locationupdateid) {
    //   clearInterval(this.locationupdateid);
    // }
  }


  afterShare() {
    this.userMapSocketLoad(this.eventObj, this.userObj);
    this.showCreate = false;
    this.showTip = true;
  }

  venueInfoWindow(marker, placeinfo) {
    //  var input = document.getElementById('latlng').value;

    if (placeinfo == undefined) { return; }
    this.infowindow = new google.maps.InfoWindow;

    this.infowindow.setContent(placeinfo + '<br>' + this.eventObj['geventtime']);

    marker.addListener('click', function () {
      this.infowindow.open(this.map, marker);
    }.bind(this));
    this.infowindow.close();

    return this.infowindow;
  }

  drawEventMarker() {
    console.log(this.eventObj['gvenue'], this.eventObj['gvenueplace']);
    if (this.eventObj['gvenue'] == undefined) return;
    this.getMarker(this.eventObj['gvenue'], 'v', this.eventObj['gvenueplace'])
    this.venueInfoWindow(this.marker, this.eventObj['gvenueplace'])
  }

  getMarker(toLocation, label, placename) {
    console.log('get marker');
    var icon = {
      url: "https://pngimage.net/wp-content/uploads/2018/05/destination-png-4.png", // url
      scaledSize: new google.maps.Size(50, 50) // scaled size
    };

    let str = toLocation.split(',');
    var myLatLng = { lat: Number(str[0]), lng: Number(str[1]) };
    this.marker = new google.maps.Marker({
      position: myLatLng,
      label: label,
      map: this.map,
      icon: icon
    });
  }

  
}
