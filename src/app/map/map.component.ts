import {
  Component, Injectable, OnInit, Sanitizer, HostBinding, Input, ComponentFactoryResolver,
  Injector, HostListener, ViewChild, ElementRef, Output, EventEmitter, ViewContainerRef,
  ChangeDetectorRef,
  Inject,
  ViewChildren,
  QueryList
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { NgxScannerQrcodeComponent } from 'ngx-scanner-qrcode';
import { ContextService } from "../service/context.service";
import { LoggerService } from '../service/logger/logger.service';
import { TrackerApiService } from '../service/tracker-api.service';
import { EventService, GeoFenceEvent } from '../service/event.service';
// import { TrackerEventService } from '../service/tracker-event.service';
// import { createGroupService } from '../service/creategroup.service';
import { LocationService } from '../service/location.service';
import { LocationemitService } from '../service/locationemit.service';
import { LocationEventService } from "../service/tracker-location.service";
import * as $ from 'jquery';
import { MarkerComponent } from '../marker/marker.component';
import { environment } from '../../environments/environment';
import { AgmCircle, MapsAPILoader } from '@agm/core';
import { ToastrService } from 'ngx-toastr';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ApiService } from '../service/api.service';
import { ImageCroppedEvent } from 'ngx-image-cropper';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Observable, Subject, Subscription, catchError, debounceTime, firstValueFrom, interval, of, switchMap } from 'rxjs';
import { TrackerEventService } from '../service/tracker-event.service';
import { TrackerApiSocketService } from '../service/tracker-api-socket-service';
// LatLngBounds, LatLngBoundsLiteral
import { GoogleMapsAPIWrapper, AgmMap} from '@agm/core';
import { FeatureComingSoonComponent } from '../feature-coming-soon/feature-coming-soon.component';
import { LatLngBounds } from 'ngx-google-places-autocomplete/objects/latLngBounds';
import { Dialog } from 'primeng/dialog';
import { CompanyAddressPopup, CompanySettingsPopup } from '../map-navbar/map-navbar.component';
import { GeofenceinfowindowComponent } from '../geofence/geofenceinfowindow/geofenceinfowindow.component';
import { EditGeofencePopup, GeofenceService } from '../geofence/geofence.component';
import { animate, style, transition, trigger } from '@angular/animations';
import { HttpClient } from '@angular/common/http';
import { ContentPopupComponent } from '../content-popup/content-popup.component';
import { NavigationStart, Router } from '@angular/router';
 
// declare var openLinkChrome: any;
// declare var openLinkFirefox: any;
declare var android: JavaScriptInterface;
 
interface JavaScriptInterface {
  statLocationStreaming(token, userid, eventid),
  stopLocationStreaming()
}
 @Injectable({ providedIn: 'root' })
export class MapService {

  getGeoLocation(latlng: any): Observable<string> {
    const geocoder = new google.maps.Geocoder();

    return new Observable(observer => {
      geocoder.geocode({ location: latlng }, (results, status) => {
        if (status === google.maps.GeocoderStatus.OK && results[0]) {
          observer.next(results[0].formatted_address);
          observer.complete();
        } else {
          observer.error(`Geocoder failed due to: ${status}`);
        }
      });
    });
  }

}
@Injectable()
export class createGroupService {
 
  @Output() change: EventEmitter<boolean> = new EventEmitter();
  @ViewChild("chatContainer", { read: ViewContainerRef }) chatContainer: any;
  show() {
    this.change.emit(true);
  }
}
 
@Injectable({ providedIn: 'root' })
export class UserPreferenceService {
  // default; persist/load from API/localStorage as needed
  private distanceUnit: 'M' | 'KM' = (localStorage.getItem('distanceUnit') as 'M'|'KM') || 'M';

  setPreferredUnit(unit: 'M' | 'KM') {
    this.distanceUnit = unit;
    localStorage.setItem('distanceUnit', unit);
  }

  getPreferredUnit(): 'M' | 'KM' {
    return this.distanceUnit;
  }
} 
export interface RejectedTask {
  taskId: string;
  userName: string;
  taskStatus: number;
  source: 'api' | 'socket';
}
@Component({
  selector: 'app-google-map',
  templateUrl: './map.component.html',
  styleUrls: ['./map.component.scss'],
  animations: [
    trigger('popAnimation', [
      transition(':increment', [
        style({ transform: 'scale(1)' }),
        animate('150ms ease-out', style({ transform: 'scale(1.3)' })),
        animate('100ms ease-in', style({ transform: 'scale(1)' }))
      ]),
      transition(':decrement', [
        style({ transform: 'scale(1)' }),
        animate('150ms ease-out', style({ transform: 'scale(1.1)' })),
        animate('100ms ease-in', style({ transform: 'scale(1)' }))
      ])
    ])
  ]
})
export class MapComponent {
  @Input('device') device: boolean = false;
  @Output() hide = new EventEmitter<boolean>();
  @Output() initMarker = new EventEmitter<any>();
  @ViewChild('scanner', { static: true }) scanner: NgxScannerQrcodeComponent;
  @ViewChild('map1') mapRef: ElementRef;
  @ViewChild('trackerDialog') trackerDialog!: Dialog;
  // @ViewChild("markerContainer", { read: ViewContainerRef }) markerContainer: any;
  distanceInterval;
  userListData:any = [];
  marker: any;
  zoom = 5;
  gfListData: any=[];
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
  moreRiderInfo: Boolean = false;
  // public map: google.maps.Map;
  lobservable: any;
  infowindow: any;
  // maximized: boolean = false;
 
  @HostBinding('class.is-open')
  isOpen = false;
  //map new start
 
  username = "";
  markerCurrentUser = null;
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
  circleLat = 12.9956245;
  circleLng = 77.6848065;
  circleRadius = 500;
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
    {title:"web"},
    {title:"native"}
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
  globalfitboundShow:boolean = true;
  @ViewChild('AgmMap') agmMap: AgmMap;
  an = "DROP";
  agmInfoShow:boolean = false;
  statusShow:boolean = false;
  StatusData;
  timeGap: any;
  taskAssignShow:boolean = false;
  userInfoShow:boolean = true;
  riderListForm: FormGroup;
  pickupCurrentLocation;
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
    {title:"accepted",id:1},
    {title:"in progress",id:3},
    {title:"completed",id:2},
    {title:"rejected",id:-2}
  ]
  riderListData = [
    'Rider 1',
    'Rider 2',
    'Rider 3',
    'Rider 4'
  ]
  // rejectTaskData = [
  //   {
  //     id: 1234567890,
  //     address:'3rd Floor, No. 102, 1, Outer Ring Rd, Kamadhenu Nagar, B Narayanapura, Mahadevapura, Bengaluru, Karnataka 560016',
  //     riderName: 'Samee Shaik'
  //   },
  //   {
  //     id: 2345678901,
  //     address:'3rd Floor, No. 102, 1, Outer Ring Rd, Kamadhenu Nagar, B Narayanapura, Mahadevapura, Bengaluru, Karnataka 560016',
  //     riderName:'Venugopal'
  //   },
  //   {
  //     id: 3456789012,
  //     address:'3rd Floor, No. 102, 1, Outer Ring Rd, Kamadhenu Nagar, B Narayanapura, Mahadevapura, Bengaluru, Karnataka 560016',
  //     riderName:'Shibin'
  //   },
 
  // ]
  mapInstance;
  assignTaskForm: FormGroup;
  selectedTaskForm: FormGroup;
  taskAssignIndex:number = null;
  taskAssignupdateShow:boolean = false;
  SHARE_URL = "https://falcond.riverway.in/delivery";
  currentuserUUID: any;
  currentAddres ={addr:null,lat:null,lon:null};
  currentAddrespickup = {addr:null,lat:null,lon:null};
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
dirInfo:boolean = false;
// ../../assets/img/cd.svg
public markerOptions = {
  origin: {
      icon: '',
      height:0,
      width:0,
      opacity: 0,
      infoWindow: ``
  },
  destination: {
    icon: '',
    height:0,
    width:0,
    opacity: 0,
    infoWindow: ``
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
  useraddedfitboundshow:boolean = false;
  public map: google.maps.Map;
  knowMoreRiderForm:FormGroup;
  adminupdatetaskData = {
    taskData:null,
    taskIndex:null,
    userIndex:null
  };
  isDropdownTriggered: any;
  noAddressFound: boolean = false;
  locationsocketStatus:boolean = false;
  autocompleteOptions;
  selectedValue ="";
  foods = [
    {value: 'steak-0', viewValue: 'Steak'},
    {value: 'pizza-1', viewValue: 'Pizza'},
    {value: 'tacos-2', viewValue: 'Tacos'},
  ];
  selectedfinalpickupaddressValue:any
  selectedpickupaddressValue: any;
  companysettingDetailsData:any;
  riderList = [];
@ViewChildren(AgmCircle) circleDirectives!: QueryList<AgmCircle>;
isMapReady:boolean = false;
circleListenersInitialized = false;


 events: GeoFenceEvent[] = [];
  notificationCount = 0;
  isSidebarOpen = false;
  parameterDashboard = true; // 👈 if you want to show notification button
  private subs: Subscription[] = [];
  /** Per-geofence timers to avoid multiple API calls */
  private gfTimers: { [index: number]: any } = {};
  showPredefined: boolean;
  finaladdrshowpickup: boolean;
  noAddressFoundpickup: boolean;
  autocompleteDisabled: boolean;
  assignTaskFormDisabled:boolean;
  @ViewChild('placesRef') placesRef!: any;
  @ViewChild('placesRef1') placesRef1!: any;
  @ViewChild('addressInput') addressInput!: ElementRef<HTMLInputElement>;
  @ViewChild('pickupInput') pickupInput!: ElementRef<HTMLInputElement>;

 
  mapProjection!: google.maps.Projection;

 rejectTaskData: RejectedTask[] = [];
 eventData
  audioPathNotification = '../../assets/audio/filling-your-inbox.ogg';
  private audioNotification = new Audio();
  private stopTimeout: any;
  showRejectedTaskList = true;
usersLoaded = false;
  routerSub: any;
  private watchId: number | null = null;
private emitInterval: any;
private lastPosition: GeolocationPosition | null = null;
isLocationDenied: boolean = false;
  mapnavloc: { lat: number; lng: number; };
taskFields:boolean = false;
navUsersList: { [key: string]: any } = {};
navProcessedUsers = new Set<string>();
  // ngOnDestroy() {
  //   this.subs.forEach(s => s.unsubscribe());
  // }
  // clearNotifications() {
  //   this.notificationCount = 0;
  // }
  // private centerChange$ = new Subject<{ event: google.maps.LatLngLiteral, index: number }>();
  // private updating = new Set<number>(); // track which index is being updated
  constructor(private mapService: MapService, public _api: TrackerApiService, public sanitizer: Sanitizer,
    private apiService:ApiService,private geoFenceService: EventService, private userPref: UserPreferenceService,
    public _appContext: ContextService, private formBuilder: FormBuilder,
    private _logger: LoggerService, private _sanitizer: DomSanitizer,
    private resolver: ComponentFactoryResolver, private injector: Injector,
    private emitservice: LocationemitService, public createGroupService: createGroupService,
    private _locationservice: LocationService, private locservice: LocationEventService,
    private trackerEventService: EventService, private _event: EventService,
     private mapsAPILoader: MapsAPILoader,
    private toastr: ToastrService,private cdref: ChangeDetectorRef,public dialog: MatDialog,
    private trackerApiSocketService: TrackerApiSocketService,private _geofenceService?: GeofenceService,
    private domsanitizer?: DomSanitizer, private dialogRef?: MatDialogRef<EditGeofencePopup>,
    private http?:HttpClient,private router?: Router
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
 
  
  }
 
  ngAfterViewInit() {
    this.trackerDialog.maximized = true; // Set the dialog to fullscreen
  
  }


  ngOnInit() {
      // Dummy rejected tasks for testing UI
//  this.rejectTaskData = [
//   {
//     taskId: '101',
//     userName: 'Ravi Kumar',
//     taskStatus: -2,
//     source: 'socket'
//   },
//   {
//     taskId: '102',
//     userName: 'Suresh',
//     taskStatus: -2,
//     source: 'api'
//   },
//   {
//     taskId: '103',
//     userName: 'Imran',
//     taskStatus: -2,
//     source: 'socket'
//   },
//   {
//     taskId: '104',
//     userName: 'John',
//     taskStatus: -2,
//     source: 'api'
//   }
// ];
    this.routerSub = this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        const currentUrl = this.router.url;
        const nextUrl = event.url;
        if (currentUrl.startsWith('/tracker') && !nextUrl.startsWith('/tracker')) {
          this.stopTracking(); 
          this._logger.debug("UI", "ngOnDestroy function", { clientFunction: "ngOnDestroy", component: "Map" });
         
          this._event.disconnectSocketfromclient();
          this.locservice.disconnectSocketfromclient();
          this.subs.forEach(s => s.unsubscribe());
          clearInterval(this.distanceInterval);
        }
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.stopTracking();
      } else {
        this.trackFromBrowser();
        this.getAllusers();
      }
    });
      this._geofenceService.refreshGeofences$.subscribe((refresh) => {
    if (refresh) {
      this.getAllGFlist(); // ✅ reload and redraw geofences
    }
  });
  this.subs.push(
      this.geoFenceService.event$.subscribe(event => {
        // Prepend new notifications
        this.events.unshift(event);
        this.notificationCount = this.events.length;
      })
    );

this.mapsAPILoader.load().then(async () => {

  if (!('geolocation' in navigator)) {
    this.isLocationDenied = true;
    this.initializeLocation();
    return;
  }

  try {
    const permission = await navigator.permissions.query({
      name: 'geolocation' as PermissionName
    });

    console.log('Permission state:', permission.state);

    if (permission.state === 'granted') {
      // Already allowed
      this.getBrowserLocation();
    }

    else if (permission.state === 'prompt') {
      // Only now trigger popup
      this.getBrowserLocation();
    }

    else if (permission.state === 'denied') {
      // Permanently denied → DO NOT call getCurrentPosition
      this.isLocationDenied = true;
      this.initializeLocation();
      console.log("🚫 Location permanently denied");
    }

  } catch (err) {
    console.error("Permission API not supported", err);
    this.initializeLocation();
  }

});
    
    setTimeout(() => {
      this.moreRiderInfo = true;
    }, 2000);
      let edata  = { eventId: this._appContext.eventData['eventUUID'], userUUID:this._appContext.currentUser.userUUID, userId: this._appContext.currentUser.userUUID, eventName:this._appContext.eventData['eventName'], userName: this._appContext.currentUser['userName'], source: "web" }
           this._event.groupEventsSubscribe(edata);
           this.locservice.groupEventsSubscribe(edata);
           
    this.emailField = true;
    this.mobileField = true;
    this.emailFormVal();
    this.mobileFormVal();
    this.otpFormVal();
    this.mobileOtpFormVal();
    this.riderMoreInfoFormVal();
    this.riderListFormVal();
    this.taskAssignForm();
    // this.mapsAPILoader.load().then(() => {
    //   if ('geolocation' in navigator) {
    //     navigator.geolocation.getCurrentPosition((position) => {
    //      let latLng2 = {
    //       lastLoc: JSON.stringify({ lat: position.coords.latitude, lng: position.coords.longitude }),
    //       accuracy: position.coords.accuracy, altitude: position.coords.altitude, altitudeAccuracy: position.coords.altitudeAccuracy,
    //       heading: position.coords.heading, speed: position.coords.speed, loctimestamp: position.timestamp,
    //       userName: this.userObj['userName'], userUUID: this.userObj['userUUID'], eventId: this.eventObj['eventUUID'],
    //       currentTS: new Date().getTime()
    //     };
    //       this.currentPosition = position;
        
    //       const OFFSET = 0.1;
    //       const bounds = new google.maps.LatLngBounds(
    //         new google.maps.LatLng(this.currentPosition?.coords?.latitude - OFFSET, this.currentPosition?.coords?.longitude - OFFSET), // Southwest
    //         new google.maps.LatLng(this.currentPosition?.coords?.latitude + OFFSET, this.currentPosition?.coords?.longitude + OFFSET)  // Northeast
    //       );
    //       this.autocompleteOptions = {
    //         location: new google.maps.LatLng(
    //             this.currentPosition?.coords?.latitude,
    //             this.currentPosition?.coords?.longitude
    //         ),
    //         radius: 60000, // 60 km bias toward user's location
    //         bounds: bounds,
    //         strictBounds: false, // Bias results without strict restrictions
    //         // types: ["geocode"], // Prioritize addresses and places
    //       // componentRestrictions: { country: "IN" }, // Restrict results to a specific country (optional)
    //       };

    //       console.log(this.currentPosition,"this.currentPosition")
    //       this._logger.info("mapcomponent-getting location from browser","getting location from browser initial",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID']})
    //       // if(this.currentPosition){
        
    //     // }
    //     });
    //   }
     
    // });

    this._api.getAllUsersForEvent().subscribe((users) => {
      let userList = users['data'];
      this.riderList = users['data'];
      this._logger.info("UI", "getAllusers api response", { component: "map", userUUID: this._appContext.currentUser['userUUID'],userscount:userList.length});
      let lati:any = this.currentPosition?.coords?.latitude ? this.currentPosition?.coords?.latitude: null;
      let long:any = this.currentPosition?.coords?.longitude ? this.currentPosition?.coords?.longitude: null;
    let lastLoc = {lat:lati,lng:long};
    //rejection task notification code start
      // this.riderList = users['data'];
      this.userListData = users['data'];
      this.usersLoaded = true;
      console.log('✅ USERS LOADED:', this.userListData);
      this.rejectedTaskListFun();
   //rejection task notification code end
   console.log(lastLoc,"lastLoc checking")
    for(let i = 0;i< users['data']?.length;i++){
        if(users['data'][i].userUUID == this._appContext.currentUser.userUUID){
          const user = users['data'][i];
          // this.lat =  users['data'][i]?.lastLocation?.lat ? users['data'][i]?.lastLocation?.lat: null;
          // this.lng =  users['data'][i]?.lastLocation?.lng ? users['data'][i]?.lastLocation?.lng: null;
          // users['usersData'][i]['lastLoc'] = JSON.stringify(lastLoc);
          this.currentUserDataMap = users['data'][i];
          if(this.currentUserDataMap?.trackFrom == undefined){
            this.currentUserDataMap["trackFrom"] = "web";
            users['data'][i]["trackFrom"] = "web";
           
          }
          this.lat = lati ? lati : Number(this.currentUserDataMap?.lastLocation?.lat);
          this.lng = long ? long : Number(this.currentUserDataMap?.lastLocation?.lng);
          this.zoom =14;
          this._logger.info("mapcomponent-currentuserdetails","current user details",{userUUID:users['data'][i].userUUID,trackfrom:this.currentUserDataMap["trackFrom"]})
          this.emailForm.controls['email']?.setValue(this.currentUserDataMap?.useremail ? this.currentUserDataMap?.useremail : null);
          this.mobileForm.controls['mobile']?.setValue(this.currentUserDataMap?.usermobile ? this.currentUserDataMap?.usermobile : null);
          // let obj = {
          //   "lastLoc": null,
          //   "accuracy":null,
          //   "altitude": null,
          //   "altitudeAccuracy":null,
          //   "heading":null,
          //   "speed":null,
          //   "locTZ":Intl.DateTimeFormat().resolvedOptions().timeZone,
          //   "locTS": null,
          //   "utcTS" : new Date().toISOString()
          // }
          // if(this.currentUserDataMap["trackFrom"] == "web"){
          // // this.locservice.updateSocketLocation(obj);
          // }
        }else{
         
        }
        users['data'][i]['taskAssignList'] = [];
        // users['data'][i]['utcTS'] = users['data'][i]?.lastLocation?.timestamp ? new Date(Number(users['data'][i].lastLocation.timestamp)).toISOString(): null;
        users['data'][i]['lastLocation'] = users['data'][i]?.lastLocation ? users['data'][i]?.lastLocation  : null;

        users['data'][i]['isStatus'] = false;
        users['data'][i]['isGreyOut'] = false;
        users['data'][i]['infoSelected'] = false;
        users['data'][i]['errorSelected'] = false;
        users['data'][i]['locationDelaySelected'] = false;
        users['data'][i]['taskApprovalShow'] = false;
        users['data'][i]['taskApprovalData'] = null;
        users['data'][i]['taskAssignShow'] = false;
        users['data'][i]['userInfoShow'] = true;
        users['data'][i]['markerShow'] = false;
        users['data'][i]['visible'] = true;
        users['data'][i]['selectedTask'] = 0;
     
        let udata = { eventId: this._appContext.eventData['eventUUID'],userId:users['data'][i]['userUUID'], userUUID: users['data'][i]['userUUID'],
         eventName: this._appContext.eventData['eventName'], userName: users['data'][i]['userName'], source: "web" };
       console.log(udata,"udata")
         this._event.userEventsSubscribe(udata);
        this.locservice.userEventsSubscribe(udata);
         this.locservice.userRoomSubscribe(users['data'][i].userUUID).
         subscribe(this.updateUserLocation.bind(this))
      }
      this.userListData = users['data'];
      this.initializeNavbarData();
      this.trackFromBrowser();
       let currentuserUUID = this._appContext.currentUser.userUUID.split(':')[1];
if(this._appContext.currentUser.userUUID != this.eventObj?.eventCreator){
  this._api.getTaskAssignData(currentuserUUID,0).subscribe((res:any)=>{
this._logger.info("mapcomponent-getTaskAssignData initial status 0","getTaskAssignData API response", { component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID']});
for(let i = 0; i < this.userListData?.length;i++){
if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID && this._appContext.currentUser.userUUID != this.eventObj?.eventCreator){
this.userListData[i]['taskAssignList'] = res?.taskList;
this.userListData[i]['taskAssignPopup'] = res?.taskList;
  for(let j = 0;j < this.userListData[i]['taskAssignPopup']?.length;j++){
    if(this.userListData[i]['taskAssignPopup'][j]['taskStatus'] == 0){
      this.userListData[i]['taskAssignPopup'][j]['taskApprovalData'] = true;
      this.audioPath ="https://notificationsounds.com/storage/sounds/file-sounds-881-look-this-is-what-i-was-talking-about.mp3";
      this.audio?.nativeElement?.play();
     
    }
  }
}

}

},err=>{
this._logger.error("mapcomponent-getTaskAssignData error initial status 0","getTaskAssignData API error",{ error:err?.error});
  })
//its related to task accepted data
  this._api.getTaskAssignData(currentuserUUID,1).subscribe((res:any)=>{
this._logger.info("mapcomponent-getTaskAssignData initial status 1","getTaskAssignData api response",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res});
for(let i = 0; i < this.userListData?.length;i++){
this.userListData['selectedTask'] = 1;
if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID && this._appContext.currentUser.userUUID != this.eventObj?.eventCreator){
// this.userListData[i]['taskAssignList'] = res?.taskList;
this.userListData[i]['taskInprogressPopup'] = res?.taskList;
  for(let j = 0;j < this.userListData[i]['taskInprogressPopup']?.length;j++){
    if(this.userListData[i]['taskInprogressPopup'][j]['taskStatus'] == 1){
      this.userListData[i]['taskInprogressPopup'][j]['taskInprogressData'] = true;
      console.log( this.userListData[i]['taskInprogressPopup']," this.userListData[i]['taskInprogressPopup']")
      // this.audioPath ="https://notificationsounds.com/storage/sounds/file-sounds-881-look-this-is-what-i-was-talking-about.mp3";
      // this.audio?.nativeElement?.play();
     
    }
  }
}

}

console.log("zooming")

this._api.userControl = false;
// this._api.userControlObs.next(false);


},err=>{
this._logger.error("mapcomponent-getTaskAssignData API error","getTaskAssignData API error",{error:err?.error});
  })

//its related to task inprogress data
  this._api.getTaskAssignData(currentuserUUID,3).subscribe((res:any)=>{
this._logger.info("mapcomponent-getTaskAssignData initial status 3","getTaskAssignData API response",{data:res});
// for(let i = 0; i < this.userListData?.length;i++){
// if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID && this._appContext.currentUser.userUUID != this.eventObj?.eventCreator){
// this.userListData[i]['taskAssignList'] = res?.taskList;
// this.userListData[i]['taskInprogressPopup'] = res?.taskList;
  // for(let j = 0;j < this.userListData[i]['taskInprogressPopup']?.length;j++){
  //   if(this.userListData[i]['taskInprogressPopup'][j]['taskStatus'] == 1){
  //     this.userListData[i]['taskInprogressPopup'][j]['taskInprogressData'] = true;
  //     this.audioPath ="https://notificationsounds.com/storage/sounds/file-sounds-881-look-this-is-what-i-was-talking-about.mp3";
  //     this.audio?.nativeElement?.play();
     
  //   }
  // }
// }

// }

// let userData = this.userListData;
for(let i = 0; i < this.userListData?.length;i++){
if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID && this._appContext.currentUser.userUUID != this.eventObj?.eventCreator){
  this.userListData[i]['selectedTask'] = 3;
this.userListData[i]['taskAssignList'] = res?.taskList;
this.currentTaskData = res?.taskList[0];
  for(let j = 0;j < this.userListData[i]['taskAssignList']?.length;j++){
    this.customerDetails.push(this.userListData[i]['taskAssignList'][j]);
    let evTaskId = {
      taskId:this.userListData[i]['taskAssignList'][j].taskId
    }
    this._event.taskSubscribe(evTaskId);
    this.locservice.taskSubscribe(evTaskId);
    let comp = this.userListData[i].users['data'][i]?.lastLocation;
    this.origin = comp;
    this.deliveryloc = comp;
    this.destination = {lat:parseFloat(this.userListData[i]['taskAssignList'][j]['custAddrLat']),
    lng:parseFloat(this.userListData[i]['taskAssignList'][j]['custAddrLon'])};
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
        let taskId = this.userListData[i]['taskAssignList'][j].taskId;
        let dir = {taskId :taskId, distance: this.distanceData,utcTS : new Date().toISOString()}
        this.locservice.directionsUpdatedEmit(dir);
        if(this.distanceData?.distance?.value < 100){
          let data = 'User:'+this.currentTaskData?.taskerId;
          if(this._appContext.currentUser.userUUID == data){
              this.endShow = true;
          }else{
           
          }
        }
      })
   
    
  }
  let sta = {title:"assigned",id:0}
  this.selectedTaskForm = this.formBuilder.group({
    'selectedStatus': [null,[Validators.required]],
  });
  this.selectedTaskForm.get('selectedStatus').setValue(sta)
}

}
console.log("zooming")
this.zoom =14;
this._api.userControl = false;
this.distanceIntervalFun();
// this._api.userControlObs.next(false);


},err=>{
this._logger.error("mapcomponent-getTaskAssignData initial status 3 api error","getTaskAssignData API error",{error:err?.error});
  })

}
},
err=>{
    this._logger.error("mapcomponent-getallusers api error","get all users for event",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error});
})

