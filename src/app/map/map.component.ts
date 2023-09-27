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
import { MapsAPILoader } from '@agm/core';
import { ToastrService } from 'ngx-toastr';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ApiService } from '../service/api.service';
import { ImageCroppedEvent } from 'ngx-image-cropper';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Observable, interval } from 'rxjs';
import { TrackerEventService } from '../service/tracker-event.service';
import { TrackerApiSocketService } from '../service/tracker-api-socket-service';
// LatLngBounds, LatLngBoundsLiteral
import { GoogleMapsAPIWrapper, AgmMap} from '@agm/core';
import { FeatureComingSoonComponent } from '../feature-coming-soon/feature-coming-soon.component';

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
  // @ViewChild('map') mapRef: ElementRef;
  // @ViewChild("markerContainer", { read: ViewContainerRef }) markerContainer: any;
  browserInterval;
  userListData:any = [];
  marker: any;
  zoom = 20;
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
  agmInfoShow:boolean = false;
  statusShow:boolean = false;
  StatusData;
  timeGap: any;
  taskAssignShow:boolean = false;
  userInfoShow:boolean = true;
  TaskAssignData = [
    {id:1,email:"venu1@elpis.com",mobile:"9945451998",address:"3rd Floor, No. 102, 1, Mahadevapura, Bengaluru-560016"},
    {id:2,email:"venu2@elpis.com",mobile:"9945451998",address:"3rd Floor, No. 102, 1, Mahadevapura, Bengaluru-560016"},
    {id:3,email:"venu3@elpis.com",mobile:"9945451998",address:"3rd Floor, No. 102, 1, Mahadevapura, Bengaluru-560016"},
    {id:4,email:"venu4@elpis.com",mobile:"9945451998",address:"3rd Floor, No. 102, 1, Mahadevapura, Bengaluru-560016"},
    {id:5,email:"venu5@elpis.com",mobile:"9945451998",address:"3rd Floor, No. 102, 1, Mahadevapura, Bengaluru-560016"},
    {id:6,email:"venu6@elpis.com",mobile:"9945451998",address:"3rd Floor, No. 102, 1, Mahadevapura, Bengaluru-560016"},
    {id:7,email:"venu7@elpis.com",mobile:"9945451998",address:"3rd Floor, No. 102, 1, Mahadevapura, Bengaluru-560016"},
    {id:8,email:"venu8@elpis.com",mobile:"9945451998",address:"3rd Floor, No. 102, 1, Mahadevapura, Bengaluru-560016"},
    {id:9,email:"venu9@elpis.com",mobile:"9945451998",address:"3rd Floor, No. 102, 1, Mahadevapura, Bengaluru-560016"},
    {id:10,email:"venu10@elpis.com",mobile:"9945451998",address:"3rd Floor, No. 102, 1, Mahadevapura, Bengaluru-560016"},
    {id:11,email:"venu11@elpis.com",mobile:"9945451998",address:"3rd Floor, No. 102, 1, Mahadevapura, Bengaluru-560016"},
    {id:12,email:"venu12@elpis.com",mobile:"9945451998",address:"3rd Floor, No. 102, 1, Mahadevapura, Bengaluru-560016"}
  ]
  taskStatusData = [
    {title:"assigned",id:0},
    {title:"in progress",id:1},
    {title:"rejected",id:-1}
  ]
  assignTaskForm: FormGroup;
  selectedTaskForm: FormGroup;
  taskAssignIndex:number = null;
  taskAssignupdateShow:boolean = false;
  SHARE_URL = "https://falcond.riverway.in/delivery"; 
  currentuserUUID: any;
  currentAddres ={addr:null,lat:null,lon:null};
  currentTaskId;
  taskApprovalShow:boolean = false;
  taskAcceptDataFromSocket;
  directionsData = [];
  origin;
  destination = {lat:null,lng:null};
  deliveryloc = {lat:null,lng:null};
  public renderOptions = {
    suppressMarkers: true,
}
public markerOptions = {
  origin: {
      icon: '',
      height:0,
      width:0,
      opacity: 0,
      infoWindow: ``
  },
  destination: {
      icon: '../../assets/img/map-destination-icon.svg.svg',
      // height:"20p",
      // width:"20px",
      opacity: 1,
      infoWindow: `<h1>`
  },
};
loading:boolean = false;
audioPath ="";
customerDetails = [];
distance:any;
@ViewChild('audio') audio: ElementRef;
@ViewChild('options') text: ElementRef;
@ViewChild('button') btn: ElementRef;
  endshow: boolean = false;
  distanceData:any = [];
  currentTaskData;
  endShow:boolean = false;
  constructor(private _api: TrackerApiService, public sanitizer: Sanitizer,
    private apiService:ApiService,
    public _appContext: ContextService, private formBuilder: FormBuilder,
    private _logger: LoggerService, private _sanitizer: DomSanitizer,
    private resolver: ComponentFactoryResolver, private injector: Injector,
    private emitservice: LocationemitService, public createGroupService: createGroupService,
    private _locationservice: LocationService, private locservice: LocationEventService,
    private trackerEventService: EventService, private _event: EventService,
     private mapsAPILoader: MapsAPILoader,
    private toastr: ToastrService,private cdref: ChangeDetectorRef,public dialog: MatDialog,
    private trackerApiSocketService: TrackerApiSocketService
  ) {

    this._appContext['lastandroidUpdatedTime'] = 0;
    this.eventObj = this._appContext.eventData;
    this.userObj = this._appContext.currentUser;
    this.token = this._appContext.socketToken;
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

    // this.trackerEventService.publishGfAg(this._appContext.currentUser['userUUID']).subscribe((data) => {
      // this.trackerEventService.publishGF(data);
    // });
  }


  ngOnInit() {
let edata  = { eventId: this._appContext.eventData['eventUUID'], userUUID:this._appContext.currentUser.userUUID, userId: this._appContext.currentUser.userUUID, eventName:this._appContext.eventData['eventName'], userName: this._appContext.currentUser['userName'], source: "web" }
           this._event.groupEventsSubscribe(edata);
           this.locservice.groupEventsSubscribe(edata);
    this.emailField = true;
    this.mobileField = true;
    this. emailFormVal();
    this.mobileFormVal();
    this.otpFormVal();
    this.mobileOtpFormVal();
    this.mapsAPILoader.load().then(() => {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition((position) => {
          // console.log(position,"position check")
         let latLng2 = {
          lastLoc: JSON.stringify({ lat: position.coords.latitude, lng: position.coords.longitude }),
          accuracy: position.coords.accuracy, altitude: position.coords.altitude, altitudeAccuracy: position.coords.altitudeAccuracy,
          heading: position.coords.heading, speed: position.coords.speed, loctimestamp: position.timestamp,
          userName: this.userObj['userName'], userUUID: this.userObj['userUUID'], eventId: this.eventObj['eventUUID'],
          currentTS: new Date().getTime()
        };
          this.currentPosition = position;
          this._logger.info("UI","getting location from browser initial",{userUUID: this._appContext.currentUser['userUUID']})
          if(this.currentPosition){
          this._api.getAllUsers(this._appContext.eventData['eventUUID']).subscribe((users) => {
            let userList = users['usersData'];
            this._logger.info("UI", "getAllusers api response", { component: "map", userUUID: this._appContext.currentUser['userUUID'],data:users});
            // for (let user in userList) {
            //   if (userList[user]['userUUID'] != this.userObj['userUUID']) {
            //     localStorage.setItem(userList[user]['userUUID'],"");
            //     // var sdata = { eventId: this._appContext.eventData['eventUUID'],userId:userList[user]['userUUID'], userUUID: userList[user]['userUUID'], eventName: this._appContext.eventData['eventName'], userName: userList[user]['userName'], source: "web" }
            //     // if (this._appContext.iotadmin == true) {
            //       // this.locservice.userEventsSubscribe(sdata);
            //     //  this._event.userEventsSubscribe(sdata);
            //     // }
            
            //   }
            //   this._appContext.userDict[userList[user]['userUUID']] = userList[user];
            // }
            let lati:any = this.currentPosition?.coords?.latitude
            let long:any = this.currentPosition?.coords?.longitude
          let lastLoc = {lat:lati,lng:long};
          
          for(let i = 0;i< users['usersData']?.length;i++){
              if(users['usersData'][i].userUUID == this._appContext.currentUser.userUUID){
                this.lat = lati;
                this.lng = long;
                users['usersData'][i]['lastLoc'] = JSON.stringify(lastLoc);
                console.log(users['usersData'][i],"users['usersData'][i]")
                this.currentUserDataMap = users['usersData'][i];
                if(this.currentUserDataMap?.trackFrom == undefined){
                  this.currentUserDataMap["trackFrom"] = "Web App";
                }
                this.emailForm.controls['email']?.setValue(this.currentUserDataMap?.useremail ? this.currentUserDataMap?.useremail : null);
                this.mobileForm.controls['mobile']?.setValue(this.currentUserDataMap?.usermobile ? this.currentUserDataMap?.usermobile : null);
                let obj = {
                  "lastLoc": JSON.stringify({ lat: position.coords.latitude, lng:position.coords.longitude }),
                  "accuracy": position.coords.accuracy,
                  "altitude": position.coords.altitude,
                  "altitudeAccuracy": position.coords.altitudeAccuracy,
                  "heading": position.coords.heading,
                  "speed": position.coords.speed,
                  "loctimestamp": position.timestamp,
                  "userName": users['usersData'][i].userName,
                  "userUUID": users['usersData'][i].userUUID,
                  "eventId": this.eventObj['eventUUID'],
                  "trackFrom": "Web App",
                  "currentTS": new Date().getTime()
                }
                this.locservice.updateSocketLocation(obj)
              }else{
                users['usersData'][i]['taskAssignList'] = [];
              }
              users['usersData'][i]['isStatus'] = false;
              users['usersData'][i]['isGreyOut'] = false;
              users['usersData'][i]['infoSelected'] = false;
              users['usersData'][i]['errorSelected'] = false;
              users['usersData'][i]['locationDelaySelected'] = false;
              users['usersData'][i]['taskApprovalShow'] = false;
              users['usersData'][i]['taskApprovalData'] = null;
              users['usersData'][i]['taskAssignShow'] = false;
              users['usersData'][i]['userInfoShow'] = true;
            
              let udata = { eventId: this._appContext.eventData['eventUUID'],userId:users['usersData'][i]['userUUID'], userUUID: users['usersData'][i]['userUUID'],
               eventName: this._appContext.eventData['eventName'], userName: users['usersData'][i]['userName'], source: "web" };
              this._event.userEventsSubscribe(udata);
              this.locservice.userEventsSubscribe(udata);
            }
            this.userListData = users['usersData'];
            this.trackFromBrowser();
             let currentuserUUID = this._appContext.currentUser.userUUID.split(':')[1];
             console.log(this._appContext.currentUser.userUUID,currentuserUUID,"currentuserUUID 0")
    this._api.getTaskAssignData(currentuserUUID,0).subscribe((res:any)=>{
    for(let i = 0; i < this.userListData?.length;i++){
      if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID && this._appContext.currentUser.userUUID != this.eventObj?.eventCreator){
      this.userListData[i]['taskAssignList'] = res?.taskList;
      this.userListData[i]['taskAssignPopup'] = res?.taskList;
        for(let j = 0;j < this.userListData[i]['taskAssignPopup']?.length;j++){
          // console.log(this.userListData[i]['taskAssignPopup'][j],"this.userListData[i]['taskAssignPopup'][j]")
          // this.userListData[i]['taskAssignList'][j]['taskApprovalData'] = false;
          if(this.userListData[i]['taskAssignPopup'][j]['taskStatus'] == 0){
            this.userListData[i]['taskAssignPopup'][j]['taskApprovalData'] = true;
            this.audioPath ="https://notificationsounds.com/storage/sounds/file-sounds-881-look-this-is-what-i-was-talking-about.mp3";
            this.audio?.nativeElement?.play();
            
          }
        }
      }
      
    }
    
  })

  this._api.getTaskAssignData(currentuserUUID,1).subscribe((res:any)=>{
    // console.log(res,"res task list");
    let userData = this.userListData;
    for(let i = 0; i < userData?.length;i++){
      // console.log(userData[i].userUUID,this._appContext.currentUser.userUUID,this.eventObj?.eventCreator,"task checking")
      if(userData[i].userUUID == this._appContext.currentUser.userUUID && this._appContext.currentUser.userUUID != this.eventObj?.eventCreator){
      userData[i]['taskAssignList'] = res?.taskList;
      this.currentTaskData = res?.taskList[0]
      console.log(res?.taskList,"task list")
      // console.log(userData[i]['taskAssignList'],"userData[i]['taskAssignList']")
        for(let j = 0;j < userData[i]['taskAssignList']?.length;j++){
          // console.log(userData[i]['taskAssignList'][j],"inprogress");
          this.customerDetails.push(userData[i]['taskAssignList'][j]);
          console.log(this.customerDetails,"this.customerDetails")
          console.log(userData[i],"userData")
          let evTaskId = {
            taskId:userData[i]['taskAssignList'][j].taskId
          }
          console.log(evTaskId,"evTaskId")
          this._event.taskSubscribe(evTaskId);
          this.locservice.taskSubscribe(evTaskId);
          let comp = JSON.parse(userData[i].lastLoc);
          this.origin = comp;
          this.deliveryloc = comp;
          this.destination = {lat:parseFloat(userData[i]['taskAssignList'][j]['custAddrLat']),
          lng:parseFloat(userData[i]['taskAssignList'][j]['custAddrLon'])};
            let service:any = new google.maps.DistanceMatrixService();
            let req =  {
              origins: [this.deliveryloc],
              destinations: [this.destination],
              travelMode: google.maps.TravelMode.DRIVING,
              unitSystem: google.maps.UnitSystem.METRIC,
              avoidHighways: false,
              avoidTolls: false,
            }
            service.getDistanceMatrix(req).then((response) => {
              this.distanceData = response?.rows[0]?.elements[0];
              console.log(this.distanceData,"distancedata"); 
              let taskId = userData[i]['taskAssignList'][j].taskId;
              let dir = {taskId :taskId, distance: this.distanceData}
              this.locservice.directionsUpdatedEmit(dir);
              if(this.distanceData?.distance?.value < 100){
                let data = 'User:'+this.currentTaskData?.taskerId;
                console.log(data,this._appContext.currentUser.userUUID,"this._appContext.currentUser.userUUID")
                if(this._appContext.currentUser.userUUID == data){
                    this.endShow = true;
                }else{
                  
                }
              }
            })
          
          
        }
      }
      
    }
    // this.zoom =15;
    // console.log(this.customerDetails,"customerDetails")

  })
            // console.log( this.userListData,"after  this.userListData");
            this._logger.info("UI", "after get all users adding extra properties", { component: "map", userUUID: this._appContext.currentUser['userUUID'],data:this.userListData});
           
          
          })
        }
        });
      }
      
    });
    // console.log(this.userListData,"this.userListData test")
   
    // this._trackerUsers.userAddedOn().subscribe((res:any) =>{
    // //  console.log(res,"user reciving new");
    //  this._logger.info("UI", "user added to group socket triggered", { component: "map", userUUID: this._appContext.currentUser['userUUID'],data:res});
    //   let useradded = res;
    //   useradded['isStatus'] = false;
    //   useradded['isGreyOut'] = false;
    //   useradded['infoSelected'] = false;
    //   useradded['errorSelected'] = false;
    //   useradded['locationDelaySelected'] = false;
    //  this.userListData.push(useradded);
    //  let sdata = { eventId: this._appContext.eventData['eventUUID'],userId:useradded['userUUID'], userUUID: useradded['userUUID'], eventName: this._appContext.eventData['eventName'], userName: useradded['userName'], source: "web" }
    //  this._event.userEventsSubscribe(sdata);
    //  this.locservice.userEventsSubscribe(sdata);
    //   // console.log(this.userListData,"this.userListData new user"); 
    // })
    this._event.userAddedtoGroupFromSocket().subscribe((res:any)=>{
      this._logger.info("UI", "user added to group socket triggered", { component: "map", userUUID: this._appContext.currentUser['userUUID'],data:res});
        let useradded = res?.userObject;
        useradded['isStatus'] = false;
        useradded['isGreyOut'] = false;
        useradded['infoSelected'] = false;
        useradded['errorSelected'] = false;
        useradded['locationDelaySelected'] = false;
       this.userListData.push(useradded);
       let sdata = { eventId: this._appContext.eventData['eventUUID'],userId:useradded['userUUID'], userUUID: useradded['userUUID'], eventName: this._appContext.eventData['eventName'], userName: useradded['userName'], source: "web" }
       this._event.userEventsSubscribe(sdata);
       this.locservice.userEventsSubscribe(sdata);
         console.log(this.userListData,"this.userListData new user"); 
    })
    this._event.userDetailsUpdateFromSocket().subscribe((res:any)=>{
      this._logger.info("UI","user details updated Recived from socket",{data:res})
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
    this._event.userRemovedFromSocket().subscribe((res:any)=>{
      // alert("remove");
      console.log(res,"res user remove")
      let userObj = res['userObject'];
      for(let i = 0;i < this.userListData?.length;i++){
        if(userObj?.userUUID === this.userListData[i]?.userUUID){
            this.userListData.splice(i,1);
        }
      }
      
        this._logger.info("UI", 'User Removed Received', { eventObj: this.eventObj, userObj: this.userObj, component: "map" });
  })
    // this._trackerUsers.sendUpdatedUserDetail().subscribe((res:any)=>{
    //   // console.log(res,"detils socket");
    //   this._logger.info("UI","user details updated Recived from socket",{data:res})
    //   if(res?.userUUID != this._appContext.currentUser.userUUID){
    //   for (let i = 0; i < this.userListData?.length;i++) {
    //     if(res?.userUUID == this.userListData[i]?.userUUID){
    //       this.userListData[i].userName = res?.userName;
    //       this.userListData[i].userProfile = res?.userProfile;
    //       this.userListData[i].usermobile = res?.usermobile;
    //       this.userListData[i].useremail = res?.useremail;
    //       } 
    //      }
    //     }
    // })
   
// this._trackerUsers.receivingLocationFromSocket().subscribe((res:any) =>{
//   this._logger.info("UI","location reciving from socket",{data:res});
//   // console.log(res,"reciving location from socket");
// for (let i = 0; i < this.userListData?.length;i++) {
//  if(res?.userUUID == this.userListData[i]?.userUUID){
//    this.userListData[i].lastLoc = res?.lastLoc;
//    this.userListData[i].currentTS = res?.currentTS;
//    this.deliveryloc = JSON.parse(res?.lastLoc);
//     } 
//   }
// })userLoc
this.locservice.userLoc().subscribe((res:any) =>{
  // alert("location rec map")
    this._logger.info("UI","location reciving from socket",{data:res});
    console.log(res,"reciving location from socket");
  for (let i = 0; i < this.userListData?.length;i++) {
   if(res?.userUUID === this.userListData[i]?.userUUID){
     this.userListData[i].lastLoc = res?.lastLoc;
     this.userListData[i].currentTS = res?.currentTS;
     this.userListData[i]['isStatus'] = false;
    this.userListData[i]['errorSelected'] = false;
    if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID && this._appContext.currentUser.userUUID != this.eventObj?.eventCreator){
      let loc = JSON.parse(res?.lastLoc);
    this.deliveryloc = {lat:loc?.lat,lng:loc?.lng}
    }
      } 
    }
  })
// this._trackerUsers.greyColorMarkerSocket().subscribe((res:any) =>{
//   this._logger.info("UI","grey color marker res from socket",{data:res})
//   for (let i = 0; i < this.userListData?.length;i++) {
//    if(res?.userUUID == this.userListData[i]?.userUUID){
//     //  console.log("matching")
//      this.userListData[i]['isGreyOut'] = res?.isGreyOut;
//      if(res?.isGreyOut == false){
//       this.userListData[i]['errorSelected'] = false;
//      }
    
//       } 
//     }
//   })

  this._event.adminTaskAssignToDelivery().subscribe((res:any)=>{
    // console.log(res,"reciving res");
    for(let i = 0; i < this.userListData?.length;i++){
      let userUUID = this.userListData[i]?.userUUID.split(':')[1];
      if(res?.taskerId == userUUID){
        this._api.getTaskAssignData(res?.taskerId,0).subscribe((res1:any)=>{
          // console.log(res,"res task list")
          for(let i = 0; i < this.userListData?.length;i++){
            // console.log(this.userListData[i].userUUID,this._appContext.currentUser.userUUID,this.eventObj?.eventCreator,"task checking")
            if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID && this._appContext.currentUser.userUUID != this.eventObj?.eventCreator){
            this.userListData[i]['taskAssignPopup'] = res1?.taskList;
            // console.log(this.userListData[i]['taskAssignPopup'],"this.userListData[i]['taskAssignList']")
              for(let j = 0;j < this.userListData[i]['taskAssignPopup']?.length;j++){
                // console.log(this.userListData[i]['taskAssignPopup'][j],"this.userListData[i]['taskAssignPopup'][j]")
                // this.userListData[i]['taskAssignList'][j]['taskApprovalData'] = false;
                // console.log(this.userListData[i]['taskAssignPopup'][j]['taskId'],res?.taskId,"final check")
                if(this.userListData[i]['taskAssignPopup'][j]['taskId'] == res?.taskId){
                  this.userListData[i]['taskAssignPopup'][j]['taskApprovalData'] = true;
                  this.audioPath = "https://notificationsounds.com/storage/sounds/file-sounds-881-look-this-is-what-i-was-talking-about.mp3";
                  this.audio?.nativeElement?.play();
                  // this.text.nativeElement.innerHTML = `autoplay: ${
                  //   this.audio.nativeElement.autoplay ? 'on' : 'off'
                  // } loop: ${this.audio.nativeElement.loop} muted: ${
                  //   this.audio.nativeElement.muted
                  // }`;
              
                  // this.btn.nativeElement.click();
                  // this.audio.nativeElement.play();
                }
              }
            }
            
          }
          
      
        })
      }
    }
   
  })

  this._event.taskStatusUpdated().subscribe((res:any)=>{
    // console.log(res,"reciving res task update");
    for (let i = 0; i < this.userListData?.length;i++) {
        // console.log(res,this.userListData[i],"match data")
        for(let j= 0;j < this.userListData[i]?.taskAssignList?.length;j++){
          if(this.userListData[i]?.taskAssignList[j].taskerId ==  this._appContext.currentUser.userUUID){
            if(this.userListData[i]?.taskAssignList[j]?.taskId == res?.taskId){
              this.userListData[i].taskAssignList[j]['taskStatus'] = res.taskStatus
              this.currentTaskData = res;
            }
          }
        }
    }

  })

  this._event.taskAddressUpdated().subscribe((res:any)=>{
    console.log(res,"address update socket")
    if(this.currentTaskData?.taskId === res?.taskId){
    this.currentTaskData = res;
    this.destination = {lat:res?.custAddrLat,lng:res?.custAddrLon}
    }
  })

