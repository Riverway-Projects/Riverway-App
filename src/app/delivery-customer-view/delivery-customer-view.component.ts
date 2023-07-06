import { ChangeDetectorRef, Component, ComponentFactoryResolver, Injector, OnInit, Sanitizer } from '@angular/core';
import { ContextService } from '../service/context.service';
import { TrackerApiService } from '../service/tracker-api.service';
import { ApiService } from '../service/api.service';
import { FormBuilder } from '@angular/forms';
import { LoggerService } from '../service/logger/logger.service';
import { DomSanitizer } from '@angular/platform-browser';
import { LocationemitService } from '../service/locationemit.service';
import { LocationService } from '../service/location.service';
import { LocationEventService } from '../service/tracker-location.service';
import { EventService } from '../service/event.service';
import { TrackingUsersService } from '../service/tracking-users';
import { GoogleMapsAPIWrapper, MapsAPILoader } from '@agm/core';
import { ToastrService } from 'ngx-toastr';
import { MatDialog } from '@angular/material/dialog';
import { TrackerApiSocketService } from '../service/tracker-api-socket-service';
import { type } from 'os';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-delivery-customer-view',
  templateUrl: './delivery-customer-view.component.html',
  styleUrls: ['./delivery-customer-view.component.scss'],
})
export class DeliveryCustomerViewComponent implements OnInit {
  an = "DROP";
  lat = null;
  lng = null;
  currentUserDataMap;
  currentPosition;
  browserInterval;
  origin = { lat: null, lng: null };
  destination = { lat: 15.1723533, lng: 79.7392658 };
  eventObj: any;
  userObj: any;
  token:any;
  infoShow = "profile"
  SHARE_URL = "https://falcond.riverway.in/delivery";   
  add = "VV Palem Rd"
  dirLatLng;
  constructor(public _appContext?: ContextService,private _api?: TrackerApiService, public sanitizer?: Sanitizer,
    private apiService?:ApiService,
     private formBuilder?: FormBuilder,
    private _logger?: LoggerService, private _sanitizer?: DomSanitizer,
    private resolver?: ComponentFactoryResolver, private injector?: Injector,
    private emitservice?: LocationemitService,
    private _locationservice?: LocationService, private locservice?: LocationEventService,
    private trackerEventService?: EventService, private _event?: EventService,
    private _trackerUsers?:TrackingUsersService, private mapsAPILoader?: MapsAPILoader,
    private toastr?: ToastrService,private cdref?: ChangeDetectorRef,public dialog?: MatDialog,
    private trackerApiSocketService?: TrackerApiSocketService,private gmapsApi?: GoogleMapsAPIWrapper) {
      this.eventObj = this._appContext.eventData;
      this.userObj = this._appContext.currentUser;
      this.token = this._appContext.socketToken;
      
     }
  data = [
    
    { lat: 15.1723533, lng: 79.7392658,userUUID:"",userName:"target destination",info:false  }
  ]

