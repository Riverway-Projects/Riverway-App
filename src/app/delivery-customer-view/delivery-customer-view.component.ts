import {
  ChangeDetectorRef,
  Component,
  ComponentFactoryResolver,
  Injector,
  NgZone,
  OnInit,
  Sanitizer,
  ViewChild,
} from "@angular/core";
import { ContextService } from "../service/context.service";
import { TrackerApiService } from "../service/tracker-api.service";
import { ApiService } from "../service/api.service";
import { FormBuilder, FormGroup, Validators } from "@angular/forms";
import { LoggerService } from "../service/logger/logger.service";
import { DomSanitizer } from "@angular/platform-browser";
import { LocationemitService } from "../service/locationemit.service";
import { LocationService } from "../service/location.service";
import { LocationEventService } from "../service/tracker-location.service";
import { EventService } from "../service/event.service";
import { AgmMap, GoogleMapsAPIWrapper, MapsAPILoader } from "@agm/core";
import { ToastrService } from "ngx-toastr";
import { MatDialog } from "@angular/material/dialog";
import { TrackerApiSocketService } from "../service/tracker-api-socket-service";
import {
  Observable,
  Subscription,
  debounceTime,
  distinctUntilChanged,
  filter,
  tap,
  throttleTime,
} from "rxjs";
import { PlatformLocation } from "@angular/common";
import {
  Router,
  RoutesRecognized,
  Event,
  NavigationStart,
  ActivatedRoute,
} from "@angular/router";
import { FeedbackModalComponent } from "../feedback-modal/feedback-modal.component";
import { Inject } from "@angular/core";
import { MatDialogRef, MAT_DIALOG_DATA } from "@angular/material/dialog";
import { environment } from "src/environments/environment";
import { FeatureComingSoonComponent } from "../feature-coming-soon/feature-coming-soon.component";
import { LatLngBounds } from "ngx-google-places-autocomplete/objects/latLngBounds";
import { HttpClient } from "@angular/common/http";
import { ReportIssueComponent } from "../report-issue/report-issue.component";

@Component({
  selector: "app-delivery-customer-view",
  templateUrl: "./delivery-customer-view.component.html",
  styleUrls: ["./delivery-customer-view.component.scss"],
})
export class DeliveryCustomerViewComponent implements OnInit {
  @ViewChild("agmMap") agmMap: AgmMap | undefined;
  an = "DROP";
  lat = null;
  lng = null;
  currentUserDataMap;
  currentPosition;
  browserInterval;
  origin = { lat: null, lng: null };
  destination = { lat: null, lng: null };
  eventObj: any;
  userObj: any;
  token: any;
  infoShow = "profile";
  SHARE_URL = "https://falcond.riverway.in/delivery";
  add = "VV Palem Rd";
  dirLatLng;
  // addressInputShow:boolean = true;
  addressShow: boolean = false;
  markerMoveShow: boolean = false;
  showUpdateLocation: boolean = false;
  showSubmitUpdateLocation: boolean = true;
  animatedDragShow: boolean = false;
  markerApproachData = [
    { title: "Search Destination", checked: false },
    { title: "Move Marker", checked: false },
  ];
  distance = [];
  showContent: boolean = false;
  showData = "";
  changeAddress = { addr: null, lat: null, lon: null };
  timedata;
  distanceData: any = [];
  mobileForm: FormGroup;
  emailForm: FormGroup;
  showMobileInput: boolean = true;
  showEmailInput: boolean = true;
  polylinePath: { lat: number; lng: number }[] = [];
  dirLiveFit: boolean = true;
  // distanceUTCTS = "";
  socketInfo = "";
  firstTime: boolean = false;
  taskEta: any = "";
  autocompleteOptions;
  query: string = "";
  finaladdrshow: boolean = false;
  noAddressFound: boolean = false;
  showcontentfornewaddress = "";

  // Delivery Progress Bar Properties
  deliveryProgress: number = 0; // Progress percentage (0-100)
  private progressInterval: any;
  private dummyDistanceData = {
    totalDuration: 3600, // Total journey time in seconds (1 hour)
    duration: 3600, // Current remaining duration in seconds
    totalDistance: 10000, // Total distance in meters (10 km)
    distance: 10000, // Current remaining distance in meters
  };
  intervalId: any;