setInterval(()=>{
let d = new Date();
for(let i = 0;i < this.userListData?.length;i++){
  var t1 = new Date();
  var t2 = this.userListData[i].currentTS;
  var dif = Math.abs(t1.getTime() - t2) / 1000;
  if(dif > 6){
    this.userListData[i]['isStatus'] = true;
  }else{
    this.userListData[i]['isStatus'] = false;
    this.userListData[i]['errorSelected'] = false;
   // this.statusShowClose();
  }
}
},6000)


  setInterval(()=>{
    if(this.deliveryloc?.lat != null && this.destination?.lat != null){
      this.origin = this.deliveryloc;
      // this.zoom = 15;
      let service:any = new google.maps.DistanceMatrixService();
      let req =  {
        origins: [this.deliveryloc],
        destinations: [this.destination],
        travelMode: google.maps.TravelMode.DRIVING,
        unitSystem: google.maps.UnitSystem.METRIC,
        avoidHighways: false,
        avoidTolls: false,
      }
      service.getDistanceMatrix(req).then((response) => {
        this.distanceData = response?.rows[0]?.elements[0];
        let dir = {taskId :this.currentTaskData?.taskId, distance: this.distanceData}
        this.locservice.directionsUpdatedEmit(dir);
        console.log(this.distanceData,"distancedata"); 
        if(this.distanceData?.distance?.value < 100){
          let data = 'User:'+this.currentTaskData?.taskerId;
          console.log(data,this._appContext.currentUser.userUUID,"this._appContext.currentUser.userUUID")
          if(this._appContext.currentUser.userUUID == data){
              this.endShow = true;
          }else{
            
          }
        }
      })
    }
  },30000)

  
  }
  getUserUUId(id){
    let userUUID = id?.split(':')[1];
    return userUUID;
  }
  getIconUrl(i){ 
    if(i.userUUID == this.currentUserDataMap?.userUUID && (i?.isStatus == false || i?.isStatus == undefined) && (i?.isGreyOut == false || i?.isGreyOut == undefined)){
      // return 'green';
      return '../../assets/img/green-rw-marker-60.svg'
    }else if(i.userUUID != this.currentUserDataMap?.userUUID && (i?.isStatus == false || i?.isStatus == undefined) && (i?.isGreyOut == false || i?.isGreyOut == undefined)){
    //  return 'blue';
    return '../../assets/img/blue-rw-marker-60.svg'
    }else if(i?.isStatus == true && (i?.isGreyOut == false || i?.isGreyOut == undefined)){
     // return i.userUUID == this.currentUserDataMap?.userUUID ? 'green':'blue';
     return i.userUUID == this.currentUserDataMap?.userUUID ? '../../assets/img/green-rw-marker-60.svg':'../../assets/img/blue-rw-marker-60.svg';
    }else if(i?.isGreyOut == true){
      //return 'red';
      return '../../assets/img/red-rw-marker-60.svg';
    }

   
  }
  getImageUrl(data){
    // alert("test")
    console.log(data,"data")
    return this.userListData[data]?.userProfile != undefined ? this.userListData[data]?.userProfile :'../../assets/img/Default_dark_grey.svg'
  }
  getcolor(i){ 
    if(i.userUUID == this.currentUserDataMap?.userUUID && (i?.isStatus == false || i?.isStatus == undefined) && (i?.isGreyOut == false || i?.isGreyOut == undefined)){
      return 'green';
    }else if(i.userUUID != this.currentUserDataMap?.userUUID && (i?.isStatus == false || i?.isStatus == undefined) && (i?.isGreyOut == false || i?.isGreyOut == undefined)){
     return 'blue';
    }else if(i?.isStatus == true && (i?.isGreyOut == false || i?.isGreyOut == undefined)){
     return i.userUUID == this.currentUserDataMap?.userUUID ? 'green':'blue';
    }else if(i?.isGreyOut == true){
      return 'red';
    }

   
  }
  // getTask(){
  //   let data = 'User:'+this.currentTaskData?.userUUID;
  //   console.log(data,this._appContext.currentUser.userUUID,"this._appContext.currentUser.userUUID")
  //   if(this._appContext.currentUser.userUUID == data){
  //     return true;
  //   }else{
  //     return false;
  //   }
  // }
  trackFromBrowser(){
    if(this.currentUserDataMap?.trackFrom == undefined || this.currentUserDataMap?.trackFrom == "Web App"){
      this._logger.info("UI","trackfrombrowser function executing",{data:this._appContext.currentUser})
      this.browserInterval = setInterval(()=>{
          if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
              (position) => {
                if (position) {
                  for(let i = 0;i< this.userListData?.length;i++){
                    if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID){
                        let sendData = [{
                                          userUUID:this.userListData[i].userUUID,
                                          lastLoc: JSON.stringify({ lat: position.coords.latitude, lng: position.coords.longitude })
                                        }]
                        let latLng1 = {
                          lastLoc: JSON.stringify({ lat: position.coords.latitude, lng: position.coords.longitude }),
                          accuracy: position.coords.accuracy, altitude: position.coords.altitude, altitudeAccuracy: position.coords.altitudeAccuracy,
                          heading: position.coords.heading, speed: position.coords.speed, loctimestamp: position.timestamp,
                          userName: this.userListData[i]['userName'], userUUID: this.userListData[i]['userUUID'], eventId: this.eventObj['eventUUID'],
                          currentTS: new Date().getTime()
                        };
                        let obj;
                        console.log(this.currentTaskData,"this.currentTaskData")
                        if(this.currentTaskData != undefined && this.currentTaskData !=null){
                        obj = {
                          "lastLoc": JSON.stringify({ lat: position.coords.latitude, lng:position.coords.longitude }),
                          "accuracy": position.coords.accuracy,
                          "altitude": position.coords.altitude,
                          "altitudeAccuracy": position.coords.altitudeAccuracy,
                          "heading": position.coords.heading,
                          "speed": position.coords.speed,
                          "loctimestamp": position.timestamp,
                          "userName": this.userListData[i].userName,
                          "userUUID": this.userListData[i].userUUID,
                          "eventId": this.eventObj['eventUUID'],
                          "trackFrom": "Web App",
                          "currentTS": new Date().getTime(),
                          "taskId":this.currentTaskData?.taskId
                        }
                      }else{
                        obj = {
                          "lastLoc": JSON.stringify({ lat: position.coords.latitude, lng:position.coords.longitude }),
                          "accuracy": position.coords.accuracy,
                          "altitude": position.coords.altitude,
                          "altitudeAccuracy": position.coords.altitudeAccuracy,
                          "heading": position.coords.heading,
                          "speed": position.coords.speed,
                          "loctimestamp": position.timestamp,
                          "userName": this.userListData[i].userName,
                          "userUUID": this.userListData[i].userUUID,
                          "eventId": this.eventObj['eventUUID'],
                          "trackFrom": "Web App",
                          "currentTS": new Date().getTime()
                        }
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
                      // this._logger.info("UI", "it's not sending location to socket from map component why bec current and previous locations same", { component: "map", userUUID: this._appContext.currentUser['userUUID'], loc: latLng1});
                    }else{
                      // console.log("prev and current not same");
                      this._logger.info("UI", "sending location to socket from map component", { component: "map", userUUID: this._appContext.currentUser['userUUID'], loc: latLng1});
                      // this._trackerUsers.browserlocationPublished(obj);
                      // this.locservice.updateLocation(latLng1);
                      this.locservice.updateSocketLocation(obj)

                      
                    }
                      
                    }
                  }
  
                }
              },
              (error) => console.log(error)
            );
          } else {
            this._logger.error("UI","Geolocation is not supported by this browser",{data:this._appContext?.currentUser},"");
            alert('Geolocation is not supported by this browser.');
          // }
        }
        }, 2000);
  }else{
    this._logger.info("UI","clear the set interval for location",{data:this._appContext?.currentUser})
    clearInterval(this.browserInterval);
  }
  }
  
  getImageUr(data){
    
    if(data?.userUUID == this.currentUserDataMap?.userUUID){
      return data?.userProfile;
    }
    
  }
  showAllMarkers(){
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
      'email': [null, [Validators.required, Validators.pattern(emailregex)]]
    });
  }
  mobileFormVal() {
    let mobNumberPattern: RegExp = /^((\\+91-?)|0)?[0-9]{10}$/
    this.mobileForm = this.formBuilder.group({
       'mobile': [null, [Validators.required, Validators.pattern(mobNumberPattern)]]
    });
  }
  otpFormVal() {
    let mobNumberPattern: RegExp = /^((\\+91-?)|0)?[0-9]{10}$/
    this.otpForm = this.formBuilder.group({
       'otp': [null, [Validators.required]]
    });
  }
  mobileOtpFormVal() {
    let mobNumberPattern: RegExp = /^((\\+91-?)|0)?[0-9]{10}$/
    this.mobileOtpForm = this.formBuilder.group({
       'otp': [null, [Validators.required]]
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
    // console.log(this.mobileForm.value,"email value")
    this._appContext.currentUser['usermobile'] = this.mobileForm.value.mobile;
    this._api.smsSend(this.mobileForm.value.mobile).subscribe((data) => {
      // console.log(data,"sms data checking")
      // globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
     // this._logger.info("UI", "Self Marker InfoWindow mobile number changed by sms otp", { component: "map component info window", userUUID: this._appContext.currentUser['userUUID'], markermobile: this.mobileForm.value.mobile });
      // console.log(data)
    });
    
  }
  mobileOtpSubmit(){
    // console.log(this.mobileOtpForm.value)
    this._api.verifySms(this.mobileOtpForm.value.otp, this.mobileForm.value.mobile).subscribe((data:any) => {
      this._appContext.currentUser['usermobile'] = this.mobileForm.value.mobile;
      this._appContext.currentUser['verifiedmobile'] = this.mobileForm.value.mobile;
      let currentUser;
      // console.log(data,"verify mail data");
      if(data?.status == false){
       this.mobileOtpForm.controls['otp'].setValue(null);   
       this.mobileOtpForm.controls['otp'].setValidators(Validators.required);
        this.otpmsg = "Invalid OTP";
      }else{
          this.apiService.updateUserDetails(this._appContext.currentUser).subscribe((data:any) => {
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
            this._logger.info("UI", "Self Marker InfoWindow changed mobile no sucessfully", { component: "map", userUUID:  this._appContext.currentUser['userUUID'], data: data });
          })
      }
    });
  }
  mobileotpngSubmit(){

  }
  emailSubmit(){
  this.emailField = false;
  this.otpField = true;
  // console.log(this.emailForm.value,"email value")
  this._appContext.currentUser['useremail'] = this.emailForm.value.email;
  this._api.mailSend(this.emailForm.value.email).subscribe((data) => {
    // globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
    //this._logger.info("UI", "Self Marker InfoWindow changed email by email otp", { component: "map", userUUID: this._appContext.currentUser['userUUID'], markeremail: this.emailForm.value.email });
    // console.log(data)
  });
  }
  otpSubmit(){
    // console.log(this.otpForm.value)
    this._api.verifyEmail(this.otpForm.value.otp, this.emailForm.value.email).subscribe((data:any) => {
      this._appContext.currentUser['useremail'] = this.emailForm.value.email;
      this._appContext.currentUser['verifiedemail'] = this.emailForm.value.email;
      let currentUser;
      // console.log(data,"verify mail data");
      if(data?.status == false){
        this.otpForm.controls['otp'].setValue(null);   
        this.otpForm.controls['otp'].setValidators(Validators.required);
        this.otpmsg = "Invalid OTP";
      }else{
          this.apiService.updateUserDetails(this._appContext.currentUser).subscribe((data:any) => {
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
            this._logger.info("UI", "Self Marker InfoWindow changed E-Mail sucessfully", { component: "map", userUUID:  this._appContext.currentUser['userUUID'], data: data });
          })
      }
    });
  }
onFocusOutEventForUsername(ev,i){ 
  if(ev.target.value != ""){
    this._appContext.currentUser['userName'] = ev.target.value;
    this.userObj = this._appContext.currentUser;
    this.apiService.updateUserDetails(this._appContext.currentUser).subscribe((data) => {
      this.username = ev.target.value;
      this.currentUserDataMap = data; 
      this._logger.info("UI", "Self Marker InfoWindow Edited User Name", { component: "map", userUUID: this._appContext.currentUser['userUUID'], data: data });
    })
  }else{
    // console.log("same")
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
          this._appContext.currentUser['userProfile'] = result?.data?.userPhoto;
          this.currentUserDataMap['userProfile'] = result?.data?.userPhoto;
          this.apiService.updateUserDetails(this._appContext.currentUser).subscribe((data:any) => {
              if(this.currentUserDataMap?.userUUID == data?.userUUID){
                this.currentUserDataMap = data;
              }
            // }
            // globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
            this._logger.info("UI", "Self Marker InfoWindow profile picture", { component: "map", userUUID:  this._appContext.currentUser['userUUID'], data: data });
          })
        }else{
          // console.log("close")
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
        }else{
          // console.log("close")
        }
      })
  }
  zoomChange(ev){
    // console.log(ev,"zoom checking");
    this.zoom = ev;
  }
  mapNavUserListDropdown(ev){
    this.zoom = null;
    // console.log(ev,"user list in map");
    let len = this.userListData?.length - 1;
    
    for(let i = 0;i < this.userListData?.length;i++){
      // console.log(this.userListData[i],"this.userListData[i]")
      if(this.userListData[i].userUUID == ev?.key){
       // this.userListData[i].lastLoc = '{"lat":17.5398827,"lng":78.3765099}' 
      
        // console.log(this.userListData[i]?.lastLoc,"userName");
        if(this.userListData[i]?.lastLoc != undefined){
        let lastLoc = JSON.parse(this.userListData[i]?.lastLoc );
        // console.log(lastLoc,"lastLoc");
       let data = this.userListData[i];
       this.userListData.splice(i,1);
       this.userListData[len] = data;
       let final = this.userListData;
       this.userListData = [];
       setTimeout(()=>{

       this.userListData = final;
      },0)
      //  console.log(this.userListData,"change data");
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
        this.currentPosition = position;
        if(this.currentPosition){
        this._api.getAllUsers(this._appContext.eventData?.eventUUID).subscribe((users) => {
          let lati:any = this.currentPosition?.coords?.latitude
          let long:any = this.currentPosition?.coords?.longitude
        let lastLoc = {lat:lati,lng:long};
        // console.log(lastLoc,"lastLoc")
          for(let i = 0;i< users['usersData']?.length;i++){
            if(users['usersData'][i].userUUID == this._appContext.currentUser.userUUID){
              users['usersData'][i].lastLoc = JSON.stringify(lastLoc);
              this.currentUserDataMap = users['usersData'][i];
              // console.log(typeof this.currentUserDataMap?.trackFrom,"type check")
              if(this.currentUserDataMap?.trackFrom == undefined){
                this.currentUserDataMap["trackFrom"] = "Web App";
              }
              this.emailForm.controls['email']?.setValue(this.currentUserDataMap?.useremail ? this.currentUserDataMap?.useremail : null);
              this.mobileForm.controls['mobile']?.setValue(this.currentUserDataMap?.usermobile ? this.currentUserDataMap?.usermobile : null);
             
            }
          }
          this.userListData = users['usersData']
        })
      }
      });
    }
  }
  getAllGFlist(){
    this._api.getAllGFDetails().subscribe(data => {
      this._appContext.geoFenceList = [];
      // console.log(data,"draw data checking")
      let gfList = data['gfList'];
      this.gfListData = data['gfList']; 
      // this._trackerUsers.sendGfList(this.gfListData)
      if (this.gfListData.length > 0) {
        for(let i = 0; i < this.gfListData?.length;i++){
          setTimeout(()=>{
          this._appContext.geoFenceList.push(this.gfListData[i]['geofence']['fenceDetails']);  
      // console.log(this._appContext.geoFenceList,"this._appContext.geoFenceList checking")
      // this.drawGF(data['gfList'][i]['geofence'].fenceDetails, data['gfList'][i]['obj']);
    },500)
   
        }
        
      }
    })
  }
   public updateMarkers(msg:any){
    this.agmMarkers = [];
     for (let i = 0; i < this.userListData?.length;i++) {
      if(this.userListData[i]?.trackFrom != "Web App" && msg[0].DeviceId == this.userListData[i].deviceId){
        let lastLoc = {lat:msg[0].Lat,lng:msg[0].Lng}
        this.userListData[i].lastLoc = JSON.stringify(lastLoc)
      }
     
     } 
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
      // console.log($event,data,"on circle clicked");
      this.currgeofenceData = data;
      this._appContext.geofenceinfowindowShow = true;
  }
  infoWindow(){
  }
  close() {
    this.hide.emit(true);
    this._api.removeUserFromGroup().subscribe((res:any)=>{

    })

  } 
  getScanner(data){
    this.scannerShow = true;
      data.start();
  }
  getResult(ev,data,user){
    // console.log(user,"user")
    // console.log(typeof ev,ev,"ev type")
    // console.log(data,"action")
    if(ev != '' && ev != null){
      let sp = ev.split('$');
      if(sp[0] === "#riverway"){
        this.qrInputShow = true;
        this.qrshow = true;
        this.qrScanMessage.code = 1;
        this.qrScanMessage.title = "QR code scanned sucessfully"
        this.deviceId = sp[1];
        
      }else{
        this.qrInputShow = true;
        this.qrshow = true;
        this.qrScanMessage.code = 0;
        this.deviceId = "";
        this.qrScanMessage.title = "Invalid QR code";
        
      }
      // console.log(ev,"scanner data");
      // scanner.toggleCamera();
      this.scannerShow = false;
   
        data.stop();
  
    }else{
    }
   
  }
 
  mapDevicetoUser(deviceId){
    // console.log(deviceId,"data checking");
    this._api.IOTMapDeviceToUser(deviceId,this.currentUserDataMap?.userUUID).subscribe((res:any)=>{
      // console.log(res,"res checking");
      if(res.status == 200){
        this.toastr.success('Map device to user sucessfully');
        this._logger.info("UI","Map device to user sucessfully",{userUUID:this._appContext.currentUser.userUUID,deviceID:"deviceId"});
          for(let i = 0;i< this.userListData?.length;i++){
            if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID){
              this.deviceId = deviceId;
              this.userListData[i]['deviceId'] = deviceId;
            }
          }
         
      }
      
    })
  }
  //map start