//get nearest places with user allowed or denied location
// this.mapsAPILoader.load().then(() => {
//   if ("geolocation" in navigator) {
//     navigator.geolocation.getCurrentPosition(
//       (position) => {
//         // ✅ User allowed location
//         this.initializeLocation(position.coords.latitude, position.coords.longitude);
//         this.lat = position.coords.latitude;
//         this.lng = position.coords.longitude;
       
//       },
//       (error) => {
//         console.warn("User denied location — getting IP-based location...");
//         this.getLocationFromIP(''); // 🧠 Dynamic fallback
//       },
//       { timeout: 7000 }
//     );
//   } else {
//     this.getLocationFromIP('');
//   }
// });



  
   this.getAllGFlist();
    // this._event.userAddedtoGroupFromSocket().subscribe((res:any)=>{
    //   // this._logger.info("mapcomponent-userAddedtoGroupFromSocket", "user added to group socket triggered", { component: "map", userUUID: this._appContext.currentUser['userUUID'],data:res});
    //   //  for(let i = 0;i < this.userListData?.length;i++){
    //   //     if(this.userListData[i]?.userUUID !== res?.userObject?.userUUID){
    //   //       let useradded = res?.userObject;
    //   //       useradded['isStatus'] = false;
    //   //       useradded['isGreyOut'] = false;
    //   //       useradded['infoSelected'] = false;
    //   //       useradded['errorSelected'] = false;
    //   //       useradded['locationDelaySelected'] = false;
    //   //       let sdata = { eventId: this._appContext.eventData['eventUUID'],userId:useradded['userUUID'], userUUID: useradded['userUUID'], eventName: this._appContext.eventData['eventName'], userName: useradded['userName'], source: "web" }
    //   //       this._event.userEventsSubscribe(sdata);
    //   //       this.locservice.userEventsSubscribe(sdata);
    //   //       useradded.locationHandler =  (loc)=>{
    //   //         this.updateUserLocation(sdata,loc)
    //   //       }
    //   //       this.locservice.userRoomSubscribe(sdata.userUUID,useradded.locationHandler)
    //   //      this.userListData.push(useradded);
    //   //        console.log(this.userListData,"this.userListData new user");
    //   //     }
    //   //  }
    //   const result = this.userListData?.filter((val:any) => val.userUUID == res?.userUUID);
    //   if(result?.length > 0){
    //   }else{
    //     let useradded = res;
    //     useradded['utcTS'] = new Date().toISOString();
    //     useradded['isStatus'] = false;
    //     useradded['isGreyOut'] = false;
    //     useradded['infoSelected'] = false;
    //     useradded['errorSelected'] = false;
    //     useradded['locationDelaySelected'] = false;
    //     useradded['userInfoShow'] = true;
    //     useradded['markerShow'] = false;
    //     useradded['selectedTask'] = 0;
    //     this.userListData = [...this.userListData, useradded];
    //     let sdata = { eventId: this._appContext.eventData['eventUUID'],userId:useradded['userUUID'], userUUID: useradded['userUUID'], eventName: this._appContext.eventData['eventName'], userName: useradded['userName'],utcTS:useradded['utcTS'], source: "web" }
    //     this._event.userEventsSubscribe(sdata);
    //     this.locservice.userEventsSubscribe(sdata);
       
    //     // this.initializeNavbarData();
    //     this.useraddedfitboundshow = true;
    //     // useradded.locationHandler =  (loc)=>{
    //     //   this.updateUserLocation(useradded,loc)
    //     //   if(loc && this.useraddedfitboundshow == true){
    //     //     // setTimeout(()=>{
    //     //       this._api.useraddedfitboundshow = true;
    //     //       if(this._api.userControl == false){
    //     //         this.showAllMarkers();
    //     //       }
    //     //     // },1000)
    //     //     this.useraddedfitboundshow = false;
    //     //     setTimeout(()=>{
    //     //       this._api.useraddedfitboundshow = false;
    //     //     },10000)
    //     //   }
    //     // }
 
    //     this.locservice.userRoomSubscribe(sdata.userUUID).subscribe(res=>{
    //       this.updateUserLocation(res);
    //       if(res && this.useraddedfitboundshow == true){
    //           this._api.useraddedfitboundshow = true;
    //           if(this._api.userControl == false){
    //             this.showAllMarkers();
    //           }else{
    //               if(this._appContext?.currentUser?.userUUID == useradded?.userUUID){
    //                 this._api.userControlObs.next(false);
    //               }else{
    //                 this._api.userControlObs.next(true);
    //                 // this.toastr.info(`${useradded?.userName}- joined to group`);
    //                 this.toastr.info(`${useradded?.userName}- joined to group`, '', {
    //                   timeOut: 5000, // Custom duration for this toast (10 seconds)
    //                 });
    //               }
    //            }
    //         this.useraddedfitboundshow = false;
    //         setTimeout(()=>{
    //           this._api.useraddedfitboundshow = false;
    //           this._api.userControlObs.next(false);
    //         },5000)
    //       }
    //     })
    //     this.navUserListData = [
    //       ...this.navUserListData,
    //       {
    //         ...useradded,
    //         uniqName: useradded.userUUID.split('User:')[1]
    //       }
    //     ];

    //   }
 
    
    // })
    this._event.userAddedtoGroupFromSocket().subscribe((res: any) => {

      const exists = this.userListData?.some(
        (val: any) => val.userUUID === res?.userUUID
      );
    
      if (exists) return;
    
      // ✅ Prepare user object
      const useradded = {
        ...res,
        lastLocation:null,
        utcTS: new Date().toISOString(),
        isStatus: false,
        isGreyOut: false,
        infoSelected: false,
        errorSelected: false,
        locationDelaySelected: false,
        userInfoShow: true,
        markerShow: false,
        selectedTask: 0
      };
    
      // ✅ Add to MAP immediately
      this.userListData = [...this.userListData, useradded];
      const userUUID = useradded.userUUID;

// ✅ add immediately (no location yet)
this.navUsersList[userUUID] = {
  ...useradded,
  uniqName: userUUID.split('User:')[1],
  lastLocation: null
};

// ❌ not processed yet
this.navProcessedUsers.delete(userUUID);

// 🔥 trigger UI update
this.navUsersList = { ...this.navUsersList };
      const sdata = {
        eventId: this._appContext.eventData['eventUUID'],
        userId: useradded.userUUID,
        userUUID: useradded.userUUID,
        eventName: this._appContext.eventData['eventName'],
        userName: useradded.userName,
        utcTS: useradded.utcTS,
        source: "web"
      };
    
      this._event.userEventsSubscribe(sdata);
      this.locservice.userEventsSubscribe(sdata);
    
      this.useraddedfitboundshow = true;
    
      // ✅ Subscribe to location
      this.locservice.userRoomSubscribe(sdata.userUUID).subscribe(locRes => {
    
        this.updateUserLocation(locRes); // 🔥 handles navbar also
    
        if (locRes && this.useraddedfitboundshow) {
    
          this._api.useraddedfitboundshow = true;
    
          if (!this._api.userControl) {
            this.showAllMarkers();
          } else {
            if (this._appContext?.currentUser?.userUUID === useradded?.userUUID) {
              this._api.userControlObs.next(false);
            } else {
              this._api.userControlObs.next(true);
    
              this.toastr.info(
                `${useradded?.userName} - joined to group`,
                '',
                { timeOut: 5000 }
              );
            }
          }
    
          this.useraddedfitboundshow = false;
    
          setTimeout(() => {
            this._api.useraddedfitboundshow = false;
            this._api.userControlObs.next(false);
          }, 5000);
        }
      });
    
    });
    this._event.userDetailsUpdateFromSocket().subscribe((res:any)=>{
      this._logger.info("mapcomponent-userDetailsUpdateFromSocket","user details updated Recived from socket",{data:res})
      if(res?.userUUID != this._appContext.currentUser.userUUID){
      for (let i = 0; i < this.userListData?.length;i++) {
        if(res?.userUUID == this.userListData[i]?.userUUID){
            this.userListData[i].userName = res?.userName ? res?.userName:this.userListData[i].userName;
            this.userListData[i].userProfile = res?.userProfile ? res?.userProfile:this.userListData[i].userProfile;
            this.userListData[i].phoneNumber = res?.phoneNumber ? res?.phoneNumber:this.userListData[i].phoneNumber;
            this.userListData[i].email = res?.email ? res?.email:this.userListData[i].email;
            this.navUsersList[res?.userUUID] = this.userListData[i];
         
          }
         }
        }
    })
  //   this._event.userRemovedFromSocket().subscribe((res:any)=>{
  //     let userObj = res['userObject'];
  //     for(let i = 0;i < this.userListData?.length;i++){
  //       if(userObj?.userUUID === this.userListData[i]?.userUUID){
  //         this.locservice.userRoomUnSubscribe(this.userListData[i].userUUID,this.userListData[i].locationHandler);
  //           this.userListData.splice(i,1);
  //       }
  //     }
     
  //       this._logger.info("mapcomponent-userRemovedFromSocket", 'User Removed Received', {data:res});
  // });
  this._event.userRemovedFromSocket().subscribe((res: any) => {

    const userUUID = res?.userObject?.userUUID;
  
    if (!userUUID) return;
  
    // ✅ find user before removing (for unsubscribe)
    const user = this.userListData.find(u => u.userUUID === userUUID);
  
    if (user) {
      // ✅ unsubscribe safely
      if (user.locationHandler) {
        this.locservice.userRoomUnSubscribe(user.userUUID, user.locationHandler);
      }
    }
  
    // ✅ remove user (immutable way → triggers child update)
    this.userListData = this.userListData.filter(
      u => u.userUUID !== userUUID
    );
    delete this.navUsersList[userUUID];
this.navProcessedUsers.delete(userUUID);

// 🔥 trigger UI update
this.navUsersList = { ...this.navUsersList };
  
    // ✅ logging
    this._logger.info(
      "mapcomponent-userRemovedFromSocket",
      "User Removed Received",
      { data: res }
    );
  
  });
 
  this._event.adminTaskAssignToDelivery().subscribe((res:any)=>{
    this._logger.info("mapcomponent-adminTaskAssignToDelivery","adminTaskAssignToDelivery event socket",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res});
    // for(let i = 0; i < this.userListData?.length;i++){
      let userUUID = this._appContext.currentUser.userUUID.split(':')[1];
      if(res?.taskerId == userUUID && res?.room == "user"){
        for(let i = 0; i < this.userListData?.length;i++){
          if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID && this._appContext.currentUser.userUUID != this.eventObj?.eventCreator){
        this._api.getTaskAssignData(res?.taskerId,0).subscribe((res1:any)=>{
          this._logger.info("mapcomponent-getTaskAssignData 0","getTaskAssignData API response",{data:res1});
       
            this.userListData[i]['taskAssignPopup'] = res1?.taskList;
            if(this.userListData[i]['selectedTask'] == 0){
              this.userListData[i]['taskAssignList'] = res1?.taskList;
            }
           
              for(let j = 0;j < this.userListData[i]['taskAssignPopup']?.length;j++){
                if(this.userListData[i]['taskAssignPopup'][j]['taskId'] == res?.taskId){
                  this.userListData[i]['taskAssignPopup'][j]['taskApprovalData'] = true;
                  this.audioPath = "https://notificationsounds.com/storage/sounds/file-sounds-881-look-this-is-what-i-was-talking-about.mp3";
                  this.audio?.nativeElement?.play();
                }
              }
          
          
      
        },err=>{
          this._logger.error("mapcomponent-getTaskAssignData API error 0 ","getTaskAssignData API error",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error});
        })
      }
           
    }
 
      }else{
        this._logger.info("mapcomponent-taskadded event","taskadded event",{data:res});
        if(this._appContext?.eventData?.eventUUID == res?.eventUUID && res?.room == "event"){
         
          for(let i = 0; i < this.userListData?.length;i++){
            let riderUUID = this.userListData[i]?.userUUID.split(':')[1];
            if(riderUUID == res?.taskerId){
              if (!Array.isArray(this.userListData[i].taskAssignList)) {
                this.userListData[i].taskAssignList = [];
              }
              this.userListData[i]['taskAssignList'].push(res);
            }
          }

        }
      }
    // }
  
  })
  this._event.taskStatusUpdated().subscribe((res:any)=>{
    this._logger.info("mapcomponent-taskStatusUpdated","taskStatusUpdated event soket resp",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res});
   let taskdata:any = {}
    for (let i = 0; i < this.userListData?.length;i++) {
      let userUUID = `User:${res?.taskerId}`;
      if(this.userListData[i]?.userUUID ==  userUUID && res?.room == "user"){
        for(let j= 0;j < this.userListData[i]?.taskAssignList?.length;j++){
            if(this.userListData[i]?.taskAssignList[j]?.taskId == res?.taskId){
              taskdata = this.userListData[i];
              console.log(this.userListData[i]?.taskAssignList[j],"this.userListData[i]?.taskAssignList[j]")
              //this.userListData[i]!.taskAssignList[j]['taskStatus'] = res['taskStatus']
              // if(this.currentTaskData?.taskId == res?.taskId){
              //   this.currentTaskData = this.userListData[i]?.taskAssignList[j];
              //   this.currentTaskData['taskStatus'] = res['taskStatus'];
              // }
            
             // this.currentTaskData['taskStatus'] = res?.taskStatus;
              if(this.userListData[i]['selectedTask'] != res?.taskStatus){
                this.userListData[i]?.taskAssignList.splice(j,1);
              }else{
 
              }
          }
        
        }
        if(this._appContext.currentUser.userUUID === this.eventObj?.eventCreator){
          if(res?.taskStatus == 1){
            this.toastr.success(`${this.userListData[i]?.userName}- task accepted`)
          }else if(res?.taskStatus == -2){
            this.toastr.success(`${this.userListData[i]?.userName}- task rejected`)
            const rejectTask: RejectedTask = {
              taskId: res?.taskId,                       
              userName: this.userListData[i]?.userName,
              taskStatus: -2,
              source: 'socket'
            };

            // ✅ Proper duplicate check
            const alreadyExists = this.rejectTaskData
              .some(t => t.taskId === rejectTask.taskId);

            if (!alreadyExists) {
              this.rejectTaskData.unshift(rejectTask);   // latest on top
            }
              // 🔔 play notification sound
            this.playNotificationSound();
                // 📝 ELK logging
            if (this._logger?.connected) {
              this._logger.info(
                'mapcomponent-rejectedTaskList',
                'new rejected task received via socket',
                {
                  event: 'TASK_REJECTED',
                  taskId: rejectTask.taskId,
                  userName: rejectTask.userName,
                  taskStatus: rejectTask.taskStatus,
                  source: rejectTask.source
                }
              );
            }

            console.log('❌ REJECTED TASK ADDED', rejectTask);
              
          }else if(res?.taskStatus == 2){
            this.toastr.success(`${this.userListData[i]?.userName}- task ended`)
          }else if(res?.taskStatus == 3){
            this.toastr.success(`${this.userListData[i]?.userName}- task In-progress`)
          }
          else{
 
          }
         
        }
 
        if(this.userListData[i]['selectedTask'] == res?.taskStatus){
          this._api.getTaskAssignData(res?.taskerId,res?.taskStatus).subscribe((res1:any)=>{
            this.userListData[i]['taskAssignList'] = res1?.taskList;
            this._logger.info("mapcompoent-getTaskAssignData res","getTaskAssignData API resp",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res1});
          },err=>{
            this._logger.error("mapcompoent-getTaskAssignData API error","getTaskAssignData API error",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error});
          })
        }
      }
    }
 
    // setTimeout(()=>{
    //   if(this._appContext.currentUser.userUUID === this.eventObj?.eventCreator){
    //     if(res?.taskStatus == 1){
    //       this.toastr.success(`${taskdata?.userName}- task accepted`)
    //     }else if(res?.taskStatus == -1){
    //       this.toastr.success(`${taskdata?.userName}- task rejected`)
    //     }else if(res?.taskStatus == 2){
    //       this.toastr.success(`${taskdata?.userName}- task ended`)
    //     }else if(res?.taskStatus == 2){
    //       this.toastr.success(`${taskdata?.userName}- task In-progress`)
    //     }
    //     else{
 
    //     }
       
    //   }
    // },2000)
 
 
  })