  constructor(
    private pLocation: PlatformLocation,
    public _appContext?: ContextService,
    private _api?: TrackerApiService,
    public sanitizer?: Sanitizer,
    private apiService?: ApiService,
    private formBuilder?: FormBuilder,
    private _logger?: LoggerService,
    private _sanitizer?: DomSanitizer,
    private resolver?: ComponentFactoryResolver,
    private injector?: Injector,
    private emitservice?: LocationemitService,
    private _locationservice?: LocationService,
    private locservice?: LocationEventService,
    private _event?: EventService,
    private mapsAPILoader?: MapsAPILoader,
    private toastr?: ToastrService,
    private cdref?: ChangeDetectorRef,
    public dialog?: MatDialog,
    private trackerApiSocketService?: TrackerApiSocketService,
    private gmapsApi?: GoogleMapsAPIWrapper,
    private router?: Router,
    private route?: ActivatedRoute,
    private domsanitizer?: DomSanitizer,
    private zone?: NgZone,
    private http?: HttpClient
  ) {}
  data = [];
  center;
  customerDetails;
  customerRoomid;
  deliveryloc: any;
  currentuser;
  customerAddressModel = "";
  mapmove: boolean = false;
  headerCompanyData;
  showCustomerView: boolean = true;
  private statusSubscription!: Subscription;
  locstatus: string = "";
  eventstatus: string = "";
  serverlocationsocketstatus = "";
  servereventsocketstatus = "";
  firstReload = false;
  newmarker:any = null;
  //  showsocket:boolean = false;
  ngOnInit() {
    const currentUrl = window.location.href;
    // if (
    //   currentUrl.includes('tracker-dev.riverway.in') ||
    //   currentUrl.includes('tracker-qa.riverway.in') ||
    //   currentUrl.includes('localhost:4200')
    // ) {
    //   this.showsocket = true;
    // }

    this._event.connectionStatusSubject.subscribe((status) => {
      console.log("Socket status changed:", status);
      this.eventstatus = status; // Update status in the component
      if (this.eventstatus === "connected" && this.firstReload) {
        this.getTaskData();
      }
    });
    this.locservice.connectionStatusSubject.subscribe((status) => {
      console.log("Socket status changed:", status);
      this.locstatus = status; // Update status in the component
      // if(this.eventstatus === "connected" && this.firstReload){
      //  this.getTaskData();
      // }
    });

    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    this.mobileFormVal();
    this.emailFormVal();
    // this.mobileForm.controls['mobile']?.setValue(this.currentUserDataMap?.usermobile ? this.currentUserDataMap?.usermobile : null);
    let url = (this.pLocation as any).location.href;
    let ots = url.split("=")[1];
    // console.log(url,ots,"url")
    this._api.getTaskOtsDetailsForCustomer(ots).subscribe(
      (res: any) => {
        // this.mapsAPILoader.load().then(() => {
        //   if ('geolocation' in navigator) {
        //     navigator.geolocation.getCurrentPosition((position) => {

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
        //         radius: 50000, // 60 km bias toward user's location
        //         bounds: bounds,
        //         strictBounds: false, // Bias results without strict restrictions
        //         // types: ["geocode"], // Prioritize addresses and places
        //       // componentRestrictions: { country: "IN" }, // Restrict results to a specific country (optional)
        //       }
        //     })
        //     };

        //     })
        this.mapsAPILoader.load().then(() => {
          if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
              (position) => {
                // ✅ User allowed location
                this.initializeLocation(
                  position.coords.latitude,
                  position.coords.longitude
                );
              },
              (error) => {
                console.warn(
                  "User denied location — getting IP-based location..."
                );
                this.getLocationFromIP(""); // 🧠 Dynamic fallback
              },
              { timeout: 7000 }
            );
          } else {
            this.getLocationFromIP("");
          }
        });

        console.log(res, "res ots");
        this.headerCompanyData = res;
        this.customerRoomid = res;
        let socketTaskId = {
          taskId: this.customerRoomid?.roomId,
        };
        //socket related start
        // localStorage.setItem("trackertoken",res?.token);
       
        this._event?.init(res?.token);
        this.locservice?.listeners(res?.token, "");
        // if (environment.environment != "local") {
          this._logger.loggerinit(res?.token, {
            user: {
              userUUID: "Customer:" + res?.task?.taskId,
              userName: "Customer",
            },
          });
          const { token, ...logPayload } = res;
          console.log(logPayload,"logPayload")
         
          setTimeout(()=>{
            this._logger.info(
              "UI",
              "customer side getTaskOtsDetailsForCustomer",
              logPayload
            );
            console.log(res, "task data");
            let evTaskId = {
              taskId: res?.task?.taskId,
            };
            if((Number(res?.task?.taskStatus) !== 2 && Number(res?.task?.taskStatus) !== 4) && evTaskId){
            this._event.taskSubscribe(evTaskId);
            this.locservice.taskSubscribe(evTaskId);
          }
          },2000)
         
        // }
        
       
        //socket related end
        this._event.taskStatusUpdated().subscribe((res: any) => {
          this._logger.info("UI", "customer side taskStatusUpdated", res);
          this.customerDetails.taskStatus = res?.taskStatus;
          if (this.intervalId) {
            clearInterval(this.intervalId);
          }
          for (let i = 0; i < this.data?.length; i++) {
            if (
              this.data[i]?.userName != "target destination" &&
              this.customerDetails.taskStatus == 4
            ) {
              this.showContent = false;
              this.showData = res?.reason;
              this._event.disconnectSocketfromclient();
              this.locservice.disconnectSocketfromclient();
            } else if (
              this.data[i]?.userName != "target destination" &&
              this.customerDetails.taskStatus == 3
            ) {
              this.showContent = true;
              this.showData = "Your order is on the way";
              // this.data[i].locationHandler =  (loc)=>{
              //   console.log(loc,"location checking socket")
              //    this.updateUserLocation(this.data[i],loc)
              //  }
              //  this.locservice.userRoomSubscribe(this.data[i].userUUID,this.data[i].locationHandler);
              if (this.currentuser?.lastLoc != undefined) {
                let locp = JSON.parse(this.currentuser?.lastLoc);
                this.data[i].lat = locp?.lat;
                this.data[i].lng = locp?.lng;
                this.origin = locp;
                this.deliveryloc = locp;
              
              }
              this.locationdelay();

              // const mexicoCity = new google.maps.LatLng(locp?.lat,locp?.lng);
              // const jacksonville = new google.maps.LatLng(this.destination?.lat,this.destination?.lng);
              // const distance = google.maps.geometry.spherical.computeDistanceBetween(mexicoCity, jacksonville);
              // const finaldis:any = distance.toFixed(3);
              // this.distance = (finaldis/1000).toFixed(3);
              // console.log(finaldis,"distance")
              // console.log(finaldis/1000,"km")
              // let service:any = new google.maps.DistanceMatrixService();
              // let req =  {
              //   origins: [this.origin],
              //   destinations: [this.destination],
              //   travelMode: google.maps.TravelMode.DRIVING,
              //   unitSystem: google.maps.UnitSystem.METRIC,
              //   avoidHighways: false,
              //   avoidTolls: false,
              // }
              // service.getDistanceMatrix(req).then((response) => {
              //   this.distanceData = response?.rows[0]?.elements[0];
              //   // console.log(this.distanceData,"distancedata")
              // })
              
            } else if (
              this.data[i]?.userName != "target destination" &&
              this.customerDetails.taskStatus == 2
            ) {
              this.showContent = true;
              this.showData = "You order is delivered";
              this.origin = { lat: null, lng: null };
              this.destination = { lat: null, lng: null };
              this.showCustomerView = false;
              this.feedbackPopup();
              // this.data.splice(i,1);
              this.data = [];
              this._event.disconnectSocketfromclient();
              this.locservice.disconnectSocketfromclient();
              if (this.intervalId) {
                clearInterval(this.intervalId);
              }
              // this.locservice.userRoomUnSubscribe(this.data[i].userUUID,this.data[i].locationHandler);
            } else if (
              this.data[i]?.userName != "target destination" &&
              this.customerDetails.taskStatus == 1
            ) {
              //  this.showContent = true;
              //  this.taskEta = this.customerDetails?.etal ? this.formatTime(parseFloat(this.customerDetails?.etal)):"";
              //  this.showData = this.customerDetails?.isEta == "true" ? `Your order will be arriving in ${this.taskEta}`: `Your order will be leaving in ${this.taskEta}`
            } else if (
              this.data[i]?.userName != "target destination" &&
              (this.customerDetails.taskStatus == -1 || this.customerDetails.taskStatus == -2)
            ) {
              this.showContent = true;
              this.showData = "We will assign a delivery partner shortly";

              //  this.taskEta = this.customerDetails?.etal ? this.formatTime(parseFloat(this.customerDetails?.etal)):"";
              //  this.showData = this.customerDetails?.isEta == "true" ? `Your order will be arriving in ${this.taskEta}`: `Your order will be leaving in ${this.taskEta}`
            }
          }
          //  }
        });

        this._event.userDetailsUpdateFromSocket().subscribe((res: any) => {
          console.log(this.headerCompanyData, "this.headerCompanyData");
          console.log(res, "res from socket user details customer view");
          this._logger.info(
            "UI",
            "user details updated Recived from socket in customer view",
            { data: res }
          );
          // if(res?.userUUID != this._appContext.currentUser.userUUID){
          for (let i = 0; i < this.data?.length; i++) {
            // let userid = 'User:'+this.data[i]?.userUUID;
            if (this.data[i]?.userName != "target destination") {
              this.data[i].userName = res?.userName
                ? res?.userName
                : this.data[i].userName;
              this.data[i].userProfile = res?.userProfile
                ? res?.userProfile
                : this.data[i].userProfile;
              //rider details start
              this.headerCompanyData!.tasker!.riderBio = res?.riderBio
                ? res?.riderBio
                : this.headerCompanyData!.tasker!.riderBio;
              this.headerCompanyData!.tasker!.riderPic = res?.userProfile
                ? res?.userProfile
                : this.headerCompanyData!.tasker!.riderPic;
              this.headerCompanyData!.tasker!.riderTag = res?.riderTag
                ? res?.riderTag
                : this.headerCompanyData!.tasker!.riderTag;
              this.headerCompanyData!.tasker!.userName = res?.userName
                ? res?.userName
                : this.headerCompanyData!.tasker!.userName;
              //rider details end
            }
          }
        });

        this._event.eventDetailsUpdateFromSocket().subscribe((res: any) => {
          console.log(this.headerCompanyData, "headerCompanyData");
          console.log(res, "res from socket user details customer view");
          this._logger.info(
            "UI",
            "user details updated Recived from socket in customer view",
            { data: res }
          );
          //company details start
          this.headerCompanyData!.company = res;

          //company details end
        });

        this.locservice.riderLocForCustomer().subscribe((res: any) => {
          for (let i = 0; i < this.data?.length; i++) {
            if (this.data[i]?.userName != "target destination") {
              let loc = JSON.parse(res?.lastLoc);
              this.data[i]["lat"] = loc?.lat;
              this.data[i]["lng"] = loc?.lng;
              this.data[i].currentTS = res?.currentTS;
              this.deliveryloc = loc;
              this.origin = this.deliveryloc;
              this.data[i]["utcTS"] = res?.utcTS;
              this.data[i]["isStatus"] = false;
              this.data[i]["errorSelected"] = false;
              this.data[i]["isGreyOut"] = false;
              this._logger.info(
                "UI",
                "customer side Reciving LOc",
                this.data[i]
              );
            }
          }
        });

        // this.locservice.userLoc().subscribe((res:any) =>{
        //   // alert("location")
        //   console.log(res,this.customerDetails,"res from socket location customer view")
        //   this._logger.info("UI","location reciving from socket in customer view",{data:res});
        //   if(this.customerDetails.taskStatus == 1){
        //   let userUUID = res?.userUUID.split(':')[1];

        // for (let i = 0; i < this.data?.length;i++) {
        //   console.log(this.data[i],userUUID,"res loc")
        //  if(userUUID == this.data[i]?.userUUID){
        //   console.log(this.data[i],"data")
        //   let loc:any = JSON.parse(res?.lastLoc);
        //    this.data[i]['lat'] = loc?.lat;
        //    this.data[i]['lng'] = loc?.lng;
        //     console.log(res,loc,this.deliveryloc,"check")
        //    this.deliveryloc = loc;
        //     }
        //   }
        //   }
        //   })

        this._event.taskAddressUpdated().subscribe((res: any) => {
          this._logger.info("UI", "customer side taskAddressUpdated", res);
          // if(this.customerDetails?.taskId === res?.taskId){
          console.log(res, "customer side addr");
          this.customerDetails.custAddr = res?.custAddr?.addr
            ? res?.custAddr?.addr
            : res?.custAddr;
          //  this.customerAddressModel = res?.custAddr?.addr ? res?.custAddr?.addr:res?.custAddr;
          this.customerAddressModel = "";
          this.destination = {
            lat: res?.custAddr?.lat ? res?.custAddr?.lat : res?.custAddrLat,
            lng: res?.custAddr?.lon ? res?.custAddr?.lon : res?.custAddrLon,
          };
          // let userUUID = this.currentuser?.userUUID.split(':')[1];
          for (let i = 0; i < this.data?.length; i++) {
            if (this.data[i]?.userName == "target destination") {
              this.data[i].lat = res?.custAddr?.lat
                ? res?.custAddr?.lat
                : res?.custAddrLat;
              this.data[i].lng = res?.custAddr?.lon
                ? res?.custAddr?.lon
                : res?.custAddrLon;
            }
          }
          // }
        });
        //new event for all task details reciving in one event
        this._event.taskDetailsUpdated().subscribe((res: any) => {
          console.log(res, "task details updated event");
          this._logger.info(
            "UI",
            "reciving from task data from taskdetailsupdated event in customer side",
            res
          );
          // if(this.customerDetails?.taskId === res?.taskId){

          this.customerDetails!.pickAddr = res?.pickAddr
            ? res?.pickAddr
            : this.customerDetails!.pickAddr;
          this.customerDetails!.pickAddrLat = res?.custAddrLat
            ? res?.pickAddrLat
            : this.customerDetails!.pickAddrLat;
          this.customerDetails!.pickAddrLon = res?.pickAddrLon
            ? res?.pickAddrLon
            : this.customerDetails!.pickAddrLon;
          this.customerDetails!.custEmail = res?.custEmail
            ? res?.custEmail
            : this.customerDetails!.custEmail;
          this.customerDetails!.custMob = res?.custMob
            ? res?.custMob
            : this.customerDetails!.custMob;
          this.customerDetails!.custName = res?.custName
            ? res?.custName
            : this.customerDetails!.custName;
          this.customerDetails!.orderId = res?.orderId
            ? res?.orderId
            : this.customerDetails!.orderId;
          this.customerDetails!.description = res?.description
            ? res?.description
            : this.customerDetails!.description;
          this.customerDetails!.updatedAt = res?.updatedAt
            ? res?.updatedAt
            : this.customerDetails!.updatedAt;
          //this.lat = parseFloat(res?.custAddrLat);
          //this.lng = parseFloat(res?.custAddrLon);
          //  this.customerAddressModel = res?.custAddr?.addr ? res?.custAddr?.addr:res?.custAddr;
          // this.customerAddressModel = "";
          // this.destination = {
          //         lat:res?.custAddrLat ? parseFloat(res?.custAddrLat) :this.customerDetails!.custAddrLat,
          //         lng:res?.custAddrLon ? parseFloat(res?.custAddrLon) :this.customerDetails!.custAddrLon
          //   }
          // let userUUID = this.currentuser?.userUUID.split(':')[1];
          // for(let i = 0;i < this.data?.length;i++){
          //   if(this.data[i]?.userName == 'target destination'){
          //     this.data[i].lat = parseFloat(res?.custAddrLat);
          //     this.data[i].lng = parseFloat(res?.custAddrLon);
          //   }
          // }
        });
        this.locservice.directionsOn().subscribe((res: any) => {
          console.log(res, "res from socket directions customer view");
          this._logger.info("UI", "customer side directionsOn", res);
          this.showData = "Your order is on the way";
          // if(this.customerDetails.taskId === res?.taskId){
          //  let obj = this.deliveryloc;
          this.origin = this.deliveryloc;
          //  if(this.mapmove === false) {

          //   console.log(this.deliveryloc,obj,this.origin,"this.origin")
          //   setTimeout(()=>{
          //     this.mapmove = false;
          //   },500);

          //  }
          if (res?.distance?.status == "OK") {
            this.distanceData = res?.distance;
            // this.distanceData = res?.tasker?.distance;
            this.polylinePath = this.decodePolyline(
              this.distanceData?.PolyLine
            );

            this.calculateDeliveryProgress(res?.distance);
            if (this.dirLiveFit == true) {
              setTimeout(() => {
                this.fitPolylineBounds();
                this.dirLiveFit = false;
              }, 500);
            }
            //   for(let i=0;i < this.data?.length;i++){
            //     if(this.data[i]?.userName != 'target destination'){
            //       this.data[i]['isDistance'] = false;
            //       this.data[i]['distanceUTCTS'] = res?.utcTS;
            //       this.distanceUTCTS = "";

            //     }
            // }
            // }
          }
        });

        this.locservice.disconnectSocket().subscribe((res: any) => {
          console.log(res, "disconnect response checking");
          this._logger.error(
            "UI",
            "customer side location socket disconnected",
            res
          );
          for (let i = 0; i < this.data?.length; i++) {
            if (this.data[i]?.userName != "target destination") {
              this.data[i]["isStatus"] = false;
              this.data[i]["isGreyOut"] = true;
            }
          }
        });

        this._event.taskEta().subscribe((res: any) => {
          this.showContent = true;
          if (res?.eta) {
            this.taskEta = res?.eta
              ? this.formatTime(parseFloat(res?.eta))
              : "";
            this.showData = `Your order will be arriving in ${this.taskEta}`;
          }
          if (res?.etl) {
            this.taskEta = res?.etl
              ? this.formatTime(parseFloat(res?.etl))
              : "";
            this.showData =
              res?.etl == "0"
                ? "Your order will be leaving soon"
                : `Your order will be leaving in ${this.taskEta}`;
          }
        });

        this._event.taskUnassigned().subscribe((res: any) => {
          console.log(res, "task unassigned scoket res");
          this._logger.info("UI", "customer side taskUnassigned", res);
          // this.toastr.info(res?.reason);
          this.toastr.info(
            res?.reason,
            "Info",
            { timeOut: 50000 } // visible for 10 seconds
          );
          this.showContent = true;
          this.showData = "We will assign a delivery partner shortly";
          this.distanceData = null;
          this.polylinePath = null;
          for (let i = 0; i < this.data?.length; i++) {
            if (this.data[i]?.userName != "target destination") {
              this.data[i] = {};
              this.headerCompanyData.tasker = {};
              // this.data[i]['lng'] = null;
            }
          }
        });

        this._event.taskReassigned().subscribe((res: any) => {
          console.log(res, "task reassigned scoket res");
          this._logger.info("UI", "customer side taskreassigned", res);
          setTimeout(() => {
            this.getTaskData();
          }, 2000);
          // this.showContent = true;
          // this.showData = "sorry for invoince"
          // this.distanceData = null;
          // this.polylinePath = null;
          // for (let i = 0; i < this.data?.length;i++) {
          //   if(this.data[i]?.userName != 'target destination'){
          //     this.data[i]['lat'] = null;
          //     this.data[i]['lon'] = null;
          //   }
          // }
        });

        this._event.addrApprovalStatus().subscribe((res: any) => {
          console.log(res, "addrApprovalStatus");
          this._logger.info(
            "UI",
            "customer side addrApprovalStatus event",
            res
          );
          if (res?.status === "pending") {
            this.showcontentfornewaddress =
              "Awaiting approval for new address change";
            this.newmarker = {
              lat: parseFloat(res?.lat),
              lng: parseFloat(res?.lon),
              addr: res?.addr,
              url: "../../assets/img/AddressUpdatedMulti.gif",
            };
            // for (let i = 0; i < this.data?.length;i++) {

            //   if(this.data[i]?.userName == 'target destination'){
            //    this.data[i]['lat'] = this.customerDetails.custAddrLat;
            //    this.data[i]['lng'] = this.customerDetails.custAddrLon;
            //   }else{

            //      }
            //    }

            setTimeout(() => {
              for (let i = 0; i < this.data?.length; i++) {
                // console.log(res,this.data[i],"loop")
                // console.log(userUUID == this.data[i]?.userUUID,"userUUID == this.data[i]?.userUUID")
                // console.log(this.data[i],"this.data[i]")

                if (this.data[i]?.userName == "target destination") {
                  //  console.log(this.customerDetails,"this.changeAddress")
                  //  this.destination = {lat:Number(this.customerDetails?.custAddrLat),lng:Number(this.customerDetails?.custAddrLon)}
                  // this.data[i]['lat'] = Number(this.customerDetails?.custAddrLat);
                  // this.data[i]['lng'] = Number(this.customerDetails?.custAddrLon);
                  // this.data[i].markermove = false;
                  const lat = Number(this.customerDetails?.custAddrLat);
                  const lng = Number(this.customerDetails?.custAddrLon);

                  if (isNaN(lat) || isNaN(lng)) return;

                  this.destination = { lat, lng };

                  this.data[i] = {
                    ...this.data[i], // 🔥 new reference
                    lat,
                    lng,
                    markermove: false,
                  };
                  console.log(this.data, "data checking");
                }
              }
              setTimeout(() => {
                this.showAllMarkers();
              }, 100);
            }, 100);
            // setTimeout(()=>{
            //   this.showAllMarkers();
            //  },100)
          }
          if (res?.status === "approved") {
            this.toastr.info("address approval");
            this.showcontentfornewaddress = "";
            this.newmarker = null;
            // setTimeout(()=>{
            this.destination = { lat: res?.lat, lng: res?.lon };
            this.customerDetails.custAddr = res?.addr;
            this.customerDetails.custAddrLat = res?.lat;
            this.customerDetails.custAddrLon = res?.lon;
            this.customerAddressModel = res?.addr;
            console.log(this.customerDetails, "customerDetails");
            //this._event.taskAddrUpdatedClientEmit(this.customerDetails);
            // },100)
            for (let i = 0; i < this.data?.length; i++) {
              if (this.data[i]?.userName == "target destination") {
                this.data[i]["lat"] = res?.lat;
                this.data[i]["lng"] = res?.lon;
              } else {
              }
            }
          } else if (res?.status === "rejected") {
            this.showcontentfornewaddress = "";
            this.newmarker = null;
            this.toastr.error("address updating rejected");
          } else {
          }
        });
        this.locservice.pendingDirections().subscribe((res: any) => {
          console.log(res, "pendingDirections");
          this._logger.info(
            "UI",
            "customer side pendingDirections event",
            res
          );
          this.newmarker['distance']= res?.distance;
          this.newmarker['duration']= res?.duration;
        
        });
        console.log(res?.task, "task data");
        this.lat = parseFloat(res?.task?.custAddrLat);
        this.lng = parseFloat(res?.task?.custAddrLon);
        let obj = {
          lat: parseFloat(res?.task?.custAddrLat),
          lng: parseFloat(res?.task?.custAddrLon),
          userName: "target destination",
          info: false,
          fit: false,
          markermove: false,
          url: "../../assets/img/customer-destination.svg",
          visible: true,
        };
        this.destination = {
          lat: parseFloat(res?.task?.custAddrLat),
          lng: parseFloat(res?.task?.custAddrLon),
        };
        this.data.push(obj);
        this.currentuser = res?.tasker;
        let del = {
          lat: null,
          lng: null,
          userName: this.currentuser?.userName,
          info: false,
          visible: true,
          fit: false,
          markermove: false,
          userProfile: this.currentuser?.userProfile,
          url: "../../assets/img/rider-destination.svg",
        };
        this.customerDetails = res?.task;
        this.customerAddressModel = this.customerDetails?.custAddr;
        this.data.push(del);
        setTimeout(()=>{
        for (let i = 0; i < this.data?.length; i++) {
          if (
            this.data[i]?.userName != "target destination" &&
            this.customerDetails.taskStatus == 4
          ) {
            this.showContent = true;
            this.showData = res?.task?.reason;
          } else if (
            this.data[i]?.userName != "target destination" &&
            this.customerDetails.taskStatus == 3
          ) {
            this.showContent = true;
            this.showData = "Your order is on the way";

            if (res?.tasker?.lastLocation != undefined) {
              if (
                res?.tasker?.lastLocation?.lat != undefined &&
                res?.tasker?.lastLocation?.lng != undefined
              ) {
                this.data[i].lat = res?.tasker?.lastLocation?.lat;
                this.data[i].lng = res?.tasker?.lastLocation?.lng;
                let locp = {
                  lat: parseFloat(res?.tasker?.lastLocation?.lat),
                  lng: parseFloat(res?.tasker?.lastLocation?.lng),
                };
                this.origin = locp;
                this.deliveryloc = locp;
                this.data[i]["utcTS"] = res?.tasker?.lastDirection?.utcTS;
              }
            }
            // console.log(this.lat,this.lng,this.data,"final");
            this.destination = {
              lat: parseFloat(res?.task?.custAddrLat),
              lng: parseFloat(res?.task?.custAddrLon),
            };
            if (res?.tasker?.lastDirection != undefined) {
              this.distanceData = res?.tasker?.lastDirection?.distance;
              this.polylinePath = this.decodePolyline(
                this.distanceData?.PolyLine
              );
              setTimeout(() => {
                this.fitPolylineBounds();
              }, 1000);
              this.locationdelay();

              //  this.data[i]['isDistance'] = false;
              //  this.data[i]['distanceUTCTS'] = res?.tasker?.lastDirection?.utcTS;
              //  this.distanceUTCTS = "";
            }
            // let service:any = new google.maps.DistanceMatrixService();
            // // console.log(service,"service")
            // let req =  {
            //   origins: [this.origin],
            //   destinations: [this.destination],
            //   travelMode: google.maps.TravelMode.DRIVING,
            //   unitSystem: google.maps.UnitSystem.METRIC,
            //   avoidHighways: false,
            //   avoidTolls: false,
            // }
            // service.getDistanceMatrix(req).then((response) => {

            //   this.distanceData = response?.rows[0]?.elements[0];
            //   // console.log(this.distanceData,"distancedata")
            // })

            // const mexicoCity = new google.maps.LatLng(12.9955937,77.6848696);
            // const jacksonville = new google.maps.LatLng(12.9497612,77.6971875);
            // const distance = google.maps.geometry.spherical.computeDistanceBetween(mexicoCity, jacksonville);
            // const finaldis:any = distance.toFixed(3);
            // this.distance = (finaldis/1000).toFixed(3);
            // console.log(finaldis,"distance")
            // console.log(finaldis/1000,"km")
          } else if (this.customerDetails.taskStatus == 0) {
            this.showContent = true;
            this.showData = "Awaiting acceptance";
          } else if (this.customerDetails.taskStatus == 1) {
            this.showContent = true;
            this.taskEta = this.customerDetails?.etal
              ? this.formatTime(parseFloat(this.customerDetails?.etal))
              : "";
            this.showData =
              this.customerDetails?.isEta == "true"
                ? `Your order will be arriving in ${this.taskEta}`
                : `Your order will be leaving in ${this.taskEta}`;
          } else if (this.customerDetails.taskStatus == 2) {
            this.showContent = true;
            this.showData = "Your order is delivered";
            this._event.disconnectSocketfromclient();
            this.locservice.disconnectSocketfromclient();
            this.showCustomerView = false;
            if (this.intervalId) {
              clearInterval(this.intervalId);
            }
            // this.locservice.userRoomUnSubscribe(this.data[i].userUUID,this.data[i].locationHandler);
          } else if (this.customerDetails.taskStatus == -1 || this.customerDetails.taskStatus == -2) {
            this.showContent = true;
            this.showData = "We will assign a delivery partner shortly";
          } else {
          }
        }

        if (res?.addrApprPending) {
          let addrpend = res?.addrApprPending?.directions ? JSON.parse(res?.addrApprPending?.directions):null;
          this.showcontentfornewaddress =
            "Awaiting approval for new address change";
          this.newmarker = {
            lat: parseFloat(res?.addrApprPending?.lat),
            lng: parseFloat(res?.addrApprPending?.lon),
            addr: res?.addrApprPending?.addr,
            url: "../../assets/img/AddressUpdatedMulti.gif",
            distance:addrpend?.distance ? addrpend?.distance:'NA',
            duration:addrpend?.duration ? addrpend?.duration:'NA'

          };
          setTimeout(() => {
            this.showAllMarkers();
          }, 100);
        }
        this.route.queryParams.subscribe(params => {
          if (params['feedback'] === 'true') {
            this.feedbackPopup();  
          
          }
        });
      },2000)
      },
      (error1) => {
        console.log(error1?.error?.message, "error1");
        this.toastr.error(
          error1?.error?.message
            ? error1?.error?.message
            : "please check internet connection"
        );
        this._logger.error("UI", "customer side getotsdetails", error1?.error);
      }
    );
   

    setTimeout(() => {
      this.firstReload = true;
    }, 15000);
    //udhay sir told no need to show the last direction time 15-10-2024
    // setInterval(()=>{

    //   for(let i = 0;i < this.data?.length;i++){
    //     // console.log(this.data[i]?.utcTS,typeof this.data[i]?.utcTS,"utc time type checking")
    //     if(this.data[i]?.distanceUTCTS != undefined){
    //       let di =  new Date().toISOString();
    //       let dt1 = new Date(di);
    //       let dt2 = new Date(this.data[i].distanceUTCTS);
    //       let dif = Math.abs(dt1.getTime() - dt2.getTime()) / 1000;
    //       console.log(dif,this.data[i],"distance diff")
    //       if(dif > 30){
    //         // this.data[i]['isStatus'] = true;

    //         if(dif < 60){
    //           this.distanceUTCTS = Math.floor(dif) + 'secs';
    //          }
    //          if(dif >= 60 && dif < 3600){
    //            let hour = Math.floor(dif / 60);

    //            this.distanceUTCTS = hour + 'mins';
    //          }
    //          if(dif >= 3600 && dif < 86400){
    //           let day = Math.floor(dif / 3600);
    //           this.distanceUTCTS = day + 'hours';
    //         }
    //         if(dif >= 86400){
    //           let day = Math.floor(dif / 86400);
    //           this.distanceUTCTS = day + 'days';
    //         }
    //        console.log(this.distanceUTCTS,"this.distanceUTCTS")
    //       }else{
    //         this.data[i]['isStatus'] = false;
    //         this.data[i]['errorSelected'] = false;
    //         this.distanceUTCTS = "";
    //         // this.userListData[i]['isGreyOut'] = false;
    //        // this.statusShowClose();
    //       }
    //     }

    //   }
    //   },30000)

    // setInterval(()=>{
    //   if(this.deliveryloc?.lat != null  && this.destination?.lat != null ){
    //     console.log(this.origin,this.destination,"destination")
    //   let obj = this.deliveryloc;
    //     this.origin =  obj;
    //     let service:any = new google.maps.DistanceMatrixService();
    //     let req =  {
    //       origins: [this.deliveryloc],
    //       destinations: [this.destination],
    //       travelMode: google.maps.TravelMode.DRIVING,
    //       unitSystem: google.maps.UnitSystem.METRIC,
    //       avoidHighways: false,
    //       avoidTolls: false,
    //     }
    //     service.getDistanceMatrix(req).then((response) => {
    //       this.distanceData = response?.rows[0]?.elements[0];
    //       // console.log(this.distanceData,"distancedata");
    //     })
    //   }
    // },30000)

  }
  locationdelay(){
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  
    this.intervalId =  setInterval(() => {
      console.log("interval")
      for (let i = 0; i < this.data?.length; i++) {
        // console.log(this.data[i]?.utcTS,typeof this.data[i]?.utcTS,"utc time type checking")
        if (this.data[i]?.utcTS != undefined) {
          let d = new Date().toISOString();
          let t1 = new Date(d);
          let t2 = new Date(this.data[i].utcTS);
          let dif = Math.abs(t1.getTime() - t2.getTime()) / 1000;
          console.log(dif,this.data[i],"diff customer")
          if (dif > 15) {
            this.data[i]["isStatus"] = true;
          } else {
            this.data[i]["isStatus"] = false;
            this.data[i]["errorSelected"] = false;
            // this.userListData[i]['isGreyOut'] = false;
            // this.statusShowClose();
          }
        }
      }
    }, 6000);
  }

  //near by locations
  initializeLocation(lat: number, lng: number) {
    const OFFSET = 0.1;
    const bounds = new google.maps.LatLngBounds(
      new google.maps.LatLng(lat - OFFSET, lng - OFFSET),
      new google.maps.LatLng(lat + OFFSET, lng + OFFSET)
    );

    this.autocompleteOptions = {
      location: new google.maps.LatLng(lat, lng),
      radius: 60000, // 60km bias
      bounds: bounds,
      strictBounds: false,
    };

    console.log("✅ Using location:", lat, lng);
  }
  getLocationFromIP(type) {
    // 🌐 Use a free IP geolocation API (dynamic)
    this.http.get("https://ipapi.co/json/").subscribe({
      next: (res: any) => {
        console.log(res, "res location");
        if (res && res.latitude && res.longitude) {
          // this.lat = res.latitude;
          // this.lng = res.longitude;
          // this.zoom =10;
          this.initializeLocation(res.latitude, res.longitude);
        } else {
          console.warn("IP location not available");
        }
      },
      error: (err) => {
        console.error("Failed to get IP location:", err);
      },
    });
  }

  showAllMarkers() {
    const bounds: LatLngBounds = new google.maps.LatLngBounds();
    this.data.forEach((overlay) => {
      console.log(overlay, typeof overlay?.lastLoc, "overlay checking");
      if (
        overlay?.lat != undefined &&
        overlay?.lat != null &&
        overlay?.lat != "NaN"
      ) {
        // let loc = JSON.parse(overlay.lastLoc);
        // console.log(loc,typeof loc,"type loc")
        bounds.extend(new google.maps.LatLng(overlay.lat, overlay.lng));
      }
      if (this.newmarker?.lat) {
        bounds.extend(
          new google.maps.LatLng(this.newmarker.lat, this.newmarker.lng)
        );
      }
    });

    setTimeout(() => {
      const padding = {
        top: 60,
        bottom: 50,
        left: 50,
        right: 50,
      };
      this.map.fitBounds(bounds, padding);
    }, 100);
  }
  formatTime(seconds) {
    if (typeof seconds !== "number" || seconds < 0) {
      return "Invalid time";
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
    if (d > 0) parts.push(`${d} day${d !== 1 ? "s" : ""}`);
    if (h > 0) parts.push(`${h} hour${h !== 1 ? "s" : ""}`);
    if (m > 0) parts.push(`${m} minute${m !== 1 ? "s" : ""}`);
    if (s > 0 && parts.length === 0)
      parts.push(`${s} second${s !== 1 ? "s" : ""}`); // only include seconds if it's the only thing

    return parts.join(" ");
  }

  // private formatDistanceMeters(distanceInMeters: number): string {
  //   if (!Number.isFinite(distanceInMeters) || distanceInMeters < 0) {
  //     return "";
  //   }

  //   if (distanceInMeters < 1000) {
  //     return `${Math.round(distanceInMeters)} m`;
  //   }

  //   return `${(distanceInMeters / 1000).toFixed(1)} km`;
  // }

  getFormattedDeliverySummary(): string {
    const duration = Number(this.distanceData?.Duration);
    // const totalDuation = Number(this.distanceData?.totalDuration);
    // const distance = Number(this.distanceData?.Distance);
    // const totalDistance = Number(this.distanceData?.totalDistance);

    let durationText = "";
    if (Number.isFinite(duration) && duration >= 0) {
      durationText = this.formatTime(duration);
    }

    // let distanceText = "";
    // if (Number.isFinite(distance) && distance >= 0) {
    //   distanceText = this.formatDistanceMeters(distance);
    //   if (Number.isFinite(totalDistance) && totalDistance >= 0) {
    //     distanceText = `${distanceText} / ${this.formatDistanceMeters(totalDistance)}`;
    //   }
    // }

    return durationText
  }

  getTaskData() {
    this.showcontentfornewaddress = "";
    this.newmarker = null;

    let url1 = (this.pLocation as any).location.href;
    let ots1 = url1.split("=")[1];
    // console.log(url,ots,"url")
    
    this._api.getTaskOtsDetailsForCustomer(ots1).subscribe(
      (res: any) => {
        const { token, ...logPayload } = res;
        console.log(logPayload,"logPayload")
      
          this._logger.info(
            "UI",
            "customer side getTaskOtsDetailsForCustomer",
            logPayload
          );
     
        this.mapsAPILoader.load().then(() => {
          if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition((position) => {
              const OFFSET = 0.1;
              const bounds = new google.maps.LatLngBounds(
                new google.maps.LatLng(
                  position?.coords?.latitude - OFFSET,
                  position?.coords?.longitude - OFFSET
                ), // Southwest
                new google.maps.LatLng(
                  position?.coords?.latitude + OFFSET,
                  position?.coords?.longitude + OFFSET
                ) // Northeast
              );
              this.autocompleteOptions = {
                location: new google.maps.LatLng(
                  position?.coords?.latitude,
                  position?.coords?.longitude
                ),
                radius: 50000, // 50 km bias toward user's location
                bounds: bounds,
                strictBounds: false, // Bias results without strict restrictions
                // types: ["geocode"], // Prioritize addresses and places
                // componentRestrictions: { country: "IN" }, // Restrict results to a specific country (optional)
              };
            });
          }
        });
        console.log(res, "res ots");
        this.headerCompanyData = res;
        this.customerRoomid = res;
        let evTaskId = {
          taskId: res?.task?.taskId,
        };
        if((Number(res?.task?.taskStatus) !== 2 && Number(res?.task?.taskStatus) !== 4) && evTaskId){
        this._event.taskSubscribe(evTaskId);
        this.locservice.taskSubscribe(evTaskId);
        }
        let obj = {
          lat: parseFloat(res?.task?.custAddrLat),
          lng: parseFloat(res?.task?.custAddrLon),
          userName: "target destination",
          info: false,
          fit: false,
          markermove: false,
          url: "../../assets/img/customer-destination.svg",
          visible: true,
        };
        this.destination = {
          lat: parseFloat(res?.task?.custAddrLat),
          lng: parseFloat(res?.task?.custAddrLon),
        };
        this.currentuser = res?.tasker;
        let del = {
          lat: null,
          lng: null,
          userName: this.currentuser?.userName,
          info: false,
          visible: true,
          fit: false,
          markermove: false,
          userProfile: this.currentuser?.userProfile,
          url: "../../assets/img/rider-destination.svg",
        };
        this.customerDetails = res?.task;
        this.customerAddressModel = this.customerDetails?.custAddr;
        //     this.data.push(del);
        for (let i = 0; i < this.data?.length; i++) {
          if (this.data[i]?.userName != "target destination") {
            this.data[i] = del;
          } else {
            this.data[i] = obj;
          }
          if (
            this.data[i]?.userName != "target destination" &&
            this.customerDetails.taskStatus == 4
          ) {
            this.distanceData = null;
            this.polylinePath = null;
            this.showContent = true;
            this.showData = res?.task?.reason;
          } else if (
            this.data[i]?.userName != "target destination" &&
            this.customerDetails.taskStatus == 3
          ) {
            this.showContent = true;
            this.showData = "Your order is on the way";
            if (res?.tasker?.lastLocation != undefined) {
              if (
                res?.tasker?.lastLocation?.lat != undefined &&
                res?.tasker?.lastLocation?.lng != undefined
              ) {
                this.data[i].lat = res?.tasker?.lastLocation?.lat;
                this.data[i].lng = res?.tasker?.lastLocation?.lng;
                let locp = {
                  lat: parseFloat(res?.tasker?.lastLocation?.lat),
                  lng: parseFloat(res?.tasker?.lastLocation?.lng),
                };
                this.origin = locp;
                this.deliveryloc = locp;
                this.data[i]["utcTS"] = res?.tasker?.lastDirection?.utcTS;
                this.locationdelay();
              }
            }
            this.destination = {
              lat: parseFloat(res?.task?.custAddrLat),
              lng: parseFloat(res?.task?.custAddrLon),
            };
            if (res?.tasker?.lastDirection != undefined) {
              this.distanceData = res?.tasker?.lastDirection?.distance;
              this.polylinePath = this.decodePolyline(
                this.distanceData?.PolyLine
              );
              setTimeout(() => {
                this.fitPolylineBounds();
              }, 500);
            }
          } else if (this.customerDetails.taskStatus == 0) {
            this.distanceData = null;
            this.polylinePath = null;
            this.showContent = true;
            this.showData = "Awaiting acceptance";
          } else if (this.customerDetails.taskStatus == 1) {
            this.distanceData = null;
            this.polylinePath = null;
            this.showContent = true;
            this.taskEta = this.customerDetails?.etal
              ? this.formatTime(parseFloat(this.customerDetails?.etal))
              : "";
            this.showData =
              this.customerDetails?.isEta == "true"
                ? `Your order will be arriving in ${this.taskEta}`
                : `Your order will be leaving in ${this.taskEta}`;
            // this.headerCompanyData?.tasker?.userName;
          } else if (this.customerDetails.taskStatus == 2) {
            this.distanceData = null;
            this.polylinePath = null;
            this.showContent = true;
            this.showData = "Your order is delivered";
            this._event.disconnectSocketfromclient();
            this.locservice.disconnectSocketfromclient();
            this.showCustomerView = false;
            if(this.intervalId){
              clearInterval(this.intervalId);
            }
            // this.locservice.userRoomUnSubscribe(this.data[i].userUUID,this.data[i].locationHandler);
          } else if (this.customerDetails.taskStatus == -1 || this.customerDetails.taskStatus == -2) {
            this.distanceData = null;
            this.polylinePath = null;
            this.showContent = true;
            this.showData = "We will assign a delivery partner shortly";
          } else {
          }
        }
        if (res?.addrApprPending) {
          let addrpend = JSON.parse(res?.addrApprPending?.directions);
          this.showcontentfornewaddress =
            "Awaiting approval for new address change";
          this.newmarker = {
            lat: res?.addrApprPending?.lat,
            lng: res?.addrApprPending?.lon,
            addr: res?.addrApprPending?.addr,
            url: "../../assets/img/AddressUpdatedMulti.gif",
            distance:addrpend?.distance,
            duration:addrpend?.duration
          };
          setTimeout(() => {
            this.showAllMarkers();
          }, 100);
        }
        //  return;
      },
      (error1) => {
        console.log(error1?.error?.message, "error1");
        this.toastr.error(
          error1?.error?.message
            ? error1?.error?.message
            : "please check internet connection"
        );
        this._logger.error("UI", "customer side getotsdetails", error1?.error);
      }
    );
  }
  //  private handleVisibilityChange = () => {
  //   if (document.visibilityState === 'hidden') {
  //     console.log('Browser tab is not visible');
  //     // Perform any cleanup or pause actions
  //   } else if (document.visibilityState === 'visible') {
  //     console.log('Browser tab is visible again');
  //     this.getTaskData();
  //     // Resume actions or refresh state
  //   }

  handleVisibilityChange = () => {
    if (document.hidden) {
      console.log("🔒 User locked the phone or switched apps");
      if (this.intervalId) {
        clearInterval(this.intervalId);
      }
    } else {
      console.log("🔒 User un locked the phone or switched apps");
      this.getTaskData();
    }
  };

  getsanitizeprofileurl(data) {
    return this.domsanitizer.bypassSecurityTrustUrl(data);
  }
  updateUserLocation(user: any, location: any) {
    let loc = JSON.parse(location?.lastLoc);
    user["lat"] = loc?.lat;
    user["lng"] = loc?.lng;
    user.currentTS = location?.currentTS;
    this.deliveryloc = loc;
    this.origin = this.deliveryloc;
    user["utcTS"] = location?.utcTS;
    user["isStatus"] = false;
    user["errorSelected"] = false;
    user["isGreyOut"] = false;
    this._logger.info("UI", "customer side Reciving LOc", user);
  }
  getGeoLocation(latlng: any): Observable<any> {
    // console.log('Getting address: ', latlng);
    let geocoder = new google.maps.Geocoder();
    return Observable.create((observer) => {
      geocoder.geocode(
        {
          location: latlng,
        },
        (results, status) => {
          if (status == google.maps.GeocoderStatus.OK) {
            observer.next(results[0]?.formatted_address);
            observer.complete();
          } else {
            // console.log('Error: ', results, ' & Status: ', status);
            observer.error();
          }
        }
      );
    });
  }

  statusShowFun(data: any, i: any) {
    this.data[i]["errorSelected"] = true;
    let utcTS = new Date().toISOString();
    let t1 = new Date(utcTS);
    let t2 = new Date(data?.utcTS);
    let gap = Math.abs(t1.getTime() - t2.getTime()) / 1000;
    if (gap < 60) {
      this.data[i]["timeGap"] = Math.floor(gap) + "secs";
      console.log(this.data[i]["timeGap"], "this.data[i]['timeGap']");
    }
    if (gap >= 60 && gap < 3600) {
      let hour = Math.floor(gap / 60);

      this.data[i]["timeGap"] = hour + "mins";
    }
    if (gap >= 3600 && gap < 86400) {
      let day = Math.floor(gap / 3600);
      this.data[i]["timeGap"] = day + "hours";
    }
    if (gap >= 86400) {
      let day = Math.floor(gap / 86400);
      this.data[i]["timeGap"] = day + "days";
    }
    // this.timeGap
  }
  statusShowClose(i) {
    this.data[i]["errorSelected"] = false;
  }

  feedbackPopup() {
    // this.dialog.open(CustomerReviewPopup, {
    //   width: "500px",
    //   height: "500px",
    //   panelClass: "review-coming-popup",
    //   data: [this.customerDetails, this.headerCompanyData],
    // });
    let data ={
      type:'customer',
      name:this.headerCompanyData?.task?.custName,
      phone:this.headerCompanyData?.task?.custMob,
      email:this.headerCompanyData?.task?.custEmail,
      token:this.headerCompanyData?.token
    }
    this.dialog.open(FeedbackModalComponent, {
      data: data
      // panelClass: "review-coming-popup",

      });
  
  }

  comingSoonPopup() {
    this.dialog.open(FeatureComingSoonComponent, {
      width: "400px",
      height: "300px",
      panelClass: "feature-coming-popup",
    });
  }
  //after click on submite render below component code start
  // afterDeliverdOrderRoute(){
  //   this.router.navigate(['/orderDeliverd'])
  // }
  //after click on submite render below component code end
  infotabsShow(data) {
    this.infoShow = data;
  }
  centerChanged(ev) {
    //  console.log(ev,"ev checking");
    this.mapmove = true;
  }
  disableMapmove() {
    console.log(this.destination, "this.destination");
    this.lat = null;
    this.lng = null;
    setTimeout(() => {
      if (this.deliveryloc != undefined) {
        this.lat = this.deliveryloc?.lat;
        this.lng = this.deliveryloc?.lng;
      } else {
        this.lat = this.destination?.lat;
        this.lng = this.destination?.lng;
      }
      setTimeout(() => {
        this.mapmove = false;
      }, 500);
    }, 100);
  }
  copyURL(source?) {
    let isActive = $("#share_modal_id").hasClass("active");
    if (source) {
      $("#share_media_modal").css("display", "none");
      $(".alert").css("display", "block");

      setTimeout(() => {
        $(".alert").css("display", "none");
      }, 2000);
      if (isActive) {
        $("#share_modal_id").toggleClass("active");
      }
    }

    let dummy = document.createElement("input");
    document.body.appendChild(dummy);
    dummy.value = this.SHARE_URL;
    if (this.isiOS()) {
      var range, selection;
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
    document.execCommand("copy");
    document.body.removeChild(dummy);
    // console.log("SHARE LINK: ", this.SHARE_URL);
    window.location.href =
      "whatsapp://send?text=" +
      encodeURIComponent(" - " + "let's stay in sync: " + this.SHARE_URL);
  }
  map: any;
  private bounds: any;
  handleMapReady(map: any) {
    this.map = map;
  }
  zoom = 15;
  public renderOptions = {
    suppressMarkers: true,
    preserveViewport: true,
  };
  handleDirectionsResponse(event: any) {
    if (!this.bounds) {
      const directions = event.routes[0].legs[0];
      this.bounds = new google.maps.LatLngBounds();
      directions.steps.forEach((step: any) => {
        this.bounds.extend(step.start_location);
        this.bounds.extend(step.end_location);
      });
      this.map.fitBounds(this.bounds);
    }
  }
  fitPolylineBounds() {
    if (!this.bounds) {
      this.bounds = new google.maps.LatLngBounds();
      this.polylinePath.forEach((point) => {
        this.bounds.extend(new google.maps.LatLng(point.lat, point.lng));
      });
      this.map.fitBounds(this.bounds);
    }
  }
  public markerOptions = {
    origin: {
      icon: "",
      height: 0,
      width: 0,
      opacity: 0,
      infoWindow: ``,
    },
    destination: {
      icon: "",
      height: 0,
      width: 0,
      opacity: 0,
      infoWindow: ``,
    },
  };
  AddressChangeSel(i) {
    console.log(i, "index");
    this.animatedDragShow = true;
    // ev,data,mai,i
    // console.log(ev,data,"address");
    // this.markerApproachData[mai]['checked'] = true;
    // // for(let k = 0; k < this.markerApproachData?.length;i++){
    // if(data?.title === 'Search Destination'){
    //   // alert("true")
    //   this.addressShow = true;
    //   this.markerMoveShow = false;
    //   this.data[i].markermove = false;
    //   this.showUpdateLocation = false;
    //   this.showSubmitUpdateLocation = true;
    //   // this.data[i].info = false;
    // }else{
    //   // alert("false")
    //   this.addressShow = false;
    //   this.markerMoveShow = true;
    //   this.data[i].markermove = true;
    //   this.data[i].info = false;
    //   this.showUpdateLocation = false;
    //   this.showSubmitUpdateLocation = false;

    // }
    // }
    // this.addressInputShow = false;
    this.data[i].markermove = true;
  }
  handleAddressChange(address: any) {
    console.log(address, "address");
    this.noAddressFound = false;
    this.finaladdrshow = false;
    let addr = address?.name ? address?.name + "," : "";
    let final = addr + address.formatted_address;
    this.changeAddress.addr = final;
    this.changeAddress.lat = address.geometry.location.lat();
    this.changeAddress.lon = address.geometry.location.lng();
    this.customerAddressModel = this.changeAddress.addr;
    console.log(this.changeAddress, "this.changeAddress");
  }
  isiOS() {
    return navigator.userAgent.match(/ipad|iphone/i);
  }
  getIconUrl(i) {
   
    return i?.url;
   
  }
  getcolor(i) {
    if (
      i?.userName !== "target destination" &&
      (i?.isStatus == false || i?.isStatus == undefined) &&
      (i?.isGreyOut == false || i?.isGreyOut == undefined)
    ) {
      return "green";
    } else if (i?.isGreyOut == true) {
      return "red";
    }
    // else if(i.userUUID != this.currentUserDataMap?.userUUID && (i?.isStatus == false || i?.isStatus == undefined) && (i?.isGreyOut == false || i?.isGreyOut == undefined)){
    //  return 'blue';
    // }else if(i?.isStatus == true && (i?.isGreyOut == false || i?.isGreyOut == undefined)){
    //  return i.userUUID == this.currentUserDataMap?.userUUID ? 'green':'blue';
    // }else if(i?.isGreyOut == true){
    //   return 'red';
    // }
  }
  decodePolyline(encoded: string) {
    const poly: { lat: number; lng: number }[] = [];
    let index = 0,
      len = encoded.length;
    let lat = 0,
      lng = 0;

    while (index < len) {
      let b,
        shift = 0,
        result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlat = result & 1 ? ~(result >> 1) : result >> 1;
      lat += dlat;

      shift = 0;
      result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlng = result & 1 ? ~(result >> 1) : result >> 1;
      lng += dlng;

      poly.push({ lat: lat / 1e5, lng: lng / 1e5 });
    }
    return poly;
  }
  markerDragEnd(m, event) {
    console.log(m, event, event?.coords?.lat, "check drag");
    // setTimeout(()=>{
    this.getGeoLocation({
      lat: event?.coords?.lat,
      lng: event?.coords?.lng,
    }).subscribe((res) => {
      console.log(res, "get Address");

      const ca = {
        //  taskId: this.customerDetails.taskId,
        custAddr: {
          addr: res,
          lat: event?.coords?.lat,
          lon: event?.coords?.lng,
        },
      };
      // console.log(addr,"address input delivery")
      this._logger.info(
        "UI",
        "customer side updateTaskCustSideUpdateDetails API Req Input",
        ca
      );
      this._api
        .updateTaskCustSideUpdateDetails(ca, this.headerCompanyData?.token)
        .subscribe(
          (res1: any) => {
            this._logger.info(
              "UI",
              "customer side updateTaskCustSideUpdateDetails API Res",
              res1
            );
            console.log(res1, "Address updated sucessfully");
            console.log(res, "res check");
            if (
              res1?.data?.addressStatus?.status == "success" &&
              res1?.data?.addressStatus?.message == "Address sent for approval"
            ) {
              this.toastr.info(res1?.data?.addressStatus?.message);
              //   this.showcontentfornewaddress = "Awaiting approval for new address change"
              //   this.newmarker ={
              //   lat:event?.latLng?.lat(),lng:event?.latLng?.lng(),addr:res,
              //   url:'../../assets/img/AddressUpdatedMulti.gif'
              // }
              // this.showAllMarkers();
            } else if (
              res1?.data?.addressStatus?.message ==
              "Address already pending for approval"
            ) {
              console.log(res1?.data?.addressStatus?.message, "else");
              this.toastr.error(res1?.data?.addressStatus?.message);
              // // setTimeout(()=>{
              //   // this.customerDetails.custAddr = res;
              //   // this.customerDetails.custAddrLat = event?.latLng?.lat();
              //   // this.customerDetails.custAddrLon = event?.latLng?.lng();
              //   // console.log(this.customerDetails,"customer details")
              //   // this._event.taskAddrUpdatedClientEmit(this.customerDetails);
              //   for (let i = 0; i < this.data?.length;i++) {
              //     // console.log(res,this.data[i],"loop")
              //   // console.log(userUUID == this.data[i]?.userUUID,"userUUID == this.data[i]?.userUUID")
              //   // console.log(this.data[i],"this.data[i]")

              //    if(this.data[i]?.userName == 'target destination'){
              //      console.log(this.customerDetails,"this.changeAddress")
              //      this.destination = {lat:parseFloat(this.customerDetails?.custAddrLat),lng:parseFloat(this.customerDetails?.custAddrLon)}
              //     this.data[i]['lat'] = parseFloat(this.customerDetails?.custAddrLat);
              //     this.data[i]['lng'] = parseFloat(this.customerDetails?.custAddrLon);
              //     this.data[i].markermove = false;
              //    }
              //   }

              // // },1000)
            }

            //  this.toastr.info("Customer destination address updated successfully");
            //  this._logger.info("UI","customer side updateTaskCustAddress",this.customerDetails.taskId)
          },
          (err) => {
            console.log(err, "eror");
            this.toastr.error(
              err?.error?.message
                ? err?.error?.message
                : "please check internet connection"
            );
            this._logger.error(
              "UI",
              "customer side update address",
              this.customerDetails.taskId
            );
          }
        );
    });
    //  for(let i = 0;i < this.data?.length;i++){
    //    this.data[i].markermove = false;
    //  }
    // },100)
    this.showUpdateLocation = false;
    this.animatedDragShow = false;
  }

  showinfow(item) {
    item.info = true;
  }
  closeInfo(item, i) {
    // console.log()
    this.data[i].info = false;
  }
  clickedMarker(m, i) {
    for (let i = 0; i < this.data?.length; i++) {
      if (this.data[i].userName == m?.userName) {
        this.data[i].visible = false;
        this.data[i].info = true;
        setTimeout(() => {
          this.data[i].visible = true;
        }, 0);
      }
    }
  }

  newclickedMarker() {
    this.newmarker["info"] = true;
  }
  newcloseInfo() {
    this.newmarker["info"] = false;
  }

  showLocation() {
    this.customerAddressModel = "";
    this.showUpdateLocation = true;
    for (let i = 0; i < this.markerApproachData?.length; i++) {
      this.markerApproachData[i].checked = false;
    }
  }
  closeAddress() {
    this.showUpdateLocation = false;
    this.animatedDragShow = false;
  }
  submitUpdateLocation(data, ind) {
    this.animatedDragShow = false;
    this.addressShow = false;
    this.showUpdateLocation = false;
    this.showSubmitUpdateLocation = false;
    // for(let i = 0; i < this.markerApproachData?.length; i++){
    //   this.markerApproachData[i].checked = false;
    // }
    const ca = {
      // taskId: this.customerDetails.taskId,
      custAddr: {
        addr: this.changeAddress?.addr,
        lat: this.changeAddress?.lat,
        lon: this.changeAddress?.lon,
      },
    };
    this._logger.info(
      "UI",
      "task management updateTaskCustSideUpdateDetails API Req",
      ca
    );
    this._api
      .updateTaskCustSideUpdateDetails(ca, this.headerCompanyData?.token)
      .subscribe(
        (res1: any) => {
          // this.toastr.info("Customer destination address updated successfully");
          this._logger.info("UI", "customer side update address", {
            taskId: this.customerDetails.taskId,
          });
          if (
            res1?.data?.addressStatus?.status == "success" &&
            res1?.data?.addressStatus?.message == "Address sent for approval"
          ) {
            this.toastr.info(res1?.data?.addressStatus?.message);
            //   this.showcontentfornewaddress = "Awaiting approval for new address change";
            //   this.newmarker ={
            //   lat:this.changeAddress?.lat,lng:this.changeAddress?.lon,addr:this.changeAddress?.addr,
            //   url:'../../assets/img/AddressUpdatedMulti.gif'
            // }

            // for (let i = 0; i < this.data?.length;i++) {

            //   if(this.data[i]?.userName == 'target destination'){
            //    this.data[i]['lat'] = this.customerDetails.custAddrLat;
            //    this.data[i]['lng'] = this.customerDetails.custAddrLon;
            //   }else{

            //      }
            //    }
            console.log(this.data, "data checking");
            // setTimeout(()=>{
            // this.showAllMarkers();
            // },100)
          } else {
            this.toastr.error(res1?.data?.addressStatus?.message);
            this._logger.info(
              "UI",
              "task management updateTaskCustSideUpdateDetails API error",
              res1?.data?.addressStatus
            );
          }

          // setTimeout(()=>{
          //  this.destination = {lat:this.changeAddress?.lat,lng:this.changeAddress?.lon}
          // this.customerDetails.custAddr = this.changeAddress?.addr;
          // this.customerDetails.custAddrLat = this.changeAddress?.lat;
          // this.customerDetails.custAddrLon = this.changeAddress?.lon;
          // this.customerAddressModel = this.changeAddress?.addr;
          // console.log(this.customerDetails,"customerDetails")
          // //this._event.taskAddrUpdatedClientEmit(this.customerDetails);
          //   },100)
          // for (let i = 0; i < this.data?.length;i++) {

          //  if(this.data[i]?.userName == 'target destination'){
          //   this.data[i]['lat'] = this.changeAddress?.lat;
          //   this.data[i]['lng'] = this.changeAddress?.lon;
          //  }else{

          //     }
          //   }
        },
        (err) => {
          console.log(err, "eror");
          this.toastr.error(
            err?.error?.message
              ? err?.error?.message
              : "please check internet connection"
          );
          this._logger.info("UI", "customer side not update address", {
            taskId: this.customerDetails.taskId,
          });
        }
      );
    //
  }

  customerUpdateAddress() {
    for (let i = 0; i < this.data?.length; i++) {
      if (this.data[i].userName == "target destination") {
        this.data[i].visible = false;
        this.data[i].info = true;
        setTimeout(() => {
          this.data[i].visible = true;
        }, 0);
      }
    }
  }
  mobileFormVal() {
    let mobNumberPattern: RegExp = /^((\\+91-?)|0)?[0-9]{10}$/;
    this.mobileForm = this.formBuilder.group({
      mobile: [
        null,
        [Validators.required, Validators.pattern(mobNumberPattern)],
      ],
    });
  }
  getErrorMobile() {
    return this.mobileForm.get("mobile").hasError("required")
      ? "Mobile is required"
      : this.mobileForm.get("mobile").hasError("pattern")
      ? "Please enter a valid 10-digit mobile number."
      : "";
  }
  showMobileEdit() {
    this.showMobileInput = false;
  }
  mobileSubmit() {
    this.showMobileInput = true;
    let taskmobileupdate = {
      custMob: this.mobileForm.value.mobile,
    };
    console.log(this.emailForm.value, "forms");
    this._api
      .updateTaskCustSideUpdateDetails(
        taskmobileupdate,
        this.headerCompanyData?.token
      )
      .subscribe(
        (res1: any) => {
          console.log(res1, "res1 checking");
          this.toastr.info("Customer mobile updated successfully");
          this._logger.info("UI", "customer side update mobile", {
            taskId: this.customerDetails.taskId,
          });
          this.customerDetails.custMob = this.mobileForm.value.mobile;
        },
        (err) => {
          console.log(err, "eror");
          this.toastr.error(
            err?.error?.message
              ? err?.error?.message
              : "please check internet connection"
          );
          this._logger.info("UI", "customer side not update mobile", {
            taskId: this.customerDetails.taskId,
          });
        }
      );
  }
  checkfiedsMobile() {
    this.showMobileInput = true;
  }
  emailFormVal() {
    let emailregex: RegExp =
      /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
    let mobNumberPattern: RegExp = /^((\\+91-?)|0)?[0-9]{10}$/;
    this.emailForm = this.formBuilder.group({
      email: [null, [Validators.required, Validators.pattern(emailregex)]],
    });
  }
  getErrorEmail() {
    return this.emailForm.get("email").hasError("required")
      ? "Email is required"
      : this.emailForm.get("email").hasError("pattern")
      ? "Not a valid emailaddress"
      : "";
  }
  showEmailEdit() {
    this.showEmailInput = false;
  }
  emailSubmit() {
    this.showEmailInput = true;
    let taskemailupdate = {
      custEmail: this.emailForm.value.email,
    };
    console.log(this.emailForm.value, "forms");
    this._api
      .updateTaskCustSideUpdateDetails(
        taskemailupdate,
        this.headerCompanyData?.token
      )
      .subscribe(
        (res1: any) => {
          console.log(res1, "res1 checking");
          this.toastr.info("Customer email updated successfully");
          this._logger.info("UI", "customer side update email", {
            taskId: this.customerDetails.taskId,
          });
          this.customerDetails.custEmail = this.emailForm.value.email;
        },
        (err) => {
          console.log(err, "eror");
          this.toastr.error(
            err?.error?.message
              ? err?.error?.message
              : "please check internet connection"
          );
          this._logger.info("UI", "customer side not update email", {
            taskId: this.customerDetails.taskId,
          });
        }
      );
  }
  checkfiedsEmail() {
    this.showEmailInput = true;
  }

  //  handleAddressChange(address: any) {
  //   console.log(address,"address")
  //   this.noAddressFound = false;
  //   this.finaladdrshow = false;
  //   let addr = address?.name ? address?.name +',':'';
  //   let final = addr + address.formatted_address;
  //   this.currentAddres.addr = final;
  //   this.currentAddres.lat = address.geometry.location.lat();
  //   this.currentAddres.lon = address.geometry.location.lng();
  //   this.assignTaskForm.controls['address'].setValue(final);
  //   // placesRef.reset();
  // }

  handleInputChange(input: any, placesRef: any): void {
    this.finaladdrshow = true;
    this.query = input.target.value;
    if (placesRef?.place != undefined) {
    }

    if (this.customerDetails?.custAddr == this.customerAddressModel) {
      this.finaladdrshow = false;
    } else {
      if (input.isTrusted) {
        this.triggerDropdown();
      }
    }
  }

  // Trigger the dropdown manually after paste
  onPaste(event: ClipboardEvent, placesRef): void {
    this.noAddressFound = true;
    this.finaladdrshow = true;
    const inputElement = event.target as HTMLInputElement;
    const autocomplete = new google.maps.places.Autocomplete(inputElement);
    google.maps.event.addListener(autocomplete, "place_changed", () => {
      const place = autocomplete.getPlace();
      // this.invokeEvent(place);
      this.handleAddressChange(place);
    });
  }

  // Manually trigger dropdown display
  triggerDropdown(): void {
    if (this.customerAddressModel == "") {
      this.finaladdrshow = true;
    }

    const inputElement = document.querySelector(
      "input[ngx-google-places-autocomplete]"
    ) as HTMLInputElement;
    if (inputElement) {
      const event = new Event("input", { bubbles: true });
      inputElement.dispatchEvent(event);
    }
  }

  ngOnDestroy() {
    document.removeEventListener(
      "visibilitychange",
      this.handleVisibilityChange
    );
    // Clean up progress interval
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
    }
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  calculateDeliveryProgress(progressData) {
    if (!progressData) {
      return;
    }

    const toSeconds = (value: any): number => {
      if (typeof value === "number" && Number.isFinite(value)) {
        return value;
      }
      if (typeof value !== "string") {
        return 0;
      }

      const numeric = Number(value);
      if (Number.isFinite(numeric)) {
        return numeric;
      }

      const hoursMatch = value.match(/(\d+)\s*h/);
      const minutesMatch = value.match(/(\d+)\s*min/);
      const secondsMatch = value.match(/(\d+)\s*s/);
      const hours = hoursMatch ? parseInt(hoursMatch[1], 10) : 0;
      const minutes = minutesMatch ? parseInt(minutesMatch[1], 10) : 0;
      const seconds = secondsMatch ? parseInt(secondsMatch[1], 10) : 0;
      return hours * 3600 + minutes * 60 + seconds;
    };

    const toMeters = (value: any): number => {
      if (typeof value === "number" && Number.isFinite(value)) {
        return value;
      }
      if (typeof value !== "string") {
        return 0;
      }

      const numeric = Number(value);
      if (Number.isFinite(numeric)) {
        return numeric;
      }

      const kmMatch = value.match(/([\d.]+)\s*km/i);
      const mMatch = value.match(/([\d.]+)\s*m/i);
      if (kmMatch) {
        return parseFloat(kmMatch[1]) * 1000;
      }
      if (mMatch) {
        return parseFloat(mMatch[1]);
      }
      return 0;
    };

    let progressPercentage: number | null = null;

    const totalDurationSeconds = toSeconds(progressData.totalDuration);
    const remainingDurationSeconds = toSeconds(progressData.Duration);
    if (totalDurationSeconds > 0 && remainingDurationSeconds >= 0) {
      const timeElapsed = totalDurationSeconds - remainingDurationSeconds;
      progressPercentage = (timeElapsed / totalDurationSeconds) * 100;
    }

    if (progressPercentage === null) {
      const totalDistanceMeters = toMeters(progressData.totalDistance);
      const remainingDistanceMeters = toMeters(progressData.Distance);
      if (totalDistanceMeters > 0 && remainingDistanceMeters >= 0) {
        const distanceElapsed = totalDistanceMeters - remainingDistanceMeters;
        progressPercentage = (distanceElapsed / totalDistanceMeters) * 100;
      }
    }

    if (progressPercentage !== null) {
      const clamped = Math.max(0, Math.min(100, progressPercentage));
      this.zone?.run(() => {
        this.deliveryProgress = clamped;
        this.cdref?.detectChanges();
      });
    }
  }

  // Helper method to format duration
  formatDuration(seconds: number): string {
    if (seconds <= 0) return "0m";

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  }

  // Helper method to format distance
  formatDistance(meters: number): string {
    if (meters <= 0) return "0m";

    if (meters < 1000) {
      return `${Math.round(meters)}m`;
    } else {
      const km = (meters / 1000).toFixed(1);
      return `${km}km`;
    }
  }

  // Method to update progress with real data
  updateDeliveryProgress(newDistanceData: any) {
    this.distanceData = newDistanceData;
    this.calculateDeliveryProgress(newDistanceData);
  }
}

