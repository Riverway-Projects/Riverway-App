import { Component, OnInit, ComponentFactoryResolver, Injector, Output, EventEmitter, ViewChild, Inject, Injectable, ElementRef, ChangeDetectorRef, Input, SimpleChanges } from '@angular/core';
import { TrackerApiService } from '../service/tracker-api.service';
// import { TrackerEventService } from '../service/tracker-event.service';
import { EventService, GeoFenceEvent } from '../service/event.service';

import { ContextService } from '../service/context.service';
import { GeofenceshapeComponent } from './geofenceshape/geofenceshape.component';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { LoggerService } from '../service/logger/logger.service';
import { ToastrService } from 'ngx-toastr';
import { FormBuilder, FormGroup, FormArray, Validators, AbstractControl, FormControl } from '@angular/forms';
import { GooglePlaceDirective } from 'ngx-google-places-autocomplete';
import { LocationEventService } from '../service/tracker-location.service';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MapsAPILoader } from '@agm/core';
import { BehaviorSubject, Observable, Subject, Subscription } from 'rxjs';
@Injectable({
  providedIn: 'root',
})
export class GeofenceService {
  refreshGeofences$ = new Subject<boolean>();

  triggerRefresh() {
    this.refreshGeofences$.next(true);
  }
}
@Injectable({ providedIn: 'root' })
export class UserUpdateService {
  private userAddedSource = new BehaviorSubject<any>(null);
  userAdded$ = this.userAddedSource.asObservable();

  emitUserAdded(user: any) {
    this.userAddedSource.next(user);
  }
}
// export class GeoFenceService {
//   private eventSubject = new Subject<GeoFenceEvent>();
//   event$ = this.eventSubject.asObservable();

//   /** 🔹 Called from GeofenceComponent when event ready */
//   publishEvent(event: GeoFenceEvent) {
//     this.eventSubject.next(event);
//   }
// }
// 
interface DeleteGeofenceResponse {
  status: string;
  message: string;
  statusCode: number;
  data: any;
}
@Component({
  selector: 'app-geofence',
  templateUrl: './geofence.component.html',
  styleUrls: ['./geofence.component.scss', '../map/style-iw.css']
})
export class GeofenceComponent implements OnInit {
  @Output() geofenceContinue = new EventEmitter<any>();
@Input() userListData: any[] = [];
  userList: any[] = []; 
  // maxGeofence = 5;
  isShowGeoFenceModalShow: boolean = false;
  searchText = "";
  newGFName = "";
  buzzMode = { audio: null, vibration: null, interval: null };
  visibleVal = '';
  checkedVal = '';
  gfListData: any[] = [];
  addGeofenceForm: FormGroup;
  riderList = [
    // { name: 'Samee', userUUID: 'User:tAPoJpd6Pu' },
    // { name: 'Venu', userUUID: 'User:VenuUUID' },
    // { name: 'Narasimha', userUUID: 'User:NarasimhaUUID' }
  ];
  distanceUnitData = [
    'KM',
    'M'
  ]
  currentAddres = { addr: null, lat: null, lon: null };
  usersList = {};
  MEMBERSCOUNT = "..";
  // currentAddresses: { addr: string, lat: number, lon: number, primary?: boolean }[] = [];
  showTable: boolean = true;
  showAddGeofenceForm: boolean = false;
  // , private bsModalRef: BsModalRef
  currentPosition;
  autocompleteOptions;
    query: string = '';
  finaladdrshow:boolean = false;
    noAddressFound: boolean = false;
    loading:boolean = false;
  isDialogMaximized = false;
  observer!: MutationObserver;
  events: GeoFenceEvent[] = [];   // all received events
  private subs: Subscription[] = [];
  