//new event for all task details recving in single event
this._event.taskDetailsUpdated().subscribe((res:any)=>{
 this._logger.info("mapcomponent-taskDetailsUpdated","reciving taskDetailsUpdated event",{data:res})
console.log(res,"task map")
if(this.currentTaskData?.taskId === res?.taskId && (res?.room === "event" || res?.room === "task")){
  this.currentTaskData['custAddr'] = res?.custAddr ? res?.custAddr :this.currentTaskData['custAddr'];
  this.currentTaskData['custAddrLat'] = res?.custAddrLat ? res?.custAddrLat :this.currentTaskData['custAddrLat'];
  this.currentTaskData['custAddrLon'] = res?.custAddrLon ? res?.custAddrLon :this.currentTaskData['custAddrLon'];
  this.currentTaskData['custEmail'] = res?.custEmail ? res?.custEmail :this.currentTaskData['custEmail'];
  this.currentTaskData['custMob'] = res?.custMob ? res?.custMob :this.currentTaskData['custMob'];
  this.currentTaskData['description'] = res?.description ? res?.description :this.currentTaskData['description'];
  this.currentTaskData['updatedAt'] = res?.updatedAt ? res?.updatedAt :this.currentTaskData['updatedAt'];
  this.currentTaskData['pickAddr'] = res?.pickAddr ? res?.pickAddr :this.currentTaskData['pickAddr'];
  this.currentTaskData['pickAddrLat'] = res?.pickAddrLat ? res?.pickAddrLat :this.currentTaskData['pickAddrLat'];
  this.currentTaskData['pickAddrLon'] = res?.pickAddrLon ? res?.pickAddrLon :this.currentTaskData['pickAddrLon'];
  this.destination = {
    lat:res?.custAddrLat ? res?.custAddrLat :this.currentTaskData['custAddrLat'],
    lng:res?.custAddrLon ? res?.custAddrLon :this.currentTaskData['custAddrLon']
  };
 
}
for (let i = 0; i < this.userListData?.length;i++) {
  for(let j= 0;j < this.userListData[i]?.taskAssignList?.length;j++){
      if(this.userListData[i]?.taskAssignList[j]?.taskId == res?.taskId){
        console.log(this.userListData[i]!.taskAssignList[j],"this.userListData[i]!.taskAssignList[j]")
        //this.userListData[i]!.taskAssignList[j]['createdAt'] = res?.createdAt;
        this.userListData[i]!.taskAssignList[j]['custAddr'] = res?.custAddr ? res?.custAddr :this.userListData[i]!.taskAssignList[j]['custAddr'];
        this.userListData[i]!.taskAssignList[j]['custAddrLat'] = res?.custAddrLat ? res?.custAddrLat :this.userListData[i]!.taskAssignList[j]['custAddrLat'];
        this.userListData[i]!.taskAssignList[j]['custAddrLon'] = res?.custAddrLon ? res?.custAddrLon :this.userListData[i]!.taskAssignList[j]['custAddrLon'];
        this.userListData[i]!.taskAssignList[j]['custEmail'] = res?.custEmail ? res?.custEmail :this.userListData[i]!.taskAssignList[j]['custEmail'];
        this.userListData[i]!.taskAssignList[j]['custMob'] = res?.custMob ? res?.custMob :this.userListData[i]!.taskAssignList[j]['custMob'];
        this.userListData[i]!.taskAssignList[j]['description'] = res?.description ? res?.description :this.userListData[i]!.taskAssignList[j]['description'];
        this.userListData[i]!.taskAssignList[j]['updatedAt'] = res?.updatedAt ? res?.updatedAt :this.userListData[i]!.taskAssignList[j]['updatedAt'];
        this.userListData[i]!.taskAssignList[j]['pickAddr'] = res?.pickAddr ? res?.pickAddr :this.userListData[i]!.taskAssignList[j]['pickAddr'];
        this.userListData[i]!.taskAssignList[j]['pickAddrLat'] = res?.pickAddrLat ? res?.pickAddrLat :this.userListData[i]!.taskAssignList[j]['pickAddrLat'];
        this.userListData[i]!.taskAssignList[j]['pickAddrLon'] = res?.pickAddrLon ? res?.pickAddrLon :this.userListData[i]!.taskAssignList[j]['pickAddrLon'];

        //this.userListData[i].taskAssignList[j]['custAddr'] = res?.custAddr?.addr ? res?.custAddr?.addr:res?.custAddr;;
 
      }
  }
}
})
  this._event.taskAddressUpdated().subscribe((res:any)=>{
   this._logger.info("mapcomponent-taskAddressUpdated","taskAddressUpdated event socket resp",{data:res});
    if(this.currentTaskData?.taskId === res?.taskId && (res?.room === "event" || res?.room === "task")){
      this.currentTaskData['custAddr'] = res?.custAddr?.addr ? res?.custAddr?.addr:res?.custAddr;
      this.destination = {
        lat:res?.custAddr?.lat ? res?.custAddr?.lat:res?.custAddrLat,
        lng:res?.custAddr?.lon ? res?.custAddr?.lon:res?.custAddrLon
      };
     
    }
    for (let i = 0; i < this.userListData?.length;i++) {
      for(let j= 0;j < this.userListData[i]?.taskAssignList?.length;j++){
          if(this.userListData[i]?.taskAssignList[j]?.taskId == res?.taskId){
            this.userListData[i].taskAssignList[j]['custAddr'] = res?.custAddr?.addr ? res?.custAddr?.addr:res?.custAddr;;
 
          }
      }
  }
  })
  this._event.taskMobileUpdated().subscribe((res:any)=>{
    this._logger.info("mapcomponent-taskMobileUpdated","taskMobileUpdated event socket resp",{data:res});
    
     for (let i = 0; i < this.userListData?.length;i++) {
       for(let j= 0;j < this.userListData[i]?.taskAssignList?.length;j++){
           if(this.userListData[i]?.taskAssignList[j]?.taskId == res?.taskId && (res?.room == "event" || res?.room === "task")){
             this.userListData[i].taskAssignList[j]['custMob'] = res?.custMob;
           }
       }
   }
   })
   this._event.addrApprovalStatus().subscribe((res:any)=>{
    console.log(res,"addrApprovalStatus")
    this._logger.info("mapcomponent-addrApprovalStatus","addrApprovalStatus event socket resp",{data:res});
    if(res?.status === "pending"){
      this.toastr.info("new address change pending by rider");
          for (let i = 0; i < this.userListData?.length;i++) {
            for(let j= 0;j < this.userListData[i]?.taskAssignList?.length;j++){
              console.log(this.userListData[i]?.taskAssignList[j]?.taskId,res,"assign list")
                if(this.userListData[i]?.taskAssignList[j]?.taskId == res?.taskId && (res?.room == "event" || res?.room === "user")){
                 
                  let addr ={
                    addr:res?.addr,
                    lat:res?.lat,
                    lon:res?.lon
                  }
                  this.userListData[i].taskAssignList[j].addrApprPending = addr;
                  console.log(this.userListData[i].taskAssignList[j],"this.userListData[i].taskAssignList[j]")
                  // this.userListData[i].taskAssignList[j]addrApprPending']!.lat = res?.lat;
                  // this.userListData[i].taskAssignList[j]['addrApprPending']!.lon = res?.lon;
                }
            }
        }
      }
      if(res?.status === "rejected"){
        this.toastr.error("new address change rejected by rider")
        for (let i = 0; i < this.userListData?.length;i++) {
          for(let j= 0;j < this.userListData[i]?.taskAssignList?.length;j++){
              if(this.userListData[i]?.taskAssignList[j]?.taskId == res?.taskId && (res?.room == "event" || res?.room === "user")){
                this.userListData[i].taskAssignList[j]['addrApprPending']['addr'] = "";
                this.userListData[i].taskAssignList[j]['addrApprPending']['lat'] = "";
                this.userListData[i].taskAssignList[j]['addrApprPending']['lon'] = "";
              }
          }
      }
    }
    if(res?.status === "approved"){
      this.toastr.info("new address change approved by rider")
      for (let i = 0; i < this.userListData?.length;i++) {
        for(let j= 0;j < this.userListData[i]?.taskAssignList?.length;j++){
            if(this.userListData[i]?.taskAssignList[j]?.taskId == res?.taskId && (res?.room == "event" || res?.room === "user")){
              this.userListData[i].taskAssignList[j]['addrApprPending']['addr'] = "";
              this.userListData[i].taskAssignList[j]['addrApprPending']['lat'] = "";
              this.userListData[i].taskAssignList[j]['addrApprPending']['lon'] = "";
              this.userListData[i].taskAssignList[j]['custAddr'] = res?.addr;
              this.userListData[i].taskAssignList[j]['custAddrLat'] = res?.lat;
              this.userListData[i].taskAssignList[j]['custAddrLon'] = res?.lon;
            }
        }
    }
  }

   })
  // this.locservice.disconnectSocket().subscribe((res:any)=>{
  //   this._logger.error("mapcomponent-disconnectSocket","location socket disconnected location socket resp",{data:res})
  //   for(let i=0;i < this.userListData?.length;i++){
  //       if(this.userListData[i]?.userUUID == res?.userUUID){
  //         console.log(this.userListData[i]?.userUUID,res,"checking")
  //         if(res?.reason == "user left"){
  //           this.locservice.userRoomUnSubscribe(this.userListData[i].userUUID,this.userListData[i].locationHandler);
  //          // this.toastr.error(`${this.userListData[i]?.userName} user left from group`)
  //          this.toastr.error(`${this.userListData[i]?.userName} user left from group`,'',{
  //           timeOut: 5000, // Custom duration for this toast (10 seconds)
  //         });
  //          setTimeout(()=>{
  //             this.userListData.splice(i,1);
  //             delete this.navUsersList[res?.userUUID];
  //             this.navProcessedUsers.delete(res?.userUUID);

  //             // 🔥 trigger UI update
  //             this.navUsersList = { ...this.navUsersList };
  //             if(this._api.userControl == false){
  //               this.showAllMarkers();
  //             }else{
  //               this._api.userControlObs.next(true);
  //               setTimeout(()=>{
  //                 this._api.userControlObs.next(false);
  //               },5000)
  //             }
  //           },100)
           
  //         }else{
  //           this.userListData[i]['isStatus'] = false;
  //           this.userListData[i]['isGreyOut'] = true;
  //         }
        
  //       }
  //   }
 
  // })
  this.locservice.disconnectSocket().subscribe((res: any) => {

    this._logger.error(
      "mapcomponent-disconnectSocket",
      "location socket disconnected location socket resp",
      { data: res }
    );
  
    const index = this.userListData.findIndex(
      user => user.userUUID === res?.userUUID
    );
  
    if (index === -1) return;
  
    const user = this.userListData[index];
  
    if (res?.reason === "user left") {
  
      this.locservice.userRoomUnSubscribe(user.userUUID, user.locationHandler);
  
      this.toastr.error(`${user?.userName} user left from group`, '', {
        timeOut: 5000
      });
  
      setTimeout(() => {
  
        // ✅ FIX: new reference (important)
        this.userListData = this.userListData.filter(
          u => u.userUUID !== res?.userUUID
        );
  
        // ✅ navbar update
        delete this.navUsersList[res?.userUUID];
        this.navProcessedUsers.delete(res?.userUUID);
  
        this.navUsersList = { ...this.navUsersList };
  
        // ✅ map logic
        if (this._api.userControl == false) {
          this.showAllMarkers();
        } else {
          this._api.userControlObs.next(true);
          setTimeout(() => {
            this._api.userControlObs.next(false);
          }, 5000);
        }
  
      }, 100);
  
    } else {
  
      // ✅ also update with new reference (important)
      const updatedUser = {
        ...user,
        isStatus: false,
        isGreyOut: true
      };
  
      this.userListData[index] = updatedUser;
      this.userListData = [...this.userListData]; // 🔥 trigger change
  
    }
  
  });

  this.locservice.connectionStatusSubject.subscribe(
    (status) => {
      console.log('Socket status changed:', status);
      if(status === "connected" && this.locationsocketStatus == true){
        this.locationsocketStatus = false;
        if(this.userListData?.length > 1){
          for(let uind=0;uind < this.userListData?.length;uind++){
          let udata = { eventId: this._appContext.eventData['eventUUID'],userId:this.userListData[uind]['userUUID'], userUUID: this.userListData[uind]['userUUID'],
          eventName: this._appContext.eventData['eventName'], userName: this.userListData[uind]['userName'], source: "web" };
         this._event.userEventsSubscribe(udata);
         this.locservice.userEventsSubscribe(udata);
          }
        }
      }else{
        this.locationsocketStatus = true;
      }
    }
  ); 
  if(this._appContext.currentUser.userUUID === this.eventObj?.eventCreator){
    this.getaddressdetails();
    this.getcompanyDetails();
    // this.getaddressdetails();

}
 
setInterval(()=>{
for(let i = 0;i < this.userListData?.length;i++){
  if(this.userListData[i]?.lastLocation?.utcTS != undefined){
    let d =  new Date().toISOString();
    let t1 = new Date(d);
    let t2 = new Date(this.userListData[i]?.lastLocation?.utcTS);
    let dif = Math.abs(t1.getTime() - t2.getTime()) / 1000;
    if(dif > 15){
      this.userListData[i]['isStatus'] = true;
    
    }else{
      this.userListData[i]['isStatus'] = false;
      this.userListData[i]['errorSelected'] = false;
      // this.userListData[i]['isGreyOut'] = false;
     // this.statusShowClose();
    }
  }
 
}
},6000)

//for checking expiring related   
    // if(this._appContext?.currentUser?.entitlements?.accessState == "expired" && this._appContext?.currentUser?.entitlements?.planName == 'explore' && this._appContext?.currentUser?.email == undefined){
     
    //                 // this.trackerApi.triggerVerifyEmail('show');
    //                 let dialogRef = this.dialog.open(ContentPopupComponent,
    //                   {
    //                     data: this._appContext?.currentUser,
    //                     disableClose: true,
    //                     backdropClass: 'custom-dialog-backdrop', // Optional: style backdrop
       
    //                     panelClass: 'customer-settings-popup', 
    //                     //  panelClass: 'mapUnmapPopup'
    //                   });
    //                   dialogRef.afterClosed().subscribe((result:any) => {
    //                     // setTimeout(()=>{
    //                     //   this.assignTaskForm.disable();
    //                     // },5000)
                       
    //                   })
    // }
    // if(this._appContext?.currentUser?.entitlements?.isGracePeriod == true && this._appContext?.currentUser?.entitlements?.planName == 'explore' && this._appContext?.currentUser?.email == undefined){
    //   let dialogRef = this.dialog.open(ContentPopupComponent,
    //     {
    //       data: this._appContext?.currentUser,
    //       disableClose: true,
    //       backdropClass: 'custom-dialog-backdrop', // Optional: style backdrop

    //       panelClass: 'customer-settings-popup', 
    //       //  panelClass: 'mapUnmapPopup'
    //     });
    //     dialogRef.afterClosed().subscribe((result:any) => {
    //       // setTimeout(()=>{
    //       //   this.assignTaskForm.disable();
    //       // },5000)
         
    //     })
    // }
    // if(this._appContext?.currentUser?.entitlements?.accessState == "expired" && this._appContext?.currentUser?.entitlements?.planName == 'explore' && this._appContext?.currentUser?.email){
    //         let dialogRef = this.dialog.open(ContentPopupComponent,
    //           {
    //             data: this._appContext?.currentUser,
    //             disableClose: true,
    //             backdropClass: 'custom-dialog-backdrop', // Optional: style backdrop

    //             panelClass: 'customer-settings-popup', 
    //             //  panelClass: 'mapUnmapPopup'
    //           });
    //           dialogRef.afterClosed().subscribe((result:any) => {
    //             // setTimeout(()=>{
    //             //   this.assignTaskForm.disable();
    //             // },5000)
              
    //           })
    // }
    const ent = this._appContext?.currentUser?.entitlements;
    const email = this._appContext?.currentUser?.email;
    
    if (
      ent?.planName === 'explore' &&
      (
        ent?.accessState === 'expired' || ent?.accessState === 'grace' ||
        ent?.isGracePeriod === true
      )
    ) {
    
      let dialogRef = this.dialog.open(ContentPopupComponent, {
        data: this._appContext?.currentUser,
        disableClose: true,
        backdropClass: 'custom-dialog-backdrop',
        panelClass: 'content-popup'
      });
    
      dialogRef.afterClosed().subscribe((result: any) => {
        // your logic here
      });
    }

    this.rejectedTaskListFun();//rejection task api call funcation           
 
  }
  getAllusers(){
    this._api.getAllUsersForEvent().subscribe((users) => {
      this._logger.info("UI","getAllUsersForEvent going to some other page come back",users);
      users['data']?.forEach((user) => {

        // 🔍 check if already exists
        const existingUser = this.userListData?.find(
          u => u.userUUID === user.userUUID
        );
      
        if (existingUser) {
          // ✅ Already exists → update only needed fields
          existingUser.lastLocation = user?.lastLocation || null;
      
        } else {
          // 🆕 NEW USER → initialize + push
      
          user['taskAssignList'] = [];
          user['lastLocation'] = user?.lastLocation || null;
      
          user['isStatus'] = false;
          user['isGreyOut'] = false;
          user['infoSelected'] = false;
          user['errorSelected'] = false;
          user['locationDelaySelected'] = false;
          user['taskApprovalShow'] = false;
          user['taskApprovalData'] = null;
          user['taskAssignShow'] = false;
          user['userInfoShow'] = true;
          user['markerShow'] = false;
          user['visible'] = true;
          user['selectedTask'] = 0;
      
          // ✅ push only new user
          this.userListData.push(user);
      
          // 🔥 subscribe only once
          let udata = {
            eventId: this._appContext.eventData['eventUUID'],
            userId: user.userUUID,
            userUUID: user.userUUID,
            eventName: this._appContext.eventData['eventName'],
            userName: user.userName,
            source: "web"
          };
          
          this._event.userEventsSubscribe(udata);
          this.locservice.userEventsSubscribe(udata);
      
          this.locservice.userRoomSubscribe(user.userUUID)
            .subscribe(this.updateUserLocation.bind(this));
        }
      
      });
      this.navUsersList = {};   
      this.navProcessedUsers.clear();
      this.initializeNavbarData();
      this.rejectedTaskListFun();
    },
    err=>{
      this._logger.error("UI","getAllUsersForEvent going to some other page come back",err);
    })

  }

  initializeNavbarData() {

    if (Object.keys(this.navUsersList).length === 0 && this.userListData?.length) {
  
      this.userListData.forEach(user => {
  
        this.navUsersList[user.userUUID] = {
          ...user,
          uniqName: user.userUUID.split('User:')[1],
          lastLocation: user?.lastLocation || null 
        };
  
        if (user?.lastLocation?.lat) {
          this.navProcessedUsers.add(user.userUUID);
        }
  
      });
      this.navUsersList = { ...this.navUsersList };
    }
  }