getLat(data){
  if(data != undefined || data != null){
    let lat = JSON.parse(data);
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
    comingSoonPopup(){
      this.dialog.open(FeatureComingSoonComponent,
        {
          width:'400px',
          height:'300px',
          panelClass: 'feature-coming-popup',
         
        }); 
    }
    markerDragEnd(m, event){
// console.log(m,event,"check drag")
    }
    clickedMarker(m,infowindow, i){
     for(let i = 0; i < this.userListData?.length;i++){
       if(this.userListData[i].userUUID == m?.userUUID){
        this.userListData[i].infoSelected = true;
       }
     }
      this.markerCurrentUser = m;
      this.username = m.userName;
      this.deviceId = m?.deviceId ? m?.deviceId : '';
      // console.log(this.deviceId,typeof this.deviceId,"device id checking")
      // console.log(m,i,"map checking");
      // console.log(m,"device map checking");
      if(this.deviceId != ""){
        this.mapDeviceScanShow = true;
      }else{
        this.mapDeviceScanShow = false;
      }
  //   if (this.previous) {
  //     this.previous?.close();
  // }
  
  // this.previous = infowindow;
  
    }
    statusShowFun(data,i){
     this.userListData[i]['errorSelected'] = true;
      let t1 = new Date();
      let t2 = data?.currentTS;
     let gap =  Math.abs(t1.getTime() - t2) / 1000;
     if(gap < 60){
       this.timeGap = Math.floor(gap) + 'secs';
     }
     if(gap >= 60 && gap < 3600){
       let hour = Math.floor(gap / 60);
      
       this.timeGap = hour + 'mins'
     }
     if(gap >= 3600 && gap < 86400){
      let day = Math.floor(gap / 3600);
      this.timeGap = day + 'hours'
    }
    if(gap >= 86400){
      let day = Math.floor(gap / 86400);
      this.timeGap = day + 'days'
    }
      // this.timeGap
    }
    statusShowClose(i){
      this.userListData[i]['errorSelected'] = false;
    }
    agmInfoCloseFun(i){
     this.userListData[i].infoSelected = false;
    }
    getTimeGap(i){
      // console.log(i,"i")
      var t1 = new Date();
      var t2 = i?.currentTS;
      return Math.abs(t1.getTime() - t2) / 1000;
    }
    radiusDragEnd(item,$event: any) {
      // console.log(item,$event,"radius drag end");
      this.radiusLat = $event.coords.lat;
      this.radiusLong = $event.coords.lng;
    
    }
  
    event(type,$event) {
      // console.log(type,$event,"event checking");
      this.radius = $event;
     
    }
    emailClick(data){
      if(data == 'email'){
        this.emailEditField = true;
      }else if(data == 'mobile'){
        this.mobileEditField = true;
      }
    
    }
    copyURL(source?) {
    
      let isActive = $('#share_modal_id').hasClass('active');
      if (source) {
        $('#share_media_modal').css('display', 'none');
        $('.alert').css('display', 'block');
  
        setTimeout(() => {
          $('.alert').css('display', 'none');
        }, 2000)
        if (isActive) {
          $("#share_modal_id").toggleClass('active');
        }
      }
  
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
       // this._logger.info("UI", 'Sharing Link Through Copy. Link Copied.IOS.', { eventObj: this.eventObj, userObj: this.userObj, shareMedium: "copy", component: "Navbar" });
  
      } else {
        dummy.select();
       // this._logger.info("UI", 'Link Copied to clipboard from map-navbar.component', { eventObj: this.eventObj, userObj: this.userObj, shareMedium: "copy", component: "Navbar" });
      }
      document.execCommand('copy');
      document.body.removeChild(dummy);
      // console.log("SHARE LINK: ", this.SHARE_URL);
      window.location.href = "whatsapp://send?text=" + encodeURIComponent( " - " + "let's stay in sync: " + this.SHARE_URL);
    }
    isiOS() {
      return navigator.userAgent.match(/ipad|iphone/i);
    }
    checkfieds(data,ind){
      if(data == 'email'){
        this.emailField = true;
        this.emailEditField = false;
        var email = document.getElementsByClassName("email_edit_input")[0];
        // console.log(email,"email checking")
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
//Task Assign start
taskAssign(i,index){
  i.userInfoShow = false;
  i.taskAssignShow = true;
  // if(this.eventObj?.eventCreator == this._appContext.currentUser.userUUID){
  this.taskAssignForm();
  // }
  this.getTaskassignData(i,0,index);
}
getTaskassignData(i,status,ind){
  this.loading = true;
  this.currentuserUUID = i.userUUID.split(':')[1];
  this._api.getTaskAssignData(this.currentuserUUID,status).subscribe((res:any)=>{
    this.userListData[ind]['taskAssignList']=res?.taskList;
    this.loading = false;

  },
  err=>{
    console.log(err,"eror");
    this.loading = false;
    this.toastr.error(err?.error?.message);
  })
}
taskAssignEdit(task,index){
  // console.log(task,index,"task edit")
  this.assignTaskForm.setValue(
    {
      email:task?.custEmail,
      mobile:task?.custMob,
      address:task?.custAddr,
      orderId:task?.orderId,
      custName:task?.custName,
      description:task?.description

    }
  );
  this.currentTaskId = task?.taskId
  this.taskAssignupdateShow = true;
}
updateTaskAssign(i,ind){
  this.loading = true;
  let desc = {
    taskId:this.currentTaskId,
    description:this.assignTaskForm.value.description
}
let addr = {
    taskId:this.currentTaskId,
    custAddr:  this.currentAddres
}
let mobile = {
  taskId: this.currentTaskId,
  custMob: this.assignTaskForm.value.mobile
}

  // console.log(desc,"updated task assign")
   this._api.updateTaskDesc(desc).subscribe((res:any)=>{
      // console.log(res,"desc updated sucessfully")
      this.toastr.info(res?.message);
    },
    err=>{
      console.log(err,"eror")
      this.toastr.error(err?.error?.message);
    }
    )
    this._api.updateTaskCustAddress(addr).subscribe((res:any)=>{
      // console.log(res,"Address updated sucessfully")
      this._event.taskAddrUpdatedClientEmit(addr);
      this.toastr.info(res?.message);
    },
    err=>{
      console.log(err,"eror")
      this.toastr.error(err?.error?.message);
    }
    )
    this._api.updateTaskCustMobile(mobile).subscribe((res:any)=>{
      console.log(res,"mobile updated sucessfully")
      this.toastr.info(res?.message);
    },
    err=>{
      console.log(err,"eror")
      this.toastr.error(err?.error?.message);
    }
    )
    this.getTaskassignData(i,0,ind);
}
acceptTask(user,data,i,j){
  console.log(user,data,i,j,"user,data,i,j")
  this.loading = true;
let task = {
  "taskId": data?.taskId,
  "taskStatus" : 1
  }
  
  this._api.updateTaskStatus(task).subscribe((res:any)=>{
    this.loading = false;
    let evTaskId = {
      taskId:data?.taskId
    }
    let task:any = data;
    task.taskStatus = "1"
    this.currentTaskData = task;
    this._event.taskSubscribe(evTaskId);
    this.locservice.taskSubscribe(evTaskId);
    console.log(this.currentTaskData,"this.currentTaskData")
    console.log(res,"accept task from rider");

    this.toastr.info(res?.message);
   
    this.userListData[i]['taskAssignPopup'][j]['taskApprovalData'] = false;
    for(let i = 0; i < this.userListData?.length;i++){
      console.log(this.userListData[i].userUUID,this._appContext.currentUser.userUUID,this.eventObj?.eventCreator,"task checking")
      if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID && this._appContext.currentUser.userUUID != this.eventObj?.eventCreator){
      // this.userListData[i]['taskAssignList'] = res?.taskList;
      // console.log(this.userListData[i]['taskAssignList'],"this.userListData[i]['taskAssignList']")
        // for(let j = 0;j < this.userListData[i]['taskAssignList']?.length;j++){
          // console.log(this.userListData[i]['taskAssignList'][j],"inprogress");
          let comp = JSON.parse(this.userListData[i].lastLoc);
          this.origin = comp;
          this.deliveryloc = comp;
          this.destination = {lat:parseFloat(data?.custAddrLat),
          lng:parseFloat(data?.custAddrLon)}
          let service:any = new google.maps.DistanceMatrixService();
      let req =  {
        origins: [this.deliveryloc],
        destinations: [this.destination],
        travelMode: google.maps.TravelMode.DRIVING,
        unitSystem: google.maps.UnitSystem.METRIC,
        avoidHighways: false,
        avoidTolls: false,
      }
      service.getDistanceMatrix(req).then((response) => {
        this.distanceData = response?.rows[0]?.elements[0];
        let dir = {taskId :this.currentTaskData?.taskId, distance: this.distanceData}
        this.locservice.directionsUpdatedEmit(dir);
        console.log(this.distanceData,"distancedata"); 
      })
        // }
      }
      
    }
  },
  err=>{
    console.log(err,"eror")
    this.toastr.error(err?.error?.message);
    this.loading = false;
  }
  );
  this.audioPath = "";
  this.audio.nativeElement?.stop();
  
}
rejectTask(user,data,i,j){
  this.loading = true;
  let task = {
    "taskId": data?.taskId,
    "taskStatus" : -1
    }
   
    this._api.updateTaskStatus(task).subscribe((res:any)=>{
      console.log(res,"reject task from rider")
      this.toastr.info(res?.message);
      this.loading = false;
     
      this.userListData[i]['taskAssignPopup'][j]['taskApprovalData'] = false;
    },
    err=>{
      console.log(err,"eror");
      this.loading = false;
      this.toastr.error(err?.error?.message);
    }
    )
    this.audioPath = "";
    this.audio?.nativeElement?.stop();
  }
  EndTask(){
    this.loading = true;
    let task = {
      "taskId": this.currentTaskData?.taskId,
      "taskStatus" : 2
      }
     
      this._api.updateTaskStatus(task).subscribe((res:any)=>{
        console.log(res,"end task from rider")
        this.toastr.info(res?.message);
        this.loading = false;
        this.origin = {lat:null,lng:null};
        this.destination = {lat:null,lng:null};
        this.endShow = false;
        this._event.disconnect();
        this.locservice.disconnect();
      },
      err=>{
        console.log(err,"eror");
        this.loading = false;
        this.toastr.error(err?.error?.message);
      }
      )
     
    }
handleAddressChange(address: any) {
  console.log(address,"address");
  let addr = address?.name ? address?.name +',':'';
  let final = addr + address.formatted_address;
  this.currentAddres.addr = final;
  this.currentAddres.lat = address.geometry.location.lat();
  this.currentAddres.lon = address.geometry.location.lng();
  console.log(this.currentAddres,"current address")
  // this.userAddress = address.formatted_address
  // this.userLatitude = address.geometry.location.lat()
  // this.userLongitude = address.geometry.location.lng()
}
taskAssignForm(){
  let emailregex: RegExp = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
  let mobNumberPattern: RegExp = /^((\\+91-?)|0)?[0-9]{10}$/
  let sta = {title:"assigned",id:0}
  this.selectedTaskForm = this.formBuilder.group({
    'selectedStatus':       [null,[Validators.required]],
  });
  this.selectedTaskForm.get('selectedStatus').setValue(sta)
  this.assignTaskForm = this.formBuilder.group({
    'email':       [null,[Validators.required, Validators.pattern(emailregex)]],
    'mobile':      [null, [Validators.required, Validators.pattern(mobNumberPattern)]],
    'address':     [null, [Validators.required]],
    'orderId':     [null, [Validators.required]],
    'custName':    [null, [Validators.required]],
    'description': [null, [Validators.required]]
 });
}
getTaskAssignErrorEmail() {
  
  return this.assignTaskForm.get('email').hasError('required') ? 'Email is required' :
    this.assignTaskForm.get('email').hasError('pattern') ? 'Not a valid emailaddress' :
   '';
}
getTaskAssignErrorMobile() {
  return this.assignTaskForm.get('mobile').hasError('required') ? 'Mobile is required' :
    this.assignTaskForm.get('mobile').hasError('pattern') ? 'Not a valid mobile number' :
   '';
}
addTaskAssign(item,ind){
  this.loading = true;
  console.log(this.assignTaskForm.value,"task data");
  let userUUID = item.userUUID.split(':')[1];
  // this.getGeoLocation(this.assignTaskForm.value.address).subscribe(res=>{
    // console.log(res.lat(),res.lng(),"address res")
    let data= {"task" : {
      "orderId": this.assignTaskForm.value.orderId,
      "taskerId": userUUID,
      "custName":this.assignTaskForm.value.custName,
      "custEmail":this.assignTaskForm.value.email,
      "custMob" : this.assignTaskForm.value.mobile,
      "custAddr" : this.currentAddres,
      // { "addr":this.assignTaskForm.value.address, "lat": res.lat(), "lon":res.lng()},
      "description" : this.assignTaskForm.value.description
  }
  }
  console.log(data,"final task data")
  this._api.createTaskAssign(data).subscribe((res:any)=>{
    console.log(res,"task assign from api")
    this.toastr.info(res?.message);
    this.loading = false;
    this.assignTaskForm.reset();
    
    this.getTaskassignData(item,0,ind);
  },
  err=>{
    console.log(err,"eror");
    this.assignTaskForm.reset();
    this.loading = false;
    this.toastr.error(err?.error?.message);
  }
  )
  // })


}
taskStatusSel(ev,data,index){
  console.log(ev,data,index,"ev task data");
  // this._api.getTaskAssignData(data?.userUUID,ev?.id).subscribe(res=>{
  //   console.log(res,"get task dta")
  // })
  this.getTaskassignData(data,ev?.id,index);

}
getGeoLocation(address: string): Observable<any> {
  console.log('Getting address: ', address);
  let geocoder = new google.maps.Geocoder();
  return Observable.create(observer => {
      geocoder.geocode({
          'address': address
      }, (results, status) => {
          if (status == google.maps.GeocoderStatus.OK) {
              observer.next(results[0].geometry.location);
              observer.complete();
          } else {
              console.log('Error: ', results, ' & Status: ', status);
              observer.error();
          }
      });
  });
}

userInfoShowFun(i,ind){
  i.userInfoShow = true;
  i.taskAssignShow = false;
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
      console.log(ev,"ev ")
    }
    trackChangeSel(ev,data){
      console.log(ev,data,"track checking");
      
      this._appContext.currentUser['trackFrom'] = data.title;
      this.userObj = this._appContext.currentUser;
      this.currentUserDataMap = this._appContext.currentUser;
      if(data.title === 'Mobile App'){
        // document.getElementsByClassName('floating_msg_bg')[0].setAttribute('style', 'display: none;');
        this.mapDeviceScanShow = true;
        
      }else{
        this.mapDeviceScanShow = false; 
        this.qrInputShow = false;
        this.trackFromBrowser();
      }
      // this._trackerUsers.trackFromUpdated(this._appContext.currentUser);
      this.apiService.updateUserDetails(this._appContext.currentUser).subscribe((data1) => {
        
        this._logger.info("UI", "Self Marker InfoWindow track change", { component: "map", userUUID: this._appContext.currentUser['userUUID'],trackfrom:data });
        
        
      })
    }
  

  location: Object = { lat: 13.0827, lng: 80.2707 };

  // ngAfterViewInit() {
  //   // setTimeout(() => {
  //   /*this.map = new google.maps.Map(this.mapRef.nativeElement, {
  //     zoom: 17,
  //     streetViewControl: false,
  //     mapTypeControl: false,

  //     // zoom,
  //     // minZoom: zoom - 3,
  //     // maxZoom: zoom + 3,
  //     // restriction: {
  //     //   latLngBounds: {
  //     //     north: -10,
  //     //     south: -40,
  //     //     east: 160,
  //     //     west: 100,
  //     //   },
  //     // },

  //     // heading: 90,
  //     // center: this.location,
  //     // mapTypeId: 'terrain' // 'satellite', 'hybrid', 'terrain', 'roadmap'(Default)
  //   });*/
  //   // this.marker = new google.maps.Marker({
  //   //   position: this.location,
  //   //   map: this.map
  //   // });

  //   // var src = 'https://developers.google.com/maps/documentation/javascript/examples/kml/westcampus.kml';
  //   var src = 'https://www.google.com/maps/d/u/0/kml?forcekml=1&mid=1SWabjfZmN6bHHcBOkwieBZupusIrwhiL';

  //   // var kmlLayer = new google.maps.KmlLayer(src, {
  //   //   suppressInfoWindows: false,
  //   //   preserveViewport: true,
  //   //   map: this.map
  //   // });

  //   // var kmlLayer = new google.maps.KmlLayer({
  //   //   url: 'https://www.google.com/maps/d/u/0/kml?forcekml=1&mid=1SWabjfZmN6bHHcBOkwieBZupusIrwhiL'
  //   // });
  //   // kmlLayer.setMap(this.map);


  //   // google.maps.event.addListener(kmlLayer, 'defaultviewport_changed', function () {
  //   //   var bounds = kmlLayer.getDefaultViewport();
  //   //   this.map.setCenter(bounds.getCenter());
  //   // });

  //   // }, 2000)
  //   // }







  //   // ngOnInit() {
  //   this._logger.debug("UI", "Initialize Map Component", { component: "Map", });

  //   this.createGroupService.change.subscribe(isOpen => {
  //     this.showCreate = false;
  //     setTimeout(() => {
  //       this.showCreate = isOpen;
  //     }, 1);
  //   });

  //   $('#appsrc').click(function () {
  //     document.getElementsByClassName('floating_msg_bg')[0].setAttribute('style', 'display: none;');
  //   });

  //   // this._appContext.markerTrigger.subscribe((response) => {
  //   //   if (response == 'show' && !this.showMarker) {
  //   //     this.showMarker = true;
  //   //   }
  //   // });

  //   // document.getElementById('join_team_modal').addEventListener('click', function (e) {
  //   //   $("#join_team_modal").css("display", "none");
  //   // }.bind(this));

  //   let zoom = localStorage.getItem('cZoom'); // store the current zoom level in LS.
  //   var mapOptions = {
  //     zoom: parseInt(zoom) || 15,
  //     enableHighAccuracy: false,
  //     timeout: 10000,
  //     maximumAge: 0,
  //     streetViewControl: false,
  //     clickableIcons: false,
  //     mapTypeControl: false,
  //     center: new google.maps.LatLng(13.0827, 80.2707), // Default latitude-longtitude points to chennai.     (banglore =>  12.9955039,77.6846847 )
  //     zoomControl: true,
  //     zoomControlOptions: {
  //       position: google.maps.ControlPosition.RIGHT_CENTER
  //     },
  //   };
  //   //      this._logger.debug(2002, "Google Map Options", { component: "Map", googleMapsOptions: mapOptions, clientFunction: "ngOnInit" });

  //   this.map = new google.maps.Map(this.mapRef?.nativeElement, mapOptions);
  //   this._appContext.map = this.map;

  //   google.maps.event.addListener(this.map, 'zoom_changed', (event) => {
  //     localStorage.setItem('cZoom', this.map.getZoom().toString());
  //   });

  //   google.maps.event.addListener(this.map, 'center_changed', () => {
  //     this._appContext.mapCenter[0] = this.map.getCenter().lat();
  //     this._appContext.mapCenter[1] = this.map.getCenter().lng();
  //   });

  //   this._appContext.panAllUsers.subscribe((panusers) => {
  //     if (panusers == "pan") {
  //       this._logger.debug("UI", "PanAllUsers Subscribe", { component: "Map", clientFunction: "ngOnInit" })
  //       this.panAllUsersInMap();
  //     }
  //   });
  //   /*
  //   this._appContext.makeRTCListen.subscribe((rtcData: any) => {
  //     this._logger.debug("UI", "makeRTCListen Subscribe", { component: "Map", clientFunction: "ngOnInit" })

  //     if (rtcData) {
  //       switch (rtcData.callType) {
  //         case "audio": {
  //           let customMInstance = this._appContext.hmark[rtcData.userUUID];
  //           customMInstance.panAndDisplayIW();
  //           let infowinInstance = customMInstance.getCMInfoWindow();
  //           infowinInstance.makeAudioCall(rtcData.userUUID);
  //           break;
  //         }
  //         case "video": {
  //           let customMInstance = this._appContext.hmark[rtcData.userUUID];
  //           customMInstance.panAndDisplayIW();
  //           let infowinInstance = customMInstance.getCMInfoWindow();
  //           infowinInstance.makeVideoCall(rtcData.userUUID);
  //           break;
  //         }
  //         case "chat": {
  //           let customMInstance = this._appContext.hmark[rtcData.userUUID];
  //           customMInstance.panAndDisplayIW();
  //           let infowinInstance = customMInstance.getCMInfoWindow();
  //           infowinInstance.makeChat();
  //           break;
  //         }
  //         default: {
  //           console.log("undefined call type");
  //           break;
  //         }
  //       }
  //     }
  //   });
  //   */

  //   this._event.userAdded().subscribe((newUser: any) => {
  //     console.log(newUser,"newUser")
  //     if (newUser['userObject']['userUUID'] != this.userObj.userUUID && !this._appContext.hmark[newUser['userObject']['userUUID']]) {
  //       this._logger.debug("UI", "New User Added to the group.", { newUser: newUser, component: "Map" });
  //       newUser['eventObject'] = this.eventObj;
  //       let marker = this.createCM(null, newUser);
  //       this._appContext.hmark[newUser['userObject']['userUUID']] = marker;
  //       this._appContext.userDict[newUser['userObject']['userUUID']] = newUser['userObject'];
  //     }
  //   }, error => {
  //     this._logger.debug("UI", "New User Added Error", { component: "Map" });
  //   });

  //   this._event.userRemoved().subscribe((removeUser: any) => {
  //     this._logger.debug("UI", "Removed User", { removeUser: removeUser, component: "Map" });
  //     delete this._appContext.hmark[removeUser['userObject']['userUUID']];
  //     delete this._appContext.userDict[removeUser['userObject']['userUUID']];
  //   });

  //   this._event.userDetailUpdated().subscribe((updatedDet) => {
  //     if (updatedDet['userUUID'] == this.userObj['userUUID']) {
  //       this._logger.debug("UI", "Received User Details Update", { updatedUserDet: updatedDet, component: "Map" });
  //       this.userObj = updatedDet;
  //     }
  //     this._appContext.userDict[updatedDet['userUUID']] = updatedDet;
  //   });

  //   this._event.eventUpdated().subscribe((updatedEventDetails: any) => {
  //     if (updatedEventDetails['eventUUID'] == this.eventObj['eventUUID']) {
  //       this._logger.debug("UI", "Received Event Details Change", { updatedEventDetails: updatedEventDetails, component: "Map" });
  //       this._appContext.eventName.next(updatedEventDetails);
  //     }
  //   });



  //   this._api.getAllUsers(this._appContext.eventData['eventUUID']).subscribe((users) => {
  //     let userList = users['usersData'];
  //     this._logger.debug("UI", "Get All Users Response Data:", { component: "Map", userList: userList });

  //     for (let user in userList) {
  //       if (userList[user]['userUUID'] != this.userObj['userUUID']) {
  //         var sdata = { eventId: this._appContext.eventData['eventUUID'], userUUID: userList[user]['userUUID'], eventName: this._appContext.eventData['eventName'], userName: userList[user]['userName'], source: "web" }
  //         if (this._appContext.iotadmin == true) {
  //           // this.locservice.userEventsSubscribe(sdata);
  //           // this._event.userEventsSubscribe(sdata);
  //         }
  //         let latLng1 = null;
  //         if (userList[user]['lastLoc'] && !this.errorval) {
  //           let lastLoc = JSON.parse(userList[user]['lastLoc']);
  //           latLng1 = { latLng: { lat: lastLoc['lat'], lng: lastLoc['lng'] } };
  //           let marker = this.createCM(latLng1, { userObject: userList[user], sanitizer: this._sanitizer });
  //           this._appContext.hmark[userList[user]['userUUID']] = marker;
  //         }
  //         else {
  //           let marker = this.createCM(null, { userObject: userList[user], sanitizer: this._sanitizer });
  //           this._appContext.hmark[userList[user]['userUUID']] = marker;
  //         }

  //       }
  //       this._appContext.userDict[userList[user]['userUUID']] = userList[user];
  //     }
  //     this._appContext.userListUpdated.next(userList);
      
  //     // console.log(userList,"userList checking")
  //     // this.userListData = userList;

  //   })
  //   this.getAllGFlist();

  //   this._appContext.stopEmitLocation.subscribe((data) => {
  //     if (data == "") return;
  //     clearInterval(this.locationupdateid);
  //     this._appContext.lastandroidUpdatedTime = new Date().getTime();
  //     this._logger.debug("UI", "Stop Emitting Location: Android Location Received", { component: "Map" })
  //   });

  //   if (this.userObj['userName'] && this.eventObj['eventName']) {
  //     $('#map').css('display', 'block');
  //     //  if(!this.device){
  //     this.userMapSocketLoad(this.eventObj, this.userObj);
  //     //}
  //     this.showCreate = false;
  //   }
  //   this.drawEventMarker();

  //   // this.locservice.locationInit();
  // }

  dialogMaximized(event) {
    let isMaximized = event.maximized;
    $(".member_log").toggle();
  }
  geofenceContinue(gfData){
    let lati:any = this.currentPosition?.coords?.latitude
    let long:any = this.currentPosition?.coords?.longitude
    console.log(this.currentPosition,"currentPosition")
    console.log(lati,long,"long checking")
    console.log(gfData,"before ev checking");
    gfData.fenceDetails.centre = `${lati},${long}`
    console.log(gfData,"after ev checking")
    this._api.getGeofence(gfData).subscribe(data => { 
      this._logger.info("UI","geofence added",{data:data})
      console.log(data,"data checking")
      this.gfListData.push(data);
      console.log(this.gfListData,"this.gfListData after added")
      this._appContext.geoFenceList.push(data['geofence'].fenceDetails);  
      // console.log(this._appContext.geoFenceList,"this._appContext.geoFenceList checking");
      this._logger.info("UI","sending to geofence list tracking users socket",{data:this.gfListData});
      //this._trackerUsers.sendGfList(this.gfListData);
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


  // initMap() {
  //   if (this.userObj['deviceId'] != undefined) {
  //     this._logger.debug("UI", "User Has a Device,Not Emitting, Not plotting self marker", { component: "Map" });
  //     console.log(this.userObj);
  //     //  let lastLoc = JSON.parse(this.userObj['lastLoc']);
  //     let latLng1 = null;
  //     if (this.userObj['lastLoc'] != undefined) {
  //       let lastLoc = JSON.parse(this.userObj['lastLoc']);
  //       latLng1 = { latLng: { lat: lastLoc['lat'], lng: lastLoc['lng'] } };
  //       console.log(latLng1);
  //     }
  //     let marker = this.createCM(latLng1, { userObject: this.userObj, sanitizer: this._sanitizer });
  //     this._appContext.hmark[this.userObj['userUUID']] = marker;
  //     return;
  //   }
  //   if (navigator.geolocation) {
  //     this._logger.debug("UI", "Navigator Geolocation Allowed", { component: "Map" });
  //     this.lobservable.subscribe((pos) => this.success(pos), this.error.bind(this));

  //   } else {
  //     this._logger.error("UI", "Navigator Geolocation Not Allowed/Not Present", { component: "Map" });
  //     alert("Geolocation is not supported by this browser.");
  //   }

  // }
  handleKeyUp(data){

  }

  success(location) {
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
   
    this.locservice.updateSocketLocation(obj)
    
    this.map.setCenter(latLng);

    // let marker = this.createCM(latLng1, { userObject: this.userObj, sanitizer: this._sanitizer, isSelf: true });
    // this._appContext.hmark[this.userObj['userUUID']] = marker;

    // this.initMarker.emit({ latitudeLongitude: latLng1, userObject: this.userObj, sanitizer: this._sanitizer, isSelf: true });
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
    // this.androidCheck();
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

  // createCM(latLng, userDetails) {
  //   this._logger.debug("UI", "Create custom marker Object", { clientFunction: "createCM", component: "Map" });

  //   let factory = this.resolver.resolveComponentFactory(MarkerComponent);
  //   let marker = this.markerContainer.createComponent(factory);
  //   // let marker = factory.create(this.injector, [], null);
  //   marker.instance.initCM(latLng, userDetails);
  //   return marker.instance;
  // }

  // userMapSocketLoad(data, userinfo) {
  //   console.log(data, userinfo,"data, userinfo")
  //   this._logger.debug("UI", "load user/event socket", { clientFunction: "userMapSocketLoad", component: "Map" });

  //   this.initMap();

  //   this._appContext.eventName.next(data);
  //   //  this._api.getGFList_ForSocketServiceSubscribe().subscribe((gfdata) => {
  //   //      var gfdata = {};
  //   //  var sdata = {gfList:gfdata, eventId: data['eventUUID'], userId: userinfo['userUUID'],eventName: data['eventName'], userName: userinfo['userName'],source:"web" }
  //   var sdata = { eventId: data['eventUUID'], userUUID: userinfo['userUUID'], userId: userinfo['userUUID'], eventName: data['eventName'], userName: userinfo['userName'], source: "web" }
  //   //    if(this._appContext.iotadmin !=true)  this._event.groupEventsSubscribe(sdata);
  //   console.log(sdata);
  //   if (this._appContext.iotadmin != true) {
  //     // this.locservice.groupEventsSubscribe(sdata);
  //     console.log(sdata);
  //     // this._event.groupEventsSubscribe(sdata);
  //     // this.locservice.userEventsSubscribe(sdata);
  //     // this._event.userEventsSubscribe(sdata);
  //   }
  //   //});


  // }

  ngOnDestroy() {
    this._logger.debug("UI", "ngOnDestroy function", { clientFunction: "ngOnDestroy", component: "Map" });
    // if (this.locationupdateid) {
    //   clearInterval(this.locationupdateid);
    // }
    clearInterval(this.browserInterval);
  }


  afterShare() {
    // this.userMapSocketLoad(this.eventObj, this.userObj);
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
  constructor(public dialogRef: MatDialogRef<MapUnmapDevicePopup>, dialog: MatDialog, @Inject(MAT_DIALOG_DATA) public data: any, private toaster: ToastrService,
  private _logger:LoggerService) { }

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
    this.scannerShow = true;
      data?.start();
    // action.toggleCamera();
  }
  deviceIdEnter(ev){
    console.log(ev,"ev checking")
    console.log(ev.target.value,"ev val checking")
    this.qrshow = false;
    this.qrScanMessage.title = "QR code scanned sucessfully"
    this._logger.info("UI","QR code scanned sucessfully",{userUUID:this.currentUserDataMap?.userUUID})
  }
  getResult(ev,data){
 
    console.log(typeof ev,ev,"ev type")
    console.log(data,"action")
    if(ev != '' && ev != null){
      let sp = ev.split('$');
      if(sp[0] === "#riverway"){
        this.qrInputShow = false;
        this.qrshow = true;
        this.qrScanMessage.code = 1;
        this.qrScanMessage.title = "QR code scanned sucessfully";
        
        this.deviceId = sp[1];
      
        // IOTMapDeviceToUser
        
       
        // setTimeout(()=>{
        //   this.qrshow = false;
        // },5000)
        
      }else{
        this.qrInputShow = true;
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