import { Component, ElementRef, HostListener, OnInit,QueryList,ViewChild, ViewChildren } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ApiService } from '../service/api.service';
import { TrackerApiService } from '../service/tracker-api.service';
import { ContextService } from '../service/context.service';
import {MatButtonModule} from '@angular/material/button';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';
import { Observable, Subscription, firstValueFrom, of } from 'rxjs';
// import { Observable, interval } from 'rxjs';
import {catchError, map, startWith} from 'rxjs/operators';
import { EventService } from '../service/event.service';
import { ActivatedRoute, Router } from '@angular/router';
import { LocationEventService } from '../service/tracker-location.service';
import { MapsAPILoader } from '@agm/core';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { CompanyAddressPopup, CompanySettingsPopup } from '../map-navbar/map-navbar.component';
import { MapService, OtpPopup } from '../map/map.component';
import { LoggerService } from '../service/logger/logger.service';
import { HttpClient } from '@angular/common/http';
import { ContentPopupComponent } from '../content-popup/content-popup.component';
import { data } from 'jquery';
 
@Component({
  selector: 'app-task-management',
  templateUrl: './task-management.component.html',
  styleUrls: ['./task-management.component.scss'],
  
})
export class TaskManagementComponent implements OnInit {
  assignTaskForm: FormGroup;
  selectedTaskForm: FormGroup;
  currentAddres ={addr:null,lat:null,lon:null};
  currentAddrespickup = {addr:null,lat:null,lon:null};
  currentTaskId;
  currentIndex;
  emailForm: FormGroup;
  mobileForm: FormGroup;
  toppings = new FormControl('');
  taskAssignupdateShow:boolean = false;
  filterStatusInMobileShow:boolean = false;
  selectRiderInMobileShow:boolean = false;
  moreOptionsInMobileShow:boolean = false;
  panelOpenState:boolean = true;
  createTaskShow:boolean = false;
  allSelected=false;
  selectedfinalpickupaddressValue:any;
  @ViewChild('select') select: MatSelect;
  option: string[] = ['001', '002', '003'];
  option1: string[] = ["9182373745","1234567890", "7755443322"];
  option2: string[] = ['venu@gmail.com', 'samee@gmail.com', 'manoj@gmail.com'];
  filteredOptions: Observable<string[]>;
  myControl = new FormControl();
  filteredOptions1: Observable<string[]>;
  myControl1 = new FormControl();
  filteredOptions2: Observable<string[]>;
  myControl2 = new FormControl();
  gloabalGroupControl = new FormControl();
  taskallUsersData = [];
  globalallUsersData = [];
  allTaskData = [];
  loading:boolean = false;
  filterTaskStatusSelected;
  taskStatus = [
    {id:-1,title:"unassigned"},
    {id:0, title:"Assigned" },
    {id:1, title:"Accepted" },
    {id:3, title:"Inprogress" },
    {id:2, title:"Completed" },
    {id:4, title:"Canceled"}
  ]
  // selectGroup = ['Team 1', 'Team 2', 'Team 3', 'Team 4', 'Team 5']
  userFilter: any = { orderId: '',custEmail:'',custMob:'',taskerId:''};
  allEventsData = [];
  eventData;
  paramsSubscription : Subscription;
  updatetaskdata: any;
  autocompleteOptions;
  query: string = '';
  finaladdrshow:boolean = false;
  noAddressFound: boolean = false;
  assignedData:any = [];
  acceptedData:any = [];
  inProgressData:any = [];
  completedData:any = [];
  rejectedData:any = [];
  unassignData:any = [];
  canceledData:any = [];
  currentTabIndex:number = 0;
  auditCountData:any =[];
  pickupCurrentLocation;
  showPredefined: boolean;
  finaladdrshowpickup: boolean;
  noAddressFoundpickup: boolean;
  autocompleteDisabled: boolean;
showRejectedTaskList = true;
rejectedDataView: any[] = [];
  audioPathNotification = '../../assets/audio/filling-your-inbox.ogg';
  private audioNotification = new Audio();
  private stopTimeout: any;
usersLoaded = false;
  @ViewChild('placesRef') placesRef!: any;
  @ViewChild('placesRef1') placesRef1!: any;
  @ViewChild('addressInput') addressInput!: ElementRef<HTMLInputElement>;
  @ViewChild('pickupInput') pickupInput!: ElementRef<HTMLInputElement>;
  @ViewChildren('tabLabel') tabLabels!: QueryList<ElementRef>;

@ViewChildren('taskRow') taskRows!: QueryList<ElementRef>;

highlightTaskId: string | null = null;
  isLocationDenied: boolean;
  dismissedRejectedIds = new Set<string>();
  constructor(private toastr: ToastrService,public _appContext?: ContextService,private apiService?:ApiService,
    private _api?: TrackerApiService, private formBuilder?: FormBuilder, private _event?: EventService,
    private activatedRoute? : ActivatedRoute,private trackerEventLocation?: LocationEventService,
    private mapsAPILoader?: MapsAPILoader, public dialog?: MatDialog,private _logger?: LoggerService,
    private mapService?: MapService,private http?:HttpClient,private router?:Router) { }

  ngOnInit() {
    
    this.paramsSubscription = this.activatedRoute.params.subscribe( params => {
      this.dismissedRejectedIds.clear();
      console.log(this._appContext.eventData,"this._appContext.eventData")
      this.taskAssignForm();
        if(this._appContext?.currentUser != undefined && this._appContext.eventData == null){
          this.loading = true;
          this._api.getAllEvents().subscribe((res:any)=>{
            this.loading = false;
            this._logger.info("UI","task-management get all events api",res);
            console.log(res,"res all events check")
            this.allEventsData = res?.data;
            this.eventData = res?.data[0];
            this._appContext.eventData = res?.data[0];
            // this.allTaskDetails(this.taskStatus[1]);
            this.gloabalGroupControl.setValue(res?.data[0]);
            this.assignTaskForm.get('selectGroup').setValue(res?.data[0]);
            this.selectedTaskForm.get('selectedStatus').setValue(this.taskStatus[1]);
            this.getAllusersBasedOnEventId(this.eventData,'taskdata');
            // this._api?.joinEvent(this.eventData?.eventUUID).subscribe((res:any)=>{
            //   console.log(res,"cureent details");
            //   this._appContext.eventData.eventData = res['eventData'];
            //   this._appContext.eventData.eventToken = res['token'] 
            //   localStorage.setItem("trackereventtoken",res['eventData']['token']);
            // })
           
          },err=>{
            this.loading = false;
            this.toastr.error(err?.error?.message)
            this._logger.error("UI","get all events err task-management comp",err);
          });
        }else{
          this.loading = true;
          this._api.getAllEvents().subscribe((res:any)=>{
            this.loading = false;
            this._logger.info("UI","task-management get all events api",res);
            this.allEventsData = res?.data;
            const index = this.allEventsData.findIndex(user => user.eventName === this._appContext.eventData?.eventName);
            this.eventData = res?.data[index];
            this._appContext.eventData = res?.data[index];
            // this._appContext.eventData = res?.eventList;
            // this.allTaskDetails(this.taskStatus[1]);
            this.gloabalGroupControl.setValue(this.eventData);
            this.assignTaskForm.get('selectGroup').setValue(this.eventData);
            this.selectedTaskForm.get('selectedStatus').setValue(this.taskStatus[1]);
            this.getAllusersBasedOnEventId(this.eventData,'taskdata')
            // this._api?.joinEvent(this.eventData?.eventUUID).subscribe((res:any)=>{
            //   console.log(res,"cureent details");
            //   this._appContext.eventData.eventData = res['eventData'];
            //   this._appContext.eventData.eventToken = res['token'] 
            //   localStorage.setItem("trackereventtoken",res['eventData']['token']);
            // })
           
          },err=>{
            this.loading = false;
            this.toastr.error(err?.error?.message)
            this._logger.error("UI","get all events err task-management comp",err);
          });
          
         
        }
     
      // })
     
      // this._api.getAllUsers(this._appContext.eventData?.eventUUID).subscribe((users) => {
      // let user = users['usersData'];
      // for(let i = 0; i < user?.length;i++){
      //   if(this._appContext?.eventData?.eventCreator === user[i]?.userUUID){
  
      //   }else{
      //     this.allUsersData.push(user[i]);
      //     this.allUsersData['selected'] = false;
      //   }
      // console.log(this.allUsersData,this._appContext,"app");
      
      // }
      
  
      // })
      //get nearest places with user allowed or denied location
// this.mapsAPILoader.load().then(() => {
//   if ("geolocation" in navigator) {
//     navigator.geolocation.getCurrentPosition(
//       (position) => {
//         // ✅ User allowed location
//         this.initializeLocation(position.coords.latitude, position.coords.longitude);
       
       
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
    
      this.filteredOptions = this.myControl.valueChanges
      .pipe(
        startWith(''),
        map(value => this._filter(value))
      );
      this.filteredOptions1 = this.myControl1.valueChanges
      .pipe(
        startWith(''),
        map(value => this._filter1(value))
      );
      this.filteredOptions2 = this.myControl2.valueChanges
      .pipe(
        startWith(''),
        map(value => this._filter2(value))
      );
    
    });

  
   // Initialize on first load (active index = 0)
   this.onTabChange(0);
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
  // this._event.connectionStatusSubject.subscribe((status) => {
  //   console.log("Socket status changed:", status);
  //   this.eventstatus = status; // Update status in the component
  //   if (this.eventstatus === "connected" && this.firstReload) {
  //     this.getTaskData();
  //   }
  // });
  // this.locservice.connectionStatusSubject.subscribe((status) => {
  //   console.log("Socket status changed:", status);
  //   this.locstatus = status; // Update status in the component
  //   // if(this.eventstatus === "connected" && this.firstReload){
  //   //  this.getTaskData();
  //   // }
  // });

  document.addEventListener("visibilitychange", this.handleVisibilityChange);

  }
  handleVisibilityChange = () => {
    if (this.router.url.includes('/taskManagement')) {
    if (document.hidden) {
      console.log("🔒 User locked the phone or switched apps");
      
    } else {
      console.log("🔒 User un locked the phone or switched apps");
      this.getalltasktabchange();
    }
  }
  };
  getalltasktabchange(){
    let type = 'taskdata';
    this._api.getAllUsersForEvent().subscribe((users:any) => {
      this._logger.info("UI","task-management getAllUsersForEvent Api call",users);
      let user = [];
      for(let i = 0; i < users?.data?.length;i++){
        // i will need to check userEventsSubscribe function
        console.log(this._appContext?.eventData,users?.data[i]?.userUUID,"match")
        let udata = { eventId: this._appContext.eventData['eventUUID'],userId:users['data'][i]['userUUID'], userUUID: users['data'][i]['userUUID'],
        eventName: this._appContext.eventData['eventName'], userName: users['data'][i]['userName'], source: "web" };
        // this._logger.info("UI","task-management userEventsSubscribe",udata);
       this._event.userEventsSubscribe(udata);
      // this.trackerEventLocation.userEventsSubscribe(udata);
        if(this._appContext?.eventData?.eventCreator == users?.data[i]?.userUUID){


        }else{
          let taskri = users?.data[i];
          taskri['selected'] = false;
          user.push(taskri)
         
          // this.taskallUsersData.push(user[i]);
          // console.log(user[i],"user[i]")
          // this.allUsersData['selected'] = false;

        }
      // console.log(this.taskallUsersData,"report all users");
      
      }
      // this.selectedTaskForm.get('selectedStatus').setValue(this.taskStatus[0]);
      if(type === 'global'){
        // this.assignTaskForm.get('selectGroup').setValue(data);
        this.globalallUsersData = user;
        this.taskallUsersData = user;
      }else{
        // this.gloabalGroupControl.setValue(data);
        this.globalallUsersData = user;
        this.taskallUsersData = user;
        console.log(this.taskallUsersData,"taskallUsersData");
        this.allTaskDetails(this.taskStatus[0]);
       console.log(this.taskallUsersData, "taskStatus info")
      }
      
      
      })
 
     
  }
  ngOnDestroy() {
    console.log("Component will be destroyed");
    this.paramsSubscription.unsubscribe();
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
  }
  onTabChange(index: number) {
    this.currentTabIndex = index;
    const tabLabels = document.querySelectorAll('.mat-tab-label');
  
    tabLabels.forEach(label => {
      label.classList.remove('before-active', 'after-active');
    });
  
    if (index > 0 && tabLabels[index - 1]) {
      tabLabels[index - 1].classList.add('before-active');
    }
  
    if (index < tabLabels.length - 1 && tabLabels[index + 1]) {
      tabLabels[index + 1].classList.add('after-active');
    }
   
    if(index == 0){
      this.allTaskData = this.assignedData;
    }
    if(index == 1){
      this.allTaskData = this.acceptedData;
    }
    if(index == 2){
      this.allTaskData = this.inProgressData;
    }
    if(index == 3){
      this.allTaskData = this.completedData;
    }
    if(index == 4){
      console.log(this.unassignData,"rejected")
      this.allTaskData = this.unassignData;
      // delete this.userFilter?.taskerId;
    }
    if(index == 5){
      console.log(this.rejectedData,"rejected")
      this.allTaskData = this.rejectedData;
      // delete this.userFilter?.taskerId;
    }
    if(index == 6){
      console.log(this.canceledData,"this.canceledData");
      this.allTaskData = this.canceledData;
    }
    
    if (index == 4) {
      delete this.userFilter?.taskerId;
      // this.userFilter['prevTaskerId'] = '';
    } 
    else {
      // delete this.userFilter['prevTaskerId'];
      if(index == 6){
        this.userFilter['prevTasker'] = '';
        delete this.userFilter['taskerId'];
      }else{

     
      this.userFilter['taskerId'] = '';
      delete this.userFilter['prevTasker'];
    }
    }
  
  }
  
