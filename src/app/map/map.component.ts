import {
  Component, Injectable, OnInit, Sanitizer, HostBinding, Input, ComponentFactoryResolver,
  Injector, HostListener, ViewChild, ElementRef, Output, EventEmitter, ViewContainerRef,
  ChangeDetectorRef,
  Inject
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { NgxScannerQrcodeComponent } from 'ngx-scanner-qrcode';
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
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ApiService } from '../service/api.service';
import { ImageCroppedEvent } from 'ngx-image-cropper';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { interval } from 'rxjs';
import { TrackerEventService } from '../service/tracker-event.service';
import { TrackerApiSocketService } from '../service/tracker-api-socket-service';
import { GoogleMapsAPIWrapper, AgmMap, LatLngBounds, LatLngBoundsLiteral} from '@agm/core';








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
  @ViewChild('scanner', { static: true }) scanner: NgxScannerQrcodeComponent;
  @ViewChild('map') mapRef: ElementRef;
  @ViewChild("markerContainer", { read: ViewContainerRef }) markerContainer: any;
  browserInterval;
  userListData:any = [];
  marker: any;
  zoom = 10;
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
  public lat:any;
  public lng:any;
  private geoCoder;
  currentPosition;
  currgeofenceData;
  scannerShow:boolean = false;
  approachData = [
    {title:"Web App"},
    {title:"Mobile App"} 
  ];
  currentUserDataMap;
  deviceId = "";
  qrInputShow:boolean = false;
  qrScanMessage ={
    code:null,
    title:null
  }
  mapDeviceScanShow:boolean = false;
  qrshow: boolean;
  emailForm: FormGroup;
  mobileForm: FormGroup;
  otpForm: FormGroup;
  mobileOtpForm: FormGroup;
  emailField:boolean = true;
  mobileField:boolean = true;
  otpField:boolean = false;
  mobileOtp:boolean = false;
  otpmsg = "otp field is required";
  mobileLabel = "enter mobile number";
  myInterval: any;
  fitboundShow:boolean = false;
  @ViewChild('AgmMap') agmMap: AgmMap;
  an = "DROP";

  constructor(private _api: TrackerApiService, public sanitizer: Sanitizer,
    private apiService:ApiService,
    public _appContext: ContextService, private formBuilder: FormBuilder,
    private _logger: LoggerService, private _sanitizer: DomSanitizer,
    private resolver: ComponentFactoryResolver, private injector: Injector,
    private emitservice: LocationemitService, public createGroupService: createGroupService,
    private _locationservice: LocationService, private locservice: LocationEventService,
    private trackerEventService: EventService, private _event: EventService,
    private _trackerUsers:TrackingUsersService, private mapsAPILoader: MapsAPILoader,
    private toastr: ToastrService,private cdref: ChangeDetectorRef,public dialog: MatDialog,
    private trackerApiSocketService: TrackerApiSocketService
  ) {

    this._appContext['lastandroidUpdatedTime'] = 0;
    this.eventObj = this._appContext.eventData;
    this.userObj = this._appContext.currentUser;
    this.token = this._appContext.socketToken;
    console.log(this.userObj,"this.userObj")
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
    this.emailField = true;
    this.mobileField = true;
    this. emailFormVal();
    this.mobileFormVal();
    this.otpFormVal();
    this.mobileOtpFormVal();
    this.mapsAPILoader.load().then(() => {
      // this.setCurrentLocation();
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition((position) => {
          // alert("posi")
         console.log(position,"position");
         console.log(position.coords);
         let latLng2 = {
          lastLoc: JSON.stringify({ lat: position.coords.latitude, lng: position.coords.longitude }),
          accuracy: position.coords.accuracy, altitude: position.coords.altitude, altitudeAccuracy: position.coords.altitudeAccuracy,
          heading: position.coords.heading, speed: position.coords.speed, loctimestamp: position.timestamp,
          userName: this.userObj['userName'], userUUID: this.userObj['userUUID'], eventId: this.eventObj['eventUUID'],
          currentTS: new Date().getTime()
        };
        // this.locservice.updateLocation(latLng2);
          this.currentPosition = position;
          if(this.currentPosition){
            // alert("current")
          this._api.getAllUsers(this._appContext.eventData['eventUUID']).subscribe((users) => {
            let userList = users['usersData'];
            this._logger.info("UI", "getAllusers api response", { component: "map", userUUID: this._appContext.currentUser['userUUID'],data:users});
            for (let user in userList) {
              if (userList[user]['userUUID'] != this.userObj['userUUID']) {
                var sdata = { eventId: this._appContext.eventData['eventUUID'], userUUID: userList[user]['userUUID'], eventName: this._appContext.eventData['eventName'], userName: userList[user]['userName'], source: "web" }
                if (this._appContext.iotadmin == true) {
                  this.locservice.userEventsSubscribe(sdata);
                  this._event.userEventsSubscribe(sdata);
                }
            
      
              }
              this._appContext.userDict[userList[user]['userUUID']] = userList[user];
            }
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
                this.lat = lati;
                this.lng = long;
                users['usersData'][i].lastLoc = JSON.stringify(lastLoc);
                this.currentUserDataMap = users['usersData'][i];
                console.log(typeof this.currentUserDataMap?.trackFrom,"type check")
                if(this.currentUserDataMap?.trackFrom == undefined){
                  this.currentUserDataMap["trackFrom"] = "Web App";
                }
                this.emailForm.controls['email']?.setValue(this.currentUserDataMap?.useremail ? this.currentUserDataMap?.useremail : null);
                this.mobileForm.controls['mobile']?.setValue(this.currentUserDataMap?.usermobile ? this.currentUserDataMap?.usermobile : null);
                // console.log(users['usersData'][i],"users['usersData'][i]")
                // if (this.userObj['lastLoc'] != undefined) {
                //   let lastLoc = JSON.parse(this.userObj['lastLoc']);
                //   users['usersData'][i].lastLoc = JSON.stringify({ lat: lastLoc['lat'], lng: lastLoc['lng'] });
                
                // }
              }
              users['usersData'][i]['isStatus'] = false;
              users['usersData'][i]['isGreyOut'] = false;
            }
            this.userListData = users['usersData']
            console.log( this.userListData,"after  this.userListData");
            this._logger.info("UI", "after get all users adding extra properties", { component: "map", userUUID: this._appContext.currentUser['userUUID'],data:this.userListData});
            this.trackFromBrowser();
            //emit value in sequence every 1 second
            // this.myInterval = interval(1000);
            // const subscribe = source.subscribe(() => console.log(new Date()));
            // setTimeout(()=>{
              // this.locservice.locationInit();
             
              // },10000)
      //         this.myInterval = setInterval(function(){
      //   console.log("mmk");
      //   if ('geolocation' in navigator) {
      //     navigator.geolocation.watchPosition((position) => {
      //       // alert("posi")
      //     //  console.log(position,"position ");
      //      console.log(position.coords,"position loop")
      //       // this.currentPosition = position;
      //     })
      //   }
      // }, 2000);
          })
        }
        });
      }
      // this.geoCoder = new google.maps.Geocoder;
      // console.log(this.geoCoder,"this.geoCoder");
    });
    console.log(this.userListData,"this.userListData test")
   
    this._trackerUsers.userAddedOn().subscribe((res:any) =>{
    //  alert("recived");
     console.log(res,"user reciving new");
     this._logger.info("UI", "user added group socket triggered this._trackerUsers.userAddedOn()", { component: "map", userUUID: this._appContext.currentUser['userUUID'],data:res});
      this.userListData.push(res);
      console.log(this.userListData,"this.userListData new user"); 
    })

    this._trackerUsers.sendUpdatedUserDetail().subscribe((res:any)=>{
      // alert("user update") 
      console.log(res,"detils socket");
      if(res?.userUUID != this._appContext.currentUser.userUUID){
      for (let i = 0; i < this.userListData?.length;i++) {
        if(res?.userUUID == this.userListData[i]?.userUUID){
          this.userListData[i].userName = res?.userName;
          this.userListData[i].userProfile = res?.userProfile;
          this.userListData[i].usermobile = res?.usermobile;
          this.userListData[i].useremail = res?.useremail;
          } 
         }
        }
    })
    // this._event.userAdded().subscribe((newUser: any) => {
    //   // alert("new user")
    //     console.log(newUser,"newUser")
    //   if (newUser['userObject']['userUUID'] != this.userObj.userUUID && !this._appContext.hmark[newUser['userObject']['userUUID']]) {
    //     this._logger.debug("UI", "New User Added to the group.", { newUser: newUser, component: "Map" });
    //     newUser['eventObject'] = this.eventObj;
      
    //     // let marker = this.createCM(null, newUser);
    //     // this._appContext.hmark[newUser['userObject']['userUUID']] = marker;
    //     this._appContext.userDict[newUser['userObject']['userUUID']] = newUser['userObject'];
    //   }
    // }, error => {
    //   this._logger.debug("UI", "New User Added Error", { component: "Map" });
    // });

    // this.trackerApiSocketService.userAddedToGroup().subscribe(res=>{
    //   // alert("reciving socket");
    //   console.log(res,"reciving socket ");
    // })
  //   this.locservice.getsocketlocation().subscribe((res:any) =>{
  //     // this.mapshow = true;
  //     // console.log(this.userData,"userData checking")
  //   console.log(res,"get location from socketres checking");

  // //   let lat = res.lat;
  // //   let lng = res.lng;
  // //   setTimeout(()=>{
  // //   if(typeof lat === "string"){
  // //     let num = parseFloat(lat);
  // //     this.lat = num;
  // //   }else{
  // //     this.lat = lat;
  // //   }
  // //   if(typeof lng === "string"){
  // //     let num = parseFloat(lng);
  // //     this.lng = num;
  // //   }else{
  // //     this.lng = lng;
  // //   }
  // // },100)
  // console.log("msg: "+JSON.stringify(res));
  // this.updateMarkers(res);
  // })