  constructor(private geoFenceService: EventService, private userUpdateService: UserUpdateService, private cd: ChangeDetectorRef, public _appContext: ContextService, private _event: EventService,
    private _api: TrackerApiService, private _logger: LoggerService,
    private resolver: ComponentFactoryResolver, private injector: Injector, private bsModalRef: BsModalRef,
    private toastr: ToastrService, private fb: FormBuilder, 
    private _location: LocationEventService, private mapsAPILoader?: MapsAPILoader, public dialog?: MatDialog,  private _geofenceService?: GeofenceService,) {
    this.addGeofenceForm = this.fb.group({
      name: ['', Validators.required],
      address: ['', Validators.required],
      lat:[null, Validators.required],
      lon: [null, Validators.required],
      // comAddr: ['', Validators.required],
      // centre: this.fb.group({
      //   lat: ['', Validators.required],
      //   lon: ['', Validators.required]
      // }),
      radius: ['', Validators.required],
      visible: [true, [this.mustBeTrueValidator]],
      active: [true, [this.mustBeTrueValidator]],
      gfUsers: this.fb.array([]),
    });
    // this._logger.debug("UI", "geofence constructor", { component: "Geofence" });
  }
editPopupFun(item: any, index: number): void {
  this.isShowGeoFenceModalShow = false;
  this.dialog.open(EditGeofencePopup, {
  width: '1000px',
  height: '400px',
  panelClass: 'editGeofence',
  disableClose: true,
  data: {
    geofence: item,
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
        // this.getAllGFDetails();
        this.loading = false;
         this._geofenceService.triggerRefresh();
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
  ngOnInit() {
    // console.log(this.userListData, "userListData Data")
    this.listenForSocketUserUpdates();
     // Watch the whole body for changes in class attributes
    this.observer = new MutationObserver((mutations) => {
      for (let mutation of mutations) {
        if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
          const target = mutation.target as HTMLElement;
          if (target.classList.contains('p-dialog-maximized')) {
            this.isDialogMaximized = true;
            this.cd.detectChanges(); // trigger UI update
            return;
          }
        }
      }

      // If none of the mutated elements had the class, assume not maximized
      const anyMaximized = document.querySelector('.p-dialog-maximized') !== null;
      if (this.isDialogMaximized !== anyMaximized) {
        this.isDialogMaximized = anyMaximized;
        this.cd.detectChanges();
      }
    });

    // Start observing all elements in the body
    this.observer.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ['class'],
    });


    this.addInput();
    // Initialize the list and default visibility
    this._appContext.geoFenceList.forEach(item => {
      if (item.visible === undefined) {
        item.visible = true;
      }
    });

    this.gfListData = this._appContext.geoFenceList;
    // this.getAllUsers();
  this.subs.push(
    this.geoFenceService.geoFenceEnter().subscribe(event => this.handleEvent(event))
  );
  this.subs.push(
    this.geoFenceService.geoFenceExit().subscribe(event => this.handleEvent(event))
  );
  this.subs.push(
    this.geoFenceService.geoFenceThresEnter().subscribe(event => this.handleEvent(event))
  );
  this.subs.push(
    this.geoFenceService.geoFenceThresExit().subscribe(event => this.handleEvent(event))
  );
  // this.loading = true;
  //   this._api.getAllUsers().subscribe((users) => {
  //       this.loading = false;
  //     let userList = users['data'];
  //     this.riderList = users['data'];
  //     console.log(users, "user for geofence")
  //     this._logger.info("UI", "getAllusers api response", { component: "map", userUUID: this._appContext.currentUser['userUUID'], data: users });
  //     this.usersList = {};
  //     for (let user in userList) {
  //       this.usersList[userList[user]['userUUID']] = userList[user];
  //       this.usersList[userList[user]['userUUID']].uniqName = userList[user].userUUID.split('User:')[1];
  //       this._location.userRoomSubscribe(userList[user].userUUID).subscribe(this.updateUserLocation.bind(this));
  //     }
  //     this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);
  //     console.log(this.riderList, "riderList data")
  //   })
    this.mapsAPILoader.load().then(() => {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition((position) => {
        
          this.currentPosition = position;
        
          const OFFSET = 0.1;
          const bounds = new google.maps.LatLngBounds(
            new google.maps.LatLng(this.currentPosition?.coords?.latitude - OFFSET, this.currentPosition?.coords?.longitude - OFFSET), // Southwest
            new google.maps.LatLng(this.currentPosition?.coords?.latitude + OFFSET, this.currentPosition?.coords?.longitude + OFFSET)  // Northeast
          );
          this.autocompleteOptions = {
            location: new google.maps.LatLng(
                this.currentPosition?.coords?.latitude,
                this.currentPosition?.coords?.longitude
            ),
            radius: 60000, // 60 km bias toward user's location
            bounds: bounds,
            strictBounds: false, // Bias results without strict restrictions
            // types: ["geocode"], // Prioritize addresses and places
          // componentRestrictions: { country: "IN" }, // Restrict results to a specific country (optional)
          };
        

        })
      }

      });
    // alert("geofence new1")
    // debugger;
    // this._logger.debug("UI", "geofence loaded", { component: "Geofence", clientFunction: "ngOnInit" });
    // this.buzzMode.audio = new Audio('assets/audio/webrtc_recivertone.ogg');
    // this.buzzMode.audio.play();
    // this._api.getAllGFDetails().subscribe(data => {
    //   // alert("draw")
    //   this._appContext.geoFenceList = [];
    //   console.log(data,"draw data checking")
    //   let gfList = data['gfList'];

    //   if (gfList.length > 0) {
    //     for(let i = 0; i < data['gfList']?.length;i++){
    //       console.log(data['gfList'][0],"gfList i checking");
    //   //     let geofenceCenterArray = data['gfList'][i]['geofence'].fenceDetails['centre'].split(',');
    //   // let geofenceinst = this.createGeoFence(fenceDetails, fenceObj, this._appContext.currentUser, geofenceCenterArray);
    //   // this._appContext.geoFenceList[fenceObj['fenceId']] = { fenceDetails: fenceDetails, fenceObj: fenceObj, fenceInst: geofenceinst };
    //       //  this.createNewGeofence1(data['gfList'][i],[])
    //       setTimeout(()=>{
    //       this._appContext.geoFenceList.push(data['gfList'][i]['geofence']['fenceDetails']);  
    //   console.log(this._appContext.geoFenceList,"this._appContext.geoFenceList checking")
    //   this.drawGF(data['gfList'][i]['geofence'].fenceDetails, data['gfList'][i]['obj']);
    // },500)
    // //   setTimeout(()=>{
    // //   this._appContext.geoFenceList.push(data['gfList'][1]['geofence']['fenceDetails']);  
    // //   console.log(this._appContext.geoFenceList,"this._appContext.geoFenceList checking")
    // //   this.drawGF(data['gfList'][1]['geofence'].fenceDetails, data['gfList'][1]['obj']);
    // // },1000)
    //   // this._logger.info("UI", "User created new geofence", { component: "Geofence", clientFunction: "createGeofence", geoFenceData: gfList[i]['geofence']['fenceDetails'] });
    //     }
    //     // gfList.forEach(gfDetails => {
    //     //   console.log(gfDetails,"gfDetails checking")
    //     //   // this.drawGF(gfDetails['geofence']['fenceDetails'], gfDetails['obj']);
    //       // this.createNewGeofence(gfDetails['geofence']['fenceDetails'],[])

    //     // });
    //   }
    // })
    // setTimeout(() => {
    //   console.log(this._appContext, "this._appContext.currentUser checking")
    //   console.log(this._appContext.geoFenceList, "this._appContext.geoFenceList checking OUT SIDE")
    //   this._event.fenceEnter(this._appContext.currentUser['userUUID']).subscribe((locationData: any) => {
    //     // alert("fence enter")
    //     console.log("fence enter");
    //     console.log(locationData, "fence enter");
    //     this.stopSound();
    //     for (let i = 0; i < this._appContext.geoFenceList?.length; i++) {
    //       if (this._appContext.geoFenceList[i]?.gfUUID === locationData.gfUUID) {
    //         if (this._appContext.geoFenceList[i]?.active == "true") {
    //           let uname = this._appContext.userDict[locationData.userId]['userName'];
    //           let fname = this._appContext.geoFenceList[locationData['gfUUID']]['fenceDetails']['fenceName'];
    //           let userObject = locationData.userObj;

    //           // get ringtone of user entered
    //           let ringtone = userObject.ringtone;
    //           let alertPattern = userObject.alert || 'ring_vibrate'; // default is ring_vibrate

    //           if (alertPattern == "ring" || alertPattern == "ring_vibrate") {
    //             if (userObject.isCustomRingtoneSet) {
    //               this.buzzMode.audio = new Audio("data:audio/ogg;base64," + atob(userObject.customRingtoneBase64)); // ringtone base64 string.
    //             } else if (!userObject.isCustomRingtoneSet && ringtone) {
    //               this.buzzMode.audio = new Audio(ringtone);
    //             } else {
    //               // play default ringtone
    //               this.buzzMode.audio = new Audio('assets/audio/webrtc_recivertone.ogg');
    //             }

    //             this.buzzMode.audio.play();
    //             this.buzzMode.audio.onended = () => {
    //               this.stopSound();
    //             };
    //           }

    //           // if notify is vibrate
    //           if ("vibrate" in navigator) {
    //             if (alertPattern == "vibrate" || alertPattern == "ring_vibrate") {
    //               this.buzzMode.vibration = window.navigator.vibrate(this._appContext.alertPatterns[alertPattern]);
    //               if (typeof this.buzzMode.vibration.play === "function")
    //                 this.buzzMode.interval = window.setInterval(() => {
    //                   this.buzzMode.vibration.play();
    //                 }, 5500);
    //             }
    //           }

    //           // Showing Notification [start]
    //           let $newNotification = $('#geofence_not').clone();
    //           $newNotification.css('display', 'block');
    //           let text = "" + uname + " has entered " + fname;
    //           $($newNotification).find('#geofence_text').text(text.toUpperCase());
    //           $($newNotification).find('.close_notification_message').click(e => {
    //             $newNotification.css('display', 'none');
    //             this.stopSound();
    //           });

    //           $(".global-notifications").append($newNotification);
    //           // Showing Notification [end]

    //           // this._logger.info("UI", text, { component: "Geofence", clientFunction: "ngOnInit", userName: uname, fenceName: fname, geofenceStatus: "enter" });
    //         }
    //       }
    //     }
    //   });

    //   this._event.fenceExit(this._appContext.currentUser['userUUID']).subscribe(async (locationData: any) => {
    //     // alert("fence out")
    //     console.log("fence exit");
    //     console.log(locationData);
    //     this.stopSound();
    //     for (let i = 0; i < this._appContext.geoFenceList?.length; i++) {
    //       if (this._appContext.geoFenceList[i]?.gfUUID === locationData.gfUUID) {
    //         if (this._appContext.geoFenceList[i]?.active == "true") {
    //           let uname = this._appContext.userDict[locationData.userId]['userName'];
    //           let fname = this._appContext.geoFenceList[locationData['gfUUID']]['fenceDetails']['fenceName'];
    //           let userObject = locationData.userObj;

    //           // get ringtone of user exited
    //           let ringtone = userObject.ringtone;
    //           let alertPattern = userObject.alert || 'ring_vibrate'; // default is ring_vibrate

    //           if (alertPattern == "ring" || alertPattern == "ring_vibrate") {
    //             if (userObject.isCustomRingtoneSet) {
    //               this.buzzMode.audio = new Audio("data:audio/ogg;base64," + atob(userObject.customRingtoneBase64)); // ringtone base64 string.
    //             } else if (!userObject.isCustomRingtoneSet && ringtone) {
    //               this.buzzMode.audio = new Audio(ringtone);
    //             } else {
    //               // play default ringtone
    //               this.buzzMode.audio = new Audio('assets/audio/webrtc_recivertone.ogg');
    //             }
    //             this.buzzMode.audio.play();
    //             this.buzzMode.audio.onended = () => {
    //               this.stopSound();
    //             };
    //           }

    //           // if notify is vibrate
    //           if ("vibrate" in navigator) {
    //             if (alertPattern == "vibrate" || alertPattern == "ring_vibrate") {
    //               this.buzzMode.vibration = window.navigator.vibrate(this._appContext.alertPatterns[alertPattern]);
    //               if (typeof this.buzzMode.vibration.play === "function")
    //                 this.buzzMode.interval = window.setInterval(() => {
    //                   this.buzzMode.vibration.play();
    //                 }, 5500);
    //             }
    //           }

    //           // Showing Notification [start]
    //           let $newNotification = $('#geofence_not').clone();
    //           $newNotification.css('display', 'block');
    //           let text = "" + uname + " has exited " + fname;
    //           $($newNotification).find('#geofence_text').text(text.toUpperCase());
    //           $($newNotification).find('.close_notification_message').click(e => {
    //             $newNotification.css('display', 'none');
    //             this.stopSound();
    //           });

    //           $(".global-notifications").append($newNotification);
    //           // Showing Notification [end]

    //           // this._logger.info("UI", text, { component: "Geofence", clientFunction: "ngOnInit", userName: uname, fenceName: fname, geofenceStatus: "exit" });
    //         }
    //       }
    //     }

    //   });

    //   this._event.thresEnter(this._appContext.currentUser['userUUID']).subscribe(async (locationData: any) => {
    //     // alert("thres enter")
    //     console.log("thresEnter ");
    //     console.log(locationData);
    //     this.stopSound();
    //     for (let i = 0; i < this._appContext.geoFenceList?.length; i++) {
    //       if (this._appContext.geoFenceList[i]?.gfUUID === locationData.gfUUID) {
    //         if (this._appContext.geoFenceList[i]?.active == "true") {
    //           let uname = this._appContext.userDict[locationData.userId]['userName'];
    //           let fname = this._appContext.geoFenceList[locationData['gfUUID']]['fenceDetails']['fenceName'];
    //           let userObject = locationData.userObj;

    //           // get ringtone of user entered
    //           let ringtone = userObject.ringtone;
    //           let alertPattern = userObject.alert || 'ring_vibrate'; // default is ring_vibrate

    //           if (alertPattern == "ring" || alertPattern == "ring_vibrate") {
    //             if (userObject.isCustomRingtoneSet) {
    //               this.buzzMode.audio = new Audio("data:audio/ogg;base64," + atob(userObject.customRingtoneBase64)); // ringtone base64 string.
    //             } else if (!userObject.isCustomRingtoneSet && ringtone) {
    //               this.buzzMode.audio = new Audio(ringtone);
    //             } else {
    //               // play default ringtone
    //               this.buzzMode.audio = new Audio('assets/audio/webrtc_recivertone.ogg');
    //             }
    //             this.buzzMode.audio.play();
    //             this.buzzMode.audio.onended = () => {
    //               this.stopSound();
    //             };
    //           }

    //           // if notify is vibrate
    //           if ("vibrate" in navigator) {
    //             if (alertPattern == "vibrate" || alertPattern == "ring_vibrate") {
    //               this.buzzMode.vibration = window.navigator.vibrate(this._appContext.alertPatterns[alertPattern]);
    //               if (typeof this.buzzMode.vibration.play === "function")
    //                 this.buzzMode.interval = window.setInterval(() => {
    //                   this.buzzMode.vibration.play();
    //                 }, 5500);
    //             }
    //           }

    //           // Showing Notification [start]
    //           let $newNotification = $('#geofence_not').clone();
    //           $newNotification.css('display', 'block');
    //           let text = "" + uname + " has entered the threshold " + fname;
    //           $($newNotification).find('#geofence_text').text(text.toUpperCase());
    //           $($newNotification).find('.close_notification_message').click(e => {
    //             $newNotification.css('display', 'none');
    //             this.stopSound();
    //           });

    //           $(".global-notifications").append($newNotification);
    //           // Showing Notification [end]

    //           // this._logger.info("UI", text, { component: "Geofence", clientFunction: "ngOnInit", userName: uname, fenceName: fname, geofenceStatus: "Thresholdenter" });
    //         }
    //       }
    //     }
    //   });

    //   this._event.thresExit(this._appContext.currentUser['userUUID']).subscribe(async (locationData: any) => {
    //     // alert("thres exit")
    //     console.log("thres exit");
    //     console.log(locationData);
    //     this.stopSound();

    //     for (let i = 0; i < this._appContext.geoFenceList?.length; i++) {
    //       if (this._appContext.geoFenceList[i]?.gfUUID === locationData.gfUUID) {
    //         if (this._appContext.geoFenceList[i]?.active == "true") {
    //           let uname = this._appContext.userDict[locationData.userId]['userName'];
    //           let fname = this._appContext.geoFenceList[locationData['gfUUID']]['fenceDetails']['fenceName'];
    //           let userObject = locationData.userObj;

    //           // get ringtone of user exited
    //           let ringtone = userObject.ringtone;
    //           let alertPattern = userObject.alert || 'ring_vibrate'; // default is ring_vibrate

    //           if (alertPattern == "ring" || alertPattern == "ring_vibrate") {
    //             if (userObject.isCustomRingtoneSet) {
    //               this.buzzMode.audio = new Audio("data:audio/ogg;base64," + atob(userObject.customRingtoneBase64)); // ringtone base64 string.
    //             } else if (!userObject.isCustomRingtoneSet && ringtone) {
    //               this.buzzMode.audio = new Audio(ringtone);
    //             } else {
    //               // play default ringtone
    //               this.buzzMode.audio = new Audio('assets/audio/webrtc_recivertone.ogg');
    //             }
    //             this.buzzMode.audio.play();
    //             this.buzzMode.audio.onended = () => {
    //               this.stopSound();
    //             };
    //           }

    //           // if notify is vibrate
    //           if ("vibrate" in navigator) {
    //             if (alertPattern == "vibrate" || alertPattern == "ring_vibrate") {
    //               this.buzzMode.vibration = window.navigator.vibrate(this._appContext.alertPatterns[alertPattern]);
    //               if (typeof this.buzzMode.vibration.play === "function")
    //                 this.buzzMode.interval = window.setInterval(() => {
    //                   this.buzzMode.vibration.play();
    //                 }, 5500);
    //             }
    //           }

    //           // Showing Notification [start]
    //           let $newNotification = $('#geofence_not').clone();
    //           $newNotification.css('display', 'block');
    //           let text = "" + uname + " has exited the threshold " + fname;
    //           $($newNotification).find('#geofence_text').text(text.toUpperCase());
    //           $($newNotification).find('.close_notification_message').click(e => {
    //             $newNotification.css('display', 'none');
    //             this.stopSound();
    //           });

    //           $(".global-notifications").append($newNotification);
    //           // Showing Notification [end]

    //           // this._logger.info("UI", text, { component: "Geofence", clientFunction: "ngOnInit", userName: uname, fenceName: fname, geofenceStatus: "Thresholdexit" });
    //         }
    //       }
    //     }
    //   });

    // }, 6500)


    //creating the class to exntend the google map OverlayView class
    function MapLocationIcon(id, lat, lng, title, icon_class) {
      this.lat = lat;
      this.lng = lng;
      this.title = title; //eg. A,B,C.D
      this.icon_class = icon_class; //the position of the spritesheet for the icon background
      this.pos = new google.maps.LatLng(lat, lng);
    }

    //make a copy of the OverlayView to extend it
    MapLocationIcon.prototype = new google.maps.OverlayView();
    MapLocationIcon.prototype.onRemove = function () { }

    // //prepare the overlay with DOM
    // MapLocationIcon.prototype.onAdd= function(){
    //   var panes = this.getPanes();
    //   panes.overlayMouseTarget.appendChild(div);
    // }

    //set position
    MapLocationIcon.prototype.draw = function () {
      var overlayProjection = this.getProjection();
      var position = overlayProjection.fromLatLngToDivPixel(this.pos);
      var panes = this.getPanes();
      panes.overlayImage.style.left = position.x + 'px';
      panes.overlayImage.style.top = position.y - 30 + 'px';
    }
    var icon = new MapLocationIcon('id', -34.123, 78.999, 'Mala', 'gold');
    icon.setMap(this._appContext.map);
  }
  ngOnChanges(changes: SimpleChanges){
   if (changes['userListData'] && this.userListData) {
    this.getAllUsers(); // ✅ use input data to trigger same flow
  }

        console.log(this.userListData, "userListData Data")
  }
  /** 🔹 Take socket event → map gfUserUUID to userName */
private handleEvent(event: GeoFenceEvent): void {
  const rider = this.riderList.find(r => r.userUUID === event.gfUserUUID);
  event.userName = rider ? rider.userName : 'Unknown User';

  console.log('✅ Final Event:', event);

  // ✅ Send to EventService (MapComponent will listen)
  this.geoFenceService.publishEvent(event);
}
  ngOnDestroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
        // cleanup
    this.subs.forEach(s => s.unsubscribe());
  }
