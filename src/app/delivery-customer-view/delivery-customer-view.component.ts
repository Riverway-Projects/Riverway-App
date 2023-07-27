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
  destination:any;
  eventObj: any;
  userObj: any;
  token:any;
  infoShow = "profile"
  SHARE_URL = "https://falcond.riverway.in/delivery";   
  add = "VV Palem Rd"
  dirLatLng;
  addressShow:boolean = false;
  markerMoveShow:boolean = false;
  markerApproachData = [
    {title:"Search Destination",checked:false},
    {title:"Move Marker",checked:false} 
  ];
  constructor(private pLocation: PlatformLocation,public _appContext?: ContextService,private _api?: TrackerApiService, public sanitizer?: Sanitizer,
    private apiService?:ApiService,
     private formBuilder?: FormBuilder,
    private _logger?: LoggerService, private _sanitizer?: DomSanitizer,
    private resolver?: ComponentFactoryResolver, private injector?: Injector,
    private emitservice?: LocationemitService,
    private _locationservice?: LocationService, private locservice?: LocationEventService,
    private trackerEventService?: EventService, private _event?: EventService,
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
    // this.router.events.subscribe((event: Event) => {
    //   // alert("route")
    //   console.log(event,"event")
    //   if (!!event && event instanceof RoutesRecognized) {
    //     const params = event.state.root.firstChild.queryParams;
    //     console.log("Inside routes recognized ... ", params);
    //     this._api.getTaskOtsDetailsForCustomer(params).subscribe(res=>{
    //       console.log(res,"res checking customer")
    //     })
    //   }
    // })
    let url = (this.pLocation as any).location.href;
    let ots = url.split('=')[1]
    console.log(url,ots,"url")
    this._api.getTaskOtsDetailsForCustomer(ots).subscribe((res:any)=>{
      this.customerRoomid = res;
      let socketTaskId = {
        taskId:res?.roomId
      }
   
      this._event.taskSubscribe(socketTaskId);
            console.log(res,"res checking customer");
            this._api.getTaskInfoDetailsForCustomer(res?.roomId).subscribe((task:any)=>{
                console.log(task,"task data");
                this.lat = parseFloat(task?.task?.custAddrLat);
                this.lng = parseFloat(task?.task?.custAddrLon);
                let obj =  { lat:parseFloat(task?.task?.custAddrLat), lng: parseFloat(task?.task?.custAddrLon),userUUID:"",userName:"target destination",info:false ,fit:false,markermove:false}
              this.data.push(obj);

              let userid = 'User:'+task?.task?.taskerId
              this._api.IOTGetUserDetails(userid).subscribe((user:any)=>{
                console.log(user,"user data")
                this.currentuser = user?.userDetails;
                let del = { lat:null, lng: null,userUUID:task?.task?.taskerId,userName:this.currentuser?.userName,info:false ,fit:false,markermove:false}
                this.customerDetails = task?.task;
                this.data.push(del)
                // alert("test")
                for (let i = 0; i < this.data?.length;i++) {
                  console.log(res,this.data[i],"loop")
                console.log(this.currentuser,this.data[i],"userUUID == this.data[i]?.userUUID")
                let userUUID = this.currentuser?.userUUID.split(':')[1];
                 if(userUUID == this.data[i]?.userUUID){
                  let locp = JSON.parse(this.currentuser?.lastLoc)
                    this.data[i].lat = locp?.lat;
                    this.data[i].lng = locp?.lng;
                    this.origin = locp;
                    this.origin = locp;
                    this.deliveryloc = locp;
                 }

              // }
            }
              })
             
              
              console.log(this.lat,this.lng,this.data,"final");
              this.destination = {lat:parseFloat(task?.task?.custAddrLat),lng:parseFloat(task?.task?.custAddrLon)}
              // if(this.customerDetails?.taskStatus > 0){
                
              })
          })
          this.trackerEventService.taskStatusUpdated().subscribe((res:any)=>{
            // alert("taskstatus updated");
            console.log(res,this.customerDetails,"reciving res task update delivery");
           if(this.customerDetails?.taskId == res?.taskId){
            this.customerDetails.taskStatus = res?.taskStatus;
            for (let i = 0; i < this.data?.length;i++) {
              console.log(res,this.data[i],"loop")
            console.log(this.currentuser,this.data[i],"userUUID == this.data[i]?.userUUID")
            let userUUID = this.currentuser?.userUUID.split(':')[1];
             if(userUUID == this.data[i]?.userUUID){
              let locp = JSON.parse(this.currentuser?.lastLoc)
                this.data[i].lat = locp?.lat;
                this.data[i].lng = locp?.lng;
                this.origin = locp;
                this.deliveryloc = locp;
             }

          }
           }
            // for (let i = 0; i < this.data?.length;i++) {
            //   // let userUUID = this.userListData[i]?.userUUID.split(':')[1];
            //   // if(res?.taskerId == userUUID){
            //     // alert("status match");
            //     console.log(res,this.[i],"match data")
            //     for(let j= 0;j < this.userListData[i]?.taskAssignList?.length;j++){
            //       if(this.userListData[i]?.taskAssignList[j].taskerId ==  this._appContext.currentUser.userUUID){
            //         if(this.userListData[i]?.taskAssignList[j]?.taskId == res?.taskId){
            //           this.userListData[i].taskAssignList[j]['taskStatus'] = res.taskStatus
            //         }
            //       }
            //     }
                // this.userListData[i]['taskApprovalShow'] = true;
                // this.taskAcceptDataFromSocket = res;
                // this.userListData[i]['taskApprovalData'] = res;
              //  for(let j = 0;j < this.userListData[i]?.taskAssignList?.length;j++){
              //     if()
              //  }
        
              // }else{
              //   // this.userListData[i]['taskApprovalShow'] = false;
              // }
            // }
        
          })
          this._trackerUsers.receivingLocationFromSocket().subscribe((res:any) =>{
            this._logger.info("UI","location reciving from socket",{data:res});
            console.log(res,"location from socket in delivery")
            if(this.customerDetails.taskStatus > 0){
            let userUUID = res?.userUUID.split(':')[1];
          for (let i = 0; i < this.data?.length;i++) {
            console.log(res,this.data[i],"loop")
          console.log(userUUID == this.data[i]?.userUUID,"userUUID == this.data[i]?.userUUID")
           if(userUUID == this.data[i]?.userUUID){

            let loc:any = JSON.parse(res?.lastLoc);
            console.log(loc,this.data[i],"loc parse")
             this.data[i]['lat'] = loc?.lat;
             this.data[i]['lng'] = loc?.lng;
             this.data[i]['userName'] = res?.userName;
            //  this.origin = {lat:loc?.lat,lng:loc?.lng}
             this.deliveryloc = loc;
            //  this.deliveryloc.lng = loc?.lat;
             console.log(this.data[i],"data socket changed ")
            //  this.userListData[i].currentTS = res?.currentTS;
              } 
            }
            }
          })
    // this.mapsAPILoader.load().then(() => {
    //   // this.setCurrentLocation();
    //   if ('geolocation' in navigator) {
    //     navigator.geolocation.getCurrentPosition((position) => {
    //       // alert("posi")
    //     //  console.log(position,"position");
    //     //  console.log(position.coords);
    //     //  let latLng2 = {
    //     //   lastLoc: JSON.stringify({ lat: position.coords.latitude, lng: position.coords.longitude }),
    //     //   accuracy: position.coords.accuracy, altitude: position.coords.altitude, altitudeAccuracy: position.coords.altitudeAccuracy,
    //     //   heading: position.coords.heading, speed: position.coords.speed, loctimestamp: position.timestamp,
    //     //   userName: this.userObj['userName'], userUUID: this.userObj['userUUID'], eventId: this.eventObj['eventUUID'],
    //     //   currentTS: new Date().getTime()
    //     // };
    //     // this.locservice.updateLocation(latLng2);
    //       this.currentPosition = position;
    //       this._logger.info("UI","getting location from browser initial",{userUUID: this._appContext.currentUser['userUUID']})
    //       if(this.currentPosition){
    //         // alert("current")
    //         // console.log(this._appContext.eventData,"this._appContext.eventData");
    //         // console.log(this.eventObj,"event obj")
    //       this._api.getAllUsers(this._appContext.eventData['eventUUID']).subscribe((users) => {
    //         let userList = users['usersData'];
    //         this._logger.info("UI", "getAllusers api response", { component: "map", userUUID: this._appContext.currentUser['userUUID'],data:users});
         
    //         // alert("ngoninit")
    //         // let userListData = users['usersData'];
    //         // this.userListData = users['usersData'];
    //         // console.log(this._appContext.currentUser,"this._appContext.currentUser")
    //         // console.log(this.userListData,"this.userListData checking map1")
    //         let lati:any = this.currentPosition?.coords?.latitude
    //         let long:any = this.currentPosition?.coords?.longitude
    //       let lastLoc = {lat:lati,lng:long};
    //       // console.log(lastLoc,"lastLoc")
    //         for(let i = 0;i< users['usersData']?.length;i++){
    //           if(users['usersData'][i].userUUID == this._appContext.currentUser.userUUID){
    //             // alert("match")
    //             this.lat = lati;
    //             this.lng = long;
    //             this.center =[lati,long]
    //             // console.log(typeof lati,typeof long,"datatype")
    //             this.origin.lat = Number(lati);
    //             this.origin.lng = Number(long);
    //             // console.log(typeof lati,typeof long,"datatype")
    //             // console.log(typeof this.origin.lat,typeof this.origin.lng,"datatype1")
    //             // users['usersData'][i].lastLoc = JSON.stringify(lastLoc);
    //             this.zoom = 15;
    //             let del:any = { lat: parseFloat(this.lat), lng: parseFloat(this.lng),userUUID:users['usersData'][i].userUUID,userName:users['usersData'][i].userName,
    //             info:false,userProfile:users['usersData'][i].userProfile,fit:true,markermove:false };
    //             this.data.push(del);
    //             this.currentUserDataMap = users['usersData'][i];
    //             // console.log(typeof this.currentUserDataMap?.trackFrom,"type check")
    //             if(this.currentUserDataMap?.trackFrom == undefined){
    //               this.currentUserDataMap["trackFrom"] = "Web App";
    //             }
               
    //           }
    //           // users['usersData'][i]['isStatus'] = false;
    //           // users['usersData'][i]['isGreyOut'] = false;
    //           // users['usersData'][i]['infoSelected'] = false;
    //           // users['usersData'][i]['errorSelected'] = false;
    //           // users['usersData'][i]['locationDelaySelected'] = false;
    //         }
    //         // this.userListData = users['usersData']
    //         // console.log( this.userListData,"after  this.userListData");
    //         this._logger.info("UI", "after get all users adding extra properties", { component: "map", userUUID: this._appContext.currentUser['userUUID'],data:this.data});
    //         this.trackFromBrowser();
          
    //       })
    //     }
    //     });
    //   }
      
    // });
   
    // this._trackerUsers.receivingLocationFromSocket().subscribe((res:any) =>{
    //   this._logger.info("UI","location reciving from socket",{data:res})
    // for (let i = 0; i < this.data?.length;i++) {
    //  if(res?.userUUID == this.data[i]?.userUUID){
    //   // console.log(res,"res socket");
    //   let sdata = JSON.parse(res?.lastLoc);
    //    this.data[i].lat = parseFloat(sdata?.lat);
    //    this.data[i].lng = parseFloat(sdata?.lng);

    //   // this.origin = {lat:Number(sdata?.lat),lng:Number(sdata?.lat)} ;
    //    this.dirLatLng =  {lat:Number(sdata?.lat),lng:Number(sdata?.lng)};
    //   // this.origin.lng =  Number(sdata?.lat);
    //   //  console.log(this.origin,this.data[i],"origin data socket lat lng")
    //     } 
    //   }
    // })
//console.log(this.getGeoLocation(this.add),"address");
// this.getGeoLocation(this.add).subscribe(res=>{
//   // console.log(res.lat(),res.lng(),"address res")
// })
if(this.deliveryloc?.loc !=undefined && this.deliveryloc?.lng !=undefined){
setInterval(()=>{
  
  let obj = this.deliveryloc;
  console.log(this.dirLatLng,typeof this.dirLatLng,"check")
  // this.lat = obj.lat;
  // this.lng = obj.lng;
 
  //  this.center =[obj.lat,obj.lng]
    this.origin =  obj;
    this.zoom = 15;
 
},30000)

  }  
  }

  getGeoLocation(latlng: any): Observable<any> {
    console.log('Getting address: ', latlng);
    let geocoder = new google.maps.Geocoder();
    return Observable.create(observer => {
        geocoder.geocode({
          'location': latlng
        }, (results, status) => {
            if (status == google.maps.GeocoderStatus.OK) {
                observer.next(results[0]?.formatted_address);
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
    // this.data[i].info = false;
  }else{
    // alert("false")
    this.addressShow = false;
    this.markerMoveShow = true;
    this.data[i].markermove = true;
    this.data[i].info = false;
   
  }
// }
  
}
handleAddressChange(address: any) {
  // console.log(address,"address")
  // this.userAddress = address.formatted_address
  // this.userLatitude = address.geometry.location.lat()
  // this.userLongitude = address.geometry.location.lng()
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
  this.destination = {lat:event?.latLng?.lat(),lng:event?.latLng?.lng()}
  this.getGeoLocation(this.destination).subscribe(res=>{
    // console.log(res,"get Address");
  //   let addr = {
  //     taskId:this.currentTaskId,
  //     custAddr:  this.currentAddres
  // }
 
  //     this._api.updateTaskCustAddress(addr).subscribe((res:any)=>{
  //       console.log(res,"Address updated sucessfully")
  //       this.toastr.info(res?.message);
  //     },
  //     err=>{
  //       console.log(err,"eror")
  //       this.toastr.error(err?.error?.message);
  //     }
  //     )

  })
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
}