//  this.locservice.userLoc().subscribe(res=>{
//    alert("getting loc")
//    console.log(res,"reciving loc")
//  })
this._trackerUsers.receivingLocationFromSocket().subscribe((res:any) =>{
// console.log(res,"res checking from socket");
for (let i = 0; i < this.userListData?.length;i++) {
 if(res?.userUUID == this.userListData[i]?.userUUID){
  //  console.log("matching")
   this.userListData[i].lastLoc = res?.lastLoc;
   this.userListData[i].currentTS = res?.currentTS;
  //  console.log(this.userListData[i],"entry checking");
    } 
  }
})
this._trackerUsers.greyColorMarkerSocket().subscribe((res:any) =>{
  // console.log(res,"res checking from socket");
  for (let i = 0; i < this.userListData?.length;i++) {
   if(res?.userUUID == this.userListData[i]?.userUUID){
    //  console.log("matching")
     this.userListData[i]['isGreyOut'] = res?.isGreyOut;
    
      } 
    }
  })

setInterval(()=>{
let d = new Date();
for(let i = 0;i < this.userListData?.length;i++){
  var t1 = new Date();
  var t2 = this.userListData[i].currentTS;
  var dif = Math.abs(t1.getTime() - t2) / 1000;
  // console.log(dif,this.userListData[i].userName,"fifferenece")
  if(dif > 6){
    // alert("not reciving")
    this.userListData[i]['isStatus'] = true;
    // this.getIconUrl(this.userListData[i]);
  }else{
    // alert("reciving")
    this.userListData[i]['isStatus'] = false;
    // this.getIconUrl(this.userListData[i]);
  }
}
},6000)
  //   this._trackerUsers.listen().subscribe((res:any) =>{
  //     // alert("reciving")
  //     // this.mapshow = true;
  //     // console.log(this.userData,"userData checking")
  //   console.log(res,"res checking from mobile");
  //   console.log(this.currentUserDataMap,"this.currentUserDataMap from mobile")

  // //   let lat = res.lat;
  // //   let lng = res.lng;
  // //   setTimeout(()=>{
  // //   if(typeof lat === "string"){
  // //     let num = parseFloat(lat);
  // //     this.lat = num;
  // //   }else{
  // //     this.lat = lat;
  // //   }
  // //   if(typeof lng === "string"){
  // //     let num = parseFloat(lng);
  // //     this.lng = num;
  // //   }else{
  // //     this.lng = lng;
  // //   }
  // // },100)
  //     // if(this.currentUserDataMap?.trackFrom == "Mobile App"){
  //       // alert("logic work out from mobile")
  //     console.log("msg: "+JSON.stringify(res));
  //     this.updateMarkers(res);
  //     // }else{
        
  //     // }
  // })

  
  // this.getAllGFlist();
  // this._trackerUsers.locationPublished().subscribe((res:any)=>{
  //   console.log(res,"res geo")
  // })
  }
  getIconUrl(i){ 
    //  alert("test");
    // console.log(i,"recive")
   
    if(i.userUUID == this.currentUserDataMap?.userUUID && (i?.isStatus == false || i?.isStatus == undefined) && (i?.isGreyOut == false || i?.isGreyOut == undefined)){
      // return '../../assets/img/current_profile_icon.svg';
      return 'green';
    }else if(i.userUUID != this.currentUserDataMap?.userUUID && (i?.isStatus == false || i?.isStatus == undefined) && (i?.isGreyOut == false || i?.isGreyOut == undefined)){
      // return '../../assets/img/profile_icon.svg'
      return 'blue';

    }else if(i?.isStatus == true && (i?.isGreyOut == false || i?.isGreyOut == undefined)){
      // return '../../assets/img/current_profile_icon_red.svg';
      return 'red';
    }else if(i?.isGreyOut == true){
      // return '../../assets/img/current_profile_icon_red.svg';
      return 'gray';
    }

   
  }
  trackFromBrowser(){
    if(this.currentUserDataMap?.trackFrom == undefined || this.currentUserDataMap?.trackFrom == "Web App"){
    //  alert("coming from browser")
      this.browserInterval = setInterval(()=>{
        // console.log(this.userListData,"this.userListData test")
        // if(this.userListData?.length > 0){
          // console.log("mmk");
          if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
              (position) => {
                if (position) {
                  // console.log(
                  //   'Latitude: ' +
                  //     position.coords.latitude +
                  //     'Longitude: ' +
                  //     position.coords.longitude
                  // );
                  // console.log(position,"position checking")
                  // this.lat = position.coords.latitude;
                  // this.lng = position.coords.longitude;
                  // console.log(this.lat);
                  // console.log(this.lng);
                  // console.log(this.userListData,"all users checking")
                  for(let i = 0;i< this.userListData?.length;i++){
                    if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID){
                      // console.log(this.userListData[i],"current user")
                      // alert("match")
                      // users['usersData'][i].lastLoc = JSON.stringify(lastLoc);
                      // console.log(users['usersData'][i],"users['usersData'][i]")
                      // if (this.userObj['lastLoc'] == undefined) {
                        // let lastLoc = JSON.parse(this.userObj['lastLoc']);
                        // users['usersData'][i].lastLoc = JSON.stringify({ lat: lastLoc['lat'], lng: lastLoc['lng'] });
                        // this.userListData[i].lastLoc = 
                        let sendData = [{
                          userUUID:this.userListData[i].userUUID,
                          lastLoc: JSON.stringify({ lat: position.coords.latitude, lng: position.coords.longitude })
                    }
                  ]
                        let latLng1 = {
                          lastLoc: JSON.stringify({ lat: position.coords.latitude, lng: position.coords.longitude }),
                          accuracy: position.coords.accuracy, altitude: position.coords.altitude, altitudeAccuracy: position.coords.altitudeAccuracy,
                          heading: position.coords.heading, speed: position.coords.speed, loctimestamp: position.timestamp,
                          userName: this.userListData[i]['userName'], userUUID: this.userListData[i]['userUUID'], eventId: this.eventObj['eventUUID'],
                          currentTS: new Date().getTime()
                        };
                        let obj = {
                          "lastLoc": JSON.stringify({ lat: position.coords.latitude, lng:position.coords.longitude }),
                          "accuracy": position.coords.accuracy,
                          "altitude": position.coords.altitude,
                          "altitudeAccuracy": position.coords.altitudeAccuracy,
                          "heading": position.coords.heading,
                          "speed": position.coords.speed,
                          "loctimestamp": position.timestamp,
                          "userName": this.userObj['userName'],
                          "userUUID": this.userObj['userUUID'],
                          "eventId": this.eventObj['eventUUID'],
                          "trackFrom": "Web App",
                          "currentTS": new Date().getTime()
                        }
                        // console.log(obj,"obj cheking")
                      // }
                    //   console.log(this.userListData[i],"current user after location changing")
                    // console.log(this.eventObj['eventUUID'],"this.eventObj['eventUUID']")
                    // console.log(latLng1,"latLng1")
                      // this.locservice.updateLocation(latLng1);
                      // this.locservice.updateSocketLocation(latLng1);
                    let comp = JSON.parse(this.userListData[i].lastLoc);
                    if(comp?.lat == position.coords.latitude && comp?.lng == position.coords.longitude){
                      // console.log("prev and current same");
                    }else{
                      console.log("prev and current not same");
                      this._trackerUsers.browserlocationPublished(obj);
                      this.locservice.updateLocation(latLng1);
                      this._logger.info("UI", "sending location to socket from map component", { component: "map", userUUID: this._appContext.currentUser['userUUID'], loc: latLng1});
                    }
                      
                    }
                  }
  
                }
              },
              (error) => console.log(error)
            );
          } else {
            alert('Geolocation is not supported by this browser.');
          // }
        }
        }, 2000);
  }else{
    // alert("coming from mobile")get
    clearInterval(this.browserInterval);
  }
  }

  getImageUr(data){
    
    if(data?.userUUID == this.currentUserDataMap?.userUUID){
      return data?.userProfile;
    }
    
  }
  showAllMarkers(){
    alert("map component");
    // this.agmMap.fitBounds.
    // this.agmMap.mapReady.subscribe(map => {
      // alert("calling")
      // const bounds = new google.maps.LatLngBounds();
      // for (const mm of this.userListData) {
      //   console.log(mm,"mm");
      //   let lastloc = JSON.parse(mm.lastLoc)
      //   bounds.extend(new google.maps.LatLng(lastloc.lat, lastloc.lng));
      // }
      // map.fitBounds(bounds);
    // });
  
    this.fitboundShow = true;
    setTimeout(()=>{
      this.fitboundShow = false;
    },100)
    

  }
  changeMapZoom(e: any): any {
    this.zoom = e;
  }

  emailFormVal() {
    let emailregex: RegExp = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
    let mobNumberPattern: RegExp = /^((\\+91-?)|0)?[0-9]{10}$/
    this.emailForm = this.formBuilder.group({
   
      // 'companyPhone': [null, [Validators.required, Validators.pattern(mobNumberPattern)]],
      'email': [null, [Validators.required, Validators.pattern(emailregex)]],
      // 'companyAddress': [null, Validators.required]
    });
  }
  mobileFormVal() {
    // let emailregex: RegExp = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
    let mobNumberPattern: RegExp = /^((\\+91-?)|0)?[0-9]{10}$/
    this.mobileForm = this.formBuilder.group({
   
       'mobile': [null, [Validators.required, Validators.pattern(mobNumberPattern)]],
      // 'email': [null, [Validators.required, Validators.pattern(emailregex)]],
      // 'companyAddress': [null, Validators.required]
    });
  }
  otpFormVal() {
    // let emailregex: RegExp = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
    let mobNumberPattern: RegExp = /^((\\+91-?)|0)?[0-9]{10}$/
    this.otpForm = this.formBuilder.group({
   
       'otp': [null, [Validators.required]],
      // 'email': [null, [Validators.required, Validators.pattern(emailregex)]],
      // 'companyAddress': [null, Validators.required]
    });
  }
  mobileOtpFormVal() {
    // let emailregex: RegExp = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
    let mobNumberPattern: RegExp = /^((\\+91-?)|0)?[0-9]{10}$/
    this.mobileOtpForm = this.formBuilder.group({
   
       'otp': [null, [Validators.required]],
      // 'email': [null, [Validators.required, Validators.pattern(emailregex)]],
      // 'companyAddress': [null, Validators.required]
    });
  }
  getErrorEmail() {
    return this.emailForm.get('email').hasError('required') ? 'Email is required' :
      this.emailForm.get('email').hasError('pattern') ? 'Not a valid emailaddress' :
     '';
  }
  getErrorMobile() {
    return this.mobileForm.get('mobile').hasError('required') ? 'Mobile is required' :
      this.mobileForm.get('mobile').hasError('pattern') ? 'Not a valid mobile number' :
     '';
  }
  emailSubmitng(){

  }
  otpngSubmit(){

  }
  mobilengSubmit(){

  }
  mobileSubmit(){
    this.mobileOtp = true;
    this.mobileField = false;
    console.log(this.mobileForm.value,"email value")
    this._appContext.currentUser['usermobile'] = this.mobileForm.value.mobile;
    this._api.smsSend(this.mobileForm.value.mobile).subscribe((data) => {
      console.log(data,"sms data checking")
      // globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
      this._logger.info("UI", "Self Marker InfoWindow Edited mobile", { component: "map component info window", userUUID: this._appContext.currentUser['userUUID'], markermobile: this.mobileForm.value.mobile });
      console.log(data)
    });
    // let currentUserData =  this._appContext.currentUser;
    //       currentUserData['usermobile'] = this.mobileForm.value.mobile;
    // this.apiService.updateUserDetails(currentUserData).subscribe((data:any) => {
    //   this.mobileEditField = false;
    //   // this.mobileLabel = this.mobileForm.value.mobile;
    //   console.log(data,"updated mobile");
    //   if(this.currentUserDataMap?.userUUID == data?.userUUID){
    //     this.currentUserDataMap = data;
    //   }
    //   // globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
    //   this._logger.info("UI", "Self Marker InfoWindow Edited Mobile Number", { component: "Markeriw", userUUID: this._appContext.currentUser['userUUID'], markermobile: this.mobileForm.value.mobile });
    // });

  }
  mobileOtpSubmit(){
    console.log(this.mobileOtpForm.value)
    this._api.verifySms(this.mobileOtpForm.value.otp, this.mobileForm.value.mobile).subscribe((data:any) => {
      this._appContext.currentUser['usermobile'] = this.mobileForm.value.mobile;
      this._appContext.currentUser['verifiedmobile'] = this.mobileForm.value.mobile;
      let currentUser;
      console.log(data,"verify mail data");
      if(data?.status == false){
       this.mobileOtpForm.controls['otp'].setValue(null);   
       this.mobileOtpForm.controls['otp'].setValidators(Validators.required);
        this.otpmsg = "Invalid OTP";
      }else{
          this.apiService.updateUserDetails(this._appContext.currentUser).subscribe((data:any) => {
            console.log(data,"updated mail")
            this.mobileOtp = false;
            this.mobileField = true;
            this.mobileEditField = false;
            // for(let i = 0;i < this.userListData?.length;i++){
              if(this.currentUserDataMap?.userUUID == data?.userUUID){
                this.currentUserDataMap = data;
                this.mobileOtpForm.controls['otp'].setValue(null);   
              }
            // }
            // globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
            this._logger.info("UI", "Self Marker InfoWindow Edited E-Mail", { component: "Markeriw", userUUID:  this._appContext.currentUser['userUUID'], markeremail: this.emailForm.value.email });
          })
      }
    });
  }
  mobileotpngSubmit(){

  }
  emailSubmit(){
  this.emailField = false;
  this.otpField = true;
  console.log(this.emailForm.value,"email value")
  this._appContext.currentUser['useremail'] = this.emailForm.value.email;
  this._api.mailSend(this.emailForm.value.email).subscribe((data) => {
    // globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
    this._logger.info("UI", "Self Marker InfoWindow Edited E-Mail", { component: "Markeriw", userUUID: this._appContext.currentUser['userUUID'], markeremail: this.emailForm.value.email });
    console.log(data)
  });
  }
  otpSubmit(){
    console.log(this.otpForm.value)
    this._api.verifyEmail(this.otpForm.value.otp, this.emailForm.value.email).subscribe((data:any) => {
      this._appContext.currentUser['useremail'] = this.emailForm.value.email;
      this._appContext.currentUser['verifiedemail'] = this.emailForm.value.email;
      let currentUser;
      console.log(data,"verify mail data");
      if(data?.status == false){
        this.otpForm.controls['otp'].setValue(null);   
        this.otpForm.controls['otp'].setValidators(Validators.required);
        this.otpmsg = "Invalid OTP";
      }else{
          this.apiService.updateUserDetails(this._appContext.currentUser).subscribe((data:any) => {
            console.log(data,"updated mail")
            this.otpField = false;
            this.emailField = true;
            this.emailEditField = false;
            // for(let i = 0;i < this.userListData?.length;i++){
              if(this.currentUserDataMap?.userUUID == data?.userUUID){
                this.currentUserDataMap = data;
                this.otpForm.controls['otp'].setValue(null);   
              }
            // }
            // globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
            this._logger.info("UI", "Self Marker InfoWindow Edited E-Mail", { component: "Markeriw", userUUID:  this._appContext.currentUser['userUUID'], markeremail: this.emailForm.value.email });
          })
      }
    });
  }