//rejection task notification code start
  playNotificationSound() {
    // Clear previous stop timer
    if (this.stopTimeout) {
      clearTimeout(this.stopTimeout);
    }

    // Reset audio
    this.audioNotification.pause();
    this.audioNotification.currentTime = 0;

    // 🔁 ENABLE LOOP
    this.audioNotification.loop = true;
    this.audioNotification.src = this.audioPathNotification;
    this.audioNotification.load();

    // Play
    this.audioNotification.play().catch(err => {
      console.warn('Audio play blocked', err);
    });

    // ⏱️ STOP after 3 seconds
    this.stopTimeout = setTimeout(() => {
      this.audioNotification.loop = false;
      this.audioNotification.pause();
      this.audioNotification.currentTime = 0;
    }, 2000);
  }
  getUserNameByTaskerId(taskerId: string): string {
    if (!taskerId || !this.userListData?.length) {
      return 'Unknown User';
    }

    const user = this.userListData.find(u => {
      const uuid = u?.userUUID?.includes(':')
        ? u.userUUID.split(':')[1]
        : u.userUUID;

      return uuid === taskerId;
    });

    return user?.userName || 'Unknown User';
  }


closeRejectedList(item:any) {
 this.rejectTaskData = this.rejectTaskData
    .filter(t => t.taskId !== item.taskId);
}

//rejected task list api call start
  rejectedTaskListFun() {
    if (!this.usersLoaded || !this.userListData?.length) {
      console.warn('⏳ Users not loaded yet. Skipping rejected tasks.');
      return;
    }
    
    this._api.getAllTaskData(this.eventData?.eventUUID, -2).subscribe((res: any) => {
        const rejected = Array.isArray(res?.data) ? res.data : [];
          // 📥 API response received
      this._logger.info(
        'mapcomponent-rejectedTaskList',
        'rejected task api response received',
        {
          source: 'api',
          totalRecords: rejected.length
        }
      );
        const apiRejected = rejected.map(item => ({
          taskId: item?.taskId,
          taskerId: item?.taskerId,
          userName:
            this.getUserNameByTaskerId(item.taskerId) !== 'Unknown User'
              ? this.getUserNameByTaskerId(item.taskerId)
              : item.custName,
          taskStatus: -1,
          source: 'api'
        }));
        console.log('🟢 STABLE REJECTED:', apiRejected);
        let newRecords = 0;
        apiRejected.forEach(task => {
          const exists = this.rejectTaskData
            .some(t => t.taskId === task.taskId);
          if (!exists) {
            this.rejectTaskData = [...this.rejectTaskData, task];
            newRecords++;
        // 🆕 New rejected task added
          this._logger.info(
            'mapcomponent-rejectedTaskList',
            'new rejected task added',
            {
              event: 'TASK_REJECTED',
              taskId: task.taskId,
              userName: task.userName,
              taskStatus: -1,
              source: 'api'
            }
          );
          }
        });
        if (newRecords > 0) {
          this.playNotificationSound();
        }
      });
  }

// rejected task list api call end
//rejection task notification code end
  //near by locations
  // initializeLocation(lat: number, lng: number) {
  //   const OFFSET = 0.1;
  //   const bounds = new google.maps.LatLngBounds(
  //     new google.maps.LatLng(lat - OFFSET, lng - OFFSET),
  //     new google.maps.LatLng(lat + OFFSET, lng + OFFSET)
  //   );

  //   this.autocompleteOptions = {
  //     location: new google.maps.LatLng(lat, lng),
  //     radius: 60000, // 60km bias
  //     bounds: bounds,
  //     strictBounds: false,
  //   };

  //   console.log("✅ Using location:", lat, lng);
    
  // }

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
  
  getBrowserLocation() {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.isLocationDenied = false;
        this.lat = position.coords.latitude;
        this.lng = position.coords.longitude;
        this.currentPosition = position;
        this.initializeLocation(this.lat, this.lng);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          this.isLocationDenied = true;
        }
        this.initializeLocation();
      },
      { timeout: 7000 }
    );
  }
  
  getLocationFromIP(type) {
    // 🌐 Use a free IP geolocation API (dynamic)
    this.http.get("https://ipapi.co/json/").subscribe({
      next: (res: any) => {
        console.log(res,"res location")
        if (res && res.latitude && res.longitude) {
          if(type === 'pickup'){
            this.mapService.getGeoLocation({ lat: res.latitude, lng: res.longitude })
            .pipe(catchError(() => of('')))
            .subscribe(address => {
             console.log(address,"address checking")
             this.pickupCurrentLocation = {
              lat:res.latitude,
              lon:res.longitude,
              address:address
            }
            this.currentAddrespickup = {
              lat:res.latitude,
              lon:res.longitude,
              addr:address
            }
            console.log(this.pickupCurrentLocation,"pickupCurrentLocation")
            this.assignTaskForm.get('pickupaddress')?.setValue( this.pickupCurrentLocation?.address);
            this.showPredefined = false;
            this.noAddressFoundpickup = false;
            this.finaladdrshowpickup = false;

            });
          
          }else{

         
          this.lat = res.latitude;
          this.lng = res.longitude;
          this.zoom =10;
          this.initializeLocation(res.latitude, res.longitude);
        }
        } else {
          console.warn("IP location not available");
        }
      },
      error: (err) => {
        console.error("Failed to get IP location:", err);
      }
    });
  }
 
  // pickupCurrentLoc() {
  //   this.mapsAPILoader.load().then(async () => {
  //     // If geolocation is not supported, fallback immediately
  //     if (!("geolocation" in navigator)) {
  //       this.getLocationFromIP('pickup');
  //       return;
  //     }
  
  //     // Use lastPosition if available
  //     const position = this.lastPosition;
  
  //     if (position) {
  //       // We have a recent GPS fix → resolve immediately
  //       const address = await firstValueFrom(
  //         this.mapService.getGeoLocation({ lat: position.coords.latitude, lng: position.coords.longitude })
  //           .pipe(catchError(() => of('')))
  //       );
  
  //       if (!this.assignTaskForm.get('pickupaddress')?.value) {
  //         this.pickupCurrentLocation = {
  //           lat: position.coords.latitude,
  //           lon: position.coords.longitude,
  //           address
  //         };
  //         this.currentAddrespickup = {
  //           lat: position.coords.latitude,
  //           lon: position.coords.longitude,
  //           addr: address
  //         };
  
  //         this.assignTaskForm.get('pickupaddress')?.setValue(address);
  //         this.showPredefined = false;
  //         this.noAddressFoundpickup = false;
  //         this.finaladdrshowpickup = false;
  //       }
  //       return; // done, no need to call getCurrentPosition
  //     }
  
  //     // If lastPosition not available, fallback to one-time getCurrentPosition
  //     navigator.geolocation.getCurrentPosition(
  //       async (pos) => {
  //         const address = await firstValueFrom(
  //           this.mapService.getGeoLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude })
  //             .pipe(catchError(() => of('')))
  //         );
  
  //         if (!this.assignTaskForm.get('pickupaddress')?.value) {
  //           this.pickupCurrentLocation = {
  //             lat: pos.coords.latitude,
  //             lon: pos.coords.longitude,
  //             address
  //           };
  //           this.currentAddrespickup = {
  //             lat: pos.coords.latitude,
  //             lon: pos.coords.longitude,
  //             addr: address
  //           };
  
  //           this.assignTaskForm.get('pickupaddress')?.setValue(address);
  //           this.showPredefined = false;
  //           this.noAddressFoundpickup = false;
  //           this.finaladdrshowpickup = false;
  //         }
  //       },
  //       (error) => {
  //         console.warn('Geolocation error:', error.code);
  //         if (error.code === error.PERMISSION_DENIED) {
  //           this.getLocationFromIP('pickup'); // fallback only if denied
  //         }
  //       },
  //       { enableHighAccuracy: true }
  //     );
  //   });
  // }
  async pickupCurrentLoc() {
    this.loading = true;

    await this.mapsAPILoader.load();
  
    let position = this.lastPosition;
  
    // ✅ If no cached location → get fresh location
    if (!position) {
      position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(pos),
          (err) => reject(err),
          { enableHighAccuracy: true,
            maximumAge:0,
            timeout:10000
          }
        );
      }).catch((err) => {
        console.error("Unable to fetch location", err);
        this.toastr.error("Unable to fetch location, please select current location again")
        return null;
      });
    }
  
    if (!position) {
      console.warn("Location still unavailable");
      this.loading = false;
      this.toastr.error("Location still unavailable, please select current location again")
      return;
    }
  
    const lat = position.coords.latitude;
    const lng = position.coords.longitude;
  
    const address = await firstValueFrom(
      this.mapService.getGeoLocation({ lat, lng })
        .pipe(catchError(() => of('')))
    );
  
    if (!this.assignTaskForm.get('pickupaddress')?.value) {
  
      this.pickupCurrentLocation = {
        lat,
        lon: lng,
        address
      };
  
      this.currentAddrespickup = {
        lat,
        lon: lng,
        addr: address
      };
  
      this.assignTaskForm.get('pickupaddress')?.setValue(address);
      this.loading = false;
      this.showPredefined = false;
      this.noAddressFoundpickup = false;
      this.finaladdrshowpickup = false;
    }
  }
  
  
  
  
  /** Map eventType → color */
  toggleSidebar() {
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  /** Map eventType → color */
  getEventColor(type: string): string {
    switch (type) {
      case 'fenceEnter': return 'green';
      case 'fenceExit': return 'red';
      case 'thresEnter': return 'orange';
      case 'thresExit': return '#2d98da';
      default: return 'gray';
    }
  }

  /** Remove notification manually */
  removeNotification(event: GeoFenceEvent) {
    this.events = this.events.filter(e => e !== event);
    this.notificationCount = this.events.length;
  }
  getcompanyDetails(){
    // this._api.getCompanyDetails().subscribe((res:any)=>{
      // console.log(res,"company res");
      // this._logger.info("UI","getting the company details from API",{eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res})
      // this.companysettingDetailsData = res?.data;
      this._appContext!.companySettingdata = this._appContext?.eventData;
      if(this._appContext!.companySettingdata?.comAddr == undefined){
        this.companySettingsPopupFun();
      }


    // })
  }
    // convert meters to user's preferred unit (M or KM)
formatDistance(meters?: number, unit: 'KM' | 'M' = 'M'): string {
  if (meters == null) return '';
  if (unit === 'KM') {
    const km = meters / 1000;
    return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
  } else {
    return `${Math.round(meters)} meters`;
  }
}

  // Friendly contextual textual message

// getEventMessage(event: any): string {
//   const gf = this.gfListData?.find(g => g.gfUUID === event.gfUUID);
//   const rider = gf?.gfUsers?.find((u: any) => u.userUUID === event.gfUserUUID);

//   // 👇 Use distanceUnit from API per rider
//   const unit: 'M' | 'KM' = (rider?.distanceUnit?.toUpperCase() === 'KM') ? 'KM' : 'M';
//   const distanceText = this.formatDistance(event.distanceInMeters, unit);

//   console.log('Building message for:', event.userName, 'unit:', unit, 'meters:', event.distanceInMeters);

//   switch (event.eventType) {
//     case 'thresEnter':
//       return `${event.userName} is nearing ${event.fenceName} within ${distanceText}.`;
//     case 'thresExit':
//       return `${event.userName} moved away from ${event.fenceName} over ${distanceText}.`;
//     case 'fenceEnter':
//       return `${event.userName} has entered ${event.fenceName}.`;
//     case 'fenceExit':
//       return `${event.userName} moved out of ${event.fenceName}.`;
//     default:
//       return `${event.userName} had an event at ${event.fenceName}`;
//   }
// }

getEventMessage(event: any): string {
  const gf = this.gfListData?.find(g => g.gfUUID === event.gfUUID);
  const rider = gf?.gfUsers?.find((u: any) => u.userUUID === event.gfUserUUID);

  // 👇 Use distanceUnit from API per rider
  const unit: 'M' | 'KM' = (rider?.distanceUnit?.toUpperCase() === 'KM') ? 'KM' : 'M';
  const distanceText = `<strong>${this.formatDistance(event.distanceInMeters, unit)}</strong>`;

  // console.log(
  //   'Building message for:',
  //   event.userName,
  //   'unit:',
  //   unit,
  //   'meters:',
  //   event.distanceInMeters
  // );

  switch (event.eventType) {
    case 'thresEnter':
      return `<strong>${event.userName}</strong> is nearing <strong>${event.fenceName}</strong> within ${distanceText}.`;
    case 'thresExit':
      return `<strong>${event.userName}</strong> moved away from <strong>${event.fenceName}</strong> over ${distanceText}.`;
    case 'fenceEnter':
      return `<strong>${event.userName}</strong> has entered <strong>${event.fenceName}</strong>.`;
    case 'fenceExit':
      return `<strong>${event.userName}</strong> moved out of <strong>${event.fenceName}</strong>.`;
    default:
      return `<strong>${event.userName}</strong> had an event at <strong>${event.fenceName}</strong>`;
  }
}

//get config addresses data
getaddressdetails(){
  this._api.getaddressDetails().subscribe((res:any)=>{
    console.log(res,"get address")
    this._appContext.configAddress = res?.data;
    this.selectedfinalpickupaddressValue = this._appContext.configAddress.filter(option => option.primary == "true");
    this._appContext.selectedpickupaddressValue = this.selectedfinalpickupaddressValue[0];
    console.log(this._appContext.selectedpickupaddressValue,"this._appContext.selectedpickupaddressValue")
    console.log(this.selectedpickupaddressValue,"selectedValue")
    // this.assignTaskForm.get('pickAddr.addr')?.setValue(selectedValue);
    // this.assignTaskForm.get('pickAddr.lat')?.setValue(selectedValue?.lat);
    // this.assignTaskForm.get('pickAddr.lon')?.setValue(selectedValue?.lon);
    // console.log(this.assignTaskForm.value,"this.assignTaskForm.value")
    // this.assignTaskForm.controls['address'].setValue(final);
  },
  err=>{
    this.toastr.error(err?.error?.message);
  }
  )
 }
 //close config address popup function triggers
 configaddressclose(ev){
  // this.getaddressdetails();
  // console.log(this._appContext.configAddress,"this._appContext.configAddress")
  // let selectedfinalpickupaddressValue = this._appContext.configAddress.filter(option => String(option.primary) == "true");
  // this._appContext.selectedpickupaddressValue = selectedfinalpickupaddressValue[0];
  // console.log(this._appContext.configAddress,selectedfinalpickupaddressValue,"config address checking")
 }
 
 
 //company setting popup end
  //register company setting popup data
  companySettingsPopupFun(){
   let dialogRef = this.dialog.open(CompanySettingsPopup,
      {
        width:'600px',
        height:'500px',
        disableClose: true, // 🚫 Prevent outside click and ESC close
        backdropClass: 'custom-dialog-backdrop', // Optional: style backdrop
       
        panelClass: 'customer-settings-popup', 
        data:this.currentPosition
      });
      dialogRef.afterClosed().subscribe((result:any) => {
        if(result?.events == 'submit'){
         this.getcompanyDetails();
        //  this.getaddressdetails();
         
        }
        })
  
  }
  
//company config address start
companyaddressPopupFun(){
  // this.dialog.open(CompanyAddressPopup,
  //   {
  //     width:'600px',
  //     height:'500px',
  //     panelClass: 'customer-address-popup', 
  //   });
  this.companySettingsPopupFun();
}

//config config address end

  distanceIntervalFun(){
   this.distanceInterval = setInterval(()=>{
      if(this.deliveryloc?.lat != null && this.destination?.lat != null){
        console.log(this.deliveryloc,this.destination,"destination")
        this.origin = this.deliveryloc;
        // this.zoom = 20;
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
          let dir = {taskId :this.currentTaskData?.taskId, distance: this.distanceData,utcTS : new Date().toISOString()}
          this.locservice.directionsUpdatedEmit(dir);
          this._logger.info("UI","get Distance",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:dir});
          if(this.distanceData?.distance?.value < 100){
            let data = 'User:'+this.currentTaskData?.taskerId;
            if(this._appContext.currentUser.userUUID == data){
                this.endShow = true;
            }else{
             
            }
          }
        })
      }
    },30000)
  }
  //rider details slide start
  gridMenu() {
    document.getElementById('sidebarMenu').style.transform = "translateX(0px)";
  }
  closeGrid() {
    document.getElementById('sidebarMenu').style.transform = "translateX(-350px)";
  }
  rejectListOpen() {
    document.getElementById('sidebarMenu1').style.transform = "translateX(0px)";
  }
  rejectListClose() {
    document.getElementById('sidebarMenu1').style.transform = "translateX(-600px)";
  }
  riderListFormVal() {
    this.riderListForm = this.formBuilder.group({
       'selecteRider': [null]
    });
  }
  //rider details slide end 
  //venu commented .map  using permance issue previously naveen implemented this
  updateUserLocation(location:any){
    let loc = JSON.parse(location?.lastLoc);
    this.userListData.map((user)=>{
      if(user?.userUUID == location?.userUUID) {
       
        user!.lastLocation ??= {}; // initialize if undefined
        Object.assign(user!.lastLocation, {
          lat: loc?.lat,
          lng: loc?.lng,
          timestamp: location?.locTS,
          utcTS: location?.utcTS
        });
        
        // user.currentTS = location?.locTS;
        // user['utcTS'] = location?.utcTS;
        user['isStatus'] = false;
        user['errorSelected'] = false;
        user['isGreyOut'] = false;
        user['markerShow'] = false;
        
        if(user.userUUID == this._appContext.currentUser.userUUID && this._appContext.currentUser.userUUID != this.eventObj?.eventCreator){
         
          this.deliveryloc = {lat:loc?.lat,lng:loc?.lng}
         }
      }
      if(this.markerCurrentUser?.userUUID == location.userUUID){
        this.ensureInfoWindowVisible(loc);
      }
    });

    const userUUID = location?.userUUID;

  // ❌ already updated → skip
  if (this.navProcessedUsers.has(userUUID)) return;

  // ❌ user not in navbar → skip
  if (!this.navUsersList[userUUID]) return;

  // ✅ mark processed
  this.navProcessedUsers.add(userUUID);

  // ✅ update ONLY ONCE
  this.navUsersList[userUUID] = {
    ...this.navUsersList[userUUID],
    lastLocation: {
      lat: loc?.lat,
      lng: loc?.lng,
      timestamp: location?.locTS,
      utcTS: location?.utcTS
    }
  };

  // 🔥 trigger UI update
  this.navUsersList = { ...this.navUsersList };
  
    
}