  ngAfterViewInit() {
    this.onTabChange(0);
  }

 
//reject task list start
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
  if (!taskerId || !this.taskallUsersData?.length) {
    return 'Unknown User';
  }

  const user = this.taskallUsersData.find(u => {
    const uuid = u?.userUUID?.includes(':')
      ? u.userUUID.split(':')[1]
      : u?.userUUID;

    return uuid === taskerId;
  });

  return user?.userName || 'Unknown User';
}



// closeRejectedList(item: any) {
//   this.rejectedDataView = this.rejectedDataView
//     .filter(t => t.taskId !== item.taskId);
// }
closeRejectedList(item) {
  this.dismissedRejectedIds ??= new Set();
  this.dismissedRejectedIds.add(item.taskId);
  this.rejectedDataView = this.rejectedDataView.filter(t => t.taskId !== item.taskId);
  // this.rejectedDataView = [...this.rejectedData];
}
scrollToTask(item: any) {
  this.createTaskShow = false;
  if(this.currentTabIndex !=5){
    this.onTabChange(5);
  }
 

  setTimeout(() => {
    this.highlightTaskId = item?.taskId;
    const element = this.taskRows.find(row =>
      row.nativeElement.getAttribute('data-taskid') === item?.taskId
    );

    if (element) {
      element.nativeElement.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    }
  }, 100); // wait for DOM update

  // remove highlight after 3 seconds
  setTimeout(() => {
    this.highlightTaskId = null;
    this.closeRejectedList(item);
  }, 3000);
}

//reject task list end

   //near by locations
  //  initializeLocation(lat: number, lng: number) {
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

  // getLocationFromIP(type) {
  //   this.http.get("https://ipapi.co/json/").subscribe({
  //     next: (res: any) => {
  //       console.log(res,"res location")
  //       if (res && res.latitude && res.longitude) {
  //         if(type === 'pickup'){
  //           this.mapService.getGeoLocation({ lat: res.latitude, lng: res.longitude })
  //           .pipe(catchError(() => of('')))
  //           .subscribe(address => {
  //            console.log(address,"address checking")
  //            this.pickupCurrentLocation = {
  //             lat:res.latitude,
  //             lon:res.longitude,
  //             address:address
  //           }
  //           this.currentAddrespickup = {
  //             lat:res.latitude,
  //             lon:res.longitude,
  //             addr:address
  //           }
  //           console.log(this.pickupCurrentLocation,"pickupCurrentLocation")
  //           this.assignTaskForm.get('pickupaddress')?.setValue( this.pickupCurrentLocation?.address);
  //           this.showPredefined = false;
  //           this.noAddressFoundpickup = false;
  //           this.finaladdrshowpickup = false;

  //           });
          
  //         }else{
  //         this.initializeLocation(res.latitude, res.longitude);
  //       }
  //       } else {
  //         console.warn("IP location not available");
  //       }
  //     },
  //     error: (err) => {
  //       console.error("Failed to get IP location:", err);
  //     }
  //   });
  // }
 
  // pickupCurrentLoc() {
  //   // Trigger immediately (non-blocking)
  //   this.mapsAPILoader.load().then(() => {
  
  //     if (!("geolocation" in navigator)) {
  //       this.getLocationFromIP('pickup');
  //       return;
  //     }
  
  //     navigator.geolocation.getCurrentPosition(
  
  //       async (position) => {
  //         console.log(position, "position checking");
  
  //         const address = await firstValueFrom(
  //           this.mapService.getGeoLocation({
  //             lat: position.coords.latitude,
  //             lng: position.coords.longitude
  //           }).pipe(catchError(() => of('')))
  //         );
  
  //         // Update ONLY if user has not typed already
  //         if (!this.assignTaskForm.get('pickupaddress')?.value) {
  
  //           this.pickupCurrentLocation = {
  //             lat: position.coords.latitude,
  //             lon: position.coords.longitude,
  //             address
  //           };
  
  //           this.currentAddrespickup = {
  //             lat: position.coords.latitude,
  //             lon: position.coords.longitude,
  //             addr: address
  //           };
  
  //           this.assignTaskForm
  //             .get('pickupaddress')
  //             ?.setValue(address);
  
  //           this.showPredefined = false;
  //           this.noAddressFoundpickup = false;
  //           this.finaladdrshowpickup = false;
  //         }
  //       },
  
  //       (error) => {
  //         console.warn('Geolocation error:', error.code);
  
  //         // 🚫 fallback ONLY if user denied
  //         if (error.code === error.PERMISSION_DENIED) {
  //           this.getLocationFromIP('pickup');
  //         }
  //       },
  
  //       {
  //         enableHighAccuracy: true
  //         // ❌ no timeout here
  //       }
  //     );
  //   });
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
        this.initializeLocation(position.coords.latitude, position.coords.longitude);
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
  
  // pickupCurrentLoc() {
  //   this.loading = true;
  //   this.mapsAPILoader.load().then(() => {
  
  //     // If browser does not support geolocation
  //     if (!("geolocation" in navigator)) {
  //       this.isLocationDenied = true;
  //       this.loading = false;
  //       return;
  //     }
  
  //     // If already denied earlier, block
  //     if (this.isLocationDenied) {
  //       this.loading = false;
  //       return;
  //     }
  
  //     navigator.geolocation.getCurrentPosition(
  //       async (pos) => {
  
  //         this.isLocationDenied = false; // permission allowed
  
  //         const address = await firstValueFrom(
  //           this.mapService.getGeoLocation({
  //             lat: pos.coords.latitude,
  //             lng: pos.coords.longitude
  //           }).pipe(catchError(() => of('')))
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
  //           this.loading = false;
  //           this.showPredefined = false;
  //           this.noAddressFoundpickup = false;
  //           this.finaladdrshowpickup = false;
  //         }
  //       },
  //       (error) => {
  //         this.loading = false;
  //         console.warn('Geolocation error:', error.code);
  
  //         if (error.code === error.PERMISSION_DENIED) {
  //           this.isLocationDenied = true; // 🚫 mark denied
  //         }
  //       },
  //       { enableHighAccuracy: true }
  //     );
  
  //   });
  // }
  pickupCurrentLoc() {
    this.loading = true;
  
    // ⏱ fallback: stop loader if too long
    const loaderTimeout = setTimeout(() => {
      if (this.loading) {
        this.loading = false;
        console.warn('Location is taking too long');
        this.toastr?.warning('Fetching location is taking longer than expected');
      }
    }, 10000);
  
    this.mapsAPILoader.load().then(() => {
  
      // ❌ Geolocation not supported
      if (!('geolocation' in navigator)) {
        this.isLocationDenied = true;
        this.loading = false;
        clearTimeout(loaderTimeout);
        return;
      }
  
      // ❌ Already denied earlier
      if (this.isLocationDenied) {
        this.loading = false;
        clearTimeout(loaderTimeout);
        return;
      }
  
      // ✅ COMMON FUNCTION (avoid duplicate code)
      const setPickupLocation = async (pos: GeolocationPosition) => {
        try {
          const address = await firstValueFrom(
            this.mapService.getGeoLocation({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude
            }).pipe(catchError(() => of('')))
          );
  
          // Only update if empty
          if (!this.assignTaskForm.get('pickupaddress')?.value) {
            this.pickupCurrentLocation = {
              lat: pos.coords.latitude,
              lon: pos.coords.longitude,
              address
            };
  
            this.currentAddrespickup = {
              lat: pos.coords.latitude,
              lon: pos.coords.longitude,
              addr: address
            };
  
            this.assignTaskForm.get('pickupaddress')?.setValue(address);
          }
  
        } catch (err) {
          console.error('Geo address error:', err);
        } finally {
          this.loading = false;
          clearTimeout(loaderTimeout);
  
          this.showPredefined = false;
          this.noAddressFoundpickup = false;
          this.finaladdrshowpickup = false;
        }
      };
  
      // 🚀 1. FAST (cached location)
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          this.isLocationDenied = false;
          setPickupLocation(pos);
        },
        () => {},
        {
          enableHighAccuracy: false,   // ⚡ fast
          maximumAge: 60000,           // use cached (1 min)
          timeout: 5000
        }
      );
  
      // 🎯 2. ACCURATE (background update)
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          this.isLocationDenied = false;
          setPickupLocation(pos);
        },
        (error) => {
          console.warn('Geolocation error:', error.code);
  
          this.loading = false;
          clearTimeout(loaderTimeout);
  
          if (error.code === error.PERMISSION_DENIED) {
            this.isLocationDenied = true;
          }
        },
        {
          enableHighAccuracy: true,  // 🎯 accurate
          timeout: 10000
        }
      );
  
    });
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
  
//company config address start
companyaddressPopupFun(){
  // this.dialog.open(CompanyAddressPopup,
  //   {
  //     width:'600px',
  //     height:'500px',
  //     panelClass: 'customer-address-popup', 
  //   });
  let dialogRef = this.dialog.open(CompanySettingsPopup,
    {
      width:'600px',
      height:'500px',
      // disableClose: true, // 🚫 Prevent outside click and ESC close
      // backdropClass: 'custom-dialog-backdrop', // Optional: style backdrop
     
      panelClass: 'customer-settings-popup', 
    });
    dialogRef.afterClosed().subscribe((result:any) => {
      if(result?.events == 'submit'){
      //  this.getcompanyDetails();
       this.getaddressdetails();
       
      }
      })
}

