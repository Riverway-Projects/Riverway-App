import { Component, OnInit, ComponentFactoryResolver, Injector } from '@angular/core';
import { TrackerApiService } from '../service/tracker-api.service';
// import { TrackerEventService } from '../service/tracker-event.service';
import { EventService } from '../service/event.service';

import { ContextService } from '../service/context.service';
import { GeofenceshapeComponent } from './geofenceshape/geofenceshape.component';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { LoggerService } from '../service/logger/logger.service';

@Component({
  selector: 'app-geofence',
  templateUrl: './geofence.component.html',
  styleUrls: ['./geofence.component.css', '../map/style-iw.css']
})
export class GeofenceComponent implements OnInit {

  searchText = "";
  newGFName = "";
  buzzMode = { audio: null, vibration: null, interval: null };

  constructor(public _appContext: ContextService, private _event: EventService,
    private _api: TrackerApiService, private _logger: LoggerService,
    private resolver: ComponentFactoryResolver, private injector: Injector, private bsModalRef: BsModalRef) {
    this._logger.debug("UI", "geofence constructor", { component: "Geofence" });
  }

  ngOnInit() {
    this._logger.debug("UI", "geofence loaded", { component: "Geofence", clientFunction: "ngOnInit" });

    this._event.fenceEnter(this._appContext.currentUser['userUUID']).subscribe((locationData) => {
      console.log("fence enter");
      console.log(locationData);
      this.stopSound();

      if (this._appContext.geoFenceList[locationData.fenceId].fenceDetails['active'] == "true") {
        let uname = this._appContext.userDict[locationData.userId]['userName'];
        let fname = this._appContext.geoFenceList[locationData['fenceId']]['fenceDetails']['fenceName'];
        let userObject = locationData.userObj;

        // get ringtone of user entered
        let ringtone = userObject.ringtone;
        let alertPattern = userObject.alert || 'ring_vibrate'; // default is ring_vibrate

        if (alertPattern == "ring" || alertPattern == "ring_vibrate") {
          if (userObject.isCustomRingtoneSet) {
            this.buzzMode.audio = new Audio("data:audio/ogg;base64," + atob(userObject.customRingtoneBase64)); // ringtone base64 string.
          } else if (!userObject.isCustomRingtoneSet && ringtone) {
            this.buzzMode.audio = new Audio(ringtone);
          } else {
            // play default ringtone
            this.buzzMode.audio = new Audio('assets/audio/webrtc_recivertone.ogg');
          }

          this.buzzMode.audio.play();
          this.buzzMode.audio.onended = () => {
            this.stopSound();
          };
        }

        // if notify is vibrate
        if ("vibrate" in navigator) {
          if (alertPattern == "vibrate" || alertPattern == "ring_vibrate") {
            this.buzzMode.vibration = window.navigator.vibrate(this._appContext.alertPatterns[alertPattern]);
            if (typeof this.buzzMode.vibration.play === "function")
              this.buzzMode.interval = window.setInterval(() => {
                this.buzzMode.vibration.play();
              }, 5500);
          }
        }

        // Showing Notification [start]
        let $newNotification = $('#geofence_not').clone();
        $newNotification.css('display', 'block');
        let text = "" + uname + " has entered " + fname;
        $($newNotification).find('#geofence_text').text(text.toUpperCase());
        $($newNotification).find('.close_notification_message').click(e => {
          $newNotification.css('display', 'none');
          this.stopSound();
        });

        $(".global-notifications").append($newNotification);
        // Showing Notification [end]

        this._logger.info("UI", text, { component: "Geofence", clientFunction: "ngOnInit", userName: uname, fenceName: fname, geofenceStatus: "enter" });
      }
    });

    this._event.fenceExit(this._appContext.currentUser['userUUID']).subscribe((locationData) => {
      console.log("fence exit");
      console.log(locationData);
      this.stopSound();
      if (this._appContext.geoFenceList[locationData.fenceId].fenceDetails['active'] == "true") {
        let uname = this._appContext.userDict[locationData.userId]['userName'];
        let fname = this._appContext.geoFenceList[locationData['fenceId']]['fenceDetails']['fenceName'];
        let userObject = locationData.userObj;

        // get ringtone of user exited
        let ringtone = userObject.ringtone;
        let alertPattern = userObject.alert || 'ring_vibrate'; // default is ring_vibrate

        if (alertPattern == "ring" || alertPattern == "ring_vibrate") {
          if (userObject.isCustomRingtoneSet) {
            this.buzzMode.audio = new Audio("data:audio/ogg;base64," + atob(userObject.customRingtoneBase64)); // ringtone base64 string.
          } else if (!userObject.isCustomRingtoneSet && ringtone) {
            this.buzzMode.audio = new Audio(ringtone);
          } else {
            // play default ringtone
            this.buzzMode.audio = new Audio('assets/audio/webrtc_recivertone.ogg');
          }
          this.buzzMode.audio.play();
          this.buzzMode.audio.onended = () => {
            this.stopSound();
          };
        }

        // if notify is vibrate
        if ("vibrate" in navigator) {
          if (alertPattern == "vibrate" || alertPattern == "ring_vibrate") {
            this.buzzMode.vibration = window.navigator.vibrate(this._appContext.alertPatterns[alertPattern]);
            if (typeof this.buzzMode.vibration.play === "function")
              this.buzzMode.interval = window.setInterval(() => {
                this.buzzMode.vibration.play();
              }, 5500);
          }
        }

        // Showing Notification [start]
        let $newNotification = $('#geofence_not').clone();
        $newNotification.css('display', 'block');
        let text = "" + uname + " has exited " + fname;
        $($newNotification).find('#geofence_text').text(text.toUpperCase());
        $($newNotification).find('.close_notification_message').click(e => {
          $newNotification.css('display', 'none');
          this.stopSound();
        });

        $(".global-notifications").append($newNotification);
        // Showing Notification [end]

        this._logger.info("UI", text, { component: "Geofence", clientFunction: "ngOnInit", userName: uname, fenceName: fname, geofenceStatus: "exit" });
      }
    });

    this._event.thresEnter(this._appContext.currentUser['userUUID']).subscribe((locationData) => {
      console.log("thresEnter ");
      console.log(locationData);
      this.stopSound();

      if (this._appContext.geoFenceList[locationData.fenceId].fenceDetails['active'] == "true") {
        let uname = this._appContext.userDict[locationData.userId]['userName'];
        let fname = this._appContext.geoFenceList[locationData['fenceId']]['fenceDetails']['fenceName'];
        let userObject = locationData.userObj;

        // get ringtone of user entered
        let ringtone = userObject.ringtone;
        let alertPattern = userObject.alert || 'ring_vibrate'; // default is ring_vibrate

        if (alertPattern == "ring" || alertPattern == "ring_vibrate") {
          if (userObject.isCustomRingtoneSet) {
            this.buzzMode.audio = new Audio("data:audio/ogg;base64," + atob(userObject.customRingtoneBase64)); // ringtone base64 string.
          } else if (!userObject.isCustomRingtoneSet && ringtone) {
            this.buzzMode.audio = new Audio(ringtone);
          } else {
            // play default ringtone
            this.buzzMode.audio = new Audio('assets/audio/webrtc_recivertone.ogg');
          }
          this.buzzMode.audio.play();
          this.buzzMode.audio.onended = () => {
            this.stopSound();
          };
        }

        // if notify is vibrate
        if ("vibrate" in navigator) {
          if (alertPattern == "vibrate" || alertPattern == "ring_vibrate") {
            this.buzzMode.vibration = window.navigator.vibrate(this._appContext.alertPatterns[alertPattern]);
            if (typeof this.buzzMode.vibration.play === "function")
              this.buzzMode.interval = window.setInterval(() => {
                this.buzzMode.vibration.play();
              }, 5500);
          }
        }

        // Showing Notification [start]
        let $newNotification = $('#geofence_not').clone();
        $newNotification.css('display', 'block');
        let text = "" + uname + " has entered the threshold " + fname;
        $($newNotification).find('#geofence_text').text(text.toUpperCase());
        $($newNotification).find('.close_notification_message').click(e => {
          $newNotification.css('display', 'none');
          this.stopSound();
        });

        $(".global-notifications").append($newNotification);
        // Showing Notification [end]

        this._logger.info("UI", text, { component: "Geofence", clientFunction: "ngOnInit", userName: uname, fenceName: fname, geofenceStatus: "Thresholdenter" });
      }
    });

    this._event.thresExit(this._appContext.currentUser['userUUID']).subscribe((locationData) => {
      console.log("thres exit");
      console.log(locationData);
      this.stopSound();

      if (this._appContext.geoFenceList[locationData.fenceId].fenceDetails['active'] == "true") {
        let uname = this._appContext.userDict[locationData.userId]['userName'];
        let fname = this._appContext.geoFenceList[locationData['fenceId']]['fenceDetails']['fenceName'];
        let userObject = locationData.userObj;

        // get ringtone of user exited
        let ringtone = userObject.ringtone;
        let alertPattern = userObject.alert || 'ring_vibrate'; // default is ring_vibrate

        if (alertPattern == "ring" || alertPattern == "ring_vibrate") {
          if (userObject.isCustomRingtoneSet) {
            this.buzzMode.audio = new Audio("data:audio/ogg;base64," + atob(userObject.customRingtoneBase64)); // ringtone base64 string.
          } else if (!userObject.isCustomRingtoneSet && ringtone) {
            this.buzzMode.audio = new Audio(ringtone);
          } else {
            // play default ringtone
            this.buzzMode.audio = new Audio('assets/audio/webrtc_recivertone.ogg');
          }
          this.buzzMode.audio.play();
          this.buzzMode.audio.onended = () => {
            this.stopSound();
          };
        }

        // if notify is vibrate
        if ("vibrate" in navigator) {
          if (alertPattern == "vibrate" || alertPattern == "ring_vibrate") {
            this.buzzMode.vibration = window.navigator.vibrate(this._appContext.alertPatterns[alertPattern]);
            if (typeof this.buzzMode.vibration.play === "function")
              this.buzzMode.interval = window.setInterval(() => {
                this.buzzMode.vibration.play();
              }, 5500);
          }
        }

        // Showing Notification [start]
        let $newNotification = $('#geofence_not').clone();
        $newNotification.css('display', 'block');
        let text = "" + uname + " has exited the threshold " + fname;
        $($newNotification).find('#geofence_text').text(text.toUpperCase());
        $($newNotification).find('.close_notification_message').click(e => {
          $newNotification.css('display', 'none');
          this.stopSound();
        });

        $(".global-notifications").append($newNotification);
        // Showing Notification [end]

        this._logger.info("UI", text, { component: "Geofence", clientFunction: "ngOnInit", userName: uname, fenceName: fname, geofenceStatus: "Thresholdexit" });
      }
    });

    this._api.getAllGFDetails().subscribe(data => {
      let gfList = data['gfList'];
      if (gfList.length > 0) {
        gfList.forEach(gfDetails => {
          this.drawGF(gfDetails['geofence']['fenceDetails'], gfDetails['obj']);
        });
      }
    })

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
    let geofenceCenterArray = fenceDetails['centre'].split(',');
    let geofenceinst = this.createGeoFence(fenceDetails, fenceObj, this._appContext.currentUser, geofenceCenterArray);
    this._appContext.geoFenceList[fenceObj['fenceId']] = { fenceDetails: fenceDetails, fenceObj: fenceObj, fenceInst: geofenceinst };
  }