ensureInfoWindowVisible(rider: any) {
  if (!this.map || !this.mapProjection || !rider) return;

  const loc = rider;
  const lat = Number(loc.lat);
  const lng = Number(loc.lng);

  if (isNaN(lat) || isNaN(lng)) return;

  const riderLatLng = new google.maps.LatLng(lat, lng);

  const bounds = this.map.getBounds();
  if (!bounds) return;

  const zoom = this.map.getZoom()!;
  const scale = Math.pow(2, zoom);

  // Map bounds
  const ne = bounds.getNorthEast();
  const sw = bounds.getSouthWest();

  // Convert to world points
  const worldNE = this.mapProjection.fromLatLngToPoint(ne);
  const worldSW = this.mapProjection.fromLatLngToPoint(sw);
  const worldPoint = this.mapProjection.fromLatLngToPoint(riderLatLng);

  // Convert to pixel space
  const pixelX = (worldPoint.x - worldSW.x) * scale;
  const pixelY = (worldNE.y - worldPoint.y) * scale;

  // ---- INFO WINDOW SAFE PADDING (tweak if needed) ----
  const paddingTop = 240;     // InfoWindow height
  const paddingBottom = 90;
  const paddingSide = 70;

  const mapDiv = this.map.getDiv() as HTMLElement;

  const mapWidth = mapDiv.offsetWidth;
  const mapHeight = mapDiv.offsetHeight;
  // Check if info window will go outside
  const isOutside =
    pixelX < paddingSide ||
    pixelX > mapWidth - paddingSide ||
    pixelY < paddingTop ||
    pixelY > mapHeight - paddingBottom;

  if (!isOutside) return;

  // ---- SHIFT MAP UP (NOT CENTER) ----
  const offsetY = paddingTop / scale;

  const shiftedPoint = new google.maps.Point(
    worldPoint.x,
    worldPoint.y - offsetY
  );

  const shiftedLatLng = this.mapProjection.fromPointToLatLng(shiftedPoint);

  this.map.panTo(shiftedLatLng);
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
 
  // trackFromBrowser(){
  //   if(this.currentUserDataMap?.trackFrom == "web"){
  //     // if (this.browserInterval) {
  //     //   return;
  //     // }
  //     this._logger.info("mapcomponent-trackFromBrowser","trackfrombrowser function executing",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID']})
  //     this.browserInterval = setInterval(()=>{
  //         if (navigator.geolocation) {
  //           navigator.geolocation.getCurrentPosition(
  //             (position) => {
  //               if (position) {
  //                       let obj;
  //                       obj = {
  //                         "lastLoc": JSON.stringify({ lat: position.coords.latitude, lng:position.coords.longitude }),
  //                         "accuracy": position.coords.accuracy,
  //                         "altitude": position.coords.altitude,
  //                         "altitudeAccuracy": position.coords.altitudeAccuracy,
  //                         "heading": position.coords.heading,
  //                         "speed": position.coords.speed,
  //                         "locTZ":Intl.DateTimeFormat().resolvedOptions().timeZone,
  //                         "locTS": position.timestamp,
  //                         "utcTS" : new Date().toISOString()
  //                       }
  //                     this._logger.info("mapcomponent-trackFromBrowser sending location", "sending location to socket from map component", {data:obj});
  //                     this.locservice.updateSocketLocation(obj)
 
                     
  //                   // }
                     
  //                   // }
  //                 // }
 
  //               }
  //             },
  //             (error) => {
  //               // console.log(error)
  //             }
  //           );
  //         } else {
  //           this._logger.error("mapcomponent-trackFromBrowser not supported by this browser","Geolocation is not supported by this browser",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID']});
  //           alert('Geolocation is not supported by this browser.');
  //         // }
  //       }
  //       }, 500);
  // }else{
  //   clearInterval(this.browserInterval);
  //   this._logger.info("mapcomponent-clear the set interval for location","clear the set interval for location",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID']});
  // }
  // }

  trackFromBrowser() {

    if (this.currentUserDataMap?.trackFrom !== 'web') {
      this.stopTracking();
      return;
    }
  
    // 🚫 Prevent duplicate starts
    if (this.watchId !== null) return;
  
    // 📍 GPS – keeps updating latest location
    this.watchId = navigator.geolocation.watchPosition(
      position => {
        this.lastPosition = position;   // always latest
      },
      error => console.error(error),
      {
        enableHighAccuracy: true,
        maximumAge: 0
      }
    );
  
    // ⏱ Emit every 2 seconds
    this.emitInterval = setInterval(() => {
  
      if (!this.lastPosition) return;
  
      const p = this.lastPosition;
  
      const obj = {
        lastLoc: JSON.stringify({
          lat: p.coords.latitude,
          lng: p.coords.longitude
        }),
        accuracy: p.coords.accuracy,
        speed: p.coords.speed,
        heading: p.coords.heading,
        locTZ: Intl.DateTimeFormat().resolvedOptions().timeZone,
        locTS: p.timestamp,               // GPS timestamp
        utcTS: new Date().toISOString()   // emit timestamp
      };
  
      this.locservice.updateSocketLocation(obj);
  
    }, 2000);
  }
  stopTracking() {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  
    if (this.emitInterval) {
      clearInterval(this.emitInterval);
      this.emitInterval = null;
    }
  
    this.lastPosition = null;
  }
  getsanitizeprofileurl(data){
    return this.domsanitizer.bypassSecurityTrustUrl(data);
  }
  getImageUr(data){
   
    if(data?.userUUID == this.currentUserDataMap?.userUUID){
      return data?.userProfile;
    }
   
  }
  showAllMarker1(){
    this.fitboundShow = false;
    this.fitboundShow = true;
    setTimeout(()=>{
     
      this.fitboundShow = false;
      this._api.useraddedfitboundshow = false;
      // this.fitboundShow = false;
    },1000)
   
  }
  onMapReady(map: google.maps.Map) {
    this.map = map;
    this.mapInstance = map;
    google.maps.event.addListenerOnce(map, 'projection_changed', () => {
      this.mapProjection = map.getProjection();
    });
    // setTimeout(()=>{
    //   this.isMapReady = true;
    // },25000)
    
  }
   // Function to fit bounds based on overlay coordinates
   showAllMarkers() {
    const bounds: LatLngBounds = new google.maps.LatLngBounds();
    this.userListData.forEach(overlay => {
      console.log(overlay,typeof overlay?.lastLocation,"overlay checking")
      if(overlay?.lastLocation != undefined){
      let loc = overlay.lastLocation;
      console.log(loc,typeof loc,"type loc")
      bounds.extend(new google.maps.LatLng(loc.lat, loc.lng));
      }
    });
   
    setTimeout(()=>{
      const padding = {
        top: 60,
        bottom: 50,
        left: 50,
        right: 50
      };
      this.map.fitBounds(bounds,padding);
      setTimeout(()=>{
        this._api.userControl = false;
      },100)
    
    
    },100)
   
  }
  changeMapZoom(e: any): any {
    console.log(e,"map zooming")
    // this.zoom = e;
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
      this.mobileForm.get('mobile').hasError('pattern') ? 'Please enter a valid 10-digit mobile number.' :
     '';
  }
  emailSubmitng(){
 
  }
  otpngSubmit(){
 
  }
  mobilengSubmit(){
 
  }
  mobileSubmit(){
   
    // this._api.smsSend(this.mobileForm.value.mobile).subscribe((data) => {
    //   this._logger.info("mapcomponent-mobileSubmit","sms Send API response",{data:data});
    // },err=>{
    //   this._logger.error("mapcomponent-mobileSubmit-error","sms send API error",{data:err?.error});
    // });
    this.loading = true;
    this._logger.info("UI","registerMailForOtp request map",this.mobileForm.value.mobile);
    this._api.registerMailForOtp(this.mobileForm.value.mobile).subscribe((e: any) => {
      this.loading = false;
      this.toastr.info(e?.message);
      this.mobileOtp = true;
      this.mobileField = false;
      this._logger.info("mapcomponent-emailSubmit","mailSend API response",e);
    },err=>{
      this.loading = false;
      this.toastr.error(err?.error?.message);
      this._logger.error("mapcomponent-emailSubmit-error","mailSend API error",err);
    })
   
  }
  mobileOtpSubmit(){
    // this._api.verifySms(this.mobileOtpForm.value.otp, this.mobileForm.value.mobile).subscribe((data:any) => {
    //   this._logger.info("mapcomponent-mobileOtpSubmit","verifySms API response",{data:data});
    //   // this._appContext.currentUser['verifiedmobile'] = this.mobileForm.value.mobile;
    //   let currentUser;
    //   if(data?.status == false){
    //    this.mobileOtpForm.controls['otp'].setValue(null);  
    //    this.mobileOtpForm.controls['otp'].setValidators(Validators.required);
    //     this.otpmsg = "Invalid OTP";
    //   }else{
    //     let usermobileReq = {usermobile:this.mobileForm.value.mobile}
    //       this.apiService.updateUserDetails(usermobileReq).subscribe((data:any) => {
    //         this.mobileOtp = false;
    //         this.mobileField = true;
    //         this.mobileEditField = false;
    //         // for(let i = 0;i < this.userListData?.length;i++){
    //           if(this.currentUserDataMap?.userUUID == data?.data?.userUUID){
    //             this._appContext.currentUser['usermobile'] = data?.data['usermobile'];
    //             this.currentUserDataMap['usermobile'] = data?.data['usermobile'];
    //             this.currentUserDataMap['trackFrom'] = this.currentUserDataMap?.trackFrom ? this.currentUserDataMap?.trackFrom : 'web';
    //             this.mobileOtpForm.controls['otp'].setValue(null);  
    //           }
    //         // }
    //         // globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
    //         this._logger.info("mapcomponent-mobileOtpSubmit-updateUserDetails", "Self Marker InfoWindow changed mobile no sucessfully", {data:data});
    //       })
    //   }
    // },err=>{
    //   this._logger.error("mapcomponent-mobileOtpSubmit-updateUserDetails-error","verify sms API error",{error:err?.error});
    // });
    this.loading = true;
    this._logger.info("UI","registerMailWithOtp request map",{email:this.emailForm.value.email, otp:this.otpForm.value.otp});
    
    this._api.registerMailWithOtp(this.mobileForm.value.mobile,this.mobileOtpForm.value.otp).subscribe((e: any) => {
      this.loading = false;
      this._logger.info("UI","registerMailWithOtp map",e);
      this.mobileOtp = false;
      this.mobileField = true;
      this.mobileEditField = false;
      this._appContext.currentUser['phone'] = this.mobileForm.value.mobile;
      this.currentUserDataMap['phone'] = this.mobileForm.value.mobile;
      this.toastr.info(e?.message); 
    },err=>{
      this.loading = false;
      this.toastr.error(err?.error?.message);
      this._logger.error("UI","registerMailWithOtp error",err)
    })
  }
  editprofilebysms(type){
  this.loading = true;
  let editotpsms = {
    "phone": `+91${this.mobileForm.value.mobile}`
  }
  this._logger.info("UI", "req input foreditprofilebysms map component", editotpsms);
  this._api.sendotpeditsms(editotpsms).subscribe((e: any) => {
    this.loading = false;
    this.mobileOtp = true;
    this.mobileField = false;
    this._logger.info("UI", "update mobile res map component", e);
  },err=>{
    this.loading = false;
    this.toastr.error(err?.error?.message);
    this._logger.error("UI","editprofilebysms map error",err)
  })
}
editprofileotpsubmitbysms(){
  this.loading = true;
  let otpsms = {
    "phone": `+91${this.mobileForm.value.mobile}`,
    "otp": this.mobileOtpForm.value.otp
  }
  this._logger.info("UI", "OTPVerifyeditsms req input map comp", otpsms);
  this._api.verifyotpeditsms(otpsms).subscribe((e: any) => {
    this.loading = false;
    this._logger.info("UI", "OTPVerifyeditsms res map comp",e);
    if (e.status == "success") {
      this.mobileOtp = false;
      this.mobileField = true;
      this.mobileEditField = false;
      this._appContext.currentUser['phone'] = this.mobileForm.value.mobile;
      this.currentUserDataMap['phone'] = this.mobileForm.value.mobile;
      this.toastr.info(e?.message); 
    }
    
  }, err => {
   this.loading = false;
    this._appContext.showSnackBar('error', err?.error?.message, 2000);
    this._logger.error("UI", "registerMailWithOtp error map comp",err);
  })
}
getPhonewithout91(phone){
  return phone?.replace(/^\+91[-\s]?/, '');
}
  mobileotpngSubmit(){
 
  }
  emailSubmit(){
 
this.loading = true;
  // this._api.mailSend(this.emailForm.value.email).subscribe((data) => {
  //   this._logger.info("mapcomponent-emailSubmit","mailSend API response",{data:data});
  // },err=>{
  //   this._logger.error("mapcomponent-emailSubmit-error","mailSend API error",{error:err?.error});
  // });
  this._logger.info("UI","registerMailForOtp request map",this.emailForm.value.email);
  this._api.registerMailForOtp(this.emailForm.value.email).subscribe((e: any) => {
    this.loading = false;
    this.toastr.info(e?.message);
    this.emailField = false;
    this.otpField = true;
    this._logger.info("mapcomponent-emailSubmit","mailSend API response",e);
  },err=>{
    this.loading = false;
    this.toastr.error(err?.error?.message);
    this._logger.error("mapcomponent-emailSubmit-error","mailSend API error",err);
  })
  }
  otpSubmit(){
    // this._api.verifyEmail(this.otpForm.value.otp, this.emailForm.value.email).subscribe((data:any) => {
    //   this._logger.info("mapcomponent-otpSubmit","verifyEmail API response",{data:data});
    //   // this._appContext.currentUser['verifiedemail'] = this.emailForm.value.email;
    //   let currentUser;
    //   if(data?.status == false){
    //     this.otpForm.controls['otp'].setValue(null);  
    //     this.otpForm.controls['otp'].setValidators(Validators.required);
    //     this.otpmsg = "Invalid OTP";
    //   }else{
    //     let useremailReq = {useremail:this.emailForm.value.email};
    //       this.apiService.updateUserDetails(useremailReq).subscribe((data:any) => {
    //         this._logger.info("UI","updateUserDetails",{data:data});
    //         this.otpField = false;
    //         this.emailField = true;
    //         this.emailEditField = false;
    //           if(this.currentUserDataMap?.userUUID == data?.data?.userUUID){
    //             this._appContext.currentUser['useremail'] = data?.data?.useremail;
    //             this.currentUserDataMap['useremail'] = data?.data?.useremail;
    //             this.currentUserDataMap['trackFrom'] = this.currentUserDataMap?.trackFrom ? this.currentUserDataMap?.trackFrom : 'web';
    //             this.otpForm.controls['otp'].setValue(null);  
    //           }
    //         this._logger.info("mapcomponent-otpSubmit-updateUserDetails", "Self Marker InfoWindow changed E-Mail sucessfully", {data: data });
    //       },err=>{
    //         this._logger.error("mapcomponent-otpSubmit-updateUserDetails-error","updateUserDetails API error",{error:err?.error});
    //       })
    //   }
    // },err=>{
    //   this._logger.error("mapcomponent-otpSubmit-error","verifyEmail API error",{error:err?.error});
    // });
    this.loading = true;
    this._logger.info("UI","registerMailWithOtp request map",{email:this.emailForm.value.email, otp:this.otpForm.value.otp});
    this._api.registerMailWithOtp(this.emailForm.value.email, this.otpForm.value.otp).subscribe((e: any) => {
      this.loading = false;
      this._logger.info("UI","registerMailWithOtp map",e);
      this._appContext.currentUser['email'] = this.emailForm.value.email;
      this.currentUserDataMap['email'] = this.emailForm.value.email;
      this.otpForm.controls['otp'].setValue(null); 
      this.otpField = false;
      this.emailField = true;
      this.emailEditField = false;
      this.toastr.info(e?.message); 
    },err=>{
      this.loading = false;
      this.toastr.error(err?.error?.message);
      this._logger.error("UI","registerMailWithOtp error",err)
    })
  }
onFocusOutEventForUsername(ev,i){
  if(ev.target.value != ""){
    let userNameReq = {userName:ev.target.value}
    this.apiService.updateUserDetails(userNameReq).subscribe((data:any) => {
      this._appContext.currentUser['userName'] =  data?.data['userName'];
      this.userObj = this._appContext.currentUser;
      this.username =  data?.data['userName'];
      this.currentUserDataMap['userName'] = data?.data['userName'];
      this.currentUserDataMap['trackFrom'] = this.currentUserDataMap?.trackFrom ? this.currentUserDataMap?.trackFrom : 'web';
      this._appContext.allEvents = this._appContext.allEvents.map(item => {
        if (item.eventCreator === data?.data?.userUUID) {
          return {
            ...item,
            eventCreatorName: data?.data?.userName
          };
        }
        return item;
      });
      this._logger.info("mapcomponent-onFocusOutEventForUsername", "Self Marker InfoWindow Edited User Name", {data:data});
    },err=>{
      this._logger.error("mapcomponent-onFocusOutEventForUsername-error","update user details API error",{error:err?.error})
    })
  }else{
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
          let userProfileReq = {userProfile:result?.data?.userPhoto}
          this.apiService.updateUserDetails(userProfileReq).subscribe((data:any) => {
            this._logger.info("mapcomponent-cameraimagepopup","updateUserDetails API response",{data:data});
              if(this.currentUserDataMap?.userUUID == data?.data?.userUUID){
                this._appContext.currentUser['userProfile'] = data?.data?.userProfile;
                this.currentUserDataMap['userProfile'] = data?.data?.userProfile;
                this.currentUserDataMap['trackFrom'] = this.currentUserDataMap?.trackFrom ? this.currentUserDataMap?.trackFrom : 'web';
              }
            // }
            // globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
            this._logger.info("mapcomponent-cameraimagepopup-currentuserdetails changed", "Self Marker InfoWindow profile picture", {data:this.currentUserDataMap});
          },err=>{
            this._logger.error("mapcomponent-cameraimagepopup-error","updateUserDetails API error",{data:err?.error});
          })
        }else{
        }
      })
  }
 
  mapDevicePopup() {
    // let dialogRef = this.dialog.open(MapUnmapDevicePopup,
    //   {
    //     data: [this.deviceId,this.mapDeviceScanShow,this.currentUserDataMap],
    //      panelClass: 'mapUnmapPopup'
    //   });
    //   dialogRef.afterClosed().subscribe((result:any) => {
    //     if(result?.events == 'mapDevice'){
    //       this.mapDevicetoUser(result?.data);
    //     }else{
    //     }
    //   })
    this.comingSoonPopup();
  }
  zoomChange(ev){
    this.zoom = ev;
  }
  onBoundsChange(bounds: google.maps.LatLngBounds) {
  }
 
  centerChanged(ev){
    this.lat = null;
    this.lng = null;
    this.fitboundShow = false;
    this._api.userControl = true;
  //  this._api.userControlObs.next(true);
 
    }
    normalMode(){
      this._api.userControl = false;
    }
  mapNavUserListDropdown(ev){
    console.log(ev,"ev checking")
    let users = this.userListData;
 
    // this.zoom = null;
    this.lat = null;
    this.lng = null;
    for(let i = 0;i < this.userListData?.length;i++){

      if(this.userListData[i].userUUID == ev?.key){
        if(this.userListData[i].lastLocation != undefined){
      //   let lastLoc = JSON.parse(ev?.value?.lastLoc);
      //  let data = users[i];
      //  users.splice(i,1);
      //  let len = users?.length;
      //  users[len] = data;
      // // this.userListData.push(data);
      // //  let final = users;
      //  this.userListData = [];
       setTimeout(()=>{
       console.log(this.userListData[i],"this.userListData[i]")
      //  this.userListData = users;
       let last = this.userListData[i]?.lastLocation;
       console.log(last,"last")
       this.lat = parseFloat(last?.lat);
       this.lng = parseFloat(last?.lng);
       this.zoom = 15;
     
      },0);
      // setTimeout(()=>{
      //   this.lat = null;
      //   this.lng = null;
      // },10);
    
        }else{
          this.toastr.error("No location")
        }
      }
      this.userListData[i].infoSelected = false;
    }
    this.markerCurrentUser = null;
  }
 
  // private setCurrentLocation() {
  //   if ('geolocation' in navigator) {
  //     navigator.geolocation.getCurrentPosition((position) => {
  //       this.currentPosition = position;
  //       if(this.currentPosition){
  //       this._api.getAllUsers().subscribe((users) => {
  //         this._logger.info("UI","getAllUsers API response",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:users});
  //         let lati:any = this.currentPosition?.coords?.latitude
  //         let long:any = this.currentPosition?.coords?.longitude
  //       let lastLoc = {lat:lati,lng:long};
  //         for(let i = 0;i< users['usersData']?.length;i++){
  //           if(users['usersData'][i].userUUID == this._appContext.currentUser.userUUID){
  //             users['usersData'][i].lastLoc = JSON.stringify(lastLoc);
  //             this.currentUserDataMap = users['usersData'][i];
  //             if(this.currentUserDataMap?.trackFrom == undefined){
  //               this.currentUserDataMap["trackFrom"] = "Web App";
  //             }
  //             this.emailForm.controls['email']?.setValue(this.currentUserDataMap?.useremail ? this.currentUserDataMap?.useremail : null);
  //             this.mobileForm.controls['mobile']?.setValue(this.currentUserDataMap?.usermobile ? this.currentUserDataMap?.usermobile : null);
            
  //           }
  //         }
  //         this.userListData = users['usersData']
  //       },err=>{
  //         this._logger.error("UI","getAllUsers API error",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error});
  //       })
  //     }
  //     });
  //   }
  // }EditGeofencePopup