// listenForSocketUserUpdates() {
//   this._event.userAddedtoGroupFromSocket().subscribe((res: any) => {
//     console.log('[Socket] Received userAddedtoGroupFromSocket event:', res);

//     const existingUser = this.riderList?.find((u: any) => u.userUUID === res?.userUUID);
//     if (existingUser) {
//       console.log('[Socket] User already exists in riderList, skipping:', existingUser);
//       return;
//     }

//     const useradded = {
//       ...res,
//       utcTS: new Date().toISOString(),
//       isStatus: false,
//       isGreyOut: false,
//       infoSelected: false,
//       errorSelected: false,
//       locationDelaySelected: false,
//       userInfoShow: true,
//       markerShow: false,
//       selectedTask: 0
//     };

//     console.log('[Socket] New user prepared for addition:', useradded);

//     // Step 1: Add to rider list
//     this.riderList.push(useradded);
//     console.log('[Socket] Added to riderList:', this.riderList);

//     // Step 2: Update usersList map
//     this.usersList[useradded.userUUID] = useradded;
//     this.usersList[useradded.userUUID].uniqName = useradded.userUUID.split('User:')[1];
//     console.log('[Socket] Updated usersList:', this.usersList);

//     // Step 3: Subscribe to location
//     this._location.userRoomSubscribe(useradded.userUUID).subscribe(this.updateUserLocation.bind(this));
//     console.log('[Socket] Subscribed to location updates for userUUID:', useradded.userUUID);

