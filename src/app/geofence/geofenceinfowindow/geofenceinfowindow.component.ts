import { Component, Inject, Input, OnInit, ViewChild } from '@angular/core';
import { TrackerApiService } from '../../service/tracker-api.service';
// import { TrackerEventService } from '../../service/tracker-event.service';
import { EventService } from '../../service/event.service';

import { ContextService } from '../../service/context.service';
import { LoggerService } from 'src/app/service/logger/logger.service';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { empty } from 'rxjs';
import { MatRadioChange } from '@angular/material/radio';

// import { P } from '@angular/core/src/render3';

@Component({
  selector: 'app-geofenceinfowindow',
  templateUrl: './geofenceinfowindow.component.html',
  styleUrls: ['./geofenceinfowindow.component.scss']
})
export class GeofenceinfowindowComponent  implements OnInit{
   
  model;
  buzzMode = { audio: null, vibration: null };
  userDict = {};
  userObj;
  geoFenceObj;
  geofenceDetails;
  ringtoneMaxSize = 4194304; 
  infoShow:boolean = false;
  panelOpenState = false;
  selectAllUserisShow = false;
  @ViewChild('geofence_container') geofence_container;
  @ViewChild('user_row_gf') user_row_gf;
  @Input() currgeofenceData;
  userList;
  selectedData = [];
  ringtoneData = [
    {name:"RTC Receiver",ring:"assets/audio/webrtc_recivertone.ogg"},
    {name:"Slow Jingle Bells",ring:"assets/audio/US_Ringingtone.ogg"},
    // {name:" Two Turtle Doves",ring:"assets/audio/filling-your-inbox.ogg"}
  ];
  ringAlert =[
   {title:"Silent",name:"assets/img/chat_buzz_default.png"},
   {title:"Ring Only",name:"assets/img/chat_buzz_normal.png"},
   {title:"Vibrate Only",name:"assets/img/chat_buzz_hard.png"},
   {title:"Ring and Vibrate",name:"assets/img/chat_buzz_extra_hard.png"}
  ];
  approachData = [
    {title:"Enter"},
    {title:"Exit"}
  ]
  selectedItem: any;
  userGFList: any;
  geoFenceListData: any[] = []
  constructor(private eventService: EventService, private apiService: TrackerApiService, public _appContext: ContextService,
    private _logger: LoggerService, public dialogRef: MatDialogRef<GeofenceinfowindowComponent>,
    dialog: MatDialog,@Inject(MAT_DIALOG_DATA) public data: any) {
     
    // super({
    //   pixelOffset: new google.maps.Size(0, 0),
    //   disableAutoPan: true,
    //   zIndex: 100000
    // });
    // alert("info window constru") 
    // this._logger.debug("UI", "geofenceinfowindow constructor", { component: 'Geofenceinfowindow' });
  }
  ngOnInit(): void {
    console.log(this.currgeofenceData,"currgeofenceData")
    this.apiService.getAllUsers().subscribe((users) => {
           // alert("all users api")
           this._logger.info("UI","getting all users",{component:"geofenceinfowindow",data:users})
            console.log(users,"get all users")
            this.userList = users['usersData'];
            let   userWatchData = { "userId": null, "isCustomRingtoneSet":null, "enterexit": null, "alert": null, "dist": null, distanceUnit: null, "thres": false, "fence": false, ringtone: null };
            for (let user in this.userList) {
              this.selectedData.push({ "userId": null, "isCustomRingtoneSet":null, "enterexit": 'Enter', "alert": 'Ring Only', "dist": 0, distanceUnit: "m", "thres": false, "fence": false, ringtone: "assets/audio/webrtc_recivertone.ogg" });
              //exclude self user from gf list.
              // if (userList[user]['userUUID'] != this.userObj['userUUID']) {
              // this.addUserRow(userList[user]);
              // }
            }
          });

          this.apiService.getGFUserList(this.currgeofenceData.obj.userListId).subscribe((users) => {
            this._logger.info("UI","getting geofence users list from api",{component:"geofenceinfowindow",userListId:this.currgeofenceData.obj.userListId,data:users})
            console.log(users,"getgfuser list res")
            let userList = users['usrList'];
            let userList1 = JSON.stringify(users['usrList']);
            this.userGFList = [];
          
            for(let i = 0;i < userList.length;i++){
              console.log(JSON.parse(JSON.parse(userList[i])),"check")
              this.userGFList.push(JSON.parse(JSON.parse(userList[i])));
              // (<HTMLInputElement>document.getElementById('check-'+i)).checked = true;
              // document.getElementById('check-'+i).ariaChecked = "true";
              // for(let key in userList){
              //   this.userGFList[i][key] = JSON.parse(JSON.parse(userList[key]));
              // }
            }
            console.log(this.userList,"this.userList")
            for(let i = 0; i < this.userList?.length;i++){
              document.getElementById(`ring-${i}-1`).style.border = "2px solid #00000082";
              document.getElementById(`ring-${i}-1`).style.border = "2px solid #00000082";
              document.getElementById(`ring-${i}-1`).style.border = "2px solid #00000082";
              document.getElementById(`ring-${i}-1`).style.border = "2px solid #00000082";
              for(let j = 0; j < this.userGFList?.length;j++){
      
                if(this.userGFList[j]['userId'] == this.userList[i]?.userUUID){
                  this.selectedData[i]['userId'] = this.userList[i]?.userUUID;
                  this.selectedData[i]['dist'] = this.userGFList[j]['dist'];
                  this.selectedData[i]['distanceUnit'] = 'km'
                  // this.userGFList[j]['distanceUnit'];
                  this.selectedData[i]['enterexit'] = this.userGFList[j]['enterexit'];
                  this.selectedData[i]['ringtone'] = this.userGFList[j]['ringtone'];
                  document.getElementById(`ring-${i}-0`).style.border = "";
                  document.getElementById(`ring-${i}-1`).style.border = "";
                  document.getElementById(`ring-${i}-2`).style.border = "";
                  document.getElementById(`ring-${i}-3`).style.border = "";
                  for(let k = 0;k < this.ringAlert?.length;k++){
                    if(this.ringAlert[k]['title'] == this.userGFList[j]['alert']){
                      this.selectedData[i]['alert'] = this.userGFList[j]['alert'];
                      console.log(this.selectedData);
                      
                      document.getElementById(`ring-${i}-${k}`).style.border = "2px solid #00000082";
                    }else{
                      
                    }
                  }
               

                  
                  // return true;
                }else{
                  // return false;
                }
              }
            }
            console.log(this.userGFList,"this.userGFList");

            if (userList.length > 0) {
              for (let key in userList) {
                // populate users data initially.
                let userDet = JSON.parse(JSON.parse(userList[key]));
                console.log(userDet,"userDet")
                if (userDet.userId in this.userDict) {
                  let userDiv = this.userDict[userDet.userId];
                  let checkHolder = userDiv.getElementsByClassName("checkbox_container")[0];
                  // alert(checkHolder)
                  // distance and distance unit persistance.
                  $(userDiv).find('#alert_distance').val(userDet.dist);
                  $(userDiv).find('#dist_unit').val(userDet.distanceUnit);
    
                  // persisting enter or exit flag.
                  if ($(userDiv).find(`[value="${userDet.enterexit}"]`).length > 0)
                    $(userDiv).find(`[value="${userDet.enterexit}"]:eq(0)`).prop('checked', true);
    
                  // persisting buzz mode and icon.
                  $(userDiv).find('.chat_buzz_status .buzz_mode img:eq(0)').prop('src', $(userDiv).find(`.chat_buzz_status_list #${userDet.alert} img:eq(0)`).prop('src'));
                  $(userDiv).find(`.chat_buzz_status_list #${userDet.alert}`).addClass('alert_active');
    
                  // if user is checked or not persistance.
                  let inputTag = checkHolder.getElementsByTagName('input')[0];
                  inputTag.checked = true;
    
                  if (userDet.isCustomRingtoneSet) {
    
                    let newRingtone = $('.tone-template').clone();
                   
                    newRingtone.css('display', 'flex');
                    $(".custom.active_audio_parent").removeClass('active_audio_parent custom')
                    $(newRingtone).addClass("tone active_audio_parent custom");
                    $(newRingtone).find('audio').addClass('audio_active');
                    $(newRingtone).find('audio').attr('data-source', "data:audio/mp3;base64," + userDet.customRingtoneBase64);
                    $(newRingtone).find('source').attr('src', "data:audio/mp3;base64," + userDet.customRingtoneBase64);
                    $(newRingtone).find('span').html(userDet.customRingName);
                    $(userDiv).find('.list_of_tones').append(newRingtone);
                  } else {
                    // persisting selected ringtone and highlight the ringtone row.
                    $(userDiv).find('.chat_buzz_customize_list .tone').each((index, element) => {
                      if (userDet.ringtone == $(element).find('audio').attr('data-source')) {
                        $(element).find('audio').addClass('audio_active');
                        $(element).addClass('active_audio_parent');
                      }
                    });
                  }
                }
              }
            }
          });
  }
  // ngOnInit(){
  //   // alert("info window oninit")
  //   console.log(this._appContext.currentmapCenter,
  //     this._appContext.currentgeofenceDetails,
  //     this._appContext.currentgeofenceDetails,
  //     this._appContext.currentgeoFenceObj,
  //     this._appContext.currentuserObj,
  //     "this._appContext.currentGofenceDetails info")
  //     this.apiService.getAllUsers().subscribe((users) => {
  //       // alert("all users api")
  //       console.log(users,"get all users")
  //       let userList = users['usersData'];
  //       for (let user in userList) {
  //         // exclude self user from gf list.
  //         // if (userList[user]['userUUID'] != this.userObj['userUUID']) {
  //         // this.addUserRow(userList[user]);
  //         // }
  //       }
  //     });
  // }
  // @ViewChild(DemocomponentComponent, { static: false }) hello: DemocomponentComponent;
  ngAfterViewInit() {
    // alert("ngAfterInit");
    setTimeout(()=>{
      console.log("Hello ", this.geofence_container);
    },1000)
     
  }

 
  selectAllUser(ev) {
    console.log(this.userList,"this.userList")
    this.selectAllUserisShow = !this.selectAllUserisShow;
    if(ev.checked == true){
      for(let i = 0;i < this.userList?.length;i++){
        this.selectedData[i]['userId'] = this.userList[i]['userUUID'];
      }
    }else{
      for(let i = 0;i < this.userList?.length;i++){
        this.selectedData[i]['userId'] = null;
      }
    }
    console.log(this.selectedData,"select all use id")
  }
  inlineCheck(ev,data,i){
    console.log(this.selectedData,ev,data,i,"ev data checking");
    if(ev.checked == true){
      // alert("checked")
      // let   userWatchData = { "userId": data?.userUUID, "isCustomRingtoneSet":null, "enterexit": null, "alert": null, "dist": null, distanceUnit: null, "thres": false, "fence": false, ringtone: null };
      this.selectedData[i]['userId'] = data?.userUUID;
      console.log(this.selectedData,"after filter")
    }else{
      // alert("un checked")
      this.selectedData[i]['userId'] = null;
      console.log(this.selectedData,"after filter")
    }
  
  
  }
  getDistanceSel(value){
    console.log(value,value.target,value.target.value,"dist")
    for(let i = 0;i < this.userList?.length;i++){
     this.selectedData[i]['dist'] = value.target.value;
    }
    
    console.log(this.selectedData,"select all dist")
  }
  getDistanceUnitSel(value){
    // alert("unit")
    console.log(value,"value,i")
    for(let i = 0;i < this.userList?.length;i++){
      this.selectedData[i]['distanceUnit'] = value;
    }
      console.log(this.selectedData,"select all this.selectedData")
  }
  radioChangeSel(event: MatRadioChange, data) {
console.log(event,data,"ring tone data checking");
    if(event.source.checked === true){
      for(let i = 0;i < this.userList?.length;i++){
      this.selectedData[i]['ringtone'] = data.ring;
      }
    }
    console.log(this.selectedData,"select all this.selectedData ring")
  }
  approachChangeSel(event: MatRadioChange, data) {
    console.log(event,data,"ring tone data checking");
        if(event.source.checked === true){
          for(let i = 0;i < this.userList?.length;i++){
          this.selectedData[i]['enterexit'] = data.title;
          }
        }
        console.log(this.selectedData,"select allthis.selectedData enter exit")
      }
  getRingAlertSel(item){
    console.log(item,"ring alert"); 
    this.selectedItem = item.title;
    for(let i = 0;i < this.userList?.length;i++){
    this.selectedData[i]['alert'] = item.title;
    }
    console.log(this.selectedData,"select all ringAlert")
  }
  getDistance(value,i){
    console.log(value,value.target,value.target.value,i,"dist")
    this.selectedData[i]['dist'] = value.target.value;
    console.log(this.selectedData,"dist")
  }
  getDistanceUnit(value,i){
    // alert("unit")
    console.log(value,i,"value,i")
      this.selectedData[i]['distanceUnit'] = value;
      console.log(this.selectedData," this.selectedData")
  }
  radioChange(event: MatRadioChange, data,i) {
console.log(event,data,"ring tone data checking");
    if(event.source.checked === true){
      this.selectedData[i]['ringtone'] = data.ring;
    }
    console.log(this.selectedData,"this.selectedData ring")
  }
  approachChange(event: MatRadioChange, data,i) {
    console.log(event,data,"ring tone data checking");
        if(event.source.checked === true){
          this.selectedData[i]['enterexit'] = data.title;
        }
        console.log(this.selectedData,"this.selectedData enter exit")
      }
  getRingAlert(item,i,ind){
    document.getElementById(`ring-${i}-0`).style.border = "";
    document.getElementById(`ring-${i}-1`).style.border = "";
    document.getElementById(`ring-${i}-2`).style.border = "";
    document.getElementById(`ring-${i}-3`).style.border = "";
    console.log(item,i,"ring alert");
    this.selectedItem = item.title;
    this.selectedData[i]['alert'] = item.title;
    console.log(this.selectedData);
    document.getElementById(`ring-${i}-${ind}`).style.border = "2px solid #00000082";
  }
  saveGeofenceUsers(){
// alert("save");
console.log(this.selectedData,"save before selected data");
let fil = this.selectedData.filter((item) =>  {return item.userId != null});
console.log(fil,"save after selected data");
    // if(fil?.length > 0){
    //   console.log(this.currgeofenceData['obj']['userListId'],"currgeofenceData")
    //   this.apiService.updateGfUsrList(this.currgeofenceData['obj']['userListId'], fil).subscribe(data => {
    //           console.log(data,"after config");
    //   });
    // }else{
    //   alert("please choose");
    // }
  }
  getChecked(ev,data,ind){
    for(let i = 0; i < this.userGFList?.length;i++){
      
      if(this.userGFList[i]['userId'] == data?.userUUID){
        this.selectedData[ind]['userId'] = data?.userUUID;
        return true;
      }else{
        this.selectedData[ind]['userId'] = null;
        return false;
      }
    }

    console.log(this.selectedData,"this.selectedData")
   
  }
  initGeoFenceIW(userObj, geoFenceObj, geofenceDetails, gfNumber) {
    // alert("initGeoFenceIW checking")
    this.infoShow = true;
    console.log(userObj, geoFenceObj, geofenceDetails, gfNumber,"geofence info window")
    this.geoFenceObj = geoFenceObj;
    this.geofenceDetails = geofenceDetails;
    this.userObj = userObj;

    this.eventService.updateGfFenceAg(this.geoFenceObj['fenceId']).subscribe((data) => {
      // alert("updateGfFenceAg c" );
      console.log(data,"updateGfFenceAg checking res")
      this.eventService.updateGfFence(data);
    });

    this.eventService.updateGfUsrListAg(this.geoFenceObj['fenceId']).subscribe((data) => {
      this.eventService.updateGfUsrList(data);
    });

    this.eventService.deleteGfAg(this.geoFenceObj['fenceId']).subscribe((data) => {
      this.eventService.deleteGf(data);
    });

    this.apiService.getAllUsers().subscribe((users) => {
      // alert("all users api")
      console.log(users,"get all users")
      let userList = users['usersData'];
      for (let user in userList) {
        // exclude self user from gf list.
        // if (userList[user]['userUUID'] != this.userObj['userUUID']) {
        // this.addUserRow(userList[user]);
        // }
      }
    });

    // setTimeout(() => {
      this.apiService.getGFUserList(this.currgeofenceData.obj.userListId).subscribe((users) => {
        console.log(users,"getgfuser list res")
        let userList = users['usrList'];
        if (userList.length > 0) {
          for (let key in userList) {
            // populate users data initially.
            let userDet = JSON.parse(JSON.parse(userList[key]));

            if (userDet.userId in this.userDict) {
              let userDiv = this.userDict[userDet.userId];
              let checkHolder = userDiv.getElementsByClassName("checkbox_container")[0];
              // alert(checkHolder)
              // distance and distance unit persistance.
              $(userDiv).find('#alert_distance').val(userDet.dist);
              $(userDiv).find('#dist_unit').val(userDet.distanceUnit);

              // persisting enter or exit flag.
              if ($(userDiv).find(`[value="${userDet.enterexit}"]`).length > 0)
                $(userDiv).find(`[value="${userDet.enterexit}"]:eq(0)`).prop('checked', true);

              // persisting buzz mode and icon.
              $(userDiv).find('.chat_buzz_status .buzz_mode img:eq(0)').prop('src', $(userDiv).find(`.chat_buzz_status_list #${userDet.alert} img:eq(0)`).prop('src'));
              $(userDiv).find(`.chat_buzz_status_list #${userDet.alert}`).addClass('alert_active');

              // if user is checked or not persistance.
              let inputTag = checkHolder.getElementsByTagName('input')[0];
              inputTag.checked = true;

              if (userDet.isCustomRingtoneSet) {

                let newRingtone = $('.tone-template').clone();
               
                newRingtone.css('display', 'flex');
                $(".custom.active_audio_parent").removeClass('active_audio_parent custom')
                $(newRingtone).addClass("tone active_audio_parent custom");
                $(newRingtone).find('audio').addClass('audio_active');
                $(newRingtone).find('audio').attr('data-source', "data:audio/mp3;base64," + userDet.customRingtoneBase64);
                $(newRingtone).find('source').attr('src', "data:audio/mp3;base64," + userDet.customRingtoneBase64);
                $(newRingtone).find('span').html(userDet.customRingName);
                $(userDiv).find('.list_of_tones').append(newRingtone);
              } else {
                // persisting selected ringtone and highlight the ringtone row.
                $(userDiv).find('.chat_buzz_customize_list .tone').each((index, element) => {
                  if (userDet.ringtone == $(element).find('audio').attr('data-source')) {
                    $(element).find('audio').addClass('audio_active');
                    $(element).addClass('active_audio_parent');
                  }
                });
              }
            }
          }
        }
      });
    // }, 0);

    this.eventService.userAdded().subscribe((newUser: any) => {
      if (!this.userDict[newUser['userObject']['userUUID']]) {
        this.addUserRow(newUser['userObject']);
      }
    });

    // this.eventService.userRemoved().subscribe((removeUser: any) => {
    //   this.model.userListElement.removeChild(this.userDict[removeUser['userObject']['userUUID']]);
    //   delete this.userDict[removeUser['userObject']['userUUID']];
    // });

    // this.eventService.userDetailUpdated().subscribe((updatedUser: any) => {
    //   this.updateUserRow(updatedUser);
    // });

    // this.setContent(this.getGeoFenceInfowindowContent());
console.log(this.geofenceDetails,"this.geofenceDetails checking")
    // if ('fenceName' in this.geofenceDetails) {
      // this.model.geoFenceName.value = this.geofenceDetails?.fenceName;
    // }


    // this.model.cancelButton.addEventListener('click', function (e) {
    //   e.stopPropagation();
    //   $(".chat_buzz_criteria_list").css('display', 'none');
    //   $(".chat_buzz_status_list").css('display', 'none');
    //   $(".chat_buzz_customize_list").css('display', 'none');

    //   if (this.buzzMode.audio) {
    //     this.buzzMode.audio.pause();
    //   }

    //   if (this.buzzMode.vibration) {
    //     window.navigator.vibrate(0);
    //     this.buzzMode.vibration = false;
    //   }

    //   this.closeInfowindowAndPanCircle(gfNumber);

    //   this.model.content.setAttribute("style", "display: none;");
    // }.bind(this));

    // this.model.closeBtn.addEventListener('click', function (e) {
    //   this.closeInfowindowAndPanCircle(gfNumber);

    //   this.model.content.setAttribute("style", "display: none;");
    //   if (window.matchMedia('(max-width: 767px)').matches) {
    //     $('a.location_pin').css('display', 'flex');
    //   }
    // }.bind(this));

    // this.model.openInfo.addEventListener('click', function (e) {
    //   $('.geo-tip').css('display', 'block');
    // }.bind(this));

    // this.model.geoFenceName.addEventListener('focusout', function (e) {
    //   if (e.target.value != " " && e.target.value != this.geofenceDetails['fenceName']) {
    //     this._appContext.geoFenceList[this.geoFenceObj['fenceId']].fenceDetails['fenceName'] = e.target.value;
    //     this.apiService.updateGeofence(this.geoFenceObj['fenceId'], this._appContext.geoFenceList[this.geoFenceObj['fenceId']].fenceDetails).subscribe(data => {
    //       this.geofenceDetails = data['obj'];
    //       this._appContext.geoFenceList[this.geoFenceObj['fenceId']].fenceDetails = data['obj'];
    //       this.model.geoFenceName.value = e.target.value;
    //       this._logger.info(9001, "user set name for geofence", { component: 'Geofenceinfowindow', geofenceName: e.target.value, fenceId: this.geoFenceObj['fenceId'] });
    //     })
    //   }
    // }.bind(this));

    // this.model.watchBtn.addEventListener('click', function (e) {
    //   e.stopPropagation();
    //   $(".chat_buzz_criteria_list").css('display', 'none');
    //   $(".chat_buzz_status_list").css('display', 'none');
    //   $(".chat_buzz_customize_list").css('display', 'none');

    //   if (this.buzzMode.audio) {
    //     this.buzzMode.audio.pause();
    //   }

    //   if (this.buzzMode.vibration) {
    //     window.navigator.vibrate(0);
    //     this.buzzMode.vibration = false;
    //   }


    //   function getData(audioFile, callback) {
    //     var reader = new FileReader();

    //     reader.onload = function (event) {
    //       var result = event.target['result'];
    //       var data = (<string>result).split(',')
    //         , decodedImageData = btoa(data[1]);
    //       callback(decodedImageData);
    //     };
    //     reader.readAsDataURL(audioFile);
    //   }

    //   const sendBackend = (userList, selCount) => {
    //     this._logger.info(9002, "user watch list", { component: 'Geofenceinfowindow', fenceId: this.geoFenceObj['fenceId'], userList: userList });
    //     this.apiService.updateGfUsrList(this.geoFenceObj['userListId'], userList).subscribe(data => {
    //       console.log(data);
    //     });
    //     if (selCount > 0) {
    //       this.model.watchBtn.innerHTML = "UPDATE";
    //       this.model.content.setAttribute("style", "display: none");
    //     }
    //     else {
    //       this.model.watchBtn.innerHTML = "SAVE";
    //       this.model.content.setAttribute("style", "display: none");
    //     }
    //   }

    //   let me = this;
    //   if (this.model.geoFenceName.value <= 0) {
    //     alert("Please enter geofence name");
    //   }
    //   else {
    //     let userList = [];
    //     let selCount = 0;
    //     for (let key in this.userDict) {
    //       let userDiv = this.userDict[key];
    //       let checkHolder = userDiv.getElementsByClassName("checkbox_container");
    //       let buzzStatus = userDiv.getElementsByClassName("chat_buzz_status_list")[0]; // ring modes - silent, vibrate etc.
    //       let criteriaStatus = userDiv.getElementsByClassName("chat_buzz_criteria_list")[0]; // distance, distance unit, enter or exit.
    //       let ringtoneCustom = userDiv.getElementsByClassName("chat_buzz_customize_list")[0]; // notification tones.
    //       let currentBuzzMode = buzzStatus.getElementsByClassName('alert_active')[0];
    //       let distance = $(criteriaStatus).find('#alert_distance').val();
    //       let enterexit = $(criteriaStatus).find('input:checked').val();
    //       let distanceUnit = $(criteriaStatus).find('#dist_unit').val();
    //       let customRingtone = userDiv.getElementsByClassName("customRingtoneUrl")[0];
    //       let isCustomRingtoneSet = false;
    //       let customRingtoneBase64 = "";

    //       if (customRingtone.files[0] || $('.active_audio_parent.custom').length > 0) {
    //         isCustomRingtoneSet = true;
    //       }

    //       let audioSet = null;
    //       if (ringtoneCustom.getElementsByClassName("audio_active")[0]) {
    //         audioSet = ringtoneCustom.getElementsByClassName("audio_active")[0].dataset.source;
    //       } else {
    //         // default notification tone.
    //         audioSet = 'assets/audio/webrtc_recivertone.ogg';
    //       }

    //       if (!currentBuzzMode) {
    //         currentBuzzMode = 'ring_vibrate'; // default buzz mode.
    //       } else {
    //         currentBuzzMode = currentBuzzMode.id;
    //       }

    //       Array.from(checkHolder).forEach(function (element, index, array) {
    //         let divUser = <HTMLElement>element;
    //         let inputTag = divUser.getElementsByTagName('input')[0];
    //         let isChecked = inputTag.checked;
    //         if (isChecked) {
    //           let userWatchData = {};
    //           if (isCustomRingtoneSet) {
    //             if (customRingtone.files[0]) { // currently selected custom ringtone
    //               getData(customRingtone.files[0], (data) => {
    //                 customRingtoneBase64 = atob(data);
    //                 userWatchData = { "userId": key, isCustomRingtoneSet, customRingtoneBase64, customRingName: customRingtone.files[0].name, "enterexit": enterexit, "alert": currentBuzzMode, "dist": distance == 0 ? 100 : distance, distanceUnit: distanceUnit || 'm', "thres": false, "fence": false, ringtone: audioSet };
    //                 // add watch data to global service.
    //                 userList.push(userWatchData);
    //                 selCount++;

    //                 let newRingtone = $('.tone-template').clone();
    //                 newRingtone.css('display', 'flex');
    //                 $(".custom.active_audio_parent").removeClass('active_audio_parent custom')
    //                 $(newRingtone).addClass("tone active_audio_parent custom");
    //                 $(newRingtone).find('audio').addClass('audio_active');
    //                 $(newRingtone).find('audio').attr('data-source', "data:audio/mp3;base64," + customRingtoneBase64);
    //                 $(newRingtone).find('source').attr('src', "data:audio/mp3;base64," + customRingtoneBase64);
    //                 $(newRingtone).find('span').html(userWatchData['customRingName']);
    //                 $(userDiv).find('.list_of_tones').append(newRingtone);
    //               });
    //             } else if ($('.active_audio_parent.custom').length > 0) { // persist any old selected custom ringtone
    //               customRingtoneBase64 = $('.active_audio_parent.custom source').attr('src');
    //               userWatchData = { "userId": key, isCustomRingtoneSet, customRingtoneBase64, customRingName: $('.active_audio_parent.custom span').html(), "enterexit": enterexit, "alert": currentBuzzMode, "dist": distance == 0 ? 100 : distance, distanceUnit: distanceUnit || 'm', "thres": false, "fence": false, ringtone: audioSet };
    //               // add watch data to global service.
    //               userList.push(userWatchData);
    //               selCount++;
    //             }
    //           } else { // system ringtones.
    //             userWatchData = { "userId": key, isCustomRingtoneSet, customRingtoneBase64, "enterexit": enterexit, "alert": currentBuzzMode, "dist": distance == 0 ? 100 : distance, distanceUnit: distanceUnit || 'm', "thres": false, "fence": false, ringtone: audioSet };
    //             // add watch data to global service.
    //             userList.push(userWatchData);
    //             selCount++;
    //           }
    //         }
    //       })
    //     }

    //     sendBackend(userList, selCount);
    //   }
    // }.bind(this));

    // this.model.selectAllCheckBox.addEventListener('click', function () {
    //   let isChecked = this.model.selectAllCheckBox.checked;
    //   if (!isChecked) {
    //     this.model.selectAllCheckBox.checked = 0;
    //     for (let key in this.userDict) {
    //       let userDiv = this.userDict[key];
    //       let checkHolder = userDiv.getElementsByClassName("checkbox_container")[0];
    //       let inputTag = checkHolder.getElementsByTagName('input')[0];
    //       inputTag.checked = false;
    //     }
    //   }
    //   else {
    //     this.model.selectAllCheckBox.checked = 1;
    //     for (let key in this.userDict) {
    //       let userDiv = this.userDict[key];
    //       let checkHolder = userDiv.getElementsByClassName("checkbox_container")[0];
    //       let inputTag = checkHolder.getElementsByTagName('input')[0];
    //       inputTag.checked = true;
    //     }
    //   }
    // }.bind(this));
  }