onFocusOutEventForUsername(ev){
  console.log(ev.target.value,"user name checking");
  if(ev.target.value != "" && this.currentUserDataMap?.userName != ev.target.value){
    this._appContext.currentUser['userName'] = ev.target.value;
    this.userObj = this._appContext.currentUser;
    this.apiService.updateUserDetails(this._appContext.currentUser).subscribe((data) => {
      this.username = ev.target.value;
      this.currentUserDataMap = data;
      this._logger.info("UI", "Self Marker InfoWindow Edited User Name", { component: "Markeriw", userUUID: this._appContext.currentUser['userUUID'], markerusername: ev.target.value });
    })
  }else{
    console.log("same")
  }
}
  cameraimagepopup(i,ind) {
    let dialogRef = this.dialog.open(CameraImagePopup,
      {

        data: [i,ind],
         panelClass: 'customcamerimagepopup'
      });
      dialogRef.afterClosed().subscribe((result:any) => {
        if(result?.events == 'editProfile'){
          console.log(result,"result checking");
          this._appContext.currentUser['userProfile'] = result?.data?.userPhoto;
          this.currentUserDataMap['userProfile'] = result?.data?.userPhoto;
          console.log(this._appContext.currentUser,"this._appContext.currentUser profile")
          this.apiService.updateUserDetails(this._appContext.currentUser).subscribe((data:any) => {
            console.log(data,"updated mail")
            // for(let i = 0;i < this.userListData?.length;i++){
              if(this.currentUserDataMap?.userUUID == data?.userUUID){
                this.currentUserDataMap = data;
              }
            // }
            // globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
            this._logger.info("UI", "Self Marker InfoWindow Edited E-Mail", { component: "Markeriw", userUUID:  this._appContext.currentUser['userUUID'], currentUserProfileUrl: result?.data?.userPhoto });
          })
        }else{
          console.log("close")
        }
      })
  }

  mapDevicePopup() {
    let dialogRef = this.dialog.open(MapUnmapDevicePopup,
      {

        data: [this.deviceId,this.mapDeviceScanShow,this.currentUserDataMap],
         panelClass: 'mapUnmapPopup'
      });
      dialogRef.afterClosed().subscribe((result:any) => {
        if(result?.events == 'mapDevice'){
          this.mapDevicetoUser(result?.data);
          // console.log(result,"result checking");
          // this._appContext.currentUser['userProfile'] = result?.data?.userPhoto;
          // this.currentUserDataMap['userProfile'] = result?.data?.userPhoto;
          // this.apiService.updateUserDetails(this._appContext.currentUser).subscribe((data:any) => {
          //   console.log(data,"updated mail")
          //   // for(let i = 0;i < this.userListData?.length;i++){
          //     if(this.currentUserDataMap?.userUUID == data?.userUUID){
          //       this.currentUserDataMap = data;
          //     }
          //   // }
          //   // globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
          //   this._logger.info("UI", "Self Marker InfoWindow Edited E-Mail", { component: "Markeriw", userUUID:  this._appContext.currentUser['userUUID'], currentUserProfileUrl: result?.data?.userPhoto });
          // })
        }else{
          console.log("close")
        }
      })
  }
  zoomChange(ev){
    console.log(ev,"zoom checking");
    this.zoom = ev;
  }
  mapNavUserListDropdown(ev){
    // alert("map")
    console.log(ev,"user list in map");
    
    for(let i = 0;i < this.userListData?.length;i++){
      console.log(this.userListData[i],"this.userListData[i]")
      if(this.userListData[i].userUUID == ev?.key){
        console.log(this.userListData[i]?.lastLoc,"userName");
        if(this.userListData[i]?.lastLoc != undefined){
        let lastLoc = JSON.parse(this.userListData[i]?.lastLoc);
        console.log(lastLoc,"lastLoc");
       
        this.lat = lastLoc?.lat;
        this.lng = lastLoc?.lng;
        this.zoom = 18;
        }
      }
    }
  }
  ngAfterContentChecked() {
    this.cdref.detectChanges();
    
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
              this.currentUserDataMap = users['usersData'][i];
              console.log(typeof this.currentUserDataMap?.trackFrom,"type check")
              if(this.currentUserDataMap?.trackFrom == undefined){
                this.currentUserDataMap["trackFrom"] = "Web App";
              }
              this.emailForm.controls['email']?.setValue(this.currentUserDataMap?.useremail ? this.currentUserDataMap?.useremail : null);
              this.mobileForm.controls['mobile']?.setValue(this.currentUserDataMap?.usermobile ? this.currentUserDataMap?.usermobile : null);
              // console.log(users['usersData'][i],"users['usersData'][i]")
              // if (this.userObj['lastLoc'] != undefined) {
              //   let lastLoc = JSON.parse(this.userObj['lastLoc']);
              //   users['usersData'][i].lastLoc = JSON.stringify({ lat: lastLoc['lat'], lng: lastLoc['lng'] });
              
              // }
            }
          }
          this.userListData = users['usersData']
          console.log( this.userListData,"after  this.userListData")
    //         this.myInterval = setInterval(function(){
    //   console.log("mmk");
    //   if ('geolocation' in navigator) {
    //     navigator.geolocation.watchPosition((position) => {
    //       // alert("posi")
    //     //  console.log(position,"position ");
    //      console.log(position.coords,"position loop")
    //       // this.currentPosition = position;
    //     })
    //   }
    // }, 2000);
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
       console.log(msg[0],"msg[0]")
       console.log("entry.latlng.lat: "+msg[0].Lat); 
       console.log("entry.latlng.lng: "+msg[0].Lng); 
       console.log(this.userListData[i],"this.userListData[i] checking the device id")
      //  let sp = this.userListData[i].userUUID.split(':');
      //  console.log(sp,"sp checking")
      if(this.userListData[i]?.trackFrom != "Web App" && msg[0].DeviceId == this.userListData[i].deviceId){
        // alert("mobile matching")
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
          // ${this.userListData[i].UserName}
          this.toastr.success(` ${this.gfListData[gi].geofence?.fenceDetails?.fenceName} ${msg[0].FenceResult}`);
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
  getScanner(data){
    // alert("get")
    this.scannerShow = true;
  
      data.start();
    // action.toggleCamera();
  }
  getResult(ev,data,user){
    console.log(user,"user")
    console.log(typeof ev,ev,"ev type")
    console.log(data,"action")
    if(ev != '' && ev != null){
      let sp = ev.split('$');
      if(sp[0] === "#riverway"){
        // alert("valid");
        this.qrInputShow = true;
        this.qrshow = true;
        this.qrScanMessage.code = 1;
        this.qrScanMessage.title = "QR code scanned sucessfully"
        this.deviceId = sp[1];
        // IOTMapDeviceToUser
        
       
        // setTimeout(()=>{
        //   this.qrshow = false;
        // },5000)
        
      }else{
        this.qrInputShow = true;
        // alert("invalid");
        this.qrshow = true;
        this.qrScanMessage.code = 0;
        this.deviceId = "";
        this.qrScanMessage.title = "Invalid QR code";
        // setTimeout(()=>{
        //   this.qrshow = false;
        // },5000)
      }
      console.log(ev,"scanner data");
      // scanner.toggleCamera();
      this.scannerShow = false;
   
        data.stop();
  
    }else{
console.log("else")
    }
   
  }
 
  mapDevicetoUser(deviceId){
    console.log(deviceId,"data checking");
    this._api.IOTMapDeviceToUser(deviceId,this.currentUserDataMap?.userUUID).subscribe((res:any)=>{
      console.log(res,"res checking");
      if(res.status == 200){
        this.toastr.success('Map device to user sucessfully');
        // this._api.getAllUsers(this._appContext.eventData['eventUUID']).subscribe((users) => {
          // alert("ngoninit")
          // let userListData = users['usersData'];
          // this.userListData = users['usersData'];
          console.log(this._appContext.currentUser,"this._appContext.currentUser")
          // console.log(this.userListData,"this.userListData checking map1")
        //   let lati:any = this.currentPosition?.coords?.latitude
        //   let long:any = this.currentPosition?.coords?.longitude
        // let lastLoc = {lat:lati,lng:long};
        // console.log(lastLoc,"lastLoc")
          for(let i = 0;i< this.userListData?.length;i++){
            if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID){
              // alert("match")
              // users['usersData'][i].lastLoc = JSON.stringify(lastLoc);
              // console.log(users['usersData'][i],"users['usersData'][i]")
              // if (this.userObj['lastLoc'] == undefined) {
                // let lastLoc = JSON.parse(this.userObj['lastLoc']);
                // users['usersData'][i].lastLoc = JSON.stringify({ lat: lastLoc['lat'], lng: lastLoc['lng'] });

              // }
              this.deviceId = deviceId;
              this.userListData[i]['deviceId'] = deviceId;
            }
          }
         
          console.log( this.userListData,"after  this.userListData map device to user")
        // })
      }
      
      
    })
  }
  //map start