  createGeoFence(geofenceDetails, fenceObj, userObj, mapCenter) {
    if ($('#geofence_not'))
      $('#geofence_not').css('display', 'none');
    let factory = this.resolver.resolveComponentFactory(GeofenceshapeComponent);
    let geofence = factory.create(this.injector, [], null);
    geofence.instance.geoFenceInit(geofenceDetails, fenceObj, userObj, mapCenter);
    return geofence.instance;
  }

  drawGeofence() {
    if (this._appContext.map) {

      if (Object.keys(this._appContext.geoFenceList).length >= 5) {
        $('#geofence_limit').css('display', 'block')
        $('#geofence_limit').find('.close_notification_message').click(e => {
          $('#geofence_limit').css('display', 'none');
        });
        return;
      }

      if (this.newGFName.trim().length <= 0) {
        // Showing Notification [start]
        let $newNotification = $('#geofence_not').clone();
        $newNotification.css('display', 'block');
        let text = "Please Enter Geofence Name";
        $($newNotification).find('#geofence_text').text(text.toUpperCase());
        $($newNotification).find('.close_notification_message').click(e => {
          $newNotification.css('display', 'none');
          if (this._appContext.notificationTone)
            this._appContext.notificationTone.pause();
        });

        $(".global-notifications").html("");
        $(".global-notifications").append($newNotification);
        // Showing Notification [end]
        return;
      }

      let center = this._appContext.map.getCenter();
      let fenceDetails = { fenceName: this.newGFName, type: "circle", centre: center.lat() + "," + center.lng(), radius: 300, visible: "true", active: "true" };
      this.newGFName = "";
      // let userList = [];
      // for (let key in this._appContext.hmark) {
      //   userList.push({ "userId": key, "alert": "ring", "dist": 100, "distanceUnit": "m" });
      // }
      this.createNewGeofence(fenceDetails, []);
    } else {
      console.log("Map not loaded");
    }
    this.closeModalWithComponent('isShowGeoFenceModalBox');

  }