  updateUserRow(userData) {
    let userRowDiv = this.userDict[userData['userUUID']];
    let userNameGF = userRowDiv.getElementsByClassName("chat_buzz_name")[0];
    let imageTag = userRowDiv.getElementsByTagName('img')[0];
    imageTag.src = userData.userimg ? 'data:image/jpg;base64,' + userData.userimg : "assets/images/user-prof-pic.png";
    userNameGF.innerHTML = userData['userName'] || userData['userUUID'];
    this.userDict[userData['userUUID']] = userRowDiv;
  }

  addUserRow(userData) {
    // alert("ad user row")
    console.log(document.getElementById('user_row_gf').innerHTML,"innrt checking")
    let me = this;
    let userRowDiv: HTMLElement = document.createElement('div');
    userRowDiv.innerHTML = this.user_row_gf.nativeElement.innerHTML;
    let userNameGF = userRowDiv.getElementsByClassName("chat_buzz_name")[0];
    let imageTag = userRowDiv.getElementsByTagName('img')[0];
    let buzzMode = userRowDiv.getElementsByClassName('buzz_mode')[0];
    let buzzCriteria = userRowDiv.getElementsByClassName('buzz_criteria_logo')[0];
    let ringCustomize = userRowDiv.getElementsByClassName('buzz_customize_ring')[0];
    let ringtoneCustom = userRowDiv.getElementsByClassName("chat_buzz_customize_list")[0];
    let critiriaList = userRowDiv.getElementsByClassName("chat_buzz_criteria_list")[0];
    let tones = $(userRowDiv).find('.tone');
    let playSounds = $(userRowDiv).find('.play-sound');
    let alertModes = userRowDiv.getElementsByClassName('alert_mode');
    let distance = userRowDiv.getElementsByClassName("alert_distance")[0];
    imageTag.src = userData.userimg ? 'data:image/jpg;base64,' + userData.userimg : "assets/images/user-prof-pic.png";
    userNameGF.innerHTML = userData['userName'] || userData['userUUID'];
    this.model.userListElement.appendChild(userRowDiv);
    this.userDict[userData['userUUID']] = userRowDiv;
    let checkHolder = userRowDiv.getElementsByClassName("checkbox_container")[0];
    let alertTypeEnter = userRowDiv.getElementsByClassName("alert_type_enter")[0];
    let alertTypeExit = userRowDiv.getElementsByClassName("alert_type_exit")[0];

    critiriaList.addEventListener('click', e => {
      e.stopPropagation();
    })

    alertTypeEnter.addEventListener('click', e => {
      e.stopPropagation();
    })

    alertTypeExit.addEventListener('click', e => {
      e.stopPropagation();
    })

    let labelEnter = userRowDiv.getElementsByClassName("enter_label")[0];
    let labelExit = userRowDiv.getElementsByClassName("exit_label")[0];

    let userdefRing = userRowDiv.getElementsByClassName("user_defined_ringtone")[0];
    let customRingtone = userRowDiv.getElementsByClassName("customRingtoneUrl")[0];
    let customRingtoneSave = userRowDiv.getElementsByClassName("customRingtoneSave")[0];
    let ringtoneChangeCloseBtn = userRowDiv.getElementsByClassName("userdefRigntoneClose");

    customRingtone.addEventListener('change', e => {
      let target: any = e.target;
      if (target.files[0].size > 300000) {
        // alert("Please choose a file of size less than 300 Kb");
        $(customRingtone).val("");
        return false;
      }
    });

    $(alertTypeEnter).attr('name', 'alert_type' + userNameGF.innerHTML);
    $(alertTypeExit).attr('name', 'alert_type' + userNameGF.innerHTML);

    $(alertTypeEnter).attr('id', 'alert_type_enter' + userNameGF.innerHTML);
    $(alertTypeExit).attr('id', 'alert_type_exit' + userNameGF.innerHTML);

    $(labelEnter).attr('for', 'alert_type_enter' + userNameGF.innerHTML);
    $(labelExit).attr('for', 'alert_type_exit' + userNameGF.innerHTML);

    let inputTag = checkHolder.getElementsByTagName('input')[0];
    inputTag.addEventListener('click', function (e) {
      if (!inputTag.checked) {
        inputTag.setAttribute('checked', 'checked');
      }
      else {
        inputTag.removeAttribute('checked');
      }
    });

    $(this.model.userListElement).click(e => {
      e.stopPropagation();
      if (e.target.classList.contains('chat_buzz_user_list') || e.target.classList.contains('chat_buzz_user_row')) {
        if ($(userRowDiv).find('.buzz_criteria_logo.active')[0])
          $(userRowDiv).find('.buzz_criteria_logo.active')[0].click();
        if ($(userRowDiv).find('.buzz_mode.active')[0])
          $(userRowDiv).find('.buzz_mode.active')[0].click();
        if ($(userRowDiv).find('.buzz_customize_ring.active')[0])
          $(userRowDiv).find('.buzz_customize_ring.active')[0].click();
      }
    });

    distance.addEventListener('keyup', function (e) {
      e.preventDefault();
      if (e.keyCode == 13) {
        $(e.currentTarget).parents('.chat_buzz_criteria').find('.buzz_criteria_logo')[0].click()
      }
    }.bind(this));

    customRingtoneSave.addEventListener('click', function (e) {
      e.preventDefault();
      $(ringtoneChangeCloseBtn).click();
      $(ringCustomize).parent().find(".chat_buzz_customize_list").slideToggle();
    }.bind(this));

    buzzMode.addEventListener('click', function (e) {
      e.stopPropagation();

      if ($(e.currentTarget).hasClass('buzz_mode')) {
        if ($(this).hasClass('active')) {
          $(this).removeClass('active');
        } else {
          $(this).addClass('active');
        }
      }

      $(this).parent().find(".chat_buzz_status_list").slideToggle();
      $(".chat_buzz_criteria_list").css('display', 'none');
      $(".chat_buzz_customize_list").css('display', 'none');
    });

    this.model.buzzCriteria = buzzCriteria;
    buzzCriteria.addEventListener('click', function (e) {
      e.stopPropagation();

      if ($(e.currentTarget).hasClass('buzz_criteria_logo')) {
        if ($(this).hasClass('active')) {
          $(this).removeClass('active');
        } else {
          $(this).addClass('active');
        }
      }

      $(this).parent().find(".chat_buzz_criteria_list").slideToggle();
      $(".chat_buzz_status_list").css('display', 'none');
      $(".chat_buzz_customize_list").css('display', 'none');
    });

    $(ringCustomize).click(function (e) {
      e.stopPropagation();
      e.preventDefault();

      if ($(e.currentTarget).hasClass('buzz_customize_ring')) {
        if ($(this).hasClass('active')) {
          $(this).removeClass('active');
        } else {
          $(this).addClass('active');
        }
      }

      $(this).parent().find(".chat_buzz_customize_list").slideToggle();
      setTimeout(() => { $('.chat_buzz_user_list').scrollTop($('.chat_buzz_user_list').scrollTop() + 80); }, 1)
      $(".chat_buzz_criteria_list").css('display', 'none');
      $(".chat_buzz_status_list").css('display', 'none');
    })

    $(userRowDiv).delegate('.tone', 'click', function (e) {
      $($(userRowDiv).find('.play-sound')).each((i, e) => {
        let audios: HTMLMediaElement = e.getElementsByTagName('audio')[0];
        if (!audios.paused) {
          audios.pause()
          audios.currentTime = 0;
          $('.fa-pause').addClass('fa-play');
          $('.fa-pause').removeClass('fa-pause');
        }
      })

      $($(userRowDiv).find('.play-sound')).find('audio').removeClass('audio_active');
      $(this).find('audio').addClass('audio_active');
      $(document).find('.active_audio_parent').removeClass('active_audio_parent');
      $(this).addClass('active_audio_parent');
      $(this).parents(".chat_buzz_customize_list").slideToggle()
    });

    $(userdefRing).click(function (e) {
      e.stopPropagation();
      $(this).parent().find("#ringtone_change_modal").css("display", "block");
    })

    $(ringtoneChangeCloseBtn).click(function (e) {
      e.stopPropagation();
      $(this).parents("#ringtone_change_modal").css("display", "none");
    })

    $(userRowDiv).delegate('.play-sound', 'click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      let audio: HTMLMediaElement = e.currentTarget.getElementsByTagName('audio')[0];
      $($(userRowDiv).find('.play-sound')).each((i, e) => {
        let audios: HTMLMediaElement = e.getElementsByTagName('audio')[0];
        if (!audios.paused && audios != audio) {
          audios.pause()
          audios.currentTime = 0;
          $('.fa-pause').addClass('fa-play');
          $('.fa-pause').removeClass('fa-pause');
        }
      })

      if (audio.paused == false) {
        audio.pause();
        if (e.currentTarget.getElementsByClassName('fa-pause')[0])
          e.currentTarget.getElementsByClassName('fa-pause')[0].classList.add('fa-play');
        if (e.currentTarget.getElementsByClassName('fa-pause')[0])
          e.currentTarget.getElementsByClassName('fa-pause')[0].classList.remove('fa-pause');
      } else {
        audio.play();
        e.currentTarget.getElementsByClassName('fa-play')[0].classList.add('fa-pause');
        e.currentTarget.getElementsByClassName('fa-play')[0].classList.remove('fa-play');

        audio.addEventListener("ended", function (eb) {
          audio.currentTime = 0;
          if (e.currentTarget.getElementsByClassName('fa-pause')[0])
            e.currentTarget.getElementsByClassName('fa-pause')[0].classList.add('fa-play');
          if (e.currentTarget.getElementsByClassName('fa-pause')[0])
            e.currentTarget.getElementsByClassName('fa-pause')[0].classList.remove('fa-pause');
        });
      }
    });