onCircleClick(circleData: any, index: number): void {
  this.dialog.open(EditGeofencePopup, {
  width: '1000px',
  height: '400px',
  panelClass: 'editGeofence',
  disableClose: true,
  data: {
    geofence: circleData,
    index: index,
    userListData: this.riderList
  }
}).afterClosed().subscribe((updatedFence) => {
  if (updatedFence) {
    console.log('✅ Updated geofence received after dialog close:', updatedFence);
    this.gfListData[index] = updatedFence;
    this.loading = true;

    this._api.updateGeofence(updatedFence).subscribe({
      next: () => {
        this.toastr.success("Geofence updated successfully");
        this.getAllGFlist();
        this.loading = false;
      },
      error: () => {
        this.toastr.error('Failed to update geofence'); // ✅ Only shown on actual failure
        this.loading = false;
      }
    });

  } else {
    console.log('ℹ️ Edit dialog closed without saving.');
    // ✅ No toast needed here — user just canceled
    // this.toastr.info('Geofence edit canceled');
  }
});
}
getAllGFlist(){
  this._api.getAllGFDetails().subscribe((data: any) => {
    const gfListRaw = data?.data || [];

    // Normalize each item: ensure `visible` is a boolean
    this.gfListData = gfListRaw.map((item: any) => {
      item.visible = item.visible === true || item.visible === "true";
      item.active = item.active === true || item.active === "true";
      return item;
    }); 
    this.gfListData = (data?.data || []).map((item: any) => ({
  ...item,
  radius: Number(item.radius),               // convert to number
  visible: Boolean(item.visible),
  gfUsers: item.gfUsers || [] // ✅ preserve original users
}));
   

    this._appContext.geoFenceList = this.gfListData;
// setTimeout(() => {
//   this.attachAgmCircleEvents();
// }, 2500);
    
    console.log(this.gfListData, "Normalized getAllGFDetails");
    // console.log(this.circleDirectives,"this.circleDirectives")
     
  }, err => {
    // Error handling (optional logging)
  });
}
attachAgmCircleEvents(retries = 10) {
  this.circleDirectives.forEach((circleDirective, index) => {
    let attempts = 0;

    const waitForNative = () => {
      const nativeCircle = (circleDirective as any)._circle;

      if (nativeCircle) {
        google.maps.event.addListener(nativeCircle, 'radius_changed', () => {
          const radius = nativeCircle.getRadius();
          console.log(`Radius changed [${index}]:`, radius);
          this.gfListData[index].radius = radius;
        });

        google.maps.event.addListener(nativeCircle, 'center_changed', () => {
          const center = nativeCircle.getCenter();
          console.log(`Center changed [${index}]:`, center.toJSON());
          this.gfListData[index].centre.lat = center.lat();
          this.gfListData[index].centre.lon = center.lng();
        });
      } else {
        if (++attempts < retries) {
          setTimeout(waitForNative, 300);
        } else {
          console.error(`❌ nativeCircle never became available for circle ${index}`);
        }
      }
    };

    waitForNative();
  });
}
//latest function start
  /** Triggered directly by map circle drag/change */
  // onCircleCenterChange(event: google.maps.LatLngLiteral, index: number) {
  //   console.log("Raw center change event fired", event);
  //   this.centerChange$.next({ event, index });
  // }
    // This is the Google Maps circle event
  // onCircleCenterChange(event: google.maps.LatLngLiteral, index: number) {
  //   this.centerChange$.next({ event, index });
  // }
   onCircleCenterChange(event: google.maps.LatLngLiteral, index: number) {
    const gf = this.gfListData[index];
    gf.centre.lat = event.lat;
    gf.centre.lon = event.lng;

    // Clear previous timer if exists
    if (this.gfTimers[index]) clearTimeout(this.gfTimers[index]);

    // Start new timer (1 second)
    this.gfTimers[index] = setTimeout(() => {
      this.mapService.getGeoLocation({ lat: event.lat, lng: event.lng })
        .pipe(catchError(() => of('')))
        .subscribe(address => {
          gf.centre.addr = address;
          this.saveGeofenceUpdate(index); // ✅ single API call
        });

      this.gfTimers[index] = null; // clear timer
    }, 1000);
  }

  /** Called on radiusChange */
  onCircleRadiusChange(newRadius: number, index: number) {
    const gf = this.gfListData[index];
    gf.radius = newRadius;

    // Clear previous timer if exists (optional: if user changes radius and center at same time)
    if (this.gfTimers[index]) clearTimeout(this.gfTimers[index]);

    // Delay radius API call 500ms to group rapid changes
    this.gfTimers[index] = setTimeout(() => {
      this.saveGeofenceUpdate(index); // ✅ single API call
      this.gfTimers[index] = null;
    }, 500);
  }
//latest function end

// onCircleRadiusChange(newRadius: number, index: number) {
//   console.log('Radius Changed:', newRadius);
//   this.gfListData[index].radius = newRadius;
// }
// onCircleCenterChange(event: google.maps.LatLngLiteral, index: number) {
//   this.gfListData[index].centre.lat = event.lat;
//   this.gfListData[index].centre.lon = event.lng;

//   this.saveGeofenceUpdate(index);
// }

// onCircleRadiusChange(newRadius: number, index: number) {
//   this.gfListData[index].radius = newRadius;

//   this.saveGeofenceUpdate(index);
// }
  /** Triggered by Google Maps circle event */

// saveGeofenceUpdate(index: number) {
//   const updatedGF = this.gfListData[index];

//   this._api.updateGeofence(updatedGF).subscribe({
//     next: () => this.toastr.success('Geofence updated successfully'),
//     error: () => this.toastr.error('Failed to update geofence')
//   });
// }
saveGeofenceUpdate(index: number) {
  this.loading = true; // Start loader

  const updatedGF = this.gfListData[index];

  this._api.updateGeofence(updatedGF).subscribe({
    next: () => {
      this.toastr.success('Geofence updated successfully');
      this.loading = false; // Stop loader on success
    },
    error: () => {
      this.toastr.error('Failed to update geofence');
      this.loading = false; // Stop loader on error
    }
  });
}


  //  public updateMarkers(msg:any){
  //   this.agmMarkers = [];
  //    for (let i = 0; i < this.userListData?.length;i++) {
  //     if(this.userListData[i]?.trackFrom != "Web App" && msg[0].DeviceId == this.userListData[i].deviceId){
  //       let lastLoc = {lat:msg[0].Lat,lng:msg[0].Lng}
  //       this.userListData[i].lastLoc = JSON.stringify(lastLoc)
  //     }
    
  //    }
  //   if(msg[0].FenceResult != ""){
  //     for(let gi = 0; gi < this.gfListData?.length;gi++){
  //       if(msg[0].FenceId === this.gfListData[gi].geofence?.fenceDetails?.fenceId){
  //         // ${this.userListData[i].UserName}
  //         this.toastr.success(` ${this.gfListData[gi].geofence?.fenceDetails?.fenceName} ${msg[0].FenceResult}`);
  //       }
  //     }
    
  //   }
  //   }
    getRadius(data){
      if(typeof data == 'string'){
       return Number(data);
      }else{
        return data;
      }
    }
    onCircleClicked($event: MouseEvent,data) {
      console.log('TESTING');
      this.currgeofenceData = data;
      this._appContext.geofenceinfowindowShow = true;
  }
  infoWindow(){
  }
  close() {
    this.hide.emit(true);
    let ed = {
      eventUUID:this._appContext?.eventData?.eventUUID
    }
    console.log(ed,"ed checking")
    this._api.exitGroup(ed).subscribe((res:any)=>{
      this._logger.info("UI","exitGroup API response",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res});
      console.log(res,"exit group response")
      this._event.disconnectSocketfromclient();
      this.locservice.disconnectSocketfromclient();
      
    },err=>{
      this._logger.error("UI","exitGroup API error",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error});
    })
    // this.dialogMaximizedClose(event)
    this._api.headerDialogMin.next(false);
  }
  getScanner(data){
    this.scannerShow = true;
      data.start();
  }
  getResult(ev,data,user){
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
      this.scannerShow = false;
        data.stop();
    }else{
    }
  
  }
  mapDevicetoUser(deviceId){
    this._api.IOTMapDeviceToUser(deviceId,this.currentUserDataMap?.userUUID).subscribe((res:any)=>{
      if(res.status == 200){
        this.toastr.success('Map device to user sucessfully');
        this._logger.info("UI","Map device to user sucessfully",{userUUID:this._appContext.currentUser.userUUID,deviceID:"deviceId"});
          for(let i = 0;i< this.userListData?.length;i++){
            if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID){
              this.deviceId = deviceId;
              this.userListData[i]['deviceId'] = deviceId;
            }
          }
        
      }else{
        this.toastr.error(res?.message);
      }
     
    })
  }
  unMapDevice(i){
   this.userListData[i].infoSelected = false;
   let dialogRef = this.dialog.open(UnmapDevicePopup,
      {
        width:'400px',
        height:'300px',
        panelClass: 'feature-coming-popup',
      
      });
      // unmapDevice
      dialogRef.afterClosed().subscribe((result:any) => {
        if(result?.events == 'unmapDevice'){
          this._api.IOTUnMapDeviceToUser(this.deviceId,this._appContext.currentUser.userUUID).subscribe(res=>{
            this.toastr.info('Un Map device to user sucessfully');
            this._logger.info("UI","Un Map device to user sucessfully",{userUUID:this._appContext.currentUser.userUUID,deviceID:this.deviceId});
              for(let i = 0;i< this.userListData?.length;i++){
                if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID){
                  this.deviceId = '';
                  this.userListData[i]['deviceId'] = '';
                }
              }
      },err=>{
        this._logger.error("UI","Un Map device to user not sucessfully",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],deviceid:this.deviceId,error:err?.error});
      })
        }else{
        }
      })
 
  }
 
  //map start
getLat(data){
  if(data != undefined || data != null){
    // let lat = JSON.parse(data);
    return parseFloat(data.lat);
  }else{
    return null;
  }
 
  }
  getLng(data){
    if(data != undefined || data != null){
    // let lat = JSON.parse(data);
    return parseFloat(data.lng);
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
    }
    onMarkerDragEnd(marker, event) {
      marker.lat = event.coords.lat;
      marker.lng = event.coords.lng;
      // Do not change map center or zoom here
    }
    clickedMarker(m,infowindow, i){
     for(let i = 0; i < this.userListData?.length;i++){
       if(this.userListData[i].userUUID == m?.userUUID){
        this.userListData[i].visible = false;
        this.userListData[i].infoSelected = true;
        this._api.userControl = true;
        // let loc = JSON.parse(m.lastLoc);
        setTimeout(() => {
          this.userListData[i].visible = true;
        },0);
 
       }else{
        this.userListData[i].infoSelected = false;
       }
     }
      this.markerCurrentUser = m;
      this.username = m.userName;
      this.deviceId = m?.deviceId ? m?.deviceId : '';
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
    clickedDirMarker(){
      this.dirInfo = true;
    }
    dirInfoClose(){
      this.dirInfo = false;
    }
    statusShowFun(data:any,i:any){
     this.userListData[i]['errorSelected'] = true;
     let utcTS =  new Date().toISOString();
      let t1 = new Date(utcTS);
      let t2 = new Date(data?.lastLocation?.utcTS);
     let gap =  Math.abs(t1.getTime() - t2.getTime()) / 1000;
     if(gap < 60){
      this.userListData[i]['timeGap'] = Math.floor(gap) + 'secs';
     }
     if(gap >= 60 && gap < 3600){
       let hour = Math.floor(gap / 60);
     
       this.userListData[i]['timeGap'] = hour + 'mins'
     }
     if(gap >= 3600 && gap < 86400){
      let day = Math.floor(gap / 3600);
      this.userListData[i]['timeGap'] = day + 'hours'
    }
    if(gap >= 86400){
      let day = Math.floor(gap / 86400);
      this.userListData[i]['timeGap'] = day + 'days'
    }
      // this.timeGap
    }
    statusShowClose(i){
      this.userListData[i]['errorSelected'] = false;
    }
    agmInfoCloseFun(i){
      this.assignTaskForm.reset();
      this.taskAssignupdateShow = false;
      let closedata = [];
     this.userListData[i].infoSelected = false;
     for(let i = 0;i < this.userListData?.length;i++){
        if(this.userListData[i].infoSelected == true){
          closedata.push(this.userListData[i]);
        }
     }
     if(closedata?.length > 0){
      this._api.userControl = true;
     }else{
      this._api.userControl = false;
     }
     console.log(i,this.userListData[i],"agm close");
     console.log(this.markerCurrentUser,"this.markerCurrentUser")
     if(this.markerCurrentUser?.userUUID === this.userListData[i]?.userUUID){
        this.markerCurrentUser = null;
     }
    }
    getTimeGap(i){
      var t1 = new Date();
      var t2 = i?.currentTS;
      return Math.abs(t1.getTime() - t2) / 1000;
    }
    radiusDragEnd(ev) {
      // this.radiusLat = $event.coords.lat;
      // this.radiusLong = $event.coords.lng;
    }

onCircleEdited() {
console.log('Testing1')
}


 
    event(type,$event) {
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
  // this.getTaskassignData(i,0,index);
}
getTaskassignData(i,status,ind){
  this.loading = true;
  this.currentuserUUID = i.userUUID.split(':')[1];
  this._api.getTaskAssignData(this.currentuserUUID,status).subscribe((res:any)=>{
    this._logger.info("UI","getTaskAssignData API response",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res});
// if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID && this._appContext.currentUser.userUUID != this.eventObj?.eventCreator){
//     let evTaskId = {
//       taskId:res?.taskList[0]?.taskId
//     }
//     this._event.taskSubscribe(evTaskId);
//       this.locservice.taskSubscribe(evTaskId);
//     }
    this.userListData[ind]['taskAssignList']=res?.data;
    this.loading = false;
 
  },
  err=>{
    console.log(err,"eror");
    this.loading = false;
    this.toastr.error(err?.error?.message);
    this._logger.error("UI","getTaskAssignData API error",{req:{status:status}, component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error});
  })
}
taskAssignEdit(task,index,gind){
this.adminupdatetaskData ={
  taskData:task,
  taskIndex:index,
  userIndex:gind
}
  this.assignTaskForm.setValue(
    {
      email:task?.custEmail,
      mobile:task?.custMob,
      address:task?.custAddr,
      pickupaddress:task?.pickAddr,
      orderId:task?.orderId,
      custName:task?.custName,
      description:task?.description
 
    }
  );
  this.currentTaskId = task?.taskId
  this.taskAssignupdateShow = true;
  let pickaddr = [{
    address:task?.pickAddr,
    lat:task?.pickAddrLat,
    lon:task?.pickAddrLon
  }]
  this.currentAddres = {
    addr:task?.custAddr,
    lat:task?.custAddrLat,
    lon:task?.custAddrLon
  }
  this.currentAddrespickup = {
    addr:task?.pickAddr,
    lat:task?.pickAddrLat,
    lon:task?.pickAddrLon
  }
  //this.selectedpickupaddressValue = pickaddr;
  // this.selectedfinalpickupaddressValue = this._appContext.configAddress.filter(option => option.address == task?.pickAddr); 
  
  
  // console.log(this._appContext.selectedpickupaddressValue, this.selectedfinalpickupaddressValue,"this.selectedpickupaddressValue");
  // if(this.selectedfinalpickupaddressValue?.length == 0){
  //  let addr = {
  //         "addressId": "",
  //         "userUUID": "",
  //         "lon": task?.pickAddrLon,
          
         
  //         "address": task?.pickAddr,
  //         "eventUUID": "",
  //         "lat": task?.pickAddrLat
  //     }
  //     this.pickupCurrentLocation = {
  //       address:task?.pickAddr,
  //       lat:task?.pickAddrLat,
  //       lon:task?.pickAddrLon
  //     }
  //     this._appContext.selectedpickupaddressValue = this.pickupCurrentLocation;
     
  // }else{
  //   this._appContext.selectedpickupaddressValue = this.selectedfinalpickupaddressValue[0];
  // }

   
}
updateTaskAssign(i,ind){
  this.loading = true;
  if (!this.currentAddres?.addr || !this.currentAddres?.lat || !this.currentAddres?.lon) {
    this.toastr.error("Please select destination address");
    this.assignTaskForm.get('address')?.setValue(null);
    this.loading = false;
    return;
  }
  
  if (!this.currentAddrespickup?.addr || !this.currentAddrespickup?.lat || !this.currentAddrespickup?.lon) {
    this.toastr.error("Please select pickup address");
    this.assignTaskForm.get('pickupaddress')?.setValue(null);
    this.loading = false;
    return;
  }
//new single endpoint imp start here
 
console.log(this.adminupdatetaskData,"this.adminupdatetaskData")
  // let updatetaskReq = {
  //   taskId:this.adminupdatetaskData?.taskData?.taskId,
  //   custAddr:  this.currentAddres?.addr != null ? this.currentAddres:
  //   {
  //     addr:this.adminupdatetaskData?.taskData?.custAddr,
  //     lat:this.adminupdatetaskData?.taskData?.custAddrLat,
  //     lon:this.adminupdatetaskData?.taskData?.custAddrLon
  //     },
  //   custMob: this.assignTaskForm.value.mobile,
  //   custEmail:this.assignTaskForm.value.email,
  //   taskDesc:this.assignTaskForm.value.description,
  //   //custName:this.assignTaskForm.value.custName,
  //   //orderId:this.assignTaskForm.value.orderId
  // }

  let updatetaskReq:any = {};
    if(this.assignTaskForm.value.address != this.adminupdatetaskData?.taskData?.custAddr){
      updatetaskReq['custAddr'] = this.currentAddres;   
    }
    if(this.assignTaskForm.value.mobile != this.adminupdatetaskData?.taskData?.custMob){
      updatetaskReq['custMob'] = this.assignTaskForm.value.mobile;   
    }
    if(this.assignTaskForm.value.email != this.adminupdatetaskData?.taskData?.custEmail){
      updatetaskReq['custEmail'] = this.assignTaskForm.value.email;   
    }
    if(this.assignTaskForm.value.description != this.adminupdatetaskData?.taskData?.description){
      updatetaskReq['taskDesc'] = this.assignTaskForm.value.description;   
    }

console.log(updatetaskReq,"upadatetaskReq")

if (Object.keys(updatetaskReq).length > 0) {
  updatetaskReq['taskId'] = this.adminupdatetaskData?.taskData?.taskId;
  this._logger.info("UI","Map component updateTaskDetailsFromAdmin req Input",{"orderId": this.assignTaskForm.value.orderId,
   
  "custEmail":this.assignTaskForm.value.email,
  "custMob" : this.assignTaskForm.value.mobile,
  "custAddr" : this.currentAddres?.addr,"custLat":this.currentAddres?.lat,"custLon":this.currentAddres?.lon,"pickupaddr": this.currentAddrespickup?.addr,
  "pickuplat": this.currentAddrespickup?.lat,
  "pickuplon": this.currentAddrespickup?.lon,"taskId":updatetaskReq?.taskId});
this._api.updateTaskDetailsFromAdmin(updatetaskReq).subscribe((res:any)=>{
  this.loading = false;
  console.log(res,"res checking for updating task details")
  this.toastr.info("Task updated Successfully");
// this.userListData[this.adminupdatetaskData?.userIndex]!.taskAssignList[this.adminupdatetaskData?.taskIndex] = this.adminupdatetaskData?.taskData;
  this.assignTaskForm.reset();
  this.taskAssignupdateShow = false;
}, err=>{
        this.loading = false;
        this.assignTaskForm.reset();
        this.taskAssignupdateShow = false;
        console.log(err,"eror")
        this.toastr.error(err?.error?.message);
        this._logger.error("UI","update task details faied",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error})
})

}else{
  this.loading = false;
  this.assignTaskForm.reset();
  this.taskAssignupdateShow = false;
  this.toastr.info("No changes detected. Task details remain the same.");
}
console.log(this.assignTaskForm.value.pickupaddress,this.adminupdatetaskData?.taskData?.pickAddr,"selected this._appContext.selectedpickupaddressValue")
if(this.assignTaskForm.value.pickupaddress != this.adminupdatetaskData?.taskData?.pickAddr){
let updatepickaddreqr = {
//   "pickAddr": {
//     "addr": this._appContext.selectedpickupaddressValue == 'Current Location' ? this.pickupCurrentLocation?.address  :this._appContext.selectedpickupaddressValue?.address,
//     "lat": this._appContext.selectedpickupaddressValue == 'Current Location' ? this.pickupCurrentLocation?.lat :this._appContext.selectedpickupaddressValue?.lat,
//     "lon": this._appContext.selectedpickupaddressValue == 'Current Location' ? this.pickupCurrentLocation?.lon : this._appContext.selectedpickupaddressValue?.lon
// },
"pickAddr": {
  "addr": this.currentAddrespickup?.addr,
  "lat": this.currentAddrespickup?.lat,
  "lon": this.currentAddrespickup?.lon
},
  "taskId": this.adminupdatetaskData?.taskData?.taskId
}
this._api.updateTaskPickupAddrDetailsFromAdmin(updatepickaddreqr).subscribe((res:any)=>{
  this.loading = false;
  console.log(res,"res checking for updating task details")
  this.toastr.info("pickup address updated Successfully");
  // this.selectedfinalpickupaddressValue = this._appContext.configAddress.filter(option => String(option.primary) == "true"); 
  // this._appContext.selectedpickupaddressValue = this.selectedfinalpickupaddressValue[0];
// this.userListData[this.adminupdatetaskData?.userIndex]!.taskAssignList[this.adminupdatetaskData?.taskIndex] = this.adminupdatetaskData?.taskData;
  // this.assignTaskForm.reset();
  // this.taskAssignupdateShow = false;
}, err=>{
        this.loading = false;
        // this.assignTaskForm.reset();
        // this.taskAssignupdateShow = false;
        // console.log(err,"eror")
        this.toastr.error(err?.error?.message);
        this._logger.error("UI","update task details faied",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error})
})

}else{
  this.loading = false;
  // this.selectedfinalpickupaddressValue = this._appContext.configAddress.filter(option => String(option.primary) == "true"); 
  // this._appContext.selectedpickupaddressValue = this.selectedfinalpickupaddressValue[0];
}
//new single endpoint imp stop here
//   let desc = {
//     taskId:this.currentTaskId,
//     description:this.assignTaskForm.value.description
// }
// let addr = {
//     taskId:this.currentTaskId,
//     custAddr:  this.currentAddres
// }
// let mobile = {
//   taskId: this.currentTaskId,
//   custMob: this.assignTaskForm.value.mobile
// }
//    this._api.updateTaskDesc(desc).subscribe((res:any)=>{
//       this.toastr.info(res?.message);
//       this._logger.info("UI","update TaskDesc API response",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res});
//     },
//     err=>{
//       console.log(err,"eror")
//       this.toastr.error(err?.error?.message);
//       this._logger.error("UI","update Task desc API error",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error,req:desc})
//     }
//     )