  createNewGeofence(fenceDetails, userList) {
    let gfData = { fenceDetails: fenceDetails, userList: userList };
    this._api.getGeofence(gfData).subscribe(data => {
      this.drawGF(gfData.fenceDetails, data['obj']);
      this._logger.info("UI", "User created new geofence", { component: "Geofence", clientFunction: "createGeofence", geoFenceData: gfData });
    });
  };

  // Hide Modal
  closeModalWithComponent(ModalStatusCall) {
    // Get Direction Modal handle
    if (ModalStatusCall === "isShowGeoFenceModalBox") {
      $('#isShowGeoFenceModalBox').toggleClass('show in');
      $("#geofenceiconclick").removeClass('active');
    }
  }

  showHideGF(gfId) {
    if (this._appContext.geoFenceList[gfId].fenceDetails.visible == "false") {
      this._appContext.geoFenceList[gfId].fenceInst.toggleVisible(true);
      this._appContext.geoFenceList[gfId].fenceDetails['visible'] = "true";
      this._api.updateGeofence(this._appContext.geoFenceList[gfId].fenceObj['fenceId'], this._appContext.geoFenceList[gfId].fenceDetails).subscribe(data => {
        this._appContext.geoFenceList[gfId].fenceDetails = data['obj'];
      })
    }
    else {
      this._appContext.geoFenceList[gfId].fenceInst.toggleVisible(false);
      this._appContext.geoFenceList[gfId].fenceDetails['visible'] = "false";
      this._api.updateGeofence(this._appContext.geoFenceList[gfId].fenceObj['fenceId'], this._appContext.geoFenceList[gfId].fenceDetails).subscribe(data => {
        this._appContext.geoFenceList[gfId].fenceDetails = data['obj'];
      })
    }
  }