    for (let alertmode of <any>alertModes) {
      alertmode.addEventListener('click', (e) => {
        let audioSelected = $(ringtoneCustom).find('.audio_active').attr('data-source');
        let currentMode = e.currentTarget.id;

        if (this.buzzMode.audio) {
          this.buzzMode.audio.pause();
        }

        if (this.buzzMode.vibration) {
          window.navigator.vibrate(0);
          this.buzzMode.vibration = false;
        }


        if (currentMode == "ring" || currentMode == "ring_vibrate") {
          if (audioSelected) {
            this.buzzMode.audio = new Audio(audioSelected);
          } else {
            // play default ringtone
            this.buzzMode.audio = new Audio('assets/audio/webrtc_recivertone.ogg');
          }

          this.buzzMode.audio.play();
        }

        // if notify is vibrate
        if ("vibrate" in navigator) {
          if (currentMode == "vibrate" || currentMode == "ring_vibrate") {
            this.buzzMode.vibration = window.navigator.vibrate(me._appContext.alertPatterns[currentMode]);
            if (typeof this.buzzMode.vibration.play === "function")
              this.buzzMode.vibration.play();
          }
        }

        if (e.currentTarget.parentNode.getElementsByClassName('alert_active')[0]) {
          e.currentTarget.parentNode.getElementsByClassName('alert_active')[0].classList.remove('alert_active');
        }
        buzzMode.getElementsByTagName('img')[0].src = e.currentTarget.getElementsByTagName('img')[0].src;
        e.currentTarget.classList.add('alert_active');
        $(e.currentTarget).parents(".chat_buzz_status_list").slideToggle()
      })
    }
  }

  getGeoFenceInfowindowContent() {
    // alert("getGeoFenceInfowindowContent")
    // console.log(this.geofence_container,"his.geofence_container checking")
    // var content = document.createElement('div');
    // content.innerHTML = this.geofence_container.nativeElement.innerHTML;
    // let userListElement = content.getElementsByClassName("chat_buzz_user_list")[0];
    // let openInfo = content.getElementsByClassName("teambox_info")[0];
    // let closeBtn = content.getElementsByClassName("teambox_edit_close")[0];
    // let watchBtn = content.getElementsByClassName("chat_buzz_btn_save")[0];
    // let geoFenceName = content.getElementsByClassName("geofence_name")[0];
    // let selectAllCheckBox = content.getElementsByClassName("checkbox_container_all")[0];
    // let cancelButton = content.getElementsByClassName("chat_buzz_btn_cancel")[0];

    // this.model = {
    //   content: content,
    //   userListElement: userListElement,
    //   closeBtn: closeBtn,
    //   watchBtn: watchBtn,
    //   geoFenceName: geoFenceName,
    //   selectAllCheckBox: selectAllCheckBox.getElementsByTagName('input')[0],
    //   cancelButton: cancelButton,
    //   openInfo: openInfo
    // };
    return "data";
  }

  enable() {
    this.model.content.setAttribute('css', 'display: block');
  }

  closeInfowindowAndPanCircle(gfNumber) {
    this.model.content.style.display = "none";
    var bounds = new google.maps.LatLngBounds();
    bounds.union(this._appContext.allFences[gfNumber - 1].getBounds());
    this._appContext.map.fitBounds(bounds);
    if (window.matchMedia('(max-width: 767px)').matches) {
      $('a.location_pin').css('display', 'flex');
    }
  }
  
  
  // saveGeofenceUsers(){
    // $('.chat_box1').css('display', 'none');
    // $('.user_row_gf').css('display', 'block');
    // // $('.delete_popover').css('display', 'block');
    // $('.chat_buzz_customize_list').css('display', 'none');
    // $('#ringtone_change_modal').css('display', 'none');
  // }
  deleteGeofenceUsers(){
    $('.delete_geofence').css('display', 'block');
  }
  cancelDeleteGeofenceUsers(){
    // alert("cancel")
    $('.delete_geofence').css('display', 'none');
  }
  closeEdit(){
    // alert("close edit");
    $('.geofence_container').css('display', 'none');
  } 
  chooseBuzzMode(){
    $('.chat_buzz_status_list').css('display', 'block');
    $('.chat_buzz_customize_list').css('display', 'none');
    $('.chat_buzz_criteria_list').css('display', 'none');
  }
  chooseChatBuzzCustomize(){
    $('.chat_buzz_status_list').css('display', 'none');
    $('.chat_buzz_customize_list').css('display', 'block');
    $('.chat_buzz_criteria_list').css('display', 'none');
  }
  chooseChatBuzzCriteria(){
    $('.chat_buzz_status_list').css('display', 'none');
    $('.chat_buzz_customize_list').css('display', 'none');
    $('.chat_buzz_criteria_list').css('display', 'block');
  }
  chooseLocalRingTone(){
    // alert("noti")
    $('.modal1').css('display', 'block');
  }
  cancelLocalRingTone(){
    $('.modal1').css('display', 'none');
  }
  cancelGeofenceConfigPopup(){
    // $('.user_row_gf').css('display', 'none');
    this._appContext.geofenceinfowindowShow = false;
  }
  

  
}