  ngOnInit() {
    this.mapsAPILoader.load().then(() => {
      // this.setCurrentLocation();
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition((position) => {
          // alert("posi")
         console.log(position,"position");
         console.log(position.coords);
        //  let latLng2 = {
        //   lastLoc: JSON.stringify({ lat: position.coords.latitude, lng: position.coords.longitude }),
        //   accuracy: position.coords.accuracy, altitude: position.coords.altitude, altitudeAccuracy: position.coords.altitudeAccuracy,
        //   heading: position.coords.heading, speed: position.coords.speed, loctimestamp: position.timestamp,
        //   userName: this.userObj['userName'], userUUID: this.userObj['userUUID'], eventId: this.eventObj['eventUUID'],
        //   currentTS: new Date().getTime()
        // };
        // this.locservice.updateLocation(latLng2);
          this.currentPosition = position;
          this._logger.info("UI","getting location from browser initial",{userUUID: this._appContext.currentUser['userUUID']})
          if(this.currentPosition){
            // alert("current")
            console.log(this._appContext.eventData,"this._appContext.eventData");
            console.log(this.eventObj,"event obj")
          this._api.getAllUsers(this._appContext.eventData['eventUUID']).subscribe((users) => {
            let userList = users['usersData'];
            this._logger.info("UI", "getAllusers api response", { component: "map", userUUID: this._appContext.currentUser['userUUID'],data:users});
         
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
                console.log(typeof lati,typeof long,"datatype")
                this.origin.lat = Number(lati);
                this.origin.lng = Number(long);
                console.log(typeof lati,typeof long,"datatype")
                console.log(typeof this.origin.lat,typeof this.origin.lng,"datatype1")
                // users['usersData'][i].lastLoc = JSON.stringify(lastLoc);
                let del:any = { lat: parseFloat(this.lat), lng: parseFloat(this.lng),userUUID:users['usersData'][i].userUUID,userName:users['usersData'][i].userName,info:false,userProfile:users['usersData'][i].userProfile };
                this.data.push(del);
                this.currentUserDataMap = users['usersData'][i];
                console.log(typeof this.currentUserDataMap?.trackFrom,"type check")
                if(this.currentUserDataMap?.trackFrom == undefined){
                  this.currentUserDataMap["trackFrom"] = "Web App";
                }
               
              }
              // users['usersData'][i]['isStatus'] = false;
              // users['usersData'][i]['isGreyOut'] = false;
              // users['usersData'][i]['infoSelected'] = false;
              // users['usersData'][i]['errorSelected'] = false;
              // users['usersData'][i]['locationDelaySelected'] = false;
            }
            // this.userListData = users['usersData']
            // console.log( this.userListData,"after  this.userListData");
            this._logger.info("UI", "after get all users adding extra properties", { component: "map", userUUID: this._appContext.currentUser['userUUID'],data:this.data});
            this.trackFromBrowser();
          
          })
        }
        });
      }
      
    });
   
    this._trackerUsers.receivingLocationFromSocket().subscribe((res:any) =>{
      this._logger.info("UI","location reciving from socket",{data:res})
    for (let i = 0; i < this.data?.length;i++) {
     if(res?.userUUID == this.data[i]?.userUUID){
      console.log(res,"res socket");
      let sdata = JSON.parse(res?.lastLoc);
       this.data[i].lat = parseFloat(sdata?.lat);
       this.data[i].lng = parseFloat(sdata?.lng);

      // this.origin = {lat:Number(sdata?.lat),lng:Number(sdata?.lat)} ;
       this.dirLatLng =  {lat:Number(sdata?.lat),lng:Number(sdata?.lng)};
      // this.origin.lng =  Number(sdata?.lat);
       console.log(this.origin,this.data[i],"origin data socket lat lng")
        } 
      }
    })
console.log(this.getGeoLocation(this.add),"address");
this.getGeoLocation(this.add).subscribe(res=>{
  console.log(res.lat(),res.lng(),"address res")
})