//     // Step 4: Show toast (optional)
//     this.toastr.info(`${useradded.userName} joined the group`, '', {
//       timeOut: 5000
//     });

//     // Step 5: Update member count
//     this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);
//     console.log('[Socket] Updated MEMBERSCOUNT:', this.MEMBERSCOUNT);
//   });
// }

//   getGeoLocation(latlng: any): Observable<string> {
//   const geocoder = new google.maps.Geocoder();

//   return new Observable(observer => {
//     geocoder.geocode({ location: latlng }, (results, status) => {
//       if (status === google.maps.GeocoderStatus.OK && results[0]) {
//         observer.next(results[0].formatted_address);
//         observer.complete();
//       } else {
//         observer.error(`Geocoder failed due to: ${status}`);
//       }
//     });
//   });
// }
listenForSocketUserUpdates() {
  this._event.userAddedtoGroupFromSocket().subscribe((res: any) => {
    if (!res) return;

    const existingUser = this.riderList?.find((u: any) => u.userUUID === res?.userUUID);
    if (existingUser) return;

    const useradded = {
      ...res,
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

    this.riderList.push(useradded);
    this.usersList[useradded.userUUID] = useradded;
    this.usersList[useradded.userUUID].uniqName = useradded.userUUID.split('User:')[1];
    this._location.userRoomSubscribe(useradded.userUUID).subscribe(this.updateUserLocation.bind(this));
    this.toastr.info(`${useradded.userName} joined the group`, '', { timeOut: 5000 });
    this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);

    // 🔥 broadcast so popup can listen
    this.userUpdateService.emitUserAdded(useradded);
  });
}


  getAllUsers() {
  if (!this.userListData || !Array.isArray(this.userListData) || this.userListData.length === 0) {
    console.warn("No valid userListData found");
    return;
  }

  this.loading = true;

  const userList = this.userListData;
  this.riderList = userList; // ✅ keep old flow variable name for compatibility
  this.userList = userList;  // ✅ new property for easy access/logging

  console.log(this.userList, "userListData received for geofence");

  this._logger.info("UI", "userListData input received", { 
    component: "map", 
    userUUID: this._appContext.currentUser['userUUID'], 
    data: userList 
  });

  // ✅ rebuild usersList and set uniqName
  this.usersList = {};
  for (const user of userList) {
    this.usersList[user.userUUID] = {
      ...user,
      uniqName: user.userUUID.split('User:')[1]
    };

    // ✅ socket subscribe (same as before)
    this._location.userRoomSubscribe(user.userUUID)
      .subscribe(this.updateUserLocation.bind(this));
  }

  // ✅ member count same as old logic
  this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);
  this.loading = false;

  console.log(this.riderList, "riderList processed from userListData");


  // this.loading = true; // Start loader

  // this._api.getAllUsers().subscribe({
  //   next: (users) => {
  //     this.loading = false; // Stop loader on success

  //     let userList = users['data'];
  //     this.riderList = userList;

  //     console.log(users, "user for geofence");
  //     this._logger.info("UI", "getAllusers api response", { 
  //       component: "map", 
  //       userUUID: this._appContext.currentUser['userUUID'], 
  //       data: users 
  //     });

  //     this.usersList = {};
  //     for (let user of userList) {
  //       this.usersList[user.userUUID] = user;
  //       this.usersList[user.userUUID].uniqName = user.userUUID.split('User:')[1];
  //       this._location.userRoomSubscribe(user.userUUID)
  //         .subscribe(this.updateUserLocation.bind(this));
  //     }

  //     this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);
  //     console.log(this.riderList, "riderList data");
  //   },
  //   error: (err) => {
  //     this.loading = false; // Stop loader on error
  //     console.error("Error fetching users", err);
  //     // You could also show a toast/snackbar here for better UX
  //   }
  // });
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

  @ViewChild("placesRef") placesRef : GooglePlaceDirective;
  handleAddressChange(address: any) {
  if (!address) return;

  this.noAddressFound = false;
  this.finaladdrshow = false; // Hide "please select" message

  const addr = address.name ? address.name + ',' : '';
  const final = addr + address.formatted_address;

  this.currentAddres = {
    addr: final,
    lat: address.geometry.location.lat(),
    lon: address.geometry.location.lng()
  };

  this.addGeofenceForm.controls['address'].setValue(final);
  this.addGeofenceForm.controls['lat'].setValue(this.currentAddres.lat.toString());
  this.addGeofenceForm.controls['lon'].setValue(this.currentAddres.lon.toString());

  // if (this.placesRef) this.placesRef.reset();
}
  handleInputChange(input: any,placesRef: any): void {
    console.log("handleInputChange")
    this.finaladdrshow = true;
    this.query = input.target.value;
    if(placesRef?.place != undefined){
    }
  
    if(this.currentAddres.addr == this.addGeofenceForm.value.address){
      console.log("match")
      this.finaladdrshow = false;
    }else{
      console.log("not match")
        if (input.isTrusted) {
        this.triggerDropdown();
        }
      
    }
    
  }