//     console.log(addr, "address update request input")
//     if(this.currentAddres?.addr != null){
//     this._api.updateTaskCustAddress(addr).subscribe((res:any)=>{
//       this._event.taskAddrUpdatedClientEmit(addr);
//       this.toastr.info(res?.message);
//       this._logger.info("UI","taskAddrUpdatedClientEmit event socket to emit from client side",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:addr});
//       this._logger.info("UI","update Task Cust Address API response",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res});
//     },
//     err=>{
//       console.log(err,"eror")
//       this.toastr.error(err?.error?.message);
//       this._logger.error("UI","update task cust address API error",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error,req:addr})
//     }
//     )
//   }
//     this._api.updateTaskCustMobile(mobile).subscribe((res:any)=>{
//       this.toastr.info(res?.message);
//       this._logger.info("UI","task cust mobile update API response",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res})
//     },
//     err=>{
//       console.log(err,"eror")
//       this.toastr.error(err?.error?.message);
//       this._logger.error("UI","update task cust mobile no",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error,req:mobile})
//     }
//     )
//     setTimeout(()=>{
//       this.assignTaskForm.reset();
//       this.taskAssignupdateShow = false;
//     },1000)
//     this.getTaskassignData(i,this.userListData[ind]['selectedTask'],ind);
}
acceptTask(user,data,i,j){
  this.loading = true;
let task = {
  "taskId": data?.taskId,
  "taskStatus" : 1
  }
 
  this._api.updateTaskStatus(task).subscribe((res:any)=>{
    console.log(res,"res")
    if(res?.status ==  "success"){
    this.loading = false;
    let evTaskId = {
      taskId:data?.taskId
    }
    let task:any = data;
    task.taskStatus = "1"
    //this.currentTaskData = task;
    this._event.taskSubscribe(evTaskId);
    this.locservice.taskSubscribe(evTaskId);
    this.toastr.info(res?.message);
    this._logger.info("UI","update Task Status",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:data});
    this._logger.info("UI","event task subscribe",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:evTaskId});
    this._logger.info("UI","location task subscribe",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:evTaskId});
    console.log(this.userListData[i],"this.userListData[i]['taskAssignPopup']")
    console.log(this.userListData[i]?.taskInprogressPopup,"this.userListData[i]?.taskInprogressPopup")
    let inTask = data;
    console.log(data,"data checking")
    // inTask = this.userListData[i].taskAssignPopup[j];
    inTask!.taskInprogressData = true;
    // Object.assign(data, { taskInprogressData: true });
    this.userListData[i]?.taskInprogressPopup.push(inTask);
   // this.userListData[i]!.taskInprogressPopup[this.userListData[i]?.taskInprogressPopup?.length - 1]!.taskInprogressData = true;
    this.userListData[i]['taskAssignPopup'].splice(j,1);
    console.log(this.userListData[i]['taskAssignPopup'],"this.userListData[i]['taskAssignPopup']")
    console.log(this.userListData[i]?.taskInprogressPopup,"this.userListData[i]?.taskInprogressPopup")
    let val = this.selectedTaskForm.value.selectedStatus;
    console.log(val,"val from")
    for(let i = 0; i < this.userListData?.length;i++){
       //removing or adding assignlist data
       for(let jnd =0;jnd < this.userListData[i]?.taskAssignList?.length;jnd++){
        if(this.userListData[i]?.taskAssignList[jnd]?.taskId == data?.taskId){
          if(this.userListData[i]['selectedTask'] == 0){
            this.userListData[i]?.taskAssignList.splice(jnd,1);
            console.log(this.userListData[i]?.taskAssignList,"this.userListData[i]?.taskAssignList")
          }
        }
 
      }
     
    }
    if(this.userListData[i]['selectedTask'] == 1){
      let taskdataStore = data;
      taskdataStore.taskStatus = 1;
      this.userListData[i]?.taskAssignList.push(taskdataStore);
      console.log(this.userListData[i]?.taskAssignList,"this.userListData[i]?.taskAssignList")
    }
    this.audioPath = "";
    this.audio.nativeElement?.stop(); 
    
    // for(let i = 0; i < this.userListData?.length;i++){
    //   if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID && this._appContext.currentUser.userUUID != this.eventObj?.eventCreator){
    //       let comp = JSON.parse(this.userListData[i].lastLoc);
    //       this.origin = comp;
    //       this.deliveryloc = comp;
    //       this.destination = {lat:parseFloat(data?.custAddrLat),
    //       lng:parseFloat(data?.custAddrLon)}
    //       let service:any = new google.maps.DistanceMatrixService();
    //   let req =  {
    //     origins: [this.deliveryloc],
    //     destinations: [this.destination],
    //     travelMode: google.maps.TravelMode.DRIVING,
    //     unitSystem: google.maps.UnitSystem.METRIC,
    //     avoidHighways: false,
    //     avoidTolls: false,
    //   }
    //   service.getDistanceMatrix(req).then((response) => {
    //     console.log(response,"distance response")
    //     this.distanceData = response?.rows[0]?.elements[0];
    //     let dir = {taskId :this.currentTaskData?.taskId, distance: this.distanceData}
    //     this.locservice.directionsUpdatedEmit(dir);
    //   })
    //     // }
    //   }
     
    // }
  }
  },
  err=>{
    console.log(err,"eror")
    this.toastr.error(err?.error?.message);
    this.loading = false;
    this.audioPath = "";
  this.audio.nativeElement?.stop();
  }
  );
 
  
  
}
inprogressCancelTask(task,task1,ti,tj){
  console.log(this.userListData[ti],"this.userListData[ti]")
  this.userListData[ti]?.taskInprogressPopup.splice(tj,1);
}
inProgressTask(user,data,i,j){
  this.loading = true;
let task = {
  "taskId": data?.taskId,
  "taskStatus" : 3
  }
 
  this._api.updateTaskStatus(task).subscribe((res:any)=>{
    this.currentTaskData = data;
    this.currentTaskData['taskStatus'] = 3;
    this.loading = false;
    let evTaskId = {
      taskId:data?.taskId
    }
    // let task:any = data;
    // task.taskStatus = "3"
   
    // this._event.taskSubscribe(evTaskId);
    // this.locservice.taskSubscribe(evTaskId);
    this.toastr.info(res?.message);
   this._logger.info("UI","In-Progress task",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res});
    this.userListData[i]['taskInprogressPopup'][j]['taskInprogressData'] = false;
    console.log(this.userListData[i]['taskInprogressPopup'],"this.userListData[i]['taskInprogressPopup']")
    this.userListData[i]?.taskInprogressPopup.splice(j,1);
    let val = this.selectedTaskForm.value.selectedStatus;
    console.log(val,"val from")
    for(let i = 0; i < this.userListData?.length;i++){
       //removing or adding assignlist data
       for(let jnd =0;this.userListData[i]?.taskAssignList?.length;jnd++){
        if(this.userListData[i]?.taskAssignList[jnd]?.taskId == data?.taskId){
        
          if(this.userListData[i]['selectedTask'] == 1){
            this.userListData[i]?.taskAssignList.splice(jnd,1);
            console.log(this.userListData[i]?.taskAssignList,"this.userListData[i]?.taskAssignList")
          }
        }
 
      }
      if(this.userListData[i].userUUID == this._appContext.currentUser.userUUID && this._appContext.currentUser.userUUID != this.eventObj?.eventCreator){
          let comp = this.userListData[i].lastLocation;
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
        console.log(response,"distance response")
        this.distanceData = response?.rows[0]?.elements[0];
        let dir = {taskId :this.currentTaskData?.taskId, distance: this.distanceData,utcTS : new Date().toISOString()}
        this.locservice.directionsUpdatedEmit(dir);
        this._logger.info("UI","sending distance",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:dir});
      })
        // }
      }
    
      
    }
    if(this.userListData[i]['selectedTask'] == 3){
      let taskdataStore = data;
      taskdataStore.taskStatus = 3;
      this.userListData[i]?.taskAssignList.push(taskdataStore);
      console.log(this.userListData[i]?.taskAssignList,"this.userListData[i]?.taskAssignList")
    }
    this.distanceIntervalFun();
  },
  err=>{
    console.log(err,"inprogress error")
    this.toastr.error(err?.error?.message);
    this.loading = false;
    this._logger.error("UI","update Task Status API error",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error,req:task});
  }
  );
 
}
closingTask(i,task,ind,tin,type){
  let dialogRef = this.dialog.open(OtpPopup,
    {
      width:'500px',
      height:'700px',
      panelClass: 'closing-popup',
      data:{type:"closing",data:[i,task,ind,tin]}
    
    });
    dialogRef.afterClosed().subscribe((result:any) => {
      console.log(result,"result");
      if(result?.type === 'closingtask'){
        this.closeTask(i,task,ind,tin,type,result)
      }
    });
    
}
//closing task
closeTask(i,task,ind,tin,type,res){
  console.log(i,task,ind,tin,"i,task,ind,tin")
let obj = {
  "taskId": task?.taskId,
  "reason": res?.data,
  "type": type
}
this._api.closeTaskFromAdmin(obj).subscribe((res:any)=>{
console.log(res,"res");
this.userListData[ind]?.taskAssignList.splice(tin,1);
this.toastr.info(res?.message);
},err=>{
  this.toastr.error(err?.error?.message);
})
}
 
rejectTask(user,data,i,j){
  this.loading = true;
  let task = {
    "taskId": data?.taskId,
    "taskStatus" : -1
    }
  
    this._api.updateTaskStatus(task).subscribe((res:any)=>{
      this.toastr.info(res?.message);
      this._logger.info("UI","update Task Status API response",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res});
      this.loading = false;
      this.userListData[i]['taskAssignPopup'][j]['taskApprovalData'] = false;
      // let val = this.selectedTaskForm.value.selectedStatus;
    // console.log(val,"val from")
    for(let i = 0; i < this.userListData?.length;i++){
       //removing or adding assignlist data
       for(let jnd =0;this.userListData[i]?.taskAssignList?.length;jnd++){
        if(this.userListData[i]?.taskAssignList[jnd]?.taskId == data?.taskId){
          if(this.userListData[i]['selectedTask'] == 0){
            this.userListData[i]?.taskAssignList.splice(jnd,1);
            console.log(this.userListData[i]?.taskAssignList,"this.userListData[i]?.taskAssignList")
          }
        }
 
      }
     
    }
    if(this.userListData[i]['selectedTask'] == -1){
      let taskdataStore = data;
      taskdataStore.taskStatus = -1;
      this.userListData[i]?.taskAssignList.push(taskdataStore);
      console.log(this.userListData[i]?.taskAssignList,"this.userListData[i]?.taskAssignList")
    }
    },
    err=>{
      console.log(err,"eror");
      this.loading = false;
      this.toastr.error(err?.error?.message);
      this._logger.error("UI","update Task Status API error",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error,req:task});
    }
    )
    this.audioPath = "";
    this.audio?.nativeElement?.stop();
  }
  
  EndPopup(){
    let dialogRef = this.dialog.open(OtpPopup,
      {
        width:'300px',
        height:'500px',
        panelClass: 'otp-popup',
        data:{type:"end"}
      
      });
      dialogRef.afterClosed().subscribe((result:any) => {
        console.log(result,"result");
        if(result?.type === 'rider-otp'){
          this.EndTask(result)
        }
      });
  }
  EndTask(result){
    this.loading = true;
    let task = {
      "taskId": this.currentTaskData?.taskId,
      "taskStatus" : 2,
      "otp":result?.data
      }
    
      this._api.updateTaskStatus(task).subscribe((res:any)=>{
        console.log(res,"end task status")
        this.toastr.info(res?.message);
        this._logger.info("UI","update Task Status API response",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res});
        this.loading = false;
        this.origin = {lat:null,lng:null};
        this.destination = {lat:null,lng:null};
        this.endShow = false;
        this._event.disconnect();
        this.locservice.disconnect();
        let userindex;
        for(let i = 0;i < this.userListData?.length;i++){
          for(let j = 0;j < this.userListData[i]?.taskAssignList?.length;j++){
            if(this.userListData[i]?.taskAssignList[j]?.taskId == this.currentTaskData?.taskId){
              userindex = i;
              // let val = this.selectedTaskForm.value.selectedStatus;
              if(this.userListData[i]?.selectedTask == 3){
                this.userListData[i]?.taskAssignList.splice(j,1);
              }
              if(this.userListData[i]?.selectedTask == 2){
                let taskdataStore = this.currentTaskData;
                taskdataStore.taskStatus = 2;
                this.userListData[userindex]?.taskAssignList.push(taskdataStore);
                console.log(this.userListData[userindex]?.taskAssignList,"this.userListData[i]?.taskAssignList")
              }
            }
          }
        }
      
       
      },
      err=>{
        this.loading = false;
        this.toastr.error(err?.error?.error?.message);
        this._logger.error("UI","update Task Status API error",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error,req:task});
      }
      )
    
    }
handleAddressChange(address: any) {
  console.log(address,"address")
  this.noAddressFound = false;
  this.finaladdrshow = false;
  let addr = address?.name ? address?.name +',':'';
  let final = addr + address.formatted_address;
  this.currentAddres.addr = final;
  this.currentAddres.lat = address.geometry.location.lat();
  this.currentAddres.lon = address.geometry.location.lng();
  this.assignTaskForm.controls['address'].setValue(final);
  // placesRef.reset();
}
handleAddressChangepickup(address: any) {
  console.log(address,"address")
  this.noAddressFoundpickup = false;
  this.finaladdrshowpickup = false;
  let addr = address?.name ? address?.name +',':'';
  let final = addr + address.formatted_address;
  this.currentAddrespickup.addr = final;
  this.currentAddrespickup.lat = address.geometry.location.lat();
  this.currentAddrespickup.lon = address.geometry.location.lng();
  this.assignTaskForm.controls['pickupaddress'].setValue(final);
  // placesRef.reset();
}
query: string = '';
finaladdrshow:boolean = false;
handleInputChange(input: any,placesRef: any): void {
  this.finaladdrshow = true;
  this.query = input.target.value;
  if(placesRef?.place != undefined){
  }

  if(this.currentAddres.addr == this.assignTaskForm.value.address){
    this.finaladdrshow = false;
  }else{
      if (input.isTrusted) {
      this.triggerDropdown();
      }
    
  }
  
}
querypickup: string = '';
clickpickup(){
  if (this.placesRef) {
    this.placesRef.reset(); 
  }
  this.showPredefined = true;
  console.log(this.currentAddrespickup?.addr?.length,"this.currentAddrespickup?.addr?.length")
  if(this.assignTaskForm.value.pickupaddress.length > 0){
    this.showPredefined = false;
  }else{
    this.showPredefined = true;
  }
}
@ViewChild('predefinedDropdown') dropdownRef!: ElementRef;

@HostListener('document:click', ['$event'])
onDocumentClick(event: Event) {
  if (!this.dropdownRef) return;

  if (this.showPredefined && 
      !this.dropdownRef.nativeElement.contains(event.target)) {

    this.showPredefined = false;
  }
}
handleInputChangepickup(input: any,placesRef: any): void {
  this.showPredefined = false;
  this.finaladdrshowpickup = true;
  this.querypickup = input.target.value;
  if(placesRef?.place != undefined){
  }


  if(this.currentAddrespickup.addr == this.assignTaskForm.value.pickupaddress){
    this.finaladdrshowpickup = false;
  }else{
      if (input.isTrusted && this.currentAddrespickup.addr != this.assignTaskForm.value.pickupaddress) {
      this.triggerDropdownpickup();
      }
    
  }
  if(this.querypickup?.length == 0){
    this.showPredefined = true;
  }
  
}