setInterval(()=>{
  //this.origin = { lat: null, lng: null };
  //let obj = { lat: 12.9955662, lng: 77.6847839 };
 
   //this.origin = { lat: null, lng: null };
  // let obj = { lat: 12.9761088, lng: 77.6738671 };
  console.log(this.dirLatLng,typeof this.dirLatLng,"check")
  if(this.dirLatLng != undefined){
    alert("set")
    this.origin =  this.dirLatLng;
  }
 

   //this.destination =  { lat: 15.1723533, lng: 79.7392658}


 

   //this.data[1].lat = obj?.lat;

  //this.data[1].lng = obj?.lng;
  

// },30000)
  //this.origin = obj;
//   this.gmapsApi.getNativeMap().then(map => {
//     alert("test")
//     var directionsService = new google.maps.DirectionsService;
//     var directionsDisplay = new google.maps.DirectionsRenderer;
// //     directionsDisplay.setMap(map);
//     directionsService.route({
//             origin: {lat: obj.lat, lng: obj.lng},
//            // destination: {lat: this.destination.latitude, lng: this.destination.longitude},
//             waypoints: [],
//             optimizeWaypoints: true
//           }, function(response, status) {
//                       if (status === 'OK') {
//                         alert("ok")
//                         directionsDisplay.setOptions({ preserveViewport: true });
//     directionsDisplay.setDirections(response);
//                       } else {
//                         window.alert('Directions request failed due to ' + status);
//                       }
//     });

// });
},30000)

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
  trackFromBrowser(){
    if(this.currentUserDataMap?.trackFrom == undefined || this.currentUserDataMap?.trackFrom == "Web App"){
      this._logger.info("UI","trackfrombrowser function executing",{data:this._appContext.currentUser})
      this.browserInterval = setInterval(()=>{
          if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
              (position) => {
                if (position) {
                  for(let i = 0;i< this.data?.length;i++){
                    if(this.data[i].userUUID == this._appContext.currentUser.userUUID){
                        let sendData = [{
                                          userUUID:this.data[i].userUUID,
                                          lastLoc: JSON.stringify({ lat: position.coords.latitude, lng: position.coords.longitude })
                                        }]
                        let latLng1 = {
                          lastLoc: JSON.stringify({ lat: position.coords.latitude, lng: position.coords.longitude }),
                          accuracy: position.coords.accuracy, altitude: position.coords.altitude, altitudeAccuracy: position.coords.altitudeAccuracy,
                          heading: position.coords.heading, speed: position.coords.speed, loctimestamp: position.timestamp,
                          userName: this.data[i]['userName'], userUUID: this.data[i]['userUUID'], eventId: this._appContext.eventData['eventUUID'],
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
                          "eventId": this._appContext.eventData['eventUUID'],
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
                    // let comp = JSON.parse(this.userListData[i].lastLoc);
                    if(this.data[i]?.lat == position.coords.latitude && this.data[i]?.lng == position.coords.longitude){
                      // this._logger.info("UI", "it's not sending location to socket from map component why bec current and previous locations same", { component: "map", userUUID: this._appContext.currentUser['userUUID'], loc: latLng1});
                    }else{
                      this.origin.lat = position.coords.latitude;
                      this.origin.lng = position.coords.longitude;
                      console.log("prev and current not same");
                      this._logger.info("UI", "sending location to socket from map component", { component: "map", userUUID: this._appContext.currentUser['userUUID'], loc: latLng1});
                      this._trackerUsers.browserlocationPublished(obj);
                      this.locservice.updateLocation(latLng1);
                      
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
    // alert("coming from mobile")get
    this._logger.info("UI","clear the set interval for location",{data:this._appContext?.currentUser})
    clearInterval(this.browserInterval);
  }
  }
  infotabsShow(data){
    this.infoShow = data;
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
    console.log("SHARE LINK: ", this.SHARE_URL);
    window.location.href = "whatsapp://send?text=" + encodeURIComponent( " - " + "let's stay in sync: " + this.SHARE_URL);
  }
  public renderOptions = {
    suppressMarkers: true,
}
public markerOptions = {
  origin: {
      icon: '',
      height:0,
      width:0
  },
  destination: {
      icon: '',
      height:0,
      width:0
      // infoWindow: `
      // <h4>Hello<h4>
      // <a href='http://www-e.ntust.edu.tw/home.php' target='_blank'>Taiwan Tech</a>
      // `
  },
};
isiOS() {
  return navigator.userAgent.match(/ipad|iphone/i);
}
getIconUrl(item){ 
 
    return '../../assets/img/green-rw-marker-60.svg'
  }
  getcolor(){ 
   return 'green';
   
  }
  showinfow(item){
    item.info = true;
  }
  closeInfo(item,i){
    this.data[i].info = false;
  }
}