//config config address end
   
   //config config address end
  getAllusersBasedOnEventId(data,type){
    console.log(data,"event data checking")
    this._logger.info("UI","task-management getAllusersBasedOnEventId request Input",data);
      this._api?.joinEvent(data?.eventUUID).subscribe((res:any)=>{
        const {
          token,
          ...safeUserData
        } = res?.data?.userData || {};
  
        const {
          eventToken,
          ...safeData
        } = res?.data || {};
  
        const loggerPayload = {
          ...res,
          data: {
            ...safeData,
            userData: safeUserData
          }
        };
        this._logger.info("UI","task-management joinEvent API response",loggerPayload)
        this._event.disconnectSocketfromclient();
        this.trackerEventLocation.disconnectSocketfromclient();
        console.log(res,"cureent details");
        this.onTabChange(0);
        //this.eventData = res?.data['eventData'];
        //this._appContext.eventData = res?.data['eventData'];
        // this._appContext.eventData['eventToken'] = res['token']
        this.eventData = res?.data?.eventData;
        this._appContext.eventData = res?.data?.eventData;
      this._appContext.eventToken = res?.data?.eventToken; 
      this._appContext.currentUser = res?.data?.userData;
      this._appContext.currentUser['trackFrom'] = this._appContext.currentUser['trackFrom'] ? this._appContext.currentUser['trackFrom']:"Web App"
      // localStorage.setItem("trackertoken", this.appContext.currentUser?.token);
      // localStorage.setItem("trackereventtoken",res?.data?.eventToken);
      console.log(this._appContext,"this.appContext")
      this.trackerEventLocation.listeners(this._appContext.eventToken,this._appContext.currentUser?.trackFrom);
      this._event.init(this._appContext.eventToken); 
      // this._logger.loggerinit(localStorage.getItem("trackertoken"), { user: res?.data?.userData, eventData: this._appContext.eventData });
        localStorage.setItem("trackereventtoken",res?.data?.eventToken);
        let edata  = { eventId: this._appContext.eventData['eventUUID'], userUUID:this._appContext.currentUser.userUUID, userId: this._appContext.currentUser.userUUID, eventName:this._appContext.eventData['eventName'], userName: this._appContext.currentUser['userName'], source: "web" }
        this._logger.info("UI","task-management Event groupEventsSubscribe",edata);
        this._logger.info("UI","task-management Location groupEventsSubscribe",edata);  
        this._event.groupEventsSubscribe(edata);
           this.trackerEventLocation.groupEventsSubscribe(edata);
        this.getsocketListen();
        this._api.getAllUsersForEvent().subscribe((users:any) => {
          this._logger.info("UI","task-management getAllUsersForEvent Api call",users);
          let user = [];
          for(let i = 0; i < users?.data?.length;i++){
            // i will need to check userEventsSubscribe function
            console.log(this._appContext?.eventData,users?.data[i]?.userUUID,"match")
            let udata = { eventId: this._appContext.eventData['eventUUID'],userId:users['data'][i]['userUUID'], userUUID: users['data'][i]['userUUID'],
            eventName: this._appContext.eventData['eventName'], userName: users['data'][i]['userName'], source: "web" };
            // this._logger.info("UI","task-management userEventsSubscribe",udata);
           this._event.userEventsSubscribe(udata);
          // this.trackerEventLocation.userEventsSubscribe(udata);
            if(this._appContext?.eventData?.eventCreator == users?.data[i]?.userUUID){
              // this.mapsAPILoader.load().then(() => {
              //   if ('geolocation' in navigator) {
              //     navigator.geolocation.getCurrentPosition((position) => {
              //     this._logger.info("UI","task-management getCurrentPosition",position);
                  
              //       const OFFSET = 0.1;
              //       const bounds = new google.maps.LatLngBounds(
              //         new google.maps.LatLng(position?.coords?.latitude - OFFSET, position?.coords?.longitude - OFFSET), // Southwest
              //         new google.maps.LatLng(position?.coords?.latitude + OFFSET, position?.coords?.longitude + OFFSET)  // Northeast
              //       );
              //       this.autocompleteOptions = {
              //         location: new google.maps.LatLng(
              //             position?.coords?.latitude,
              //             position?.coords?.longitude
              //         ),
              //         radius: 60000, // 60 km bias toward user's location
              //         bounds: bounds,
              //         strictBounds: false, // Bias results without strict restrictions
              //         // types: ["geocode"], // Prioritize addresses and places
              //       // componentRestrictions: { country: "IN" }, // Restrict results to a specific country (optional)
              //       }
              //     })
              //     };
          
              //     })
              //get nearest places with user allowed or denied location
// this.mapsAPILoader.load().then(() => {
//   if ("geolocation" in navigator) {
//     navigator.geolocation.getCurrentPosition(
//       (position) => {
//         // ✅ User allowed location
//         this.initializeLocation(position.coords.latitude, position.coords.longitude);
        
       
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
            }else{
              let taskri = users?.data[i];
              taskri['selected'] = false;
              user.push(taskri)
             
              // this.taskallUsersData.push(user[i]);
              // console.log(user[i],"user[i]")
              // this.allUsersData['selected'] = false;
    
            }
          // console.log(this.taskallUsersData,"report all users");
          
          }
          this.selectedTaskForm.get('selectedStatus').setValue(this.taskStatus[0]);
          if(type === 'global'){
            this.assignTaskForm.get('selectGroup').setValue(data);
            this.globalallUsersData = user;
            this.taskallUsersData = user;
          }else{
            this.gloabalGroupControl.setValue(data);
            this.globalallUsersData = user;
            this.taskallUsersData = user;
            console.log(this.taskallUsersData,"taskallUsersData");
            this.allTaskDetails(this.taskStatus[0]);
           console.log(this.taskallUsersData, "taskStatus info")
          }
          
          
          })
        this.getaddressdetails();
   

      })
     
  }