getLat(data){
  if(data != undefined || data != null){
    let lat = JSON.parse(data);
    // console.log(lat.lat,"lat.lat")
    // if(typeof lat.lat == "string"){

    // }
    return parseFloat(lat.lat);
  }else{
    return null;
  }
  
  }
  getLng(data){
    if(data != undefined || data != null){
    let lat = JSON.parse(data);
    // console.log(lat.lng,"lat.lng")
    return parseFloat(lat.lng);
    }
    else{
      return null;
    }
    }
    clickedMarker(m,infowindow, i){
      this.markerCurrentUser = m;
      this.username = m.userName;
      this.deviceId = m?.deviceId ? m?.deviceId : '';
      console.log(this.deviceId,typeof this.deviceId,"device id checking")
      console.log(m,i,"map checking");
      console.log(m,"device map checking");
      if(this.deviceId != ""){
        this.mapDeviceScanShow = true;
      }else{
        this.mapDeviceScanShow = false;
      }
      
      // this.lat = m.lat;
      // this.lng = m.lng;
    // this.devicedata = m;
    if (this.previous) {
      this.previous?.close();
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
    checkfieds(data,ind){
      if(data == 'email'){
        this.emailField = true;
        this.emailEditField = false;
        var email = document.getElementsByClassName("email_edit_input")[0];
        console.log(email,"email checking")
      }else if(data == 'mobile'){
        this.mobileEditField = false;
      }else if(data == 'otp'){
        this.otpField = false;
        this.emailField = true;
        this.emailEditField = false;
      }else if(data == 'Mobileotp'){
        this.mobileField = true;
        this.mobileEditField = false;
        this.mobileOtp = false;
      }
    }

  validateEmail(sEmail) {
    var reEmail = /^(?:[\w\!\#\$\%\&\'\*\+\-\/\=\?\^\`\{\|\}\~]+\.)*[\w\!\#\$\%\&\'\*\+\-\/\=\?\^\`\{\|\}\~]+@(?:(?:(?:[a-zA-Z0-9](?:[a-zA-Z0-9\-](?!\.)){0,61}[a-zA-Z0-9]?\.)+[a-zA-Z0-9](?:[a-zA-Z0-9\-](?!$)){0,61}[a-zA-Z0-9]?)|(?:\[(?:(?:[01]?\d{1,2}|2[0-4]\d|25[0-5])\.){3}(?:[01]?\d{1,2}|2[0-4]\d|25[0-5])\]))$/;
    if (!sEmail.match(reEmail)) {
      return false;
    }
    return true;
  }

  sanitizeImage(image) {
    return 'data:image/jpg;base64,' + image;
  }

  validatePhone(event) {
    var charCode = event.which || event.keyCode;
    console.log(charCode)

    if (charCode > 47 && charCode < 58)
      return true;
    else
      return false;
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
    trackChangeSel(ev,data){
      console.log(ev,data,"track checking");
      if(data.title === 'Mobile App'){
        // document.getElementsByClassName('floating_msg_bg')[0].setAttribute('style', 'display: none;');
        this.mapDeviceScanShow = true;
        
      }else{
        this.mapDeviceScanShow = false; 
        this.qrInputShow = false;
      }
      this._appContext.currentUser['trackFrom'] = data.title;
      this.userObj = this._appContext.currentUser;
      this._trackerUsers.trackFromUpdated(this._appContext.currentUser);
      this.apiService.updateUserDetails(this._appContext.currentUser).subscribe((data) => {
        this.currentUserDataMap = data;
        this._logger.info("UI", "Self Marker InfoWindow Edited User Name", { component: "Markeriw", userUUID: this._appContext.currentUser['userUUID'],trackfrom:data });
        
        
      })
    }
    //info window email,mobile start here
  //   emailSubMit() {

  //     var email_error_message = selfUserPart.getElementsByClassName('email_error_message')[0];
  //     globalModal.loaderModal.setAttribute('style', 'display:block'); // show loader
  //     email_error_message.setAttribute("style", "display:none");
  //     var email = (<HTMLInputElement>email_edit_input).value;

  //     if (!this.validateEmail(email.trim())) {
  //       globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
  //       email_error_message.setAttribute("style", "display:block");
  //       return;
  //     }

  //     email_holder.setAttribute('style', 'display:block');
  //     editEmail.setAttribute('style', 'display:none');
  //     email_edit_field.setAttribute('style', 'display:none');

  //     console.log(otpEditField);
  //     $("#otpedit").show();
  //     otpEditField.setAttribute('style', 'display:block');
  //     let currentUserData = this.userData_;
  //     currentUserData['useremail'] = email;

  //     this.apiService.mailSend(email).subscribe((data) => {
  //       globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
  //       this._logger.info("UI", "Self Marker InfoWindow Edited E-Mail", { component: "Markeriw", userUUID: this.userData_['userUUID'], markeremail: email });
  //       console.log(data)
  //     });

  //     emailEditField.setAttribute('style', 'display:none');
  //     emailLabel.setAttribute('style', 'display:block');
  //     (<HTMLInputElement>emailLabel).innerHTML = email;
  //   }.bind(this));
  // }
    //info window email,mobile end here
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

    this.map = new google.maps.Map(this.mapRef?.nativeElement, mapOptions);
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
      // alert("new user after");
      console.log(newUser,"newUser")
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
    // alert("sucess")
    console.log("++++++success");
    // console.log(this._appContext,"current user")
    this._logger.debug("UI", "Received Self User Location Successfully.", { clientFunction: "success", component: "Map", latLng: { lat: location.coords.latitude, lng: location.coords.longitude } });
    this.first = false;
    this.errorFlag = true;
    let latLng1 = { latLng: { lat: location.coords.latitude, lng: location.coords.longitude }, userUUID: this.userObj['userUUID'] };
    let latLng = new google.maps.LatLng(location.coords.latitude, location.coords.longitude);
    let latLng2 = {
      lastLoc: JSON.stringify({ lat: location.coords.latitude, lng: location.coords.longitude }),
      accuracy: location.coords.accuracy, altitude: location.coords.altitude, altitudeAccuracy: location.coords.altitudeAccuracy,
      heading: location.coords.heading, speed: location.coords.speed, loctimestamp: location.coords.timestamp,
      userName: this.userObj['userName'], userUUID: this.userObj['userUUID'], eventId: this.eventObj['eventUUID'],
      currentTS: new Date().getTime()
    };
    let sendData = [{
      userUUID:this.userObj['userUUID'],
      lastLoc: JSON.stringify({ lat: location.coords.latitude, lng:location.coords.longitude })
    }
    ]
    let obj = {
      "lastLoc": JSON.stringify({ lat: location.coords.latitude, lng:location.coords.longitude }),
      "accuracy": location.coords.accuracy,
      "altitude": location.coords.altitude,
      "altitudeAccuracy": location.coords.altitudeAccuracy,
      "heading": location.coords.heading,
      "speed": location.coords.speed,
      "loctimestamp": location.coords.timestamp,
      "userName": this.userObj['userName'],
      "userUUID": this.userObj['userUUID'],
      "eventId": this.eventObj['eventUUID'],
      "trackFrom": "Web App",
      "currentTS": new Date().getTime()
    }
    this._trackerUsers.browserlocationPublished(obj);
    this.locservice.updateLocation(latLng2);
    // console.log(this.markerComponent);
    this.map.setCenter(latLng);

    let marker = this.createCM(latLng1, { userObject: this.userObj, sanitizer: this._sanitizer, isSelf: true });
    this._appContext.hmark[this.userObj['userUUID']] = marker;

    this.initMarker.emit({ latitudeLongitude: latLng1, userObject: this.userObj, sanitizer: this._sanitizer, isSelf: true });
    //this.sendUserLocationOnInterval();
    // this.emitservice.start();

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
    clearInterval(this.browserInterval);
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


@Component({
  selector: 'camera-image-popup',
  templateUrl: './camera-image-popup.html',
  styleUrls: ['./map.component.scss']
})

export class CameraImagePopup implements OnInit {
  constructor(public dialogRef: MatDialogRef<CameraImagePopup>, dialog: MatDialog, @Inject(MAT_DIALOG_DATA) public data: any, private toaster: ToastrService) { }
  imageChangedEvent: any = '';
  croppedImage: any = '';
  AccountOlddata: any;
  base64profilephoto: any;
  imageFormat: string = '';

  profilephotoobj: {  userPhoto: string };
  ngOnInit(): void {

    console.log(this.data, "popup data checking");
 
  }

  cropImage: boolean = false;
  fileChangeEvent(event: any): void {
    this.imageChangedEvent = event;
    this.cropImage = true;
    const file: File = event.target.files[0];
    console.log(file);
    var pattern = "image/*";
    var reader = new FileReader();
    const fileType = file.type;
    if (!file.type.match(pattern)) {
      // alert('invalid format');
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

      console.log(this.profilephotoobj);
      this.dialogRef.close({ events: 'editProfile',data: this.profilephotoobj})

    }

    else {
      this.dialogRef.close();
    }
    this.cropImage = false;
  }
}

//map or unmap device popup start here
@Component({
  selector: 'mapunmap-device-popup',
  templateUrl: './mapunmap-device-popup.html',
  styleUrls: ['./map.component.scss']
})

export class MapUnmapDevicePopup implements OnInit {
  scannerShow: boolean;
  mapBtnEnable:boolean = false;
  currentUserDataMap;
  deviceId: any;
  qrScanMessage ={
    code:null,
    title:null
  }
  qrInputShow: boolean;
  qrshow: boolean;
  constructor(public dialogRef: MatDialogRef<MapUnmapDevicePopup>, dialog: MatDialog, @Inject(MAT_DIALOG_DATA) public data: any, private toaster: ToastrService) { }

  ngOnInit(): void {
    this.deviceId = this.data[0];
    this.currentUserDataMap = this.data[2];
    console.log(this.data, "popup data checking");
    if(this.deviceId != ''){
      this.mapBtnEnable = true;
    }else{
      this.mapBtnEnable = false;
    }
  }

  
  
  getScanner(data){
    // alert("get")
    this.scannerShow = true;
  
      data?.start();
    // action.toggleCamera();
  }
  deviceIdEnter(ev){
    console.log(ev,"ev checking")
    console.log(ev.target.value,"ev val checking")
    this.qrshow = false;
    this.qrScanMessage.title = "QR code scanned sucessfully"
  }
  getResult(ev,data){
 
    console.log(typeof ev,ev,"ev type")
    console.log(data,"action")
    if(ev != '' && ev != null){
      let sp = ev.split('$');
      if(sp[0] === "#riverway"){
        // alert("valid");
        this.qrInputShow = false;
        this.qrshow = true;
        this.qrScanMessage.code = 1;
        this.qrScanMessage.title = "QR code scanned sucessfully"
        this.deviceId = sp[1];
      
        // IOTMapDeviceToUser
        
       
        // setTimeout(()=>{
        //   this.qrshow = false;
        // },5000)
        
      }else{
        this.qrInputShow = true;
        // alert("invalid");
        this.qrshow = true;
        this.qrScanMessage.code = 0;
        this.deviceId = "";
        this.mapBtnEnable = false;
        this.qrScanMessage.title = "Invalid QR code";
        // setTimeout(()=>{
        //   this.qrshow = false;
        // },5000)
      }
      console.log(ev,"scanner data");
      // scanner.toggleCamera();
      this.scannerShow = false;
   
        data.stop();
  
    }else{
console.log("else")
    }
    // this.mapBtnEnable = true;
   
  }

  mapDevicePopup() {
      this.dialogRef.close({ events: 'mapDevice',data: this.deviceId});
  }
}

//map or unmap device end here