//Cuustomer Review Popup Start
@Component({
  selector: "customer-review-popup",
  templateUrl: "./customerReview-popup.html",
  styleUrls: ["./delivery-customer-view.component.scss"],
})
export class CustomerReviewPopup implements OnInit {
  rating: any;
  feedbackForm: FormGroup;
  submitted: boolean = false;
  constructor(
    private _api: TrackerApiService,
    private _appContext: ContextService,
    private formBuilder: FormBuilder,
    public dialogRef: MatDialogRef<CustomerReviewPopup>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private toastr?: ToastrService,
    private _logger?: LoggerService,
    public router?: Router
  ) {}
  ngOnInit() {
    //Form
    this.feedbackForm = this.formBuilder.group({
      feedbackComment: ["", [Validators.required]],
      rating: [null, [Validators.required]],
    });
    // var rating_length;
    // //RatingJS
    // $('.rating-container i').on('click', function () {
    //   $('.rating-container i').removeClass('active');
    //   $(this).nextAll('i').addClass('active');
    //   $(this).addClass('active');
    //   rating_length = $(this).nextAll('i').length + 1;

    //   console.log("Feedback Rating Here" + rating_length);

    //   // this.rating = rating_length;
    //   if ($(this).prevAll('i').length <= 2) {
    //     $('.rating-val').text(rating_length);
    //   }
    //   else {
    //     $('.rating-val').text(rating_length);
    //   }
    // // }.bind(this));
    // });
    // this.rating = rating_length;
  }