// handleInputChange(event: any, placesRef: any) {
//   const inputValue = event.target.value;

//   // Reset selected address if user types anything
//   this.currentAddres.addr = null;

//   // Show "Please select from list" only if user typed something
//   if (inputValue && inputValue.trim() !== '') {
//     this.finaladdrshow = true;
//   } else {
//     // Hide the message if field is empty
//     this.finaladdrshow = false;
//   }
// }

  showGeofenceFormFun() {
    this.showTable = false;
    this.showAddGeofenceForm = true;
    this.getAllUsers(); 
  }
  showGeofenceTableFun() {
    this.showTable = true;
    this.showAddGeofenceForm = false;
    this.addGeofenceForm.reset();
    this.addGeofenceForm.patchValue({
      visible: true,   // or false
      active: true     // or false
    });

  }
  updateUserLocation(location: any) {
    this.usersList[location.userUUID].lastLoc = location?.lastLoc;
    this.usersList[location.userUUID].currentTS = location?.currentTS;
  }
  //add geofence form start
  // getSelectedRiderNames(): string[] {
  //   return this.gfUsers.controls
  //     .map(group => group.get('riderName')?.value)
  //     .filter((userName: string) => !!userName);
  // }
  // getAvailableRiders(index: number): any[] {
  //   const selected = this.getSelectedRiderNames();
  //   const currentRiderName = this.gfUsers.at(index).get('riderName')?.value;

  //   return this.riderList.filter(rider =>
  //     !selected.includes(rider.userName) || rider.userName === currentRiderName
  //   );
  // }
  getSelectedRiderNames(): string[] {
    return this.gfUsers.controls
      .map(group => group.get('riderName')?.value)
      .filter((uuid: string) => !!uuid);
  }

getAvailableRiders(index: number): any[] {
  const selectedUUIDs = this.getSelectedRiderNames();
  const currentUUID = this.gfUsers.at(index).get('riderName')?.value;

  return this.riderList.filter(rider =>
    rider.userUUID === currentUUID || !selectedUUIDs.includes(rider.userUUID)
  );
}
  isAddDisabled(): boolean {
    const selected = this.getSelectedRiderNames();
    return selected.length >= this.riderList.length;
  }

  get gfUsers(): FormArray {
    return this.addGeofenceForm.get('gfUsers') as FormArray;
  }
  newInputGroup(): FormGroup {
    return this.fb.group({
      riderName: ['', Validators.required],
      distanceUnit: ['', Validators.required],
      distance: ['', Validators.required],
    });
  }
  addInput(): void {
    this.gfUsers.push(this.newInputGroup());
  }
  removeInput(index: number): void {
    this.gfUsers.removeAt(index);
  }
  mustBeTrueValidator(control: FormControl) {
    return control.value === true ? null : { mustBeTrue: true };
  }
  // @ViewChild("placesRef") placesRef: GooglePlaceDirective;
  // handleAddressChange1(address: any) {
  //   // alert("address change")

  //   console.log(address, "address event received")
  //   let addr = address?.name ? address?.name + ',' : '';
  //   let final = addr + address.formatted_address;
  //   this.currentAddres.addr = final;
  //   this.currentAddres.lat = address.geometry.location.lat();
  //   this.currentAddres.lon = address.geometry.location.lng();
  //   console.log(this.currentAddres, "current address")
  // }
  // submit(): void {
  //   if (this.addGeofenceForm.valid) {
  //     const payload = this.addGeofenceForm.value;
  //     console.log('Form Payload:', payload);
  //     // you can now send this to backend
  //   } else {
  //     this.addGeofenceForm.markAllAsTouched();
  //   }
  // }
  submit(): void {
    if (this.addGeofenceForm.valid) {
      const formValue = this.addGeofenceForm.value;

      const fenceDetails = {
        name: formValue.name,
        type: 'circle',
        centre: {
          addr: this.currentAddres?.addr,
          lat: this.currentAddres?.lat,
          lon: this.currentAddres?.lon,
        },
        radius: +formValue.radius,
        visible: formValue.visible,
        active: formValue.active,
        gfUsers: formValue.gfUsers.map((user: any) => {
          const rider = this.riderList.find(r => r.userUUID === user.riderName); // now `riderName` is userUUID
          return {
            userUUID: rider?.userUUID || '',
            distanceUnit: user.distanceUnit.toLowerCase(),
            distance: +user.distance
          };
        })
      };

      console.log('Final Payload:', fenceDetails);
      this.createNewGeofence(fenceDetails, []);
      this.getAllGFDetails()
      // this._api.createGeofence(payload).subscribe(...)
    } else {
      this.addGeofenceForm.markAllAsTouched();
    }
  }


  //add geofence form end
  stopSound() {
    if (this.buzzMode.audio) {
      this.buzzMode.audio.pause();
      this.buzzMode.audio = false;
    }

    if (this.buzzMode.vibration) {
      window.navigator.vibrate(0);
      this.buzzMode.vibration = false;
    }

    if (this.buzzMode.interval) {
      window.clearInterval(this.buzzMode.interval);
      window.navigator.vibrate(0);
      this.buzzMode.vibration = false;
    }
  }

  drawGF(fenceDetails, fenceObj) {
    // alert("draw gf")
    let geofenceCenterArray = fenceDetails['centre'].split(',');
    let geofenceinst = this.createGeoFence(fenceDetails, fenceObj, this._appContext.currentUser, geofenceCenterArray);
    this._appContext.geoFenceList[fenceObj['gfUUID']] = { fenceDetails: fenceDetails, fenceObj: fenceObj, fenceInst: geofenceinst };
  }

  createGeoFence(geofenceDetails, fenceObj, userObj, mapCenter) {
    // alert("create geofence")
    console.log(geofenceDetails, fenceObj, userObj, mapCenter, "ffdffg dfdddf")
    // if ($('#geofence_not'))
    //   $('#geofence_not').css('display', 'none');
    // let factory = this.resolver.resolveComponentFactory(GeofenceshapeComponent);
    // let geofence = factory.create(this.injector, [], null);
    // geofence.instance.geoFenceInit(geofenceDetails, fenceObj, userObj, mapCenter);
    // return geofence.instance;
  }