// Trigger the dropdown manually after paste
onPaste(event: ClipboardEvent,placesRef): void {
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
onPastepickup(event: ClipboardEvent,placesRef): void {
  this.noAddressFoundpickup = true;
  this.finaladdrshowpickup = true;
  const inputElement = event.target as HTMLInputElement
  const autocomplete = new google.maps.places.Autocomplete(inputElement);
  google.maps.event.addListener(autocomplete, 'place_changed', () => {
    const place = autocomplete.getPlace();
    // this.invokeEvent(place);
    this.handleAddressChangepickup(place);
  });
}
 
// Manually trigger dropdown display
triggerDropdown(): void {
  if (this.placesRef1) {
    this.placesRef1.reset();
  }
  if(this.currentAddres?.addr == null || this.currentAddres?.addr == undefined || this.currentAddres?.addr == ""){
    this.finaladdrshow = true;
    
  }
 
  // const inputElement = document.querySelector(
  //   'input[ngx-google-places-autocomplete]'
  // ) as HTMLInputElement;
  const el = this.addressInput.nativeElement;
  if (el) {
    const event = new Event('input', { bubbles: true });
    el.dispatchEvent(event);
  }
}
 
onChange(ev){
}
//  //for pickup
//  handlepickupInputChange(event: any, placesRef: any) {
// console.log(event,placesRef)
//   this.showPredefined = false;  // hide predefined
//   this.finaladdrshowpickup = true;
//   this.autocompleteDisabled = false;
//   if (event.isTrusted && !this.currentAddrespickup?.addr) {
//     this.triggerDropdownpickup(); // Google autocomplete
//   }
// }
triggerDropdownpickup(): void {
  this.showPredefined = false;
  if(this.currentAddrespickup?.addr == null || this.currentAddrespickup?.addr == undefined || this.currentAddrespickup?.addr == ""){
    this.finaladdrshowpickup = true;
  }
 
  // const inputElement = document.querySelector(
  //   'input[ngx-google-places-autocomplete]'
  // ) as HTMLInputElement;
  const el = this.pickupInput.nativeElement;
  if (el) {
    const event = new Event('input', { bubbles: true });
    el.dispatchEvent(event);
  }
}
selectPredefined(item: any) {
  this.showPredefined = false;
  this.finaladdrshowpickup = false;
  this.autocompleteDisabled = true; 
  this.currentAddrespickup.addr = item?.address;
  this.currentAddrespickup.lat = item.lat;
  this.currentAddrespickup.lon = item.lon;

  this.assignTaskForm.controls['pickupaddress'].setValue(item.address);
}
taskAssignForm(){
  let emailregex: RegExp = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
  let mobNumberPattern: RegExp = /^((\\+91-?)|0)?[0-9]{10}$/
  let sta = {title:"assigned",id:0}
  this.selectedTaskForm = this.formBuilder.group({
    'selectedStatus': [null,[Validators.required]],
  });
  this.selectedTaskForm.get('selectedStatus').setValue(sta)
  this.assignTaskForm = this.formBuilder.group({
    'email':       [null,[Validators.required, Validators.pattern(emailregex)]],
    'mobile':      [null, [Validators.required, Validators.pattern(mobNumberPattern)]],
    'address':     [null, [Validators.required]],
    'pickupaddress':     [null, [Validators.required]],
    'orderId':     [null, [Validators.required]],
    'custName':    [null, [Validators.required]],
    'description': [null, [Validators.required]],
    // 'pickAddr': 
    // this.formBuilder.group({
    //   'addr': ['',Validators.required],
    //   'lat': [''],
    //   'lon':['']
    // })
});
}
getTaskAssignErrorEmail() {
 
  return this.assignTaskForm.get('email').hasError('required') ? 'Email is required' :
    this.assignTaskForm.get('email').hasError('pattern') ? 'Not a valid emailaddress' :
   '';
}
getTaskAssignErrorMobile() {
  return this.assignTaskForm.get('mobile').hasError('required') ? 'Mobile is required' :
    this.assignTaskForm.get('mobile').hasError('pattern') ? 'Please enter a valid 10-digit mobile number.' :
   '';
}
cancelTaskAssign(item,ind){
  this.assignTaskForm.reset();
  this.taskAssignupdateShow = false;
  this.selectedfinalpickupaddressValue = this._appContext.configAddress.filter(option => String(option.primary) == "true");
  this._appContext.selectedpickupaddressValue = this.selectedfinalpickupaddressValue[0];
}
addTaskAssign(item,ind){
  this.loading = true;
  if (!this.currentAddres?.addr || !this.currentAddres?.lat || !this.currentAddres?.lon) {
    this.toastr.error("Please select destination address");
    this.assignTaskForm.get('address')?.setValue(null);
    this.loading = false;
    return;
  }
  
  if (!this.currentAddrespickup?.addr || !this.currentAddrespickup?.lat || !this.currentAddrespickup?.lon) {
    this.toastr.error("Please select pickup address");
    this.assignTaskForm.get('pickupaddress')?.setValue(null);
    this.loading = false;
    return;
  }

  console.log(this._appContext.selectedpickupaddressValue,"selectedpickupaddressValue")
  let userUUID = item.userUUID.split(':')[1];
    let data= {"task" : {
      "orderId": this.assignTaskForm.value.orderId,
      "taskerId": userUUID,
      "custName":this.assignTaskForm.value.custName,
      "custEmail":this.assignTaskForm.value.email,
      "custMob" : this.assignTaskForm.value.mobile,
      "custAddr" : this.currentAddres,
      // { "addr":this.assignTaskForm.value.address, "lat": res.lat(), "lon":res.lng()},
      "description" : this.assignTaskForm.value.description,
      "pickAddr": {
        "addr": this.currentAddrespickup?.addr,
        "lat": this.currentAddrespickup?.lat,
        "lon": this.currentAddrespickup?.lon
    }
    //   "pickAddr": {
    //     "addr": this._appContext.selectedpickupaddressValue == 'Current Location' ? this.pickupCurrentLocation?.address :this._appContext.selectedpickupaddressValue?.address,
    //     "lat": this._appContext.selectedpickupaddressValue == 'Current Location' ? this.pickupCurrentLocation?.lat :this._appContext.selectedpickupaddressValue?.lat,
    //     "lon": this._appContext.selectedpickupaddressValue == 'Current Location' ? this.pickupCurrentLocation?.lon : this._appContext.selectedpickupaddressValue?.lon
    // }

   

  }
  }
  console.log(data,"create task data")
  this._logger.info("UI","Map component createTaskAssign API Request Input",{"orderId": this.assignTaskForm.value.orderId,
    "custName":this.assignTaskForm.value.custName,
    "custEmail":this.assignTaskForm.value.email,
    "custMob" : this.assignTaskForm.value.mobile,
    "custAddr" : this.currentAddres?.addr,"custLat":this.currentAddres?.lat,"custLon":this.currentAddres?.lon,"pickupaddr": this.currentAddrespickup?.addr,
    "pickuplat": this.currentAddrespickup?.lat,
    "pickuplon": this.currentAddrespickup?.lon,  "rrAssign": this.assignTaskForm?.value?.taskType == 'auto' ? true:false,"taskerId":data?.task?.taskerId});
  this._api.createTaskAssign(data).subscribe((res:any)=>{
    this.loading = false;
    this.toastr.info(
      `Task created successfully and assigned to ${this.getUserNameByTaskerId(res?.data?.taskerId)}`,
      'Success',
      {
        timeOut: 5000
      }
    );
    this._logger.info("UI","Map component create Task Assign API response",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res});
    this.assignTaskForm.reset();
    this.selectedfinalpickupaddressValue = this._appContext.configAddress.filter(option => String(option.primary) == "true");
    this._appContext.selectedpickupaddressValue = this.selectedfinalpickupaddressValue[0];
    // if(this.userListData[ind]['selectedTask'] == 0){
    //   this.getTaskassignData(item,0,ind);
    // }
  
  },
  err=>{
    console.log(err,"eror");
    this.assignTaskForm.reset();
    this.loading = false;
    this.toastr.error(err?.error?.message);
    this._logger.error("UI","create Task Assign API error",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error,req:data});
  }
  )
  // })
 
 
}
taskStatusSel(ev,data,index){
  this.userListData[index]['selectedTask'] = ev?.id;
  this.getTaskassignData(data,ev?.id,index);
}
getGeoLocation(address: string): Observable<any> {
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
    if (charCode > 47 && charCode < 58)
      return true;
    else
      return false;
  }
    getCircleLat(item){
      // console.log('testingData')
      // let spl = item?.geofence?.fenceDetails?.centre.split(',');
      return parseFloat(item)
      
        // const lat = parseFloat(item);
        // return isNaN(lat) ? 0 : lat;
    }
    getCircleLng(item){
      // let spl = item?.geofence?.fenceDetails?.centre.split(',');
      return parseFloat(item)
        // const lng = parseFloat(item);
        // return isNaN(lng) ? 0 : lng;
    }
    convertRadius(item){
      return Number(item)
    }
    radiusChange(ev){
    }
    trackChangeSel(ev){
      console.log(ev,"totle");
      this.currentUserDataMap.trackFrom = ev?.value;
      this._appContext.currentUser['trackFrom'] = this.currentUserDataMap.trackFrom;
      this.userObj = this._appContext.currentUser;
      if(this.currentUserDataMap.trackFrom === 'Mobile App'){
        // document.getElementsByClassName('floating_msg_bg')[0].setAttribute('style', 'display: none;');
        this.mapDeviceScanShow = true;
       
      }else{
        this.mapDeviceScanShow = false;
        this.qrInputShow = false;
       
      }
      console.log(this.currentUserDataMap,"this.currentUserDataMap.trackFrom")
      this.trackFromBrowser();
      // this._trackerUsers.trackFromUpdated(this._appContext.currentUser);
      let trackFromReq = {trackFrom:this.currentUserDataMap.trackFrom}
      this.apiService.updateUserDetails(trackFromReq).subscribe((data1) => {
        this.currentUserDataMap['trackFrom'] = this.currentUserDataMap?.trackFrom ? this.currentUserDataMap?.trackFrom : 'web';
        this._logger.info("UI", "Self Marker InfoWindow track change", { component: "map", userUUID: this._appContext.currentUser['userUUID'],trackfrom:this.currentUserDataMap.trackFrom });
       
        
      })
    }
 
 
  location: Object = { lat: 13.0827, lng: 80.2707 };
 
 
//rider tagline and bio form start
riderMoreInfoFormVal(){
  this.knowMoreRiderForm = this.formBuilder.group({
    'riderTag': [null, Validators.required],
    'riderBio':[null, Validators.required],
});
//  console.log(this.knowMoreRiderForm.value,"rider info Form Value")
}
get riderTag() {
  return this.knowMoreRiderForm.get('riderTag') as FormControl
}
get riderBio() {
  return this.knowMoreRiderForm.get('riderBio') as FormControl
}
sendRiderMoreInfo(){
  document.getElementById('sidebarMenu').style.transform = "translateX(-350px)";
  console.log(this.knowMoreRiderForm.value,"Rider More Info Checking")
  let updateRider = this.knowMoreRiderForm.value;
  this._api.sendRiderInfoMore(updateRider).subscribe((res:any)=>{
    this._logger.info("UI","sending the Rider Info to API sucessfully",{eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:res})
    console.log(res,"Rider Update res")
    this.toastr.info(res?.message)
  }, err=>{
    console.log(err,"Rider Update error");
    this._logger.error("UI","sending the Rider Info",{eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error});
  })
}
//rider tagline and bio form end
 
 
 
 
 
 
 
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
    console.log(event,"event.maximized")
    let isMaximized = event.maximized;
    // $(".member_log").toggle();
    this._api.headerDialogMin.next(event.maximized);

    setTimeout(() => {
      const width = this.trackerDialog.container?.offsetWidth;
      const height = this.trackerDialog.container?.offsetHeight;
  
      console.log('Dialog width:', width);
      console.log('Dialog height:', height);
      if(width < 650){
        this.taskFields = true;
      }else{
        this.taskFields = false;
      }
    }, 500);

  }
  onResize(event: any) {
    console.log(event,"event checking")
    console.log('Width:', event.width);
    console.log('Height:', event.height);
    if(event?.x < 950){
      this.taskFields = true;
    }else{
      this.taskFields = false;
    }
  }
  // dialogMaximizedClose(event){
  //       this._api.headerDialogMin.next(event.maximized = false);
  // }
  geofenceContinue(gfData){
    console.log(gfData, "gfDATA checking")
    /*
    let lati:any = this.currentPosition?.coords?.latitude;
    let long:any = this.currentPosition?.coords?.longitude;
    gfData.fenceDetails.centre = `${lati},${long}`;
    let data={
      geofence:gfData
    }
    console.log(gfData,"gfData")
    this.gfListData.push(data);
    console.log(this.gfListData,"this.gfListData")
    this._appContext.geoFenceList.push(data['geofence'].fenceDetails);*/
    // this._api.getGeofence(gfData).subscribe(data => {
    //   this._logger.info("UI","geofence added API response",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:data});
    //   this.gfListData.push(data);
    //   this._appContext.geoFenceList.push(data['geofence'].fenceDetails);
    //   this._logger.info("UI","sending to geofence list tracking users socket",{data:this.gfListData});
    //   //this._trackerUsers.sendGfList(this.gfListData);
    //   // this.drawGF(gfData.fenceDetails, data['obj']);
    //   // this._logger.info("UI", "User created new geofence", { component: "Geofence", clientFunction: "createGeofence", geoFenceData: gfData });
    // });
// GF added code start

  const latitude: any = this.currentPosition?.coords?.latitude;
  const longitude: any = this.currentPosition?.coords?.longitude;
// const latitude: string = String(this.currentPosition?.coords?.latitude);
// const longitude: string = String(this.currentPosition?.coords?.longitude);
  // const fenceDetails = {
  //   name: gfData?.fenceDetails?.fenceName || 'new fg',
  //   type: gfData?.fenceDetails?.type || 'circle',
  //   centre: {
  //     lat: latitude,
  //     lon: longitude
  //   },
  //   radius: gfData?.fenceDetails?.radius || 200,
  //   visible: true,
  //   active: true
  // };
const fenceDetails = {
  name: gfData?.fenceDetails?.name || 'New Geofence Fence',
  type: 'circle',
  centre: {
    addr: gfData?.fenceDetails?.centre?.addr || '',
    lat: gfData?.fenceDetails?.centre?.lat ?? 0,
    lon: gfData?.fenceDetails?.centre?.lon ?? 0
  },
  radius: +gfData?.fenceDetails?.radius || 200,
  visible: gfData?.fenceDetails?.visible ?? true,
  active: gfData?.fenceDetails?.active ?? true,
  gfUsers: (gfData?.fenceDetails?.gfUsers || []).map((user: any) => {
    const rider = this.riderList.find(r => 
      r.userUUID === user.userUUID || 
      r.userName === user.riderName // fallback if gfData stores userName instead
    );
    return {
      userUUID: rider?.userUUID || '',
      distanceUnit: user.distanceUnit?.toLowerCase() || 'm',
      distance: +user.distance || 100
    };
  })
};

  // // Push to gfListData
  // this.gfListData.push({ geofence: fenceDetails });

  // // Push directly to geoFenceList array
  // this._appContext.geoFenceList.push(fenceDetails);

  console.log(this.gfListData, 'this.gfListData');
  console.log(this._appContext.geoFenceList, 'geoFenceList');
       this.loading = true;
    this._api.getGeofence(fenceDetails).subscribe(data => {
      // this._logger.info("UI","geofence added API response",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],data:data});
      this.gfListData.push(data);
      // this._appContext.geoFenceList.push(data['geofence'].fenceDetails);
      this.toastr.success("Geofence created successfully");
       this.getAllGFlist()
            this.loading = false;
      // this._logger.info("UI","sending to geofence list tracking users socket",{data:this.gfListData});
      // this._trackerUsers.sendGfList(this.gfListData);
      // this.drawGF(gfData.fenceDetails, data['obj']);
      // this._logger.info("UI", "User created new geofence", { component: "Geofence", clientFunction: "createGeofence", geoFenceData: fenceDetails });
    },
    err=>{
           this.loading = false;
    console.log(err,"eror");
    this.toastr.error("Geofence created failed");
  }
  );
// GF added code end
}

//drag Geofence start


//drag Geofence end











  // close() {
  //   this.hide.emit(true);
  // }
 
 
  // panAllUsersInMap() {
  //   this._logger.debug("UI", "panAllUserInMap function", { component: "Map", clientFunction: "panAllUsersInMap" })
  //   console.log('Pan All Users In Map Called');
  //   var bounds = new google.maps.LatLngBounds();
  //   let offset = 0.1;
  //   for (var key in this._appContext.hmark) {
  //     if (this._appContext.hmark[key].latLng_ != undefined) {
  //       bounds.extend(this._appContext.hmark[key].latLng_);
  //     }
  //   }
  //   var center = bounds.getCenter();
  //   bounds.extend(new google.maps.LatLng(center.lat() + offset, center.lng() + offset));
  //   bounds.extend(new google.maps.LatLng(center.lat() - offset, center.lng() - offset));
  //   this.bounds = bounds;
  //   this.map.fitBounds(bounds);
  // }
 
 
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
      "trackFrom": "web",
      "currentTS": new Date().getTime()
    }
  
    // this.locservice.updateSocketLocation(obj)
   
    // this.map.setCenter(latLng);
 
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
          // this.map.setCenter(latLng);
          // this.map.setZoom(12);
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
    // this.subs.forEach(s => s.unsubscribe());
    // this._logger.debug("UI", "ngOnDestroy function", { clientFunction: "ngOnDestroy", component: "Map" });
    // // if (this.locationupdateid) {
    // //   clearInterval(this.locationupdateid);
    // // }
    // this.stopTracking();
    // clearInterval(this.browserInterval);
    // this._event.disconnectSocketfromclient();
    // this.locservice.disconnectSocketfromclient();
  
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
      // this.infowindow.open(this.map, marker);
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
  }
 
  cropImage: boolean = false;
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
    this.qrshow = false;
    this.qrScanMessage.title = "QR code scanned sucessfully"
    this._logger.info("UI","QR code scanned sucessfully",{userUUID:this.currentUserDataMap?.userUUID})
  }
  getResult(ev,data){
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
      // scanner.toggleCamera();
      this.scannerShow = false;
        data.stop();
 
    }else{
    }
    // this.mapBtnEnable = true;
  
  }
 
  mapDevicePopup() {
      this.dialogRef.close({ events: 'mapDevice',data: this.deviceId});
  }
}
 
//map or unmap device end here
 
//un map device popup start
//map or unmap device popup start here
@Component({
  selector: 'unmap-device-popup',
  templateUrl: './unmap.html',
  styleUrls: ['./unmap.scss']
})
 
export class UnmapDevicePopup implements OnInit {
 
  constructor(public dialogRef: MatDialogRef<UnmapDevicePopup>, dialog: MatDialog, @Inject(MAT_DIALOG_DATA) public data: any, private toaster: ToastrService,
  private _logger:LoggerService) { }
 
  ngOnInit(): void {
  }
  unMapDevice(){
    this.dialogRef.close({ events: 'unmapDevice'});
  }
}
//un map device popup end
 
//OTP Popup Start
@Component({
  selector: 'otp-popup',
  templateUrl: './otp-popup.html',
  styleUrls: ['./unmap.scss']
})
 
export class OtpPopup implements OnInit {
  riderOtpForm:FormGroup;
  closingTaskForm: FormGroup;
  assignTaskForm: FormGroup;
  globalallUsersData:any = []
  constructor(public dialogRef: MatDialogRef<OtpPopup>, dialog: MatDialog, @Inject(MAT_DIALOG_DATA) public data: any, private toaster: ToastrService,
  private _logger:LoggerService,private formBuilder: FormBuilder) { }
 
  ngOnInit(): void {
    if(this.data?.type === "end"){
      this.riderOtpFormVal();
    }else if(this.data?.type === "closing" || this.data?.type === "complete" || this.data?.type === "unassign"){
      this.closingTaskForms();
    }
    else if(this.data?.type === "assign"){
      this.assignTaskForms();
      const taskerId = this.data?.data[0]?.prevTasker;
      this.globalallUsersData = this.data?.data[2]?.map(user => {   
        const uuid = user?.userUUID?.split(':')[1];
      
        return {
          ...user,
          greyshade: uuid === taskerId
        };
      
      });
    }
 
    else if(this.data?.type === "reassign"){
      this.closingTaskForms();
      this.assignTaskForms();
      console.log(this.data,"data checking")
      const taskerId = this.data?.data[0]?.taskerId;
      this.globalallUsersData = this.data?.data[2]?.map(user => {   
        const uuid = user?.userUUID?.split(':')[1];
      
        return {
          ...user,
          greyshade: uuid === taskerId
        };
      
      });
    }
    else if(this.data?.type === "rejectedassign"){
      this.closingTaskForms();
      this.assignTaskForms();
      const taskerId = this.data?.data[0]?.taskerId;
      this.globalallUsersData = this.data?.data[2]?.map(user => {   
        const uuid = user?.userUUID?.split(':')[1];
      
        return {
          ...user,
          greyshade: uuid === taskerId
        };
      
      });
    }
  }
  assignTaskForms(){
    this.assignTaskForm = this.formBuilder.group({
      'taskType':[null,[Validators.required]],
      'rider': [null],
   });
  }
  taskTypeControl(type){
    if(type === 'manual'){
     this.assignTaskForm
     .get('rider')                        
     ?.setValidators(Validators.required);   
   
   this.assignTaskForm.get('rider')?.updateValueAndValidity();
    }else{
     this.assignTaskForm.get('rider')?.clearValidators();
     this.assignTaskForm.get('rider')?.updateValueAndValidity();
    }
   }
  closingTaskForms(){
    this.closingTaskForm = this.formBuilder.group({
      'reason': [null,[Validators.required]],
   });
  }
  get rider() {
    return this.assignTaskForm.get('rider') as FormControl
  }
  get reason() {
    return this.closingTaskForm.get('reason') as FormControl
  }
  riderOtpFormVal(){
    this.riderOtpForm = this.formBuilder.group({
      'riderOtp': [null,[Validators.required,Validators.pattern('^[0-9]*$')]],
   });
  //  console.log(this.knowMoreRiderForm.value,"rider info Form Value")
  }
  get riderOtp() {
    return this.riderOtpForm.get('riderOtp') as FormControl
  }
  getErrorotp() {
    return this.riderOtpForm.get('riderOtp').hasError('required') ? 'OTP is required' :
      this.riderOtpForm.get('riderOtp').hasError('pattern') ? 'Enter OTP only numbers' :
     '';
  }
  submitTaskOTP(){
    this.dialogRef.close({type:'rider-otp',data:this.riderOtpForm.value?.riderOtp})
  }
  submitClosingTask(){
    console.log(this.closingTaskForm.value?.reason,"this.closingTaskForm.value?.reason")
    this.dialogRef.close({type:'closingtask',data:this.closingTaskForm.value?.reason})
  }
  submitAssignTask(){
    console.log(this.assignTaskForm.value,"form checking")
    if(this.assignTaskForm.value?.taskType == 'auto' || this.assignTaskForm.value?.taskType == 'broadcast'){
      this.dialogRef.close({type:'assign',data:{tasktype:this.assignTaskForm.value?.taskType}})
    }else if(this.assignTaskForm.value?.taskType == 'manual'){
      this.dialogRef.close({type:'assign',data:{tasktype:this.assignTaskForm.value?.taskType,rider:this.assignTaskForm.value?.rider}})
    }
   
  }
 
  submitrejectedAssignTask(){
    console.log(this.assignTaskForm.value,this.closingTaskForm.value,"form checking")
    // this.dialogRef.close({type:'reassign',data:{rider:this.assignTaskForm.value?.rider,reason:this.closingTaskForm.value?.reason}})
    if(this.assignTaskForm.value?.taskType == 'auto' || this.assignTaskForm.value?.taskType == 'broadcast'){
      this.dialogRef.close({type:'rejectedassign',data:{tasktype:this.assignTaskForm.value?.taskType,reason:this.closingTaskForm.value?.reason}})
    }else if(this.assignTaskForm.value?.taskType == 'manual'){
      this.dialogRef.close({type:'rejectedassign',data:{tasktype:this.assignTaskForm.value?.taskType,rider:this.assignTaskForm.value?.rider,reason:this.closingTaskForm.value?.reason}})
    }
  }
  submitReAssignTask(){
    console.log(this.assignTaskForm.value,this.closingTaskForm.value,"form checking")
    // this.dialogRef.close({type:'reassign',data:{rider:this.assignTaskForm.value?.rider,reason:this.closingTaskForm.value?.reason}})
    if(this.assignTaskForm.value?.taskType == 'auto' || this.assignTaskForm.value?.taskType == 'broadcast'){
      this.dialogRef.close({type:'reassign',data:{tasktype:this.assignTaskForm.value?.taskType,reason:this.closingTaskForm.value?.reason}})
    }else if(this.assignTaskForm.value?.taskType == 'manual'){
      this.dialogRef.close({type:'reassign',data:{tasktype:this.assignTaskForm.value?.taskType,rider:this.assignTaskForm.value?.rider,reason:this.closingTaskForm.value?.reason}})
    }
  }
  submitUnAssignTask(){
    console.log(this.closingTaskForm.value,"form checking")
    this.dialogRef.close({type:'unassign',data:{reason:this.closingTaskForm.value?.reason}})
  }
}
 
//OTP Popup End