  // convenience getter for easy access to form fields
  get f() {
    return this.feedbackForm.controls;
  }
  submitRating() {
    console.log(this.data, this.feedbackForm.value, "submitRating()");
    let feedback = {
      // taskId: this.data?.taskId,
      ratings: this.feedbackForm?.value?.rating,
      review: this.feedbackForm?.value?.feedbackComment,
    };
    this._api.sendCustomerFeedBack(feedback, this.data[1]?.token).subscribe(
      (res: any) => {
        console.log(res, "feedback res");
        this.toastr.success("customer feedback updated successfully");
        this._logger.info("UI", "customer side feedback", {
          taskId: this.data[0]?.taskId,
        });
        this.dialogRef.close();
        // this.router.navigate(["orderDeliverd"])
      },
      (err) => {
        console.log(err, "eror");
        this.dialogRef.close();
        this.toastr.error(
          err?.error?.message
            ? err?.error?.message
            : "please check internet connection"
        );
        this._logger.error("UI", "customer side feedback", {
          taskId: this.data[0]?.taskId,
        });
      }
    );
  }
  //  getRating(val){
  //    this.rating = val;
  //  }
  //  FormFeedBackData() {
  //    this.submitted = true;
  // console.log(this._appContext.currentuserObj)
  // let userobj = this._appContext.currentuserObj;
  // userobj['fcomment'] = this.feedbackForm.value.feedbackComment;
  // userobj['frating'] = this.rating ;
  // console.log(userobj,"userobj checking")
  //    // stop here if form is invalid $('.rating-val').val()
  //    if (this.feedbackForm.invalid) {
  //        return;
  //    }
  //    $('#isFeedbackModal').toggleClass('show in');
  //    console.log(this.feedbackForm.value);
  //    alert('Submitted successfully');
  //    this.feedbackForm.reset();
  //    this.submitted = false;
  //    $('.rating-container i').removeClass('active');

  //    this._api.updateUserDetails(userobj).subscribe((res) => {
  //    console.log(res,'Feedback updated');
  //  });
  //  this.closeModalWithComponent('isFeedbackModal')
  //  }

  // Hide Modal
  // closeModalWithComponent(ModalStatusCall) {
  //  // Get Direction Modal handle
  //  if (ModalStatusCall === "isFeedbackModal") {
  //    // $('#isFeedbackModal').toggleClass('show in');
  //    this._appContext.feedbackModal = false;
  //  }
  // }
}

//Customer Review Popup End