openGeofenceForm() {
  this.isShowGeoFenceModalShow = true;
  this.showAddGeofenceForm = false;
  this.showTable = true;
  $(".modal").css("display", "none");
  this.addGeofenceForm.reset();
  this.gfUsers.clear();
  this.addGeofenceForm.reset();
  this.addInput(); // add at least one row
     this.addGeofenceForm.patchValue({
        visible: true,   // or false
        active: true     // or false
      });
   
}
  drawGeofence() {
    // this.isShowGeoFenceModalShow = true;
    $(".modal").css("display", "none");

    // if (Object.keys(this._appContext.geoFenceList).length >= this.maxGeofence) {
    //   $('#geofence_limit').css('display', 'block');
    //   $('#geofence_limit').find('.close_notification_message').click(e => {
    //     $('#geofence_limit').css('display', 'none');
    //   });
    //   return;
    // }

    // Validate form (assuming you're using ReactiveForms)
    if (!this.addGeofenceForm.valid) {
      // this.addGeofenceForm.markAllAsTouched();

      // Optional: Show notification
      let $newNotification = $('#geofence_not').clone();
      $newNotification.css('display', 'block');
      let text = "Please Fill All Required Fields";
      $($newNotification).find('#geofence_text').text(text.toUpperCase());
      $($newNotification).find('.close_notification_message').click(e => {
        $newNotification.css('display', 'none');
        if (this._appContext.notificationTone)
          this._appContext.notificationTone.pause();
      });
      $(".global-notifications").html("");
      $(".global-notifications").append($newNotification);
      return;
    }

    const formValue = this.addGeofenceForm.value;

    const fenceDetails = {
      name: formValue.name,
      type: 'circle',
      centre: {
        addr: this.currentAddres?.addr || '',
        lat: this.currentAddres?.lat || '',
        lon: this.currentAddres?.lon || '',
      },
      radius: +formValue.radius,
      visible: formValue.visible,
      active: formValue.active,
      gfUsers: formValue.gfUsers.map((user: any) => {
        const rider = this.riderList.find(r => r.userUUID === user.riderName); // userUUID = riderName
        return {
          userUUID: rider?.userUUID || '',
          distanceUnit: user.distanceUnit.toLowerCase(),
          distance: +user.distance
        };
      })
    };

    console.log('Final Payload:', fenceDetails);
    this.createNewGeofence(fenceDetails, []);
    // this.getAllGFDetails(); 
  this.addGeofenceForm.reset();
  this.addInput(); // add at least one row
     this.addGeofenceForm.patchValue({
        visible: true,   // or false
        active: true     // or false
      });
    // Optional: Hide modal after submission
    this.isShowGeoFenceModalShow = false;

  }

  createNewGeofence1(fenceDetails, userList) {
    // alert("create newgeo1");
    // if(this._appContext.geoFenceList.length <= 5){
    let gfData = { fenceDetails: fenceDetails?.geofence?.fenceDetails, userList: userList };
    // this._api.getGeofence(gfData).subscribe(data => { 
    console.log(gfData, "data checking")
    this._appContext.geoFenceList.push(fenceDetails?.geofence?.fenceDetails);
    console.log(this._appContext.geoFenceList, "this._appContext.geoFenceList checking test")
    this.drawGF(fenceDetails?.geofence?.fenceDetails, fenceDetails['obj']);
    // this._logger.info("UI", "User created new geofence", { component: "Geofence", clientFunction: "createGeofence", geoFenceData: gfData });
    // });
    // }else{
    //   alert("morte than 5");
    // }

  };

  createNewGeofence(fenceDetails, userList) {
    // alert("create newgeo");
    // if (this._appContext.geoFenceList.length <= 5) {

      let gfData = { fenceDetails: fenceDetails, userList: userList };
      this.geofenceContinue.emit(gfData);
      // this._api.getGeofence(gfData).subscribe(data => { 
      //   console.log(data,"data checking")
      //   this._appContext.geoFenceList.push(data['geofence'].fenceDetails);  
      //   console.log(this._appContext.geoFenceList,"this._appContext.geoFenceList checking")
      //   this.drawGF(gfData.fenceDetails, data['obj']);
      //   this._logger.info("UI", "User created new geofence", { component: "Geofence", clientFunction: "createGeofence", geoFenceData: gfData });
      // });
    // } else {
    //   // alert("morte than 5");
    // }
    this.isShowGeoFenceModalShow = false;
  };

  // Hide Modal
  closeModalWithComponent(ModalStatusCall) {

    if (ModalStatusCall == "isShowGeoFenceModal") {
      // $('#isShowGeoFenceModalBox').toggleClass('show in');
      // $("#geofenceiconclick").removeClass('active');
      $(".modal").css("display", "none");
      // this.isShowGeoFenceModalShow = false;
    }
    // Get Direction Modal handle
    if (ModalStatusCall == "isShowGeoFenceModalBox") {
      // $('#isShowGeoFenceModalBox').toggleClass('show in');
      // $("#geofenceiconclick").removeClass('active');
      // $(".modal").css("display", "none");
      this.isShowGeoFenceModalShow = false;
    }
  }
  cancelGeo() {
    this.isShowGeoFenceModalShow = false;
  }
  showHideGF(item, gfId, i) {
    // alert('Show and hide trigger')
    console.log(item, "item checing");
    console.log(this._appContext.geoFenceList, i, "this._appContext.geoFenceList showHideGF i")
    this.visibleVal = 'change';
    if (item?.visible == true) {
      // alert("true")
      item.visible = false;
      this._appContext.geoFenceList[i].visible = false;
    } else {
      // alert("false")
      item.visible = true;
      this._appContext.geoFenceList[i].visible = true;
    }

    // if (this._appContext.geoFenceList[gfId].fenceDetails.visible == "false") {
    //   this._appContext.geoFenceList[gfId].fenceInst.toggleVisible(true);
    //   this._appContext.geoFenceList[gfId].fenceDetails['visible'] = "true";
    //   this._api.updateGeofence(this._appContext.geoFenceList[gfId].fenceObj['gfUUID'], this._appContext.geoFenceList[gfId].fenceDetails).subscribe(data => {
    //     this._appContext.geoFenceList[gfId].fenceDetails = data['obj'];
    //   })
    // }
    // else {
    //   this._appContext.geoFenceList[gfId].fenceInst.toggleVisible(false);
    //   this._appContext.geoFenceList[gfId].fenceDetails['visible'] = "false";
    //   this._api.updateGeofence(this._appContext.geoFenceList[gfId].fenceObj['gfUUID'], this._appContext.geoFenceList[gfId].fenceDetails).subscribe(data => {
    //     this._appContext.geoFenceList[gfId].fenceDetails = data['obj'];
    //   })
    // }
    // this.loading = true;
    // this._api.updateGeofence(this._appContext.geoFenceList[i]).subscribe(data => {
    //   this._appContext.geoFenceList[gfId] = data['obj'];
      
    //   this.getAllGFDetails();
    //     this.loading = false;
    // })
this.loading = true; // Start loading

this._api.updateGeofence(this._appContext.geoFenceList[i]).subscribe({
  next: (data) => {
    this._appContext.geoFenceList[gfId] = data['obj'];
    this.toastr.success('Geofence updated successfully');
    this.getAllGFDetails();
    this.loading = false; // Stop loading after success
  },
  error: (error) => {
    this.toastr.error('Failed to update geofence');
    console.error('Update error:', error);
    this.loading = false; // Stop loading after error
  }
});
  }
  getAllGFDetails() {
    // console.log('Before 2')
    // this._api.getAllGFDetails().subscribe((data: any) => {

    // }, err => {

    // });
      this._api.getAllGFDetails().subscribe((data: any) => {
    const gfListRaw = data?.data || [];

    this.gfListData = gfListRaw.map((item: any) => ({
      ...item,
      radius: Number(item.radius),
      visible: item.visible === true || item.visible === "true",
      active: item.active === true || item.active === "true", // ✅ Convert to boolean
      gfUsers: item.gfUsers || []
    }));
  });
  }
  getGFVisible(item) {
    // console.log(item,"checking")
    if (this.visibleVal === 'change') {
      // console.log("change")
      if (item.visible == "true") {
        return false;
      }
      else {
        return true;
      }
    } else {
      // console.log("normal")
      if (item.visible == "true") {
        return true;
      }
      else {
        return false;
      }
    }
  }

  panToGF(gfuuid) {
    this.closeModalWithComponent('isShowGeoFenceModalBox');
    let gfinst = this._appContext.geoFenceList[gfuuid].fenceInst.getGFCircleReference();
    this._appContext.map.setCenter(gfinst.gfCircle.getCenter());
  }

  // getChecked(item) {
  //   if (this.checkedVal === 'checked') {
  //     if (item.active == "true") {
  //       return false;
  //     }
  //     else {
  //       return true;
  //     }
  //   } else {
  //     if (item.active == "true") {
  //       return true;
  //     }
  //     else {
  //       return false;
  //     }
  //   }
  // }
