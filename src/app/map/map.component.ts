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
import { TrackingUsersService } from '../service/tracking-users';
import { MapsAPILoader } from '@agm/core';
import { ToastrService } from 'ngx-toastr';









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
  styleUrls: ['./map.component.scss']
})
export class MapComponent {
  @Input('device') device: boolean = false;
  @Output() hide = new EventEmitter<boolean>();
  @Output() initMarker = new EventEmitter<any>();

  @ViewChild('map') mapRef: ElementRef;
  @ViewChild("markerContainer", { read: ViewContainerRef }) markerContainer: any;

  marker: any;
  zoom: number;
  gfListData: any;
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
  //map new start
  userListData;
  username = "";
  markerCurrentUser;
  public mcar = 
  "https://maps.google.com/mapfiles/kml/shapes/parking_lot_maps.png";
  public agmMarkers = [
    {
      lat: 12.9956245,
      lng: 77.6848065,
      icn: this.mcar
    }
   ];
radius = 50;
radiusLat = 12.9956245;
radiusLong = 77.6848065;
previous: any;
emailEditField:boolean = false;
mobileEditField:boolean = false;
  public lat = 12.9956245;
  public lng = 77.6848065;
  private geoCoder;
  currentPosition;
  currgeofenceData;
  constructor(private _api: TrackerApiService, public sanitizer: Sanitizer,
    public _appContext: ContextService, 
    private _logger: LoggerService, private _sanitizer: DomSanitizer,
    private resolver: ComponentFactoryResolver, private injector: Injector,
    private emitservice: LocationemitService, public createGroupService: createGroupService,
    private _locationservice: LocationService, private locservice: LocationEventService,
    private trackerEventService: EventService, private _event: EventService,
    private _trackerUsers:TrackingUsersService, private mapsAPILoader: MapsAPILoader,
    private toastr: ToastrService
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




  ngOnInit() {
    this.mapsAPILoader.load().then(() => {
      this.setCurrentLocation();
      this.geoCoder = new google.maps.Geocoder;
      console.log(this.geoCoder,"this.geoCoder")
    });
   
    this._event.userAdded().subscribe((newUser: any) => {
      // alert("new user")
console.log(newUser,"newUser")
      if (newUser['userObject']['userUUID'] != this.userObj.userUUID && !this._appContext.hmark[newUser['userObject']['userUUID']]) {
        this._logger.debug("UI", "New User Added to the group.", { newUser: newUser, component: "Map" });
        newUser['eventObject'] = this.eventObj;
      
        // let marker = this.createCM(null, newUser);
        // this._appContext.hmark[newUser['userObject']['userUUID']] = marker;
        this._appContext.userDict[newUser['userObject']['userUUID']] = newUser['userObject'];
      }
    }, error => {
      this._logger.debug("UI", "New User Added Error", { component: "Map" });
    });
 
    this._trackerUsers.listen().subscribe((res:any) =>{
      // this.mapshow = true;
      // console.log(this.userData,"userData checking")
    console.log(res,"res checking");

  //   let lat = res.lat;
  //   let lng = res.lng;
  //   setTimeout(()=>{
  //   if(typeof lat === "string"){
  //     let num = parseFloat(lat);
  //     this.lat = num;
  //   }else{
  //     this.lat = lat;
  //   }
  //   if(typeof lng === "string"){
  //     let num = parseFloat(lng);
  //     this.lng = num;
  //   }else{
  //     this.lng = lng;
  //   }
  // },100)
  console.log("msg: "+JSON.stringify(res));
  this.updateMarkers(res);
  })

  
  // this.getAllGFlist();
  this._trackerUsers.locationPublished().subscribe((res:any)=>{
    console.log(res,"res geo")
  })
  }
  private setCurrentLocation() {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        // alert("posi")
       console.log(position,"position");
       console.log(position.coords)
        this.currentPosition = position;
        if(this.currentPosition){
          // alert("current")
        this._api.getAllUsers(this._appContext.eventData['eventUUID']).subscribe((users) => {
          // alert("ngoninit")
          // let userListData = users['usersData'];
          // this.userListData = users['usersData'];
          console.log(this._appContext.currentUser,"this._appContext.currentUser")
          // console.log(this.userListData,"this.userListData checking map1")
          let lati:any = this.currentPosition?.coords?.latitude
          let long:any = this.currentPosition?.coords?.longitude
        let lastLoc = {lat:lati,lng:long};
        console.log(lastLoc,"lastLoc")
          for(let i = 0;i< users['usersData']?.length;i++){
            if(users['usersData'][i].userUUID == this._appContext.currentUser.userUUID){
              // alert("match")
              users['usersData'][i].lastLoc = JSON.stringify(lastLoc);
              console.log(users['usersData'][i],"users['usersData'][i]")
            }
          }
          this.userListData = users['usersData']
          console.log( this.userListData,"after  this.userListData")
        })
      }
      });
    }
  }
  getAllGFlist(){
    this._api.getAllGFDetails().subscribe(data => {
      // alert("draw")
      this._appContext.geoFenceList = [];
      console.log(data,"draw data checking")
      let gfList = data['gfList'];
      this.gfListData = data['gfList'];
      // this.gfListData = [
      //   {
      //     obj: {
      //       gfUUID: "GeoFence:Event:YXVDia8ucX:User:7PHG4kBAU7:jtXXll-lPZ",
      //       eventId: "Event:YXVDia8ucX",
      //       ownerId: "User:7PHG4kBAU7",
      //       fenceId: "Fence:GeoFence:Event:YXVDia8ucX:User:7PHG4kBAU7:jtXXll-lPZ",
      //       userListId: "GfUserList:GeoFence:Event:YXVDia8ucX:User:7PHG4kBAU7:jtXXll-lPZ"
      //     },
      //     geofence: {
      //       fenceDetails: {
      //         fenceName: "test1",
      //         type: "circle",
      //         centre: "12.995585,77.6848172",
      //         radius: 5,
      //         visible: "true",
      //         active: "true",
      //         fenceId: "Fence:GeoFence:Event:YXVDia8ucX:User:7PHG4kBAU7:jtXXll-lPZ"
      //       },
      //       userList: []
      //     }
      //   }
      //   ]
      console.log(this.gfListData,"this.gfListData");
      // this._appContext.geoFenceList.push(data['geofence'].fenceDetails);  
      this._trackerUsers.sendGfList(this.gfListData)
      // if (gfList.length > 0) {
        // for(let i = 0; i < data['gfList']?.length;i++){
          // console.log(data['gfList'][0],"gfList i checking");
          //  this.createNewGeofence1(data['gfList'][i],[])
          // setTimeout(()=>{
          // this._appContext.geoFenceList.push(data['gfList'][i]['geofence']['fenceDetails']);  
    //   console.log(this._appContext.geoFenceList,"this._appContext.geoFenceList checking")
    //   this.drawGF(data['gfList'][i]['geofence'].fenceDetails, data['gfList'][i]['obj']);
    // },500)
    //   setTimeout(()=>{
    //   this._appContext.geoFenceList.push(data['gfList'][1]['geofence']['fenceDetails']);  
    //   console.log(this._appContext.geoFenceList,"this._appContext.geoFenceList checking")
    //   this.drawGF(data['gfList'][1]['geofence'].fenceDetails, data['gfList'][1]['obj']);
    // },1000)
    //   this._logger.info("UI", "User created new geofence", { component: "Geofence", clientFunction: "createGeofence", geoFenceData: gfList[i]['geofence']['fenceDetails'] });
        // }
        // gfList.forEach(gfDetails => {
        //   console.log(gfDetails,"gfDetails checking")
        //   // this.drawGF(gfDetails['geofence']['fenceDetails'], gfDetails['obj']);
        //   this.createNewGeofence(gfDetails['geofence']['fenceDetails'],[])
          
        // });
      // }

      if (this.gfListData.length > 0) {
        for(let i = 0; i < this.gfListData?.length;i++){
          console.log(this.gfListData[i],"gfList i checking");
      //     let geofenceCenterArray = data['gfList'][i]['geofence'].fenceDetails['centre'].split(',');
      // let geofenceinst = this.createGeoFence(fenceDetails, fenceObj, this._appContext.currentUser, geofenceCenterArray);
      // this._appContext.geoFenceList[fenceObj['fenceId']] = { fenceDetails: fenceDetails, fenceObj: fenceObj, fenceInst: geofenceinst };
          //  this.createNewGeofence1(data['gfList'][i],[])
          setTimeout(()=>{
          this._appContext.geoFenceList.push(this.gfListData[i]['geofence']['fenceDetails']);  
      console.log(this._appContext.geoFenceList,"this._appContext.geoFenceList checking")
      // this.drawGF(data['gfList'][i]['geofence'].fenceDetails, data['gfList'][i]['obj']);
    },500)
    //   setTimeout(()=>{
    //   this._appContext.geoFenceList.push(data['gfList'][1]['geofence']['fenceDetails']);  
    //   console.log(this._appContext.geoFenceList,"this._appContext.geoFenceList checking")
    //   this.drawGF(data['gfList'][1]['geofence'].fenceDetails, data['gfList'][1]['obj']);
    // },1000)
      // this._logger.info("UI", "User created new geofence", { component: "Geofence", clientFunction: "createGeofence", geoFenceData: gfList[i]['geofence']['fenceDetails'] });
        }
        // gfList.forEach(gfDetails => {
        //   console.log(gfDetails,"gfDetails checking")
        //   // this.drawGF(gfDetails['geofence']['fenceDetails'], gfDetails['obj']);
          // this.createNewGeofence(gfDetails['geofence']['fenceDetails'],[])
          
        // });
      }
    })
  }
   public updateMarkers(msg:any){
    this.agmMarkers = [];
     for (let i = 0; i < this.userListData?.length;i++) {
       console.log("entry.latlng.lat: "+msg[0].Lat); 
       console.log("entry.latlng.lng: "+msg[0].Lng); 
      //  let sp = this.userListData[i].userUUID.split(':');
      //  console.log(sp,"sp checking")
      if(msg[0].UserId == this.userListData[i].userUUID){
        console.log("matching")
        let lastLoc = {lat:msg[0].Lat,lng:msg[0].Lng}
        this.userListData[i].lastLoc = JSON.stringify(lastLoc)
        console.log(this.userListData[i],"entry checking");
        // this.headerData[i].Lat = msg[0].Lat;
        // this.headerData[i].Lng = msg[0].Lng;
        // this.headerData[i].name = msg[0].UserName;
        // this.headerData[i].ImgUrl = msg[0].ImgUrl;
        console.log(this.userListData[i],"updated")
       
      }
      //  this.agmMarkers.push({
      //    lat: parseFloat(msg.Lat),
      //    lng: parseFloat(msg.Lng),
      //    icn: this.mcar
      //  });

     } 
     //load Map
    // this.mapsAPILoader.load().then(() => {
    //   this.setCurrentLocation();
    // }); 
    if(msg[0].FenceResult != ""){
      for(let gi = 0; gi < this.gfListData?.length;gi++){
        if(msg[0].FenceId === this.gfListData[gi].geofence?.fenceDetails?.fenceId){
          this.toastr.success(`${msg[0].UserName} ${this.gfListData[gi].geofence?.fenceDetails?.fenceName} ${msg[0].FenceResult}`);
        }
      }
     
    }
    }
    getRadius(data){
      if(typeof data == 'string'){
       return Number(data);
      }else{
        return data;
      }
    }
    onCircleClicked($event: MouseEvent,data) {
      console.log($event,data,"on circle clicked");
      this.currgeofenceData = data;
      this._appContext.geofenceinfowindowShow = true;
  }
  infoWindow(){
    // alert("mouse")
  }
  close() {
    this.hide.emit(true);
  } 
  //map start