//get config addresses data
getaddressdetails(){
  this._api.getaddressDetails().subscribe((res:any)=>{
    this._logger.info("UI","task-management getaddressDetails API",res);
    console.log(res,"get address")
    this._appContext.configAddress = res?.data;
    this.selectedfinalpickupaddressValue = this._appContext.configAddress.filter(option => option.primary == "true");
    this._appContext.selectedpickupaddressValue = this.selectedfinalpickupaddressValue[0];
    // console.log(this.selectedpickupaddressValue,"selectedValue")
    // this.assignTaskForm.get('pickAddr.addr')?.setValue(selectedValue);
    // this.assignTaskForm.get('pickAddr.lat')?.setValue(selectedValue?.lat);
    // this.assignTaskForm.get('pickAddr.lon')?.setValue(selectedValue?.lon);
    // console.log(this.assignTaskForm.value,"this.assignTaskForm.value")
    // this.assignTaskForm.controls['address'].setValue(final);
  },
  err=>{
    this.toastr.error(err?.error?.message);
    this._logger.error("UI","task-management getaddressDetails API error",err?.error);
  }
  )
 }
  getsocketListen(){
    // this._event.taskDetailsUpdated().subscribe((res:any)=>{
    //   this._logger.info("UI","task-management taskDetailsUpdated event",res);
    //   for (let i = 0; i < this.allTaskData?.length;i++) {
    //     // console.log(res,this.userListData[i],"match data")
    //         if(this.allTaskData[i]?.taskId == res?.taskId){
    //           console.log(this.allTaskData[i].custMob,"this.allTaskData[i].custMob")
    //           // this.allTaskData[i]['custAddr'] = res.custAddr;
    //               this.allTaskData[i]!.custAddr = res?.custAddr ? res?.custAddr :this.allTaskData[i].custAddr;
    //               this.allTaskData[i].custAddrLat = res?.custAddrLat ? res?.custAddrLat :this.allTaskData[i].custAddrLat;
    //               this.allTaskData[i].custAddrLon = res?.custAddrLon ? res?.custAddrLon :this.allTaskData[i].custAddrLon;
    //               this.allTaskData[i].custEmail = res?.custEmail ? res?.custEmail :this.allTaskData[i].custEmail;
    //               this.allTaskData[i].custMob = res?.custMob  ? res?.custMob :this.allTaskData[i].custMob;
    //               this.allTaskData[i].description = res?.description ? res?.description :this.allTaskData[i].description;
    //               this.allTaskData[i].updatedAt = res?.updatedAt ? res?.updatedAt :this.allTaskData[i].updatedAt;
    //               this.allTaskData[i].pickAddr = res?.pickAddr ? res?.pickAddr :this.allTaskData[i].pickAddr;
    //               this.allTaskData[i].pickAddrLat = res?.pickAddrLat ? res?.pickAddrLat :this.allTaskData[i].pickAddrLat;
    //               this.allTaskData[i].pickAddrLon = res?.pickAddrLon ? res?.pickAddrLon :this.allTaskData[i].pickAddrLon;
    //               console.log(this.allTaskData[i],"this.allTaskData[i]")
    //         }
    //       }

          
    // })
    this._event.taskDetailsUpdated().subscribe((res: any) => {
      this._logger.info("UI", "task-management taskDetailsUpdated event", res);
    
      // ✅ All task arrays
      const allArrays = [
        this.assignedData,
        this.acceptedData,
        this.inProgressData,
        this.completedData,
        this.rejectedData,
        this.canceledData,
        this.unassignData
      ];
    
      // 🔁 Loop all arrays
      allArrays.forEach(arr => {
        arr?.forEach(task => {
          if (task?.taskId === res?.taskId) {
    
            console.log(task.custMob, "before update");
    
            // ✅ Update only if value exists in response
            task.custAddr = res?.custAddr ?? task.custAddr;
            task.custAddrLat = res?.custAddrLat ?? task.custAddrLat;
            task.custAddrLon = res?.custAddrLon ?? task.custAddrLon;
            task.custEmail = res?.custEmail ?? task.custEmail;
            task.custMob = res?.custMob ?? task.custMob;
            task.description = res?.description ?? task.description;
            task.updatedAt = res?.updatedAt ?? task.updatedAt;
            task.pickAddr = res?.pickAddr ?? task.pickAddr;
            task.pickAddrLat = res?.pickAddrLat ?? task.pickAddrLat;
            task.pickAddrLon = res?.pickAddrLon ?? task.pickAddrLon;
    
            console.log(task, "after update");
          }
        });
      });
    
      // ✅ Refresh current tab UI
      this.refreshCurrentTabData();
    });
    this._event.taskUnassigned().subscribe((res:any)=>{
    
      if(res?.room === "event"){
        if(this.currentTabIndex == 0){
          if(res?.cTaskStatus == 0){
            for(let i = 0;i < this.assignedData?.length;i++){
              if(this.assignedData[i]?.taskId == res?.taskId){
                this.assignedData[i]['taskStatus'] = "-1";
                // const isoString = new Date().toISOString();
                // const utcTimestamp = new Date(isoString).getTime();
                this.assignedData[i]['taskClosedTime'] = res?.taskClosedTime;
                this.assignedData[i]['updatedAt'] = res?.updatedAt;
                this.assignedData[i]['prevTasker'] = res?.taskerId;
                this.unassignData.push(this.assignedData[i]);
                this.assignedData.splice(i,1);
              }
            }
            
          }
        }
        if(this.currentTabIndex == 1){
          if(res?.cTaskStatus == 1){
            for(let i = 0;i < this.acceptedData?.length;i++){
              if(this.acceptedData[i]?.taskId == res?.taskId){
                this.acceptedData[i]['taskStatus'] = "-1";
                // const isoString = new Date().toISOString();
                // const utcTimestamp = new Date(isoString).getTime();
                this.acceptedData[i]['taskClosedTime'] = res?.taskClosedTime;
                this.acceptedData[i]['updatedAt'] = res?.updatedAt;
                this.unassignData.push(this.acceptedData[i]);
                this.acceptedData.splice(i,1);
                
              }
            }
            
          }
        }
        
        if (this.currentTabIndex == 5) {

          if (res?.cTaskStatus == -2) {
        
            for (let i = 0; i < this.rejectedData?.length; i++) {
        
              if (this.rejectedData[i]?.taskId == res?.taskId) {
        
                this.rejectedData[i]['taskStatus'] = "-1";
                this.rejectedData[i]['taskClosedTime'] = res?.taskClosedTime;
                this.rejectedData[i]['updatedAt'] = res?.updatedAt;
        
                this.unassignData.push(this.rejectedData[i]);
        
                this.rejectedData.splice(i, 1);
        
                break; // ✅ IMPORTANT (stop loop after match)
              }
            }
        
            // ✅ Update view array
            if (this.rejectedDataView?.length) {
        
              const index1 = this.rejectedDataView.findIndex(
                item => item?.taskId === res?.taskId
              );
        
              if (index1 !== -1) {
                this.rejectedDataView.splice(index1, 1);
              }
            }
          }
        }
      }
    })
    this._event.taskReassigned().subscribe((res: any) => {

      if (res?.room === "event") {
    
        // ✅ Find index safely
        const index = this.unassignData.findIndex(
          item => item?.taskId === res?.taskId
        );
    
        if (index !== -1) {
    
          const item = this.unassignData[index];
    
          item.taskStatus = "-1";
          item.taskClosedTime = res?.taskClosedTime;
          item.updatedAt = res?.updatedAt;
    
          // ✅ Remove from list
          this.unassignData.splice(index, 1);
        }
    
        // ✅ Remove from rejected view
        if (this.rejectedDataView?.length) {
    
          const index1 = this.rejectedDataView.findIndex(
            item => item?.taskId === res?.taskId
          );
    
          if (index1 !== -1) {
            this.rejectedDataView.splice(index1, 1);
          }
        }
      }
    });
    
    this._event.taskStatusUpdated().subscribe((res:any)=>{
      this._logger.info("UI","task-management taskStatusUpdated event",res);
      console.log(res,"reciving res task update");
      // for (let i = 0; i < this.allTaskData?.length;i++) {
      //     // console.log(res,this.userListData[i],"match data")
            
      //         if(this.allTaskData[i]?.taskId == res?.taskId){
      //           console.log(this.allTaskData[i],res,"comparision")
      //           if(this.allTaskData[i]['taskStatus'] == res?.cTaskStatus){
                
      //             if(res?.taskStatus == 0){
      //               this.allTaskData[i]['taskStatus'] = res?.taskStatus;
      //               this.assignedData.push(this.allTaskData[i])
      //             }
      //             if(res?.taskStatus == 1){
      //               this.allTaskData[i]['taskStatus'] = res?.taskStatus;
      //               this.acceptedData.push(this.allTaskData[i])
      //             }
      //             if(res?.taskStatus == 2){
      //               this.allTaskData[i]['taskStatus'] = res?.taskStatus;
      //               this.completedData.push(this.allTaskData[i])
      //             }
      //             if(res?.taskStatus == 3){
      //               this.allTaskData[i]['taskStatus'] = res?.taskStatus;
      //               this.inProgressData.push(this.allTaskData[i])
      //             }
      //             if(res?.taskStatus == -1){
      //               this.allTaskData[i]['taskStatus'] = res?.taskStatus;
      //               this.rejectedData.push(this.allTaskData[i])
      //             }
      //           }else{
                  
      //           }
              
      //           // this.allTaskData.splice(i,1);
      //         }else{
               
      //           // if(this.allTaskData[i]?.taskStatus == res?.taskStatus){
      //           //   // this.allTaskDetails(res?.taskStatus);
      //           // }
      //         }
      // }

      // if(this.allTaskData?.length  == 0){
        // if(res?.taskStatus == 0){
        //   this.allTaskData[i]['taskStatus'] = res?.taskStatus;
        //   this.assignedData.push(this.allTaskData[i])
        // }

      if(res?.room == "event"){
        if(res?.taskStatus == 1){
          for(let i = 0;i < this.assignedData?.length;i++){
            if(this.assignedData[i]?.taskId == res?.taskId){
              this.assignedData[i]['taskStatus'] = "1";
              // const isoString = new Date().toISOString();
              // const utcTimestamp = new Date(isoString).getTime();
              this.assignedData[i]['taskAcceptedTime'] = res?.taskAcceptedTime;
              this.assignedData[i]['updatedAt'] = res?.updatedAt;
              this.acceptedData.push(this.assignedData[i]);
              this.assignedData.splice(i,1);
              
            }
          }
          
        }
        if(res?.taskStatus == 2){
          for(let i = 0;i < this.inProgressData?.length;i++){
            if(this.inProgressData[i]?.taskId == res?.taskId){
              this.inProgressData[i]['taskStatus'] = "2";
              // const isoString = new Date().toISOString();
              // const utcTimestamp = new Date(isoString).getTime();
              this.inProgressData[i]['taskCompletedTime'] = res?.taskCompletedTime;
              this.inProgressData[i]['updatedAt'] = res?.updatedAt;
              this.completedData.push(this.inProgressData[i]);
              console.log( this.completedData," this.completedData")
              this.inProgressData.splice(i,1);
            }
          }
        }
        if(res?.taskStatus == 3){
          for(let i = 0;i < this.acceptedData?.length;i++){
            if(this.acceptedData[i]?.taskId == res?.taskId){
              this.acceptedData[i]['taskStatus'] = "3";
              // const isoString = new Date().toISOString();
              // const utcTimestamp = new Date(isoString).getTime();
              this.acceptedData[i]['taskStartedTime'] = res?.taskStartedTime;
              this.acceptedData[i]['updatedAt'] = res?.updatedAt;
              this.inProgressData.push(this.acceptedData[i]);
              this.acceptedData.splice(i,1);
            }
          }
        }
        // if (Number(res?.taskStatus) === -2) {
        //   if (!Array.isArray(this.assignedData) || !this.assignedData.length) {
        //     console.warn('⚠️ assignedData empty');
        //     this._logger.info("UI", "assignedData empty when socket task rejection received", {
        //       taskId: res?.taskId,
        //       eventUUID: this.eventData?.eventUUID
        //     });
        //     return;
        //   }
        //   for (let i = 0; i < this.assignedData.length; i++) {
        //     if (this.assignedData[i]?.taskId === res?.taskId) {
        //       const rejectedTask = {
        //         ...this.assignedData[i],
        //         taskStatus: -2,
        //         taskRejectedTime: res?.taskRejectedTime || new Date().toISOString(),
        //         updatedAt: res?.updatedAt || new Date().toISOString(),
        //         userName: this.getUserNameByTaskerId(
        //           this.assignedData[i].taskerId
        //         ),
        //         source: 'socket'
        //       };

        //       // 🔒 DUPLICATE CHECK (API + SOCKET SAFE)
        //       const exists = this.rejectedData.some(
        //         t => t?.taskId === rejectedTask?.taskId
        //       );

        //       if (!exists) {

        //         // 🔥 ADD ONLY NEW SOCKET RECORD ON TOP
        //         this.rejectedData.unshift(rejectedTask);

        //         // 🔁 UI COPY (IMPORTANT)
        //         this.rejectedDataView = [...this.rejectedData];
        //         this.showRejectedTaskList = true;

        //         // 🔔 SOUND
        //         this.playNotificationSound();

        //         // ✅ TOASTR
        //         this.toastr.success(
        //           `${rejectedTask.userName} - task rejected`
        //         );
        //         // 📝 LOG with LoggerService
        //         this._logger.info("Task Management Component Rejected Task", "Socket rejected task added", {
        //           eventUUID: this.eventData?.eventUUID,
        //           taskId: rejectedTask.taskId,
        //           taskerId: rejectedTask.taskerId,
        //           userName: rejectedTask.userName,
        //           source: rejectedTask.source,
        //         });
        //       } else {
        //         console.warn(
        //           '⚠️ Duplicate rejected task ignored:',
        //           rejectedTask.taskId
        //         );
        //         // 📝 LOG duplicate warning
        //         this._logger.debug("Task Management Component Rejected Task", "Duplicate rejected task ignored", {
        //           eventUUID: this.eventData?.eventUUID,
        //           taskId: rejectedTask.taskId,
        //           userName: rejectedTask.userName,
        //           source: rejectedTask.source,
        //         });

        //       }

        //       // 🧹 REMOVE FROM ASSIGNED LIST
        //       this.assignedData.splice(i, 1);
        //       break;
        //     }
        //   }
        // }
        if (Number(res?.taskStatus) === -2) {

          if (!Array.isArray(this.assignedData) || !this.assignedData.length) {
            console.warn('⚠️ assignedData empty');
            this._logger.info("UI", "assignedData empty when socket task rejection received", {
              taskId: res?.taskId,
              eventUUID: this.eventData?.eventUUID
            });
            return;
          }
        
          for (let i = 0; i < this.assignedData.length; i++) {
        
            if (this.assignedData[i]?.taskId === res?.taskId) {
        
              // ✅ USERNAME RESOLVE (SAFE)
              const rawTaskerId = res?.taskerId;
        
              let userName =
                this.getUserNameByTaskerId(rawTaskerId) ||
             
                'Unknown User';
                this.assignedData[i]['taskStatus'] = '-2';
                this.assignedData[i]['taskRejectedTime'] = res?.taskRejectedTime || new Date().toISOString();
                this.assignedData[i]['updatedAt'] = res?.updatedAt || new Date().toISOString();
              const rejectedTask = {
                ...this.assignedData[i],
                userName: userName,
                source: 'socket'
              };
        
            this.rejectedData.push(this.assignedData[i]);
            this.rejectedDataView.push(rejectedTask);
                this.showRejectedTaskList = true;
        
                // 🔔 PLAY SOUND (ONLY NEW)
                this.playNotificationSound();
        
                // ✅ TOAST (ONLY NEW)
                this.toastr.success(`${userName} - task rejected`);
              this.assignedData.splice(i, 1);
        
              break;
            }
          }
        }
        // if(res?.taskStatus == -1){
        //   console.log(this.assignedData, "assignedData")
        //   for(let i = 0;this.assignedData?.length;i++){
        //     if(this.assignedData[i]['taskId'] == res?.taskId){
        //       this.assignedData[i]['taskStatus'] = "-1";
        //       // const isoString = new Date().toISOString();
        //       // const utcTimestamp = new Date(isoString).getTime();
        //       this.assignedData[i]['taskRejectedTime'] = res?.taskRejectedTime;
        //       this.assignedData[i]['updatedAt'] = res?.updatedAt;
        //       this.rejectedData.push(this.assignedData[i]);
        //       this.assignedData.splice(i,1);
              
        //     }
        //   }
        // }
        if(res?.taskStatus == 4){
          if(this.currentTabIndex == 0){
            for(let i = 0;i < this.assignedData?.length;i++){
              if(this.assignedData[i]?.taskId == res?.taskId){
                this.assignedData[i]['taskStatus'] = "4";
                this.assignedData[i]['prevTasker'] = this.assignedData[i]['taskerId'];
                // const isoString = new Date().toISOString();
                // const utcTimestamp = new Date(isoString).getTime();
                this.assignedData[i]['taskClosedTime'] = res?.taskClosedTime;
                this.assignedData[i]['updatedAt'] = res?.updatedAt;
                this.canceledData.push(this.assignedData[i]);
                this.assignedData.splice(i,1);
              }
            }
          }
          if(this.currentTabIndex == 1){
            for(let i = 0; i < this.acceptedData?.length;i++){
              if(this.acceptedData[i]?.taskId == res?.taskId){
                this.acceptedData[i]['taskStatus'] = "4";
                this.acceptedData[i]['prevTasker'] = this.acceptedData[i]['taskerId'];
                // const isoString = new Date().toISOString();
                // const utcTimestamp = new Date(isoString).getTime();
                this.acceptedData[i]['taskClosedTime'] = res?.taskClosedTime;
                this.acceptedData[i]['updatedAt'] = res?.updatedAt;
                this.canceledData.push(this.acceptedData[i]);
                this.acceptedData.splice(i,1);
              }
            }
          }
         
          if(this.currentTabIndex == 2){
            for(let i = 0;i < this.inProgressData?.length;i++){
              if(this.inProgressData[i]?.taskId == res?.taskId){
                this.inProgressData[i]['taskStatus'] = "4";
                this.inProgressData[i]['prevTasker'] = this.inProgressData[i]['taskerId'];
                // const isoString = new Date().toISOString();
                // const utcTimestamp = new Date(isoString).getTime();
                this.inProgressData[i]['taskClosedTime'] = res?.taskClosedTime;
                this.inProgressData[i]['updatedAt'] = res?.updatedAt;
                this.canceledData.push(this.inProgressData[i]);
                this.inProgressData.splice(i,1);
              }
            }
          }
          if(this.currentTabIndex == 4){
            for(let i = 0;i < this.unassignData?.length;i++){
              if(this.unassignData[i]?.taskId == res?.taskId){
                this.unassignData[i]['taskStatus'] = "4";
                this.unassignData[i]['prevTasker'] = this.unassignData[i]['taskerId'];
                // const isoString = new Date().toISOString();
                // const utcTimestamp = new Date(isoString).getTime();
                // this.rejectedData[i]['taskClosedTime'] = res?.taskClosedTime;
                // this.rejectedData[i]['updatedAt'] = res?.updatedAt;
                this.canceledData.push(this.unassignData[i]);
                this.unassignData.splice(i,1);
              }
            }
          }

          if(this.currentTabIndex == 5){
            // for(let i = 0;this.rejectedData?.length;i++){
            //   if(this.rejectedData[i]['taskId'] == res?.taskId){
            //     this.rejectedData[i]['taskStatus'] = "4";
            //     // const isoString = new Date().toISOString();
            //     // const utcTimestamp = new Date(isoString).getTime();
            //     // this.rejectedData[i]['taskClosedTime'] = res?.taskClosedTime;
            //     // this.rejectedData[i]['updatedAt'] = res?.updatedAt;
            //     this.canceledData.push(this.rejectedData[i]);
            //     this.rejectedData.splice(i,1);
            //   }
            // }
            if (this.rejectedData?.length) {
              const index = this.rejectedData.findIndex(
                item => item?.taskId === res?.taskId
              );
            
              if (index !== -1) {
                // Update status
                this.rejectedData[index].taskStatus = "4";
                this.rejectedData[index]['prevTasker'] = this.rejectedData[index]['taskerId'];
                // Move to canceled array
                this.canceledData.push(this.rejectedData[index]);
                // Remove from rejected array
                this.rejectedData.splice(index, 1);
              }
            }
            if(this.rejectedDataView?.length){
              const index1 = this.rejectedDataView.findIndex(
                item => item?.taskId === res?.taskId
              );
            
              if (index1 !== -1) {
                this.rejectedDataView.splice(index1, 1);
              }
            }
          }
          
         
        }
      // }
      setTimeout(()=>{

      this.allTaskData = [];
      console.log(this.currentTabIndex,"this.currentTabIndex")
      if(this.currentTabIndex == 0){
        this.allTaskData = this.assignedData;
      }
      if(this.currentTabIndex == 1){
        this.allTaskData = this.acceptedData;
      }
      if(this.currentTabIndex == 2){
        this.allTaskData = this.inProgressData;
      }
      if(this.currentTabIndex == 3){
        this.allTaskData = this.completedData;
      }
      if(this.currentTabIndex == 4){
        this.allTaskData = this.unassignData;
      }
      if(this.currentTabIndex == 5){
        this.allTaskData = this.rejectedData;
      }
      if(this.currentTabIndex == 6){
        this.allTaskData = this.canceledData;
      }
    },1000)
  }
    })

          this._event.taskEta().subscribe((res:any)=>{
          this._logger.info("UI","task-management taskEta event",res);
            console.log(res,"res task eta socket")
            for (let i = 0; i < this.acceptedData?.length;i++) {
              // console.log(res,this.userListData[i],"match data")
                console.log(this.allTaskData[i],"this.allTaskData[i]")
                  if(this.acceptedData[i]?.taskId == res?.taskId){
                    if(res?.eta){
                      this.acceptedData[i]['isEta'] = "true";
                      this.acceptedData[i]['etal'] = res?.eta;
                    }
                    else if(res?.etl){
                      this.acceptedData[i]['isEta'] = "false";
                      this.acceptedData[i]['etal'] = res?.etl;
                    }

                    if(this.currentTabIndex == 1){
                      this.allTaskData[i] = this.acceptedData[i];
                    }
                    
                  }
                  
            }


          })

          // this._event.addrApprovalStatus().subscribe((res:any)=>{
          //   this._logger.info("UI","task-management addrApprovalStatus event",res);
          //   console.log(res,"addrApprovalStatus")
          //   if(res?.status === "pending"){
          //     this.toastr.info("new address change pending by rider");
          //         for (let i = 0; i < this.allTaskData?.length;i++) {
                 
          //               if(this.allTaskData[i]?.taskId == res?.taskId && (res?.room == "event" || res?.room === "user")){
          //                 this.allTaskData[i]['addrApprPending'] ??= {};
          //                 this.allTaskData[i]['addrApprPending']['addr'] = res?.addr;
          //                 this.allTaskData[i]['addrApprPending']['lat'] = res?.lat;
          //                 this.allTaskData[i]['addrApprPending']['lon'] = res?.lon;
          //               }
                    
          //       }
          //     }
          //     if(res?.status === "rejected"){
          //       this.toastr.error("new address change rejected by rider")
          //       for (let i = 0; i < this.allTaskData?.length;i++) {
                  
          //             if(this.allTaskData[i]?.taskId == res?.taskId && (res?.room == "event" || res?.room === "user")){
          //               this.allTaskData[i]['addrApprPending']['addr'] = undefined;
          //                 this.allTaskData[i]['addrApprPending']['lat'] = undefined;
          //                 this.allTaskData[i]['addrApprPending']['lon'] = undefined;
          //             }
                  
          //     }
          //   }
          //   if(res?.status === "approved"){
          //     this.toastr.info("new address change approved by rider")
          //     for (let i = 0; i < this.allTaskData?.length;i++) {
               
          //           if(this.allTaskData[i]?.taskId == res?.taskId && (res?.room == "event" || res?.room === "user")){
          //             this.allTaskData[i]['addrApprPending']['addr'] = undefined;
          //                 this.allTaskData[i]['addrApprPending']['lat'] = undefined;
          //                 this.allTaskData[i]['addrApprPending']['lon'] = undefined;
          //                 this.allTaskData[i]['custAddr'] = res?.addr;
          //                 this.allTaskData[i]['custAddrLat'] = res?.lat;
          //                 this.allTaskData[i]['custAddrLon'] = res?.lon;
          //           }
                
          //   }
          // }
        
          //  })
          this._event.addrApprovalStatus().subscribe((res: any) => {
            this._logger.info("UI", "task-management addrApprovalStatus event", res);
            console.log(res, "addrApprovalStatus");
          
            // if (!(res?.room === "event" || res?.room === "user")) return;
          
            // ✅ All task arrays
            const allArrays = [
              this.assignedData,
              this.acceptedData,
              this.inProgressData,
              this.completedData,
              this.rejectedData,
              this.canceledData,
              this.unassignData
            ];
          
            // 🔁 Loop all arrays and update matching task
            allArrays.forEach(arr => {
              arr?.forEach(task => {
                if (task?.taskId === res?.taskId) {
          
                  // ✅ Ensure object exists
                  task['addrApprPending'] ??= {};
          
                  // 🟡 PENDING
                  if (res?.status === "pending") {
                    this.toastr.info("New address change pending by rider");
          
                    task['addrApprPending']['addr'] = res?.addr;
                    task['addrApprPending']['lat'] = res?.lat;
                    task['addrApprPending']['lon'] = res?.lon;
                  }
          
                  // 🔴 REJECTED
                  else if (res?.status === "rejected") {
                    this.toastr.error("New address change rejected by rider");
          
                    task['addrApprPending']['addr'] = undefined;
                    task['addrApprPending']['lat'] = undefined;
                    task['addrApprPending']['lon'] = undefined;
                  }
          
                  // 🟢 APPROVED
                  else if (res?.status === "approved") {
                    this.toastr.info("New address change approved by rider");
          
                    task['addrApprPending']['addr'] = undefined;
                    task['addrApprPending']['lat'] = undefined;
                    task['addrApprPending']['lon'] = undefined;
          
                    task['custAddr'] = res?.addr;
                    task['custAddrLat'] = res?.lat;
                    task['custAddrLon'] = res?.lon;
                  }
          
                }
              });
            });
          
            // ✅ Refresh current tab UI
            this.refreshCurrentTabData();
          });

           this._event.userAddedtoGroupFromSocket().subscribe((res:any)=>{
           this._logger.info("UI","task-management userAddedtoGroupFromSocket event",res);
            const result = this.globalallUsersData?.filter((val:any) => val.userUUID == res?.userUUID);
            if(result?.length > 0){
            }else{
              let useradded = res;
             
              this.globalallUsersData.push(useradded);
              let sdata = { eventId: this._appContext.eventData['eventUUID'],userId:useradded['userUUID'], userUUID: useradded['userUUID'], eventName: this._appContext.eventData['eventName'], userName: useradded['userName'],utcTS:useradded['utcTS'], source: "web" }
              this._logger.info("UI","task-management event socket userEventsSubscribe event",sdata);
              this._logger.info("UI","task-management location socket userEventsSubscribe event",sdata);
              this._event.userEventsSubscribe(sdata);
              this.trackerEventLocation.userEventsSubscribe(sdata);
            
            }
       
          
          })

          this._event.taskAdded().subscribe((res:any)=>{
            this._logger.info("UI","task-management taskAdded event",res);
            if(res?.room == 'event' && this._appContext.eventData?.eventUUID == res?.eventUUID){
           
              if(this.currentTabIndex == 4){
                this.assignedData.push(res);
                for(let i =0; i < this.unassignData?.length;i++){
                  if(this.unassignData[i]?.taskId == res?.taskId){
                    this.unassignData.splice(i,1);
                  }
                }
              }
              else if(this.currentTabIndex == 5){
                this.assignedData.push(res);
                for(let i =0; i < this.rejectedData?.length;i++){
                  if(this.rejectedData[i]?.taskId == res?.taskId){
                    this.rejectedData.splice(i,1);
                  }
                }
              }
              else{
                this.assignedData.push(res);
              }
              
              console.log(this.currentTabIndex,"index checking")
            }
          })

  }
  // formatTime(second) {
  //   let seconds = parseFloat(second);
  //   if (typeof seconds !== 'number' || seconds < 0) {
  //     return 'Invalid time';
  //   }
  
  //   if (seconds < 60) {
  //     return `${seconds} seconds`;
  //   } else if (seconds < 3600) {
  //     return `${(seconds / 60).toFixed(2)} minutes`;
  //   } else if (seconds < 86400) {
  //     return `${(seconds / 3600).toFixed(2)} hours`;
  //   } else {
  //     return `${(seconds / 86400).toFixed(2)} days`;
  //   }
  // }
  formatTime(seconds1) {
    let seconds = parseFloat(seconds1);
    if (typeof seconds !== 'number' || seconds < 0) {
      return 'Invalid time';
    }
  
    // if (seconds < 60) {
    //   return `${seconds} seconds`;
    // } else if (seconds < 3600) {
    //   return `${(seconds / 60).toFixed(2)} minutes`;
    // } else if (seconds < 86400) {
    //   return `${(seconds / 3600).toFixed(2)} hours`;
    // } else {
    //   return `${(seconds / 86400).toFixed(2)} days`;
    // }
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
  
    const parts: string[] = [];
    if (d > 0) parts.push(`${d} day${d !== 1 ? 's' : ''}`);
    if (h > 0) parts.push(`${h} hour${h !== 1 ? 's' : ''}`);
    if (m > 0) parts.push(`${m} minute${m !== 1 ? 's' : ''}`);
    if (s > 0 && parts.length === 0) parts.push(`${s} second${s !== 1 ? 's' : ''}`); // only include seconds if it's the only thing
  
    return parts.join(' ');
  }
  uniques(array,key) {
    return array.reduce((acc, curr) => {
      if (!acc.find(item => item[key] === curr[key])) { acc.push(curr); }
      return acc;
    }, []);
  }
  taskStatusSel(ev){
    console.log(ev,"ev task data");
    // this.allTaskDetails(ev);
  
  }
  refreshCurrentTabData() {
    if (this.currentTabIndex == 0) this.allTaskData = this.assignedData;
    if (this.currentTabIndex == 1) this.allTaskData = this.acceptedData;
    if (this.currentTabIndex == 2) this.allTaskData = this.inProgressData;
    if (this.currentTabIndex == 3) this.allTaskData = this.completedData;
    if (this.currentTabIndex == 4) this.allTaskData = this.unassignData;
    if (this.currentTabIndex == 5) this.allTaskData = this.rejectedData;
    if (this.currentTabIndex == 6) this.allTaskData = this.canceledData;
  }

  allTaskDetails(data){
    console.log(this.currentTabIndex,"this.currentTabIndex get all")
    this._logger.info("UI","task-management getAllTaskData Req Input",data);
  this._api.getAllTaskData(this.eventData?.eventUUID,0).subscribe((res:any)=>{
    this._logger.info("UI","task-management getAllTaskData 0",res);
    console.log(res,"All tasks details");
    this.assignedData = res?.data;
    // this.allTaskData = res?.data;
    if (this.currentTabIndex == 0) this.allTaskData = this.assignedData;
  });
  this._api.getAllTaskData(this.eventData?.eventUUID,1).subscribe((res:any)=>{
    this._logger.info("UI","task-management getAllTaskData 1",res);
    console.log(res,"All tasks details");
    this.acceptedData = res?.data;
    if (this.currentTabIndex == 1) this.allTaskData = this.acceptedData;
  })
  this._api.getAllTaskData(this.eventData?.eventUUID,2).subscribe((res:any)=>{
    this._logger.info("UI","task-management getAllTaskData 2",res);
    console.log(res,"All tasks details");
    this.completedData = res?.data;
    if (this.currentTabIndex == 3) this.allTaskData = this.completedData;
  })
  this._api.getAllTaskData(this.eventData?.eventUUID,3).subscribe((res:any)=>{
    this._logger.info("UI","task-management getAllTaskData 3",res);
    console.log(res,"All tasks details");
    this.inProgressData = res?.data;
    if (this.currentTabIndex == 2) this.allTaskData = this.inProgressData;
  })
  this._api.getAllTaskData(this.eventData?.eventUUID,-1).subscribe((res:any)=>{
    this._logger.info("UI","task-management getAllTaskData 3",res);
    console.log(res,"All tasks details");
    this.unassignData = res?.data;
    if (this.currentTabIndex == 4) this.allTaskData = this.unassignData;
  })
  // this._api.getAllTaskData(this.eventData?.eventUUID,-2).subscribe((res:any)=>{
  //   this._logger.info("UI","task-management getAllTaskData -1",res);
  //   console.log(res,"All tasks details");
  //   //rejected list start
  //   const rejectedTasks = Array.isArray(res?.data) ? res.data : [];
  //   this.rejectedData = rejectedTasks.map(task => ({
  //     ...task,
  //     userName: this.getUserNameByTaskerId(task.taskerId),
  //     source: 'api'
  //   }));
  //   this.rejectedDataView = [...this.rejectedData];
  //   this.showRejectedTaskList = this.rejectedData.length > 0;
  //      // 🔔 PLAY SOUND if ONE or MORE records
  //   if (this.rejectedData.length > 0) {
  //     this.playNotificationSound();
  //   }
  //   this._logger.info("Task Management Component Rejected Task", "Rejected tasks processed", {
  //     eventUUID: this.eventData?.eventUUID,
  //     rejectedCount: this.rejectedData.length,
  //     rejectedTasks: this.rejectedData
  //   });
  //   console.log('✅ Rejected tasks with usernames:', this.rejectedData);
  //   //rejected list end

  // })
  this._api.getAllTaskData(this.eventData?.eventUUID, -2).subscribe((res: any) => {
    this._logger.info("UI", "task-management getAllTaskData -1", res);
  this.rejectedData = res?.data;
    const rejectedTasks = Array.isArray(res?.data) ? res.data : [];
  
    // ✅ Existing IDs (already in UI)
    const existingIds = new Set(this.rejectedDataView.map(t => t.taskId));
  
    // ✅ Dismissed IDs (closed by user)
    const dismissedIds = this.dismissedRejectedIds || new Set();
  
    let hasNew = false;
  
    rejectedTasks.forEach(task => {
  
      // ❌ Skip if user already closed this task
      if (dismissedIds.has(task.taskId)) {
        return;
      }
  
      // ✅ Add only if not already present
      if (!existingIds.has(task.taskId)) {
        this.rejectedDataView.unshift({
          ...task,
          userName: this.getUserNameByTaskerId(task.taskerId),
          source: 'api'
        });
  
        hasNew = true;
      }
    });
  
    // ✅ Update view
    // this.rejectedDataView = [...this.rejectedData];
    if (this.currentTabIndex == 5) this.allTaskData = this.rejectedData;
    this.showRejectedTaskList = this.rejectedData.length > 0;
  
    // 🔔 Play sound ONLY if new tasks came
    if (hasNew) {
      this.playNotificationSound();
    }
  
    this._logger.info("Rejected Task Update", "Processed with dismissed + existing check", {
      total: this.rejectedData.length,
      hasNew
    });
  });
  this._api.getAllTaskData(this.eventData?.eventUUID,4).subscribe((res:any)=>{
    this._logger.info("UI","task-management getAllTaskData 4",res);
    console.log(res,"All tasks details");
    this.canceledData = res?.data;
    if (this.currentTabIndex == 6) this.allTaskData = this.canceledData;
  })


} 
// allTaskData
 //edit and update the task details start

  taskAssignEdit(task,index){
    this.createTaskShow = true;
    this.updatetaskdata = task;
    console.log(this.eventData,"this.eventData")
    console.log( this.taskallUsersData,task,index,"task edit");
    let data;
    for(let i = 0;i < this.taskallUsersData?.length;i++){
      let UUID = this.taskallUsersData[i].userUUID.split(':')[1];
      if(UUID === task?.taskerId){
        data = this.taskallUsersData[i];
        console.log(this.taskallUsersData[i],data,"data checking")
        this.assignTaskForm.get('assignToRider').setValue(this.taskallUsersData[i]);
      }
    }
    this.assignTaskForm.patchValue(
      {
        orderId:task?.orderId,
        custName:task?.custName,
        email:task?.custEmail,
        mobile:task?.custMob,
        address:task?.custAddr,
        pickupaddress:task?.pickAddr,
        assignToRider:data,
        description:task?.description,
        // selectGroup:this._appContext.eventData.eventData
  
      }
    );
    const index1 = this.allEventsData.findIndex(user => user.eventName === this._appContext.eventData?.eventName);
    this.gloabalGroupControl.setValue(this.allEventsData[index1]);
    this.assignTaskForm.get('selectGroup').setValue(this.allEventsData[index1]);
    // this.assignTaskForm.get('assignToRider').setValue(data);
    this.currentTaskId = task?.taskId;
    this.taskAssignupdateShow = true;
    this.assignTaskForm.get('taskType')?.clearValidators();
    this.assignTaskForm.get('taskType')?.updateValueAndValidity();
    this.assignTaskForm.get('selectGroup')?.disable();
    this.assignTaskForm.get('assignToRider')?.disable();
    this.currentIndex = index;
    this.currentAddrespickup = {
      addr:task?.pickAddr,
      lat:task?.pickAddrLat,
      lon:task?.pickAddrLon
    }
    this.currentAddres = {
      addr:task?.custAddr,
      lat:task?.custAddrLat,
      lon:task?.custAddrLon
    }
    // this.selectedfinalpickupaddressValue = this._appContext.configAddress.filter(option => option.address == task?.pickAddr); 
    // this._appContext.selectedpickupaddressValue = this.selectedfinalpickupaddressValue[0];
    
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
  updateTaskAssign(){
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
    console.log(this.updatetaskdata,this.currentAddres,"this.currentAddres");
    let updatetaskReq:any = {};
    if(this.assignTaskForm.value.address != this.updatetaskdata?.custAddr){
      updatetaskReq['custAddr'] = this.currentAddres;   
    }
    if(this.assignTaskForm.value.mobile != this.updatetaskdata?.custMob){
      updatetaskReq['custMob'] = this.assignTaskForm.value.mobile;   
    }
    if(this.assignTaskForm.value.email != this.updatetaskdata?.custEmail){
      updatetaskReq['custEmail'] = this.assignTaskForm.value.email;   
    }
    if(this.assignTaskForm.value.description != this.updatetaskdata?.description){
      updatetaskReq['taskDesc'] = this.assignTaskForm.value.description;   
    }
  
    // updatetaskReq = {
    //   taskId:this.updatetaskdata?.taskId,
    //   custAddr:  this.currentAddres?.addr != null ? this.currentAddres:
    //   {
    //     addr:this.updatetaskdata?.custAddr,
    //     lat:this.updatetaskdata?.custAddrLat,
    //     lon:this.updatetaskdata?.custAddrLon
    //     }, 
    //   custMob: this.assignTaskForm.value.mobile,
    //   custEmail:this.assignTaskForm.value.email,
    //   taskDesc:this.assignTaskForm.value.description
    // }

  console.log(updatetaskReq,"upadatetaskReq")
  if (Object.keys(updatetaskReq).length > 0) {
    updatetaskReq['taskId'] = this.updatetaskdata?.taskId;
    this._logger.info("UI","task-management updateTaskDetailsFromAdmin req Input",{"orderId": this.assignTaskForm.value.orderId,
   
    "custEmail":this.assignTaskForm.value.email,
    "custMob" : this.assignTaskForm.value.mobile,
    "custAddr" : this.currentAddres?.addr,"custLat":this.currentAddres?.lat,"custLon":this.currentAddres?.lon,"pickupaddr": this.currentAddrespickup?.addr,
    "pickuplat": this.currentAddrespickup?.lat,
    "pickuplon": this.currentAddrespickup?.lon,"taskId":updatetaskReq?.taskId});
  this._api.updateTaskDetailsFromAdmin(updatetaskReq).subscribe((res:any)=>{
    this.loading = false;
    this._logger.info("UI","task-management updateTaskDetailsFromAdmin res",res);
    //this.allTaskData[this.currentIndex]['custAddr'] = upadatetaskReq?.custAddr?.addr;
    //this.allTaskData[this.currentIndex]['custAddrLat'] = upadatetaskReq?.custAddr?.lat;
   // this.allTaskData[this.currentIndex]['custAddrLon'] = upadatetaskReq?.custAddr?.lon;
    // this.allTaskData[this.currentIndex]['custMob'] = updatetaskReq?.custMob;
    // this.allTaskData[this.currentIndex]['custEmail'] = updatetaskReq?.custEmail;
    // this.allTaskData[this.currentIndex]['description'] = updatetaskReq?.taskDesc;
    // this.allTaskData[this.currentIndex]['updatedAt'] = new Date().toString();
    console.log(res,"res checking for updating task details")
    this.toastr.info("Task updated Successfully");
   // this.userListData[this.adminupdatetaskData?.userIndex]!.taskAssignList[this.adminupdatetaskData?.taskIndex] = this.adminupdatetaskData?.taskData;
    this.assignTaskForm.reset();
    this.taskAssignupdateShow = false;
    this.createTaskShow = false;
    this.currentAddres ={addr:null,lat:null,lon:null};
    this.assignTaskForm.get('selectGroup')?.enable();
    this.assignTaskForm.get('assignToRider')?.enable();
  }, err=>{
          this.loading = false;
          this.assignTaskForm.reset();
          this.taskAssignupdateShow = false;
          this.createTaskShow = false;
          this.currentAddres ={addr:null,lat:null,lon:null};
          this.assignTaskForm.get('selectGroup')?.enable();
          this.assignTaskForm.get('assignToRider')?.enable();
          console.log(err,"eror")
          this.toastr.error(err?.error?.message);
          this._logger.info("UI","task-management updateTaskDetailsFromAdmin req Input",err?.error);
          // this..error("UI","update task details faied",{ component: "map",eventUUID: this._appContext.eventData['eventUUID'],userUUID: this._appContext.currentUser['userUUID'],error:err?.error})
  })

  }else{
    this.loading = false;
    this.assignTaskForm.reset();
    this.taskAssignupdateShow = false;
    this.createTaskShow = false;
    this.currentAddres ={addr:null,lat:null,lon:null};
    this.assignTaskForm.get('selectGroup')?.enable();
    this.assignTaskForm.get('assignToRider')?.enable();
    this.toastr.info("No changes detected. Task details remain the same.");
  }
  console.log(this._appContext.selectedpickupaddressValue,"this._appContext.selectedpickupaddressValue")
if(this.assignTaskForm.value.pickupaddress != this.updatetaskdata?.pickAddr){
  let updatepickaddreqr = {
    // "pickAddr": {
    //   "addr": this._appContext.selectedpickupaddressValue == 'Current Location' ? this.pickupCurrentLocation?.address  :this._appContext.selectedpickupaddressValue?.address,
    //   "lat": this._appContext.selectedpickupaddressValue == 'Current Location' ? this.pickupCurrentLocation?.lat :this._appContext.selectedpickupaddressValue?.lat,
    //   "lon": this._appContext.selectedpickupaddressValue == 'Current Location' ? this.pickupCurrentLocation?.lon : this._appContext.selectedpickupaddressValue?.lon
    // },
    "pickAddr": {
      "addr": this.currentAddrespickup?.addr,
      "lat": this.currentAddrespickup?.lat,
      "lon": this.currentAddrespickup?.lon
    },
    "taskId": this.updatetaskdata?.taskId
  }
  console.log(updatepickaddreqr,"updatepickaddreqr");
  this._logger.info("UI","task-management updateTaskPickupAddrDetailsFromAdmin Req Input",updatepickaddreqr)
  this._api.updateTaskPickupAddrDetailsFromAdmin(updatepickaddreqr).subscribe((res:any)=>{
    this.loading = false;
    this._logger.info("UI","task-management updateTaskPickupAddrDetailsFromAdmin response",res);
    console.log(res,"res checking for updating task details in task management")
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
          this._logger.info("UI","task-management updateTaskPickupAddrDetailsFromAdmin error",err?.error)
  })

}else{
  this.loading = false;
  // this.selectedfinalpickupaddressValue = this._appContext.configAddress.filter(option => String(option.primary) == "true"); 
  // this._appContext.selectedpickupaddressValue = this.selectedfinalpickupaddressValue[0];
}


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
  
    // console.log(desc,"updated task assign")
    //  this._api.updateTaskDesc(desc).subscribe((res:any)=>{
    //     // console.log(res,"desc updated sucessfully")
    //     // this.toastr.info(res?.message);
    //     this.allTaskData[this.currentIndex].description = this.assignTaskForm.value.description;
    //   },
    //   err=>{
    //     console.log(err,"eror")
    //     this.toastr.error(err?.error?.message);
    //   }
    //   )
    //   if(this.currentAddres?.addr != null){
    //   this._api.updateTaskCustAddress(addr).subscribe((res:any)=>{
    //     console.log(this.currentAddres,"this.currentAddres del")
    //     // console.log(res,"Address updated sucessfully");
    //     this.allTaskData[this.currentIndex].custAddr = this.currentAddres?.addr;
    //     this._event.taskAddrUpdatedClientEmit(addr);
    //     this.toastr.info(res?.message);
    //   },
    //   err=>{
    //     console.log(err,"eror")
    //     this.toastr.error(err?.error?.message);
    //   }
    //   )
    // }
      // this._api.updateTaskCustMobile(mobile).subscribe((res:any)=>{
      //   console.log(res,"mobile updated sucessfully");
      //   this.allTaskData[this.currentIndex].custMob = this.assignTaskForm.value.mobile;
      //   this.toastr.info(res?.message);
        
      // },
      // err=>{
      //   console.log(err,"eror")
      //   this.toastr.error(err?.error?.message);
      // }
      // )
      // this.getTaskassignData(i,0,ind);
      // setTimeout(()=>{
      //   this.loading = false;
      //   this.gloabalGroupControl.setValue(this.eventData)
      //   this.taskallUsersData = this.globalallUsersData;
      // this.allTaskDetails(this.updatetaskdata?.taskStatus);
      // },6000)
      
  }

 //edit and update the task details end  

//select rider dropdown start

   riders: any[] = [
    {value: 'samee-0', viewValue: 'Samee Shaik'},
    {value: 'venu-1', viewValue: 'Venugopal'},
    {value: 'manoj-2', viewValue: 'Manoj'}
  ];
  // toggleAllSelection() {
  //   let arr = [];
  //   if (this.allSelected) {
  //     this.select.options.forEach((item: MatOption) => {
  //       item.select();
  //       let uuid = item?.value?.userUUID.split(':')[1];
  //       arr.push(uuid);
  //     });
  //     this.userFilter.taskerId   = { $or: arr };
  //   } else {
  //     this.select.options.forEach((item: MatOption) => {
  //       item.deselect();
  //       arr = [];
  //       this.userFilter.taskerId = '';
  //     }
  //     );
  //   }
  // }
  toggleAllSelection() {
    let arr: string[] = [];
  
    if (this.allSelected) {
  
      this.select.options.forEach((item: MatOption) => {
        item.select();
        let uuid = item?.value?.userUUID.split(':')[1];
        arr.push(uuid);
      });
  
      // 🔥 If rejected tab (index == 5)
      if (this.currentTabIndex == 4) {
        delete this.userFilter.taskerId;
        this.userFilter.prevTasker = { $or: arr };
      } 
      else {
        delete this.userFilter.prevTasker;
        this.userFilter.taskerId = { $or: arr };
      }
  
    } else {
  
      this.select.options.forEach((item: MatOption) => {
        item.deselect();
      });
  
      // Clear both safely
      delete this.userFilter.taskerId;
      delete this.userFilter.prevTasker;
    }
  }
  optionClick() {
    let newStatus = true;
    let arr: string[] = [];
  
    this.select.options.forEach((item: MatOption) => {
      if (!item.selected) {
        newStatus = false;
      } else {
        let uuid = item?.value?.userUUID.split(':')[1];
        arr.push(uuid);
      }
    });
  
    this.allSelected = newStatus;
  
    if (arr.length > 0) {
      if (this.currentTabIndex == 4) {
        delete this.userFilter.taskerId;
        this.userFilter.prevTasker = { $or: arr };
      } else {
        delete this.userFilter.prevTasker;
        this.userFilter.taskerId = { $or: arr };
      }
    } else {
      delete this.userFilter.taskerId;
      delete this.userFilter.prevTasker;
    }
  }

//select  rider dropdown end
//autocomplete start

//autocomplete end
  toppingList: string[] = ['Select All', 'Samee Shaik', 'Venugopal', 'Manoj',];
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
      'pickupaddress':     [null, [Validators.required]],
      'orderId':     [null, [Validators.required]],
      'custName':    [null, [Validators.required]],
      'description': [null, [Validators.required]],
      'taskType':[null,[Validators.required]],
      'assignToRider': [null],
      'selectGroup': [null, [Validators.required]]
   });
  }
  taskTypeControl(type){
   if(type === 'manual'){
    this.assignTaskForm
    .get('assignToRider')                        // or this.assignTaskForm.controls['taskType']
    ?.setValidators(Validators.required);   // single ValidatorFn
  
  this.assignTaskForm.get('assignToRider')?.updateValueAndValidity();
   }else{
    this.assignTaskForm.get('assignToRider')?.clearValidators();
    this.assignTaskForm.get('assignToRider')?.updateValueAndValidity();
   }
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
  addTaskAssign(){
    this.loading = true;
    let userUUID;
    console.log(this.assignTaskForm.value.assignToRider,"this.assignTaskForm.value.assignToRider")
  
    // this.getGeoLocation(this.assignTaskForm.value.address).subscribe(res=>{
      // console.log(res.lat(),res.lng(),"address res")
      // this.currentAddres['lat'] = "";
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
      let reqobj= {"task" : {
        "orderId": this.assignTaskForm.value.orderId,
        "custName":this.assignTaskForm.value.custName,
        "custEmail":this.assignTaskForm.value.email,
        "custMob" : this.assignTaskForm.value.mobile,
        "custAddr" : this.currentAddres,
        "taskerId":"",
        // { "addr":this.assignTaskForm.value.address, "lat": res.lat(), "lon":res.lng()},
        "description" : this.assignTaskForm.value.description,
        "pickAddr": {
          "addr": this.currentAddrespickup?.addr,
          "lat": this.currentAddrespickup?.lat,
          "lon": this.currentAddrespickup?.lon
      }
    },
    "rrAssign": this.assignTaskForm?.value?.taskType == 'auto' ? true:false,
    }
    // if(this.assignTaskForm?.value?.assignToRider == 'auto'){

    // }else 

    if(this.assignTaskForm?.value?.taskType == 'manual'){
     userUUID = this.assignTaskForm.value.assignToRider?.userUUID.split(':')[1];
     reqobj['task']['taskerId'] = userUUID;
    }
    console.log(reqobj,"final task data")
    this._logger.info("UI","task-management createTaskAssign API Request Input",{"orderId": this.assignTaskForm.value.orderId,
    "custName":this.assignTaskForm.value.custName,
    "custEmail":this.assignTaskForm.value.email,
    "custMob" : this.assignTaskForm.value.mobile,
    "custAddr" : this.currentAddres?.addr,"custLat":this.currentAddres?.lat,"custLon":this.currentAddres?.lon,"pickupaddr": this.currentAddrespickup?.addr,
    "pickuplat": this.currentAddrespickup?.lat,
    "pickuplon": this.currentAddrespickup?.lon,  "rrAssign": this.assignTaskForm?.value?.taskType == 'auto' ? true:false,"taskerId":reqobj?.task?.taskerId});
    this._api.createTaskAssign(reqobj).subscribe((res:any)=>{
      this.loading = false;
      console.log(res,"task assign from api")
      this.toastr.info(
        `Task created successfully and assigned to ${this.getUserNameByTaskerId(res?.data?.taskerId)}`,
        'Success',
        {
          timeOut: 5000
        }
      );
      this.createTaskShow = false;
      this.gloabalGroupControl.setValue(this.eventData)
      this.taskallUsersData = this.globalallUsersData;
      this._logger.info("UI","task-management createTaskAssign API Response",res);
    // this.allTaskDetails({id:0});
    // if(res?.data?.taskStatus == -1){
    //   this.rejectedData.push(res?.data)
    //   if(this.currentTabIndex == 4){
    //     this.allTaskData = this.rejectedData;
    //   }
    // }else{
    //   this.assignedData.push(res?.data);
    //   if(this.currentTabIndex == 0){
    //     this.allTaskData = this.assignedData;
    //   }
    // }
    
    // console.log(this.currentTabIndex,"index checking")
   
    },
    err=>{
      this.loading = false;
      console.log(err,"eror")
      this.toastr.error(err?.error?.message);
      this._logger.error("UI","task-management createTaskAssign API error",err?.error);
    }
    )

    // })
    this.assignTaskForm.reset();
  
  }
  getAuditLogs(item, i){
    this._logger.info("UI","task-management getAuditLogsByTaskId API Request input",item);
    this._api.getAuditLogsByTaskId(item?.taskId).subscribe((res:any)=>{
      this._logger.info("UI","task-management getAuditLogsByTaskId API Resonse",res);
      console.log(res,"res checking")
      this.allTaskData[i]['logs'] = res?.data ?? [];
    },err=>{
      this.toastr.error(err?.error?.message);
      this._logger.error("UI","task-management getAuditLogsByTaskId API error",err?.error);
    })
  }
  
  
  getErrorEmail() {
    return this.assignTaskForm.get('email').hasError('required') ? 'Email is required' :
      this.assignTaskForm.get('email').hasError('pattern') ? 'Not a valid emailaddress' :
     '';
  }
 
 
  getErrorMobile() {
    return this.assignTaskForm.get('mobile').hasError('required') ? 'Mobile is required' :
      this.assignTaskForm.get('mobile').hasError('pattern') ? 'Please enter a valid 10-digit mobile number.' :
     '';
  }
  // getErrorEmail() {
  //   return this.emailForm.get('email').hasError('required') ? 'Email is required' :
  //     this.emailForm.get('email').hasError('pattern') ? 'Not a valid emailaddress' :
  //    '';
  // }
 
 
  // getErrorMobile() {
  //   return this.mobileForm.get('mobile').hasError('required') ? 'Mobile is required' :
  //     this.mobileForm.get('mobile').hasError('pattern') ? 'Not a valid mobile number' :
  //    '';
  // }
//   handleAddressChange(address: any) {
//     console.log(address,"address")
//     this.noAddressFound = false;
//     this.finaladdrshow = false;
//     let addr = address?.name ? address?.name +',':'';
//     let final = addr + address.formatted_address;
//     this.currentAddres.addr = final;
//     this.currentAddres.lat = address.geometry.location.lat();
//     this.currentAddres.lon = address.geometry.location.lng();
//     this.assignTaskForm.controls['address'].setValue(final);
//     // placesRef.reset();
//   }

// handleInputChange(input: any,placesRef: any): void {
//   this.finaladdrshow = true;
//   this.query = input.target.value;
//   if(placesRef?.place != undefined){
//   }

//   if(this.currentAddres.addr == this.assignTaskForm.value.address){
//     this.finaladdrshow = false;
//   }else{
//       if (input.isTrusted) {
//       this.triggerDropdown();
//       }
    
//   }
  
// }

// // Trigger the dropdown manually after paste
// onPaste(event: ClipboardEvent,placesRef): void {
//   this.noAddressFound = true;
//   this.finaladdrshow = true;
//   const inputElement = event.target as HTMLInputElement
//   const autocomplete = new google.maps.places.Autocomplete(inputElement);
//   google.maps.event.addListener(autocomplete, 'place_changed', () => {
//     const place = autocomplete.getPlace();
//     // this.invokeEvent(place);
//     this.handleAddressChange(place);
//   });
// }
 
// // Manually trigger dropdown display
// triggerDropdown(): void {
//   if(this.currentAddres?.addr == null || this.currentAddres?.addr == undefined || this.currentAddres?.addr == ""){
//     this.finaladdrshow = true;
//   }
 
//   const inputElement = document.querySelector(
//     'input[ngx-google-places-autocomplete]'
//   ) as HTMLInputElement;
//   if (inputElement) {
//     const event = new Event('input', { bubbles: true });
//     inputElement.dispatchEvent(event);
//   }
// }

//auto complete for address and pickup start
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
// query: string = '';
// finaladdrshow:boolean = false;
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


//auto complete for address and pickup end
  //Create Task show & Hide funcation start//
  showCreatetask(){
    this.createTaskShow = true;
    const index2 = this.allEventsData.findIndex(user => user.eventName === this._appContext.eventData?.eventName);
    this.gloabalGroupControl.setValue(this.allEventsData[index2]);
    this.assignTaskForm.get('selectGroup').setValue(this.allEventsData[index2]);

    this.globalallUsersData = this.taskallUsersData;
    console.log(this.globalallUsersData,"this.globalallUsersData")
    this.selectedfinalpickupaddressValue = this._appContext.configAddress.filter(option => String(option.primary) == "true"); 
    this._appContext.selectedpickupaddressValue = this.selectedfinalpickupaddressValue[0];
    console.log(this.assignTaskForm.value,"task data");
    this.assignTaskForm
    .get('taskType')                        // or this.assignTaskForm.controls['taskType']
    ?.setValidators(Validators.required);
    this.assignTaskForm.get('taskType')?.updateValueAndValidity();
  }
  cancelTask(){
    console.log(this.currentTabIndex,"index before")
    this.createTaskShow = false;
    this.taskAssignupdateShow = false;
    this.assignTaskForm.reset();
    this.assignTaskForm.get('selectGroup')?.enable();
    this.assignTaskForm.get('assignToRider')?.enable();
    //this.gloabalGroupControl.setValue(null);
    //this.assignTaskForm.get('selectGroup').setValue(null);
   // this.allTaskData = [];
    this.currentAddres ={addr:null,lat:null,lon:null};
    this.selectedfinalpickupaddressValue = this._appContext.configAddress.filter(option => String(option.primary) == "true"); 
    this._appContext.selectedpickupaddressValue = this.selectedfinalpickupaddressValue[0];
   console.log(this.currentTabIndex,"index after")
    this.onTabChange(this.currentTabIndex);
  }
    //Create Task show & Hide funcation end//
  
  //mobile header features filter,select rider, more options funcation start//
  filterByStatusMobile(){
    this.filterStatusInMobileShow = true;
    this.selectRiderInMobileShow = false;
    this.moreOptionsInMobileShow = false;
  }
  filterByStatusMobileClose(){
    this.filterStatusInMobileShow = false;
  }
  selectRiderMobile(){
    this.filterStatusInMobileShow = false;
    this.selectRiderInMobileShow = true;
    this.moreOptionsInMobileShow = false;
  }
  selectRiderMobileClose(){
    this.selectRiderInMobileShow = false;
  }
  moreOptionsMobile(){
    this.filterStatusInMobileShow = false;
    this.selectRiderInMobileShow = false;
    this.moreOptionsInMobileShow = true;
  }
  moreOptionsClose(){
    this.moreOptionsInMobileShow = false;
  }
  //mobile header features filter,select rider, more options funcation end//
  // Header Autocomplete filter start//
  private _filter(value: string): string[] {
    console.log(value,"value")
    if(value != ''){
    const filterValue = value.toLowerCase();
    return this.uniques(this.allTaskData.filter(option => option?.orderId?.toLowerCase().includes(filterValue)),'orderId');
    }else{
      this.userFilter.orderId = '';
    }
  }
  private _filter1(value: string): string[] {
    const filterValue = value.toLowerCase();
    if(value != ''){
      return this.uniques(this.allTaskData.filter(option => option?.custMob?.toLowerCase().includes(filterValue)),'custMob');
  }else{
    this.userFilter.custMob = '';
  }
  }
  private _filter2(value: string): string[] {
    if(value != ''){
    const filterValue = value.toLowerCase();
    return this.uniques(this.allTaskData.filter(option => option?.custEmail?.toLowerCase().includes(filterValue)),'custEmail');
  }else{
    this.userFilter.custEmail = '';
  }
  }
  // Header Autocomplete filter end//
  filterByOrderid(data){
    console.log(data,"data")
    this.userFilter.orderId = data;
  }
  filterBycustEmail(custEmail){
    this.userFilter.custEmail = custEmail;
  }
  filterBycustMob(custMob){
    this.userFilter.custMob = custMob;
  }
  getTaskStatus(st){
    let res;
    if(st == '0'){
      res = 'Assigned';
    }else if(st == '1'){
      res = "Accepted";
    }else if(st == '3'){
      res = "In Progress";
    }else if(st == '2'){
      res = "Completed";
    }else if(st == '-1'){
      res = "Un Assigned";
    }
  else if(st == '-2'){
    res = "Rejected";
  }
    else if(st == '4'){
      res = "Canceled";
    }
    return res;
  }
  getUsername(item){
    let id = item?.taskerId ? "User:"+ item?.taskerId :"User:"+ item?.prevTasker ;
    const ind = this.taskallUsersData.findIndex(item => item.userUUID === id);
    return this.taskallUsersData[ind]?.userName;
  }
  calculateDurationStrict(start: number, end: number): string {
    const durationMs = end - start;
    const seconds = Math.floor((durationMs / 1000) % 60);
    const minutes = Math.floor((durationMs / (1000 * 60)) % 60);
    const hours = Math.floor(durationMs / (1000 * 60 * 60));
  
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  //closing task start
  closingTask(item,i,type){
    let taskType ="";
    if(type == 'closed'){
      taskType = "closing";
    }else{
      taskType = "complete";
    }
    let dialogRef = this.dialog.open(OtpPopup,
      {
        width:'500px',
        height:'700px',
        panelClass: 'closing-popup',
        data:{type:taskType,data:[item,i]}
      
      });
      dialogRef.afterClosed().subscribe((result:any) => {
        console.log(result,"result");
        if(result?.type === 'closingtask'){
          this.closeTask(item,i,type,result)
        }
      });
      
  }
  assignTask(item,i,type){
    let taskType ="";
    if(type == 'assign'){
      taskType = "assign";
    }else if(type == 'unassign'){
      taskType = "unassign";
    }
  else if(type == 'rejectedassign'){
    taskType = "rejectedassign";
  }
    else{
      taskType = "reassign";
    }
    let dialogRef = this.dialog.open(OtpPopup,
      {
        width:'500px',
        height:'700px',
        panelClass: 'closing-popup',
        data:{type:taskType,data:[item,i,this.globalallUsersData]}
      
      });
      dialogRef.afterClosed().subscribe((result:any) => {
        console.log(result,"result");
        if(result?.type === 'assign'){
          this.assignTaskapi(item,i,type,result)
        }
        else if(result?.type === 'reassign' || result?.type === 'rejectedassign'){
          console.log(result,"result checking")
          let unassign = {
            "taskId": item?.taskId,
            "reason": result?.data?.reason
        }
        this._logger.info("UI","task-management unAssignTask API Req Input",unassign);
          this._api.unAssignTask(unassign).subscribe((res:any)=>{
            this.assignTaskapi(item,i,'reassign',result);
            this._logger.info("UI","task-management unAssignTask API Res",res);
          })
          
        }else if(result?.type == 'unassign'){
          console.log(result,"result checking")
          let unassign = {
            "taskId": item?.taskId,
            "reason": result?.data?.reason
        }
        this._logger.info("UI","task-management unAssignTask API Req Input",unassign);
          this._api.unAssignTask(unassign).subscribe((res:any)=>{
            this._logger.info("UI","task-management unAssignTask API Res",res);
          //   if(this.currentTabIndex == 4){
          //   for(let i = 0;this.acceptedData?.length;i++){
          //     if(this.acceptedData[i]?.taskId == item?.taskId){
          //       this.acceptedData[i]['taskStatus'] = '-1';
          //       this.acceptedData[i]['reason'] = result?.data?.reason;
          //      delete this.acceptedData[i]['taskerId'];
          //      this.unassignData?.push(this.acceptedData[i]);
          //       this.acceptedData.splice(i,1);
                
          //     }
          //   }
          // }
          // else if(this.currentTabIndex == 5){
          //   for(let i = 0;this.acceptedData?.length;i++){
          //     if(this.rejectedData[i]?.taskId == item?.taskId){
          //       this.rejectedData[i]['taskStatus'] = '-1';
          //       this.rejectedData[i]['reason'] = result?.data?.reason;
          //      delete this.rejectedData[i]['taskerId'];
          //      this.unassignData?.push(this.rejectedData[i]);
          //       this.rejectedData.splice(i,1);
                
          //     }
          //   }
          // }
          })
        }
      });
  }

//assign task api
assignTaskapi(item,i,type,result){
  console.log(item,i,type,result,"item,i,type,result")
  let userUUID;
 let assignTask = {
    "taskId": item?.taskId,
    // "taskerId": "z4SIQT3Ouy",
    "rrAssign": result?.data?.tasktype == 'auto' ? true:false
}
if(result?.data?.tasktype == 'manual'){
 userUUID = result?.data?.rider?.userUUID.split(':')[1];
 assignTask['taskerId'] = userUUID;
}
console.log(assignTask,"assignTask")
this._logger.info("UI","task-management assignTask API Req Input",assignTask);
this._api?.assignTask(assignTask).subscribe((res:any)=>{
  this._logger.info("UI","task-management assignTask API Res",res);
  this.toastr.info(
    `Task created successfully and assigned to ${this.getUserNameByTaskerId(res?.data?.taskerId)}`,
    'Success',
    {
      timeOut: 5000
    }
  );
  if(type == 'reassign'){
    item['taskerId'] = res?.data?.taskerId;
    item['taskStatus'] = "0";
    // this.assignedData.push(item);
    
      for(let ip =0; ip < this.inProgressData?.length;ip++){
        if(this.inProgressData[ip]?.taskId == item?.taskId){
          this.inProgressData?.splice(ip,1);
        }
      }
     

  }else if(type == 'rejectedassign'){
    item['taskerId'] = res?.data?.taskerId;
    item['taskStatus'] = "0";
    // this.assignedData.push(item);
    for(let i =0;i < this.rejectedData?.length;i++){
      if(this.rejectedData[i]?.taskId == item?.taskId){
        this.rejectedData.splice(i,1);
      }
    }
  }
  
  
},err=>{
  this.toastr.error(err?.error?.message);
  this._logger.error("UI","task-management assignTask API error",err?.error);
})
}
  //closing task
  closeTask(item,i,type,res){
    // console.log(i,task,ind,tin,"i,task,ind,tin")
  let obj = {
    "taskId": item?.taskId,
    "reason": res?.data,
    "type": type
  }
  this._logger.info("UI","task-management closeTaskFromAdmin Req Input",obj);
  this._api.closeTaskFromAdmin(obj).subscribe((res:any)=>{
    this._logger.info("UI","task-management closeTaskFromAdmin Res",res);
  console.log(res,"res");
  // this.userListData[ind]?.taskAssignList.splice(tin,1);
  this.toastr.info(res?.message);
  },err=>{
    this.toastr.error(err?.error?.message);
    this._logger.info("UI","task-management closeTaskFromAdmin API erroe",err?.error);
  })
  }

  //closing task end
}