getChecked(item) {
  // Make sure to handle both boolean and string from API
  return item?.active === true || item?.active === 'true';
}
setCheck(gfId: string, event: Event) {
  const inputEl = event.target as HTMLInputElement;
  const newStatus = inputEl.checked;

  const index = this._appContext.geoFenceList.findIndex(gf => gf.gfUUID === gfId);
  if (index === -1) return;

  // Keep the old status for rollback in case API fails
  const oldStatus = this._appContext.geoFenceList[index].active;

  // Optimistically update UI
  this._appContext.geoFenceList[index].active = newStatus;

  this._api.updateGeofence(this._appContext.geoFenceList[index]).subscribe({
    next: () => {
      console.log('Geofence status updated successfully');
      this.getAllGFDetails();
       this.toastr.success('Geofence updated successfully');
    },
    error: (err) => {
      console.error('Failed to update geofence', err);
      this.toastr.error('Failed to update geofence');
      // Roll back to old status
      this._appContext.geoFenceList[index].active = oldStatus;
    }
  });
}

  // deleteGeofenceFun(item: any, index: number) {
  //   alert("trigger");

  //   // Call your API to delete from backend
  //   this._api.deleteGeoFence(item.gfUUID).subscribe({
  //     next: (data) => {
  //       // Remove from local list
  //       this._appContext.geoFenceList.splice(index, 1);
  //     },
  //     error: (err) => {
  //       console.error('Error deleting geofence:', err);
  //     }
  //   });
  // }
  deleteGeofenceFun(item: any, index: number): void {
    // alert("Delete Geofence");
     this.loading = true;
    this._api.deleteGeoFence(item.gfUUID).subscribe({
      next: (response: DeleteGeofenceResponse) => {
        if (response.status === 'success') {
        this.loading = false;
          // ✅ Remove from list
          this._appContext.geoFenceList.splice(index, 1);

          // ✅ Show success toast
          this.toastr.success(response.message || 'Geofence deleted successfully', 'Success');
        } else {
          // ❌ Handle API failure
          this.loading = false;
          this.toastr.error(response.message || 'Failed to delete geofence.', 'Error');
        }
      },
      error: (err) => {
        this.toastr.error('Something went wrong. Please try again.', 'Error');
        console.error('Unexpected HTTP error:', err);
      }
    });
  }



}
//edit geofence popup start
@Component({
  selector: 'edit-geofence-popup',
  templateUrl: './edit-geofence.html',
  styleUrls: ['./geofence.component.scss', '../map/style-iw.css']
})

export class EditGeofencePopup implements OnInit {
  // riderOtpForm: FormGroup;
  closingTaskForm: FormGroup;
  geofenceData: any;
  geofenceIndex: number;
  editGeofenceForm: FormGroup;
  gfListData: any[] = [];
  riderList = [];
  distanceUnitData = [
    'KM',
    'M'
  ]
  currentAddres = { addr: null, lat: null, lon: null };
  usersList = {};
  MEMBERSCOUNT = "..";
  currentPosition;
  autocompleteOptions;
  query: string = '';
  finaladdrshow:boolean = false;
  noAddressFound: boolean = false;
  loading:boolean = false;
  locationSubs: any[] = [];
  userListData: any[] = [];
  constructor(public dialogRef: MatDialogRef<EditGeofencePopup>, dialog: MatDialog, @Inject(MAT_DIALOG_DATA) public data: any,
  private userUpdateService: UserUpdateService, private toaster: ToastrService,
    private _logger: LoggerService, private formBuilder: FormBuilder, private fb: FormBuilder,
  public _appContext: ContextService,private _api: TrackerApiService,
  private _location: LocationEventService, private mapsAPILoader?: MapsAPILoader) {
     this.userListData = data?.userListData || []; 
      this.editGeofenceForm = this.fb.group({
      name: ['', Validators.required],
      address: ['', Validators.required],
      lat:[null, Validators.required],
      lon: [null, Validators.required],
      // centre: this.fb.group({
      //   lat: ['', Validators.required],
      //   lon: ['', Validators.required]
      // }),
      radius: ['', Validators.required],
      visible: [''],
      active: [''],
      gfUsers: this.fb.array([]),
    });
    
     }



  ngOnInit(): void {
  this.userUpdateService.userAdded$.subscribe(user => {
    if (user) {
      console.log('[Popup] New user received from socket:', user);

      // ✅ Check if user already exists
      const exists = this.riderList.find(r => r.userUUID === user.userUUID);
      if (!exists) {
        // Add to riderList so dropdown updates
        this.riderList.push(user);

        // Also maintain usersList map (like in parent)
        this.usersList[user.userUUID] = {
          ...user,
          uniqName: user.userUUID.split('User:')[1]
        };

        // Optional: auto-subscribe to location
        this._location.userRoomSubscribe(user.userUUID).subscribe(this.updateUserLocation.bind(this));

        // Update member count
        this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);

        // ✅ Trigger change detection so Angular updates template
        // (important if using OnPush strategy or dialog)
        setTimeout(() => {}, 0);
      }
    }
  });
    this.geofenceData = this.data.geofence;
    this.geofenceIndex = this.data.index;

    console.log("Geofence data received in popup:", this.geofenceData);
      this.addInput();
    // Initialize the list and default visibility
    this._appContext.geoFenceList.forEach(item => {
      if (item.visible === undefined) {
        item.visible = true;
      }
    });