getLat(data){
  if(data != undefined || data != null){
    let lat = JSON.parse(data);
    return lat.lat;
  }else{
    return null;
  }
  
  }
  getLng(data){
    if(data != undefined || data != null){
    let lat = JSON.parse(data);
    return lat.lng;
    }
    else{
      return null;
    }
    }
    clickedMarker(m,infowindow, i){
      this.markerCurrentUser = m;
      this.username = m.userName;
      console.log(m,i,"map checking");
      console.log(m,"device map checking");
      // this.lat = m.lat;
      // this.lng = m.lng;
    // this.devicedata = m;
    if (this.previous) {
      this.previous.close();
  }
  
  this.previous = infowindow;
  
    }

    radiusDragEnd(item,$event: any) {
      console.log(item,$event,"radius drag end");
      this.radiusLat = $event.coords.lat;
      this.radiusLong = $event.coords.lng;
    
    }
  
    event(type,$event) {
      console.log(type,$event,"event checking");
      this.radius = $event;
     
    }
    emailClick(data){
      if(data == 'email'){
        this.emailEditField = true;
      }else if(data == 'mobile'){
        this.mobileEditField = true;
      }
    
    }
    checkfieds(data){
      if(data == 'email'){
        this.emailEditField = false;
      }else if(data == 'mobile'){
        this.mobileEditField = false;
      }
    }
    getCircleLat(item){
      let spl = item?.geofence?.fenceDetails?.centre.split(',');
      // console.log(spl,"lat")
      return parseFloat(spl[0])
    }
    getCircleLng(item){
      let spl = item?.geofence?.fenceDetails?.centre.split(',');
      // console.log(spl,"lng")
      return parseFloat(spl[1])
    }
    radiusChange(ev){
      // alert("radiusChange")
      console.log(ev,"ev ")
    }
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
      // alert("afte")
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
      
      // console.log(userList,"userList checking")
      // this.userListData = userList;

    })
    this.getAllGFlist();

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
  geofenceContinue(gfData){
    // alert("geofence map")
    let lati:any = this.currentPosition?.coords?.latitude
    let long:any = this.currentPosition?.coords?.longitude
    console.log(this.currentPosition,"currentPosition")
    console.log(lati,long,"long checking")
    console.log(gfData,"before ev checking");
    gfData.fenceDetails.centre = `${lati},${long}`
    console.log(gfData,"after ev checking")
    this._api.getGeofence(gfData).subscribe(data => { 
      console.log(data,"data checking")
      this.gfListData.push(data);
      console.log(this.gfListData,"this.gfListData after added")
      this._appContext.geoFenceList.push(data['geofence'].fenceDetails);  
      // console.log(this._appContext.geoFenceList,"this._appContext.geoFenceList checking")
      this._trackerUsers.sendGfList(this.gfListData);
      // this.drawGF(gfData.fenceDetails, data['obj']);
      // this._logger.info("UI", "User created new geofence", { component: "Geofence", clientFunction: "createGeofence", geoFenceData: gfData });
    });
  }
  // close() {
  //   this.hide.emit(true);
  // }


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
  handleKeyUp(data){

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