  getGFVisible(gfId) {
    return this._appContext.geoFenceList[gfId].fenceDetails['visible'];
  }

  panToGF(gfuuid) {
    this.closeModalWithComponent('isShowGeoFenceModalBox');
    let gfinst = this._appContext.geoFenceList[gfuuid].fenceInst.getGFCircleReference();
    this._appContext.map.setCenter(gfinst.gfCircle.getCenter());
  }

  getChecked(gfId) {
    if (this._appContext.geoFenceList[gfId].fenceDetails['active'] == "true") {
      return true;
    }
    else {
      return false;
    }
  }

  setCheck(gfId, event: any) {
    if (event.target.checked == true) {
      this._appContext.geoFenceList[gfId].fenceDetails['active'] = "true";
      this._api.updateGeofence(this._appContext.geoFenceList[gfId].fenceObj['fenceId'], this._appContext.geoFenceList[gfId].fenceDetails).subscribe(data => {
        this._appContext.geoFenceList[gfId].fenceDetails = data['obj'];
      })
    }
    else {
      this._appContext.geoFenceList[gfId].fenceDetails['active'] = "false";
      this._api.updateGeofence(this._appContext.geoFenceList[gfId].fenceObj['fenceId'], this._appContext.geoFenceList[gfId].fenceDetails).subscribe(data => {
        this._appContext.geoFenceList[gfId].fenceDetails = data['obj'];
      })
    }
  }
}
