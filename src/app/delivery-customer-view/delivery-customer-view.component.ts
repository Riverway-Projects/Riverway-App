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
import { Observable } from 'rxjs';
import { PlatformLocation } from '@angular/common';
import { Router, RoutesRecognized,Event } from '@angular/router';
import { FeedbackModalComponent } from '../feedback-modal/feedback-modal.component';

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
  destination = {lat:null,lng:null};
  eventObj: any;
  userObj: any;
  token:any;
  infoShow = "profile"
  SHARE_URL = "https://falcond.riverway.in/delivery";   
  add = "VV Palem Rd"
  dirLatLng;
  addressShow:boolean = false;
  markerMoveShow:boolean = false;
  showUpdateLocation:boolean = false;
  showSubmitUpdateLocation:boolean = true;
  markerApproachData = [
    {title:"Search Destination",checked:false},
    {title:"Move Marker",checked:false} 
  ];
  distance = [];
  showContent:boolean = false;
  showData = "";
  changeAddress = {addr:null,lat:null,lon:null};
  timedata;
  distanceData:any = [];
  constructor(private pLocation: PlatformLocation,public _appContext?: ContextService,private _api?: TrackerApiService, public sanitizer?: Sanitizer,
    private apiService?:ApiService,
     private formBuilder?: FormBuilder,
    private _logger?: LoggerService, private _sanitizer?: DomSanitizer,
    private resolver?: ComponentFactoryResolver, private injector?: Injector,
    private emitservice?: LocationemitService,
    private _locationservice?: LocationService, private locservice?: LocationEventService,
    private _event?: EventService,
    private _trackerUsers?:TrackingUsersService, private mapsAPILoader?: MapsAPILoader,
    private toastr?: ToastrService,private cdref?: ChangeDetectorRef,public dialog?: MatDialog,
    private trackerApiSocketService?: TrackerApiSocketService,private gmapsApi?: GoogleMapsAPIWrapper,
    private router?: Router) {
      this.eventObj = this._appContext.eventData;
      this.userObj = this._appContext.currentUser;
      this.token = this._appContext.socketToken;
      
     }
  data = [
    
   
  ]
  center;
  customerDetails;
  customerRoomid;
  deliveryloc:any;
  currentuser;
  ngOnInit() {
    let url = (this.pLocation as any).location.href;
    let ots = url.split('=')[1]
    // console.log(url,ots,"url")
    this._api.getTaskOtsDetailsForCustomer(ots).subscribe((res:any)=>{
      console.log(res,"res ots")

      this.customerRoomid = res;
      let socketTaskId = {
        taskId:res?.roomId
      }
      this._event?.init(res?.token);
      this.locservice?.listeners(res?.token);
      // this._event.taskSubscribe(socketTaskId);
      // this._eent.taskSubscribe(socketTaskId);
            // console.log(res,"res checking customer");
            this._api.getTaskInfoDetailsForCustomer(res?.roomId).subscribe((task:any)=>{
                console.log(task,"task data");
                let evTaskId = {
                  taskId:task?.task?.taskId
                }
                // let locTaskId = {
                //   roomId:task?.task?.taskId
                // }
               
                this._event.taskSubscribe(evTaskId);
                this.locservice.taskSubscribe(evTaskId);
                this._event.taskStatusUpdated().subscribe((res:any)=>{
                  // alert("taskstatus updated");
                  // console.log(res,this.customerDetails,"reciving res task update delivery");
                 if(this.customerDetails?.taskId == res?.taskId){
                  this.customerDetails.taskStatus = res?.taskStatus;
                  for (let i = 0; i < this.data?.length;i++) {
                    // console.log(res,this.data[i],"loop")
                  // console.log(this.currentuser,this.data[i],"userUUID == this.data[i]?.userUUID")
                  let userUUID = this.currentuser?.userUUID.split(':')[1];
                   if(userUUID == this.data[i]?.userUUID && this.customerDetails.taskStatus == 1){
                    this.showContent = true;
                    this.showData = "You order is on the way";
                    let locp = JSON.parse(this.currentuser?.lastLoc)
                      this.data[i].lat = locp?.lat;
                      this.data[i].lng = locp?.lng;
                      this.origin = locp;
                      this.deliveryloc = locp;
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

                   }
                   else if(userUUID == this.data[i]?.userUUID && this.customerDetails.taskStatus == 2){
                    this.showContent = true;
                    this.showData = "You order is delivered";
                    this.origin = {lat:null,lng:null};
                    this.destination = {lat:null,lng:null};
                  this.feedbackPopup();
                    // this.data.splice(i,1);
                    this.data = [];
                    this._event.disconnect();
                    this.locservice.disconnect();
                   }
                }
                 }
               
                })
               
                this._event.userDetailsUpdateFromSocket().subscribe((res:any)=>{
                  console.log(res,"res from socket user details customer view")
                  this._logger.info("UI","user details updated Recived from socket in customer view",{data:res})
                  // if(res?.userUUID != this._appContext.currentUser.userUUID){
                  for (let i = 0; i < this.data?.length;i++) {
                    let userid = 'User:'+this.data[i]?.userUUID;
                    if(res?.userUUID == userid){
                      this.data[i].userName = res?.userName;
                      this.data[i].userProfile = res?.userProfile;
                      } 
                     }
                })
                
                this.locservice.userLoc().subscribe((res:any) =>{
                  // alert("location")
                  console.log(res,this.customerDetails,"res from socket location customer view")
                  this._logger.info("UI","location reciving from socket in customer view",{data:res});
                  if(this.customerDetails.taskStatus == 1){
                  let userUUID = res?.userUUID.split(':')[1];
                 
                for (let i = 0; i < this.data?.length;i++) {
                  console.log(this.data[i],userUUID,"res loc")
                 if(userUUID == this.data[i]?.userUUID){
                  console.log(this.data[i],"data")
                  let loc:any = JSON.parse(res?.lastLoc);
                   this.data[i]['lat'] = loc?.lat;
                   this.data[i]['lng'] = loc?.lng;
                    console.log(res,loc,this.deliveryloc,"check")
                   this.deliveryloc = loc;
                    } 
                  }
                  }
                  })
                  this._event.taskAddressUpdated().subscribe((res:any)=>{
                    if(this.customerDetails?.taskId === res?.taskId){
                    this.customerDetails.custAddr = res?.custAddr;
                    this.destination = {lat:res?.custAddrLat,lng:res?.custAddrLon}
                    let userUUID = this.currentuser?.userUUID.split(':')[1];
                    for(let i = 0;i < this.data?.length;i++){
                      if(userUUID != this.data[i]?.userUUID){
                        this.data[i].lat = res?.custAddrLat;
                        this.data[i].lng = res?.custAddrLon;
                      }
                    }
                    }
                  })
                  this.locservice.directionsOn().subscribe((res:any) =>{
                    console.log(res,"res from socket directions customer view")
                      if(this.customerDetails.taskId === res?.taskId){
                        this.distanceData = res?.distance;
                      }
                    })
              let userid = 'User:'+task?.task?.taskerId
              this._api.IOTGetUserDetails(userid).subscribe((user:any)=>{
                console.log(user,"delivery user data:IOTGetUserDetails")
                // userDetails?.token
                console.log(task,"task data");
                
                this.lat = parseFloat(task?.task?.custAddrLat);
                this.lng = parseFloat(task?.task?.custAddrLon);
                let obj =  { lat:parseFloat(task?.task?.custAddrLat), lng: parseFloat(task?.task?.custAddrLon),userUUID:"",userName:"target destination",info:false ,fit:false,markermove:false}
                this.destination = {lat:parseFloat(task?.task?.custAddrLat), lng: parseFloat(task?.task?.custAddrLon)}
                this.data.push(obj);

              let userid = 'User:'+task?.task?.taskerId
                this.currentuser = user?.userDetails;
                let del = { lat:null, lng: null,userUUID:task?.task?.taskerId,userName:this.currentuser?.userName,
                  info:false ,fit:false,markermove:false,userProfile:this.currentuser?.userProfile}
                this.customerDetails = task?.task;
                this.data.push(del)
                // alert("test")
                for (let i = 0; i < this.data?.length;i++) {
                  // console.log(res,this.data[i],"loop")
                // console.log(this.currentuser,this.data[i],"userUUID == this.data[i]?.userUUID")
                let userUUID = this.currentuser?.userUUID.split(':')[1];
                 if(userUUID == this.data[i]?.userUUID && this.customerDetails.taskStatus == 1){
                  this.showContent = true;
                  this.showData = "You order is on the way";
                  let locp = JSON.parse(this.currentuser?.lastLoc)
                  if(locp?.lat !=null && locp?.lng !=null){
                    this.data[i].lat = locp?.lat;
                    this.data[i].lng = locp?.lng;
                    this.origin = locp;
                    this.deliveryloc = locp;
                  }
                    // console.log(this.lat,this.lng,this.data,"final");
              this.destination = {lat:parseFloat(task?.task?.custAddrLat),lng:parseFloat(task?.task?.custAddrLon)}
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
                 }
                 else if(userUUID == this.data[i]?.userUUID && this.customerDetails.taskStatus == 0){
                  this.showContent = true;
                  this.showData = "Waiting for the delivery person to accept the order";
                 }
                 else if(userUUID == this.data[i]?.userUUID && this.customerDetails.taskStatus == 2){
                  this.showContent = true;
                  this.showData = "Your order is delivered";
                  this._event.disconnect();
                    this.locservice.disconnect();
                 }
                 else if(userUUID == this.data[i]?.userUUID && this.customerDetails.taskStatus == -1){
                  this.showContent = true;
                  this.showData = "Waiting for the delivery person to accept the order";
                 }else{
                 
                 }
              // }
            }
              })
             
              
              
              })
          })
         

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

  getGeoLocation(latlng: any): Observable<any> {
    // console.log('Getting address: ', latlng);
    let geocoder = new google.maps.Geocoder();
    return Observable.create(observer => {
        geocoder.geocode({
          'location': latlng
        }, (results, status) => {
            if (status == google.maps.GeocoderStatus.OK) {
                observer.next(results[0]?.formatted_address);
                observer.complete();
            } else {
                // console.log('Error: ', results, ' & Status: ', status);
                observer.error();
            }
        });
    });
}
feedbackPopup(){

  this.dialog.open(FeedbackModalComponent,
    {
      width:'100px',
      height:'100px',
      // panelClass: 'feature-coming-popup'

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
                      // console.log("prev and current not same");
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
    // console.log("SHARE LINK: ", this.SHARE_URL);
    window.location.href = "whatsapp://send?text=" + encodeURIComponent( " - " + "let's stay in sync: " + this.SHARE_URL);
  }
  zoom = 10;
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
      icon: '',
      height:0,
      width:0,
      opacity: 0,
      infoWindow: ``
  },
};
AddressChangeSel(ev,data,mai,i){
  // console.log(ev,data,"address");
  this.markerApproachData[mai]['checked'] = true;
  // for(let k = 0; k < this.markerApproachData?.length;i++){
  if(data?.title === 'Search Destination'){
    // alert("true")
    this.addressShow = true;
    this.markerMoveShow = false;
    this.data[i].markermove = false;
    this.showUpdateLocation = false;
    // this.data[i].info = false;
  }else{
    // alert("false")
    this.addressShow = false;
    this.markerMoveShow = true;
    this.data[i].markermove = true;
    this.data[i].info = false;
    this.showUpdateLocation = false;
    this.showSubmitUpdateLocation = false;
   
  }
// }
  
}
handleAddressChange(address: any) {
  // console.log(address,"address")
  let addr = address?.name ? address?.name +',':'';
  let final = addr + address.formatted_address;
  this.changeAddress.addr = final;
  this.changeAddress.lat = address.geometry.location.lat();
  this.changeAddress.lon = address.geometry.location.lng();
  console.log(this.changeAddress,"this.changeAddress")
}
isiOS() {
  return navigator.userAgent.match(/ipad|iphone/i);
}
getIconUrl(i){ 
  //console.log(i,"user names checking")
  if(i?.userName !== 'target destination'){
    // return 'green';
    return '../../assets/img/green-rw-marker-60.svg'
  }else{
    return '../../assets/img/destination-icon.svg'
  }
  // else if(i.userUUID != this.currentUserDataMap?.userUUID && (i?.isStatus == false || i?.isStatus == undefined) && (i?.isGreyOut == false || i?.isGreyOut == undefined)){
  // //  return 'blue';
  // return '../../assets/img/blue-rw-marker-60.svg'
  // }else if(i?.isStatus == true && (i?.isGreyOut == false || i?.isGreyOut == undefined)){
  //  // return i.userUUID == this.currentUserDataMap?.userUUID ? 'green':'blue';
  //  return i.userUUID == this.currentUserDataMap?.userUUID ? '../../assets/img/green-rw-marker-60.svg':'../../assets/img/blue-rw-marker-60.svg';
  // }else if(i?.isGreyOut == true){
  //   //return 'red';
  //   return '../../assets/img/red-rw-marker-60.svg';
  // }

 
}
getcolor(i){ 
  if(i?.userName !== 'target destination'){
    return 'green';
  }
  // else if(i.userUUID != this.currentUserDataMap?.userUUID && (i?.isStatus == false || i?.isStatus == undefined) && (i?.isGreyOut == false || i?.isGreyOut == undefined)){
  //  return 'blue';
  // }else if(i?.isStatus == true && (i?.isGreyOut == false || i?.isGreyOut == undefined)){
  //  return i.userUUID == this.currentUserDataMap?.userUUID ? 'green':'blue';
  // }else if(i?.isGreyOut == true){
  //   return 'red';
  // }

 
}
markerDragEnd(m, event){
  // console.log(m,event,event?.latLng?.lat(),"check drag");
  // setTimeout(()=>{
 
  this.getGeoLocation(this.destination).subscribe(res=>{
    // console.log(this.customerDetails,res,"get Address");
   
  let addr =   {
     taskId: this.customerDetails.taskId,
     custAddr:  { addr:res,lat:event?.latLng?.lat(),lon:event?.latLng?.lng()}
  }
  // console.log(addr,"address input delivery")
      this._api.updateTaskCustAddress(addr).subscribe((res1:any)=>{
        // alert("api updated")
        console.log(res1,"Address updated sucessfully")

        this.destination = {lat:event?.latLng?.lat(),lng:event?.latLng?.lng()}
        this.customerDetails.custAddr = res;
        this.customerDetails.custAddrLat = event?.latLng?.lat();
        this.customerDetails.custAddrLon = event?.latLng?.lng();
        this._event.taskAddrUpdatedClientEmit(this.customerDetails);
        this.toastr.info(res1?.message);
      },
      err=>{
        console.log(err,"eror")
        this.toastr.error(err?.error?.message);
      }
      )

  })
  for(let i = 0;i < this.data?.length;i++){
    this.data[i].markermove = false;
  }
// },100)
      }


      
  showinfow(item){
    item.info = true;
  }
  closeInfo(item,i){
    // console.log()
    this.data[i].info = false;
  }
  clickedMarker(m,i){
    for(let i = 0; i < this.data?.length;i++){
      if(this.data[i].userUUID == m?.userUUID){
       this.data[i].info = true;
      }
    }
   
   }

   showLocation(){
    // alert("change")
    this.showUpdateLocation = true;
    for(let i=0; i < this.markerApproachData?.length;i++){
      this.markerApproachData[i].checked = false;
    }
   }
   submitUpdateLocation(data,ind){

    this.addressShow = false;
    this.showUpdateLocation = false;
    this.showSubmitUpdateLocation = false;
    for(let i = 0; i < this.markerApproachData?.length; i++){
      this.markerApproachData[i].checked = false;
    }
    this.destination = {lat:this.changeAddress?.lat,lng:this.changeAddress?.lon}
    this.customerDetails.custAddr = this.changeAddress?.addr;
    this.customerDetails.custAddrLat = this.changeAddress?.lat;
    this.customerDetails.custAddrLon = this.changeAddress?.lon;
    // console.log(this.destination,"this.destination")
    // console.log(this.customerDetails,"this.customerDetails")
   
    for (let i = 0; i < this.data?.length;i++) {
      // console.log(res,this.data[i],"loop")
    // console.log(userUUID == this.data[i]?.userUUID,"userUUID == this.data[i]?.userUUID")
    // console.log(this.data[i],"this.data[i]")
     if(data?.userUUID == this.data[i]?.userUUID){
      this.data[i]['lat'] = this.changeAddress?.lat;
      this.data[i]['lng'] = this.changeAddress?.lon;
     }else{

      // let loc:any =this.data[i]?.lastLoc;
      // // console.log(loc,this.data[i],"loc parse")
      //  this.data[i]['lat'] = loc?.lat;
      //  this.data[i]['lng'] = loc?.lng;
      // //  this.data[i]['userName'] = res?.userName;
      // //  this.origin = {lat:loc?.lat,lng:loc?.lng}
      //  this.deliveryloc = loc;
      //  this.deliveryloc.lng = loc?.lat;
      //  console.log(this.data[i],"data socket changed ")
      //  this.userListData[i].currentTS = res?.currentTS;
      // const mexicoCity = new google.maps.LatLng( this.data[i]['lat'],this.data[i]['lng']);
      // const jacksonville = new google.maps.LatLng(this.destination?.lat,this.destination?.lng);
      // const distance = google.maps.geometry.spherical.computeDistanceBetween(mexicoCity, jacksonville);
      // const finaldis:any = distance.toFixed(3);
      // this.distance = (finaldis/1000).toFixed(3);
      // console.log(finaldis,"distance")
      // console.log(finaldis/1000,"km")
        } 
      }
   }
}