    this.gfListData = this._appContext.geoFenceList;
    this.mapsAPILoader.load().then(() => {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition((position) => {
        
          this.currentPosition = position;
        
          const OFFSET = 0.1;
          const bounds = new google.maps.LatLngBounds(
            new google.maps.LatLng(this.currentPosition?.coords?.latitude - OFFSET, this.currentPosition?.coords?.longitude - OFFSET), // Southwest
            new google.maps.LatLng(this.currentPosition?.coords?.latitude + OFFSET, this.currentPosition?.coords?.longitude + OFFSET)  // Northeast
          );
          this.autocompleteOptions = {
            location: new google.maps.LatLng(
                this.currentPosition?.coords?.latitude,
                this.currentPosition?.coords?.longitude
            ),
            radius: 60000, // 60 km bias toward user's location
            bounds: bounds,
            strictBounds: false, // Bias results without strict restrictions
            // types: ["geocode"], // Prioritize addresses and places
          // componentRestrictions: { country: "IN" }, // Restrict results to a specific country (optional)
          };
        

        })
      }

      });
 
  // 🛠️ Patch basic values including `comAddr`
  this.editGeofenceForm.patchValue({
    name: this.geofenceData.name,
    address: this.geofenceData?.centre?.addr || '',
    lat: this.geofenceData?.centre?.lat || null,
    lon: this.geofenceData?.centre?.lon || null,
    radius: this.geofenceData.radius,
    visible: this.geofenceData.visible === true || this.geofenceData.visible === 'true',
    active: this.geofenceData.active === true || this.geofenceData.active === 'true',
  });

  // 🛠️ Update internal address reference
  this.currentAddres = {
   addr: this.geofenceData?.centre?.addr ?? '',  // <- retain original
  lat: this.geofenceData?.centre?.lat ?? null,
  lon: this.geofenceData?.centre?.lon ?? null
  };

  
  // 👥 Patch gfUsers (clear then re-add)
  // this.gfUsers.clear();

  // if (Array.isArray(this.geofenceData.gfUsers)) {
  //   this.geofenceData.gfUsers.forEach((user: any) => {
  //     this.gfUsers.push(this.fb.group({
  //       riderName: [user.userUUID, Validators.required],
  //       distanceUnit: [user.distanceUnit.toUpperCase(), Validators.required],
  //       distance: [user.distance, Validators.required],
  //     }));
  //   });
  // }

  // 🛠️ Patch gfUsers array
  this.gfUsers.clear();
  this.geofenceData.gfUsers?.forEach((user: any) => {
    this.gfUsers.push(
      this.fb.group({
        riderName: [user.userUUID, Validators.required],
        distanceUnit: [user.distanceUnit?.toUpperCase() || '', Validators.required],
        distance: [+user.distance || '', Validators.required]
      })
    );
  });

  // 📡 Fetch users for dropdown
  // this._api.getAllUsers().subscribe((users) => {
  //   const userList = users['data'];
  //   this.riderList = userList;

  //   userList.forEach(user => {
  //     this.usersList[user.userUUID] = {
  //       ...user,
  //       uniqName: user.userUUID.split('User:')[1]
  //     };
  //     this._location.userRoomSubscribe(user.userUUID).subscribe(this.updateUserLocation.bind(this));
  //   });

  //   this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);
  // });
  this.getRidersFun();
  }
  //get all user api function start
  getRidersFun(){
  if (!this.userListData || !Array.isArray(this.userListData) || this.userListData.length === 0) {
    console.warn("⚠️ No valid userListData available");
    return;
  }

  this.loading = true;

  // 🧹 Clear old socket subscriptions if they exist
  if (this.locationSubs && this.locationSubs.length) {
    this.locationSubs.forEach(sub => sub.unsubscribe());
    this.locationSubs = [];
  }

  const userList = this.userListData;

  // ✅ Maintain same variable names for compatibility
  this.riderList = userList;
  this.usersList = {};

  userList.forEach(user => {
    this.usersList[user.userUUID] = {
      ...user,
      uniqName: user.userUUID.split('User:')[1]
    };

    // ✅ Subscribe to user socket only once
    const sub = this._location.userRoomSubscribe(user.userUUID)
      .subscribe(this.updateUserLocation.bind(this));
    this.locationSubs.push(sub);
  });

  this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);
  this.loading = false;

  console.log(this.riderList, "✅ riderList processed from userListData");


  // this.loading = true;
  // // alert("Get all Users")
  // this._api.getAllUsers().subscribe((users) => {
  //   const userList = users['data'];
  //   this.riderList = userList;
  //     this.loading = false;
  //   userList.forEach(user => {
  //     this.usersList[user.userUUID] = {
  //       ...user,
  //       uniqName: user.userUUID.split('User:')[1]
  //     };
  //     this._location.userRoomSubscribe(user.userUUID).subscribe(this.updateUserLocation.bind(this));
  //   });

  //   this.MEMBERSCOUNT = String(Object.keys(this.usersList).length);
  // });
  }
  //get all user api function end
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

  @ViewChild("placesRef") placesRef : GooglePlaceDirective;
  handleAddressChange(address: any) {
  if (!address) return;

  this.noAddressFound = false;
  this.finaladdrshow = false; // Hide "please select" message

  const addr = address.name ? address.name + ',' : '';
  const final = addr + address.formatted_address;

  this.currentAddres = {
    addr: final,
    lat: address.geometry.location.lat(),
    lon: address.geometry.location.lng()
  };

  this.editGeofenceForm.controls['address'].setValue(final);
  this.editGeofenceForm.controls['lat'].setValue(this.currentAddres.lat.toString());
  this.editGeofenceForm.controls['lon'].setValue(this.currentAddres.lon.toString());

  // if (this.placesRef) this.placesRef.reset();
}
  handleInputChange(input: any,placesRef: any): void {
    console.log("handleInputChange")
    this.finaladdrshow = true;
    this.query = input.target.value;
    if(placesRef?.place != undefined){
    }
  
    if(this.currentAddres.addr == this.editGeofenceForm.value.address){
      console.log("match")
      this.finaladdrshow = false;
    }else{
      console.log("not match")
        if (input.isTrusted) {
        this.triggerDropdown();
        }
      
    }
    
  }
// handleInputChange(event: any) {
//   const inputValue = event.target.value;

//   // Reset selected address if user types anything
//   this.currentAddres.addr = null;

//   // Show "Please select from list" only if user typed something
//   if (inputValue && inputValue.trim() !== '') {
//     this.finaladdrshow = true;
//   } else {
//     // Hide the message if field is empty
//     this.finaladdrshow = false;
//   }
// }

  updateUserLocation(location: any) {
    this.usersList[location.userUUID].lastLoc = location?.lastLoc;
    this.usersList[location.userUUID].currentTS = location?.currentTS;
  }
  saveChanges() {
    // optionally emit or send to API
    this.dialogRef.close(this.geofenceData); // send updated data back

    console.log('OnSAVE', this.geofenceData);

  }
  getSelectedRiderNames(): string[] {
    return this.gfUsers.controls
      .map(group => group.get('riderName')?.value)
      .filter((uuid: string) => !!uuid);
  }

getAvailableRiders(index: number): any[] {
  const selectedUUIDs = this.getSelectedRiderNames();
  const currentUUID = this.gfUsers.at(index).get('riderName')?.value;

  return this.riderList.filter(rider =>
    rider.userUUID === currentUUID || !selectedUUIDs.includes(rider.userUUID)
  );
}
  isAddDisabled(): boolean {
    const selected = this.getSelectedRiderNames();
    return selected.length >= this.riderList.length;
  }

  get gfUsers(): FormArray {
    return this.editGeofenceForm.get('gfUsers') as FormArray;
  }
  newInputGroup(): FormGroup {
    return this.fb.group({
      riderName: ['', Validators.required],
      distanceUnit: ['', Validators.required],
      distance: ['', Validators.required],
    });
  }
  addInput(): void {
    this.gfUsers.push(this.newInputGroup());
  }
  removeInput(index: number): void {
    this.gfUsers.removeAt(index);
  }
  mustBeTrueValidator(control: FormControl) {
    return control.value === true ? null : { mustBeTrue: true };
  }
  // @ViewChild("placesRef") placesRef: GooglePlaceDirective;
  // handleAddressChange1(address: any) {
  //   // alert("address change")

  //   console.log(address, "address event received")
  //   let addr = address?.name ? address?.name + ',' : '';
  //   let final = addr + address.formatted_address;
  //   this.currentAddres.addr = final;
  //   this.currentAddres.lat = address.geometry.location.lat();
  //   this.currentAddres.lon = address.geometry.location.lng();
  //   console.log(this.currentAddres, "current address")
  //   // console.log(address, "address event received");


  // }
  onUpdate(): void {
  if (this.editGeofenceForm.valid) {
    const formValue = this.editGeofenceForm.value;

    const updatedFence = {
      ...this.geofenceData,
      name: formValue.name,
      centre: {
        addr: this.currentAddres.addr || this.geofenceData.centre?.addr,
        lat: this.currentAddres.lat || this.geofenceData.centre?.lat,
        lon: this.currentAddres.lon || this.geofenceData.centre?.lon,
      },
      radius: +formValue.radius,
      visible: formValue.visible,
      active: formValue.active,
      gfUsers: formValue.gfUsers.map((user: any) => ({
        userUUID: user.riderName,
        distanceUnit: user.distanceUnit.toLowerCase(),
        distance: +user.distance
      }))
    };

    this.dialogRef.close(updatedFence); // 🔁 Send back updated data
  } else {
    this.editGeofenceForm.markAllAsTouched();
  }
}


}


//edit geofence end