import { Injectable, OnDestroy } from '@angular/core';
import { LocationService } from './location.service';
import { ContextService } from './context.service';
// import { EventService } from '../service/event.service';
import { LoggerService } from './logger/logger.service';
import { LocationEventService } from "../service/tracker-location.service";

@Injectable({
  providedIn: 'root'
})
export class LocationemitService implements OnDestroy {
  lobservable: any;
  locationupdateid: any;
  androidtimer: any;
  userObj: any;
  eventObj: any;

  constructor(private _locservice: LocationEventService,
    private _logger: LoggerService, private _locationservice: LocationService,
    private _appContext: ContextService) {

    this._appContext.stopEmitLocation.subscribe((data) => {
      if (data == "") return;
      clearInterval(this.locationupdateid);
      this._appContext.lastandroidUpdatedTime = new Date().getTime();
    });
  }

  start() {
    // alert("start")
    console.log("start the service 1")
    this.userObj = this._appContext.currentUser;
    this.eventObj = this._appContext.eventData;
    if (this.userObj['deviceId'] != undefined) {
      console.log('Device exist for user. Not Emitting Location');
    }
    this.lobservable = this._locationservice.getObservable();
    this.sendUserLocationOnInterval();

    // this.lobservable = this._locationservice.getObservable();
    // if (navigator.geolocation) {
    //   this.lobservable.subscribe((pos) => {
    //     console.log(pos);
    //   });
    // } else {

    //   alert("Geolocation is not supported by this browser.");
    // }
  }

  sendUserLocationOnInterval() {
    // this._locservice.userLocationUpdated(this._appContext.currentUser['userUUID']).subscribe((location) => {
    //   if (location['device'] == "Android") {
    //     console.log('Received Android stop sending location');
    //     clearInterval(this.locationupdateid);
    //     this._appContext.lastandroidUpdatedTime = new Date().getTime();
    //   }
    // });
    // console.log("send User location");
    this.startTimerLocationUpdate();
    this.androidCheckTimer();
  }


  androidCheckTimer() {
    clearInterval(this.androidtimer);
    this.androidtimer = setInterval(() => {
      this.androidCheckandUpdateLocation();
    }, 3000);
  }


  androidCheckandUpdateLocation() {
    let now = new Date().getTime();
    if (this._appContext.lastandroidUpdatedTime == 0) {
      return;
    }
    console.log(now, this._appContext.lastandroidUpdatedTime, now - this._appContext.lastandroidUpdatedTime);
    if (now - this._appContext.lastandroidUpdatedTime > 3000) {
      this.startTimerLocationUpdate();
      this._appContext.lastandroidUpdatedTime = 0;
    }
  }


  startTimerLocationUpdate() {
    console.log("location update fun 2")
    this._logger.debug("UI", "Start Location Emit From Web app", { component: "Map" });
    clearInterval(this.locationupdateid);

    if (this._appContext.iotadmin == false) {
      this.locationupdateid = setInterval(() => {
        this.getUpdatedUserLocation();
      }, 10000);
    } else {
      this.getUpdatedUserLocation();
    }
  }


  getUpdatedUserLocation() {
    console.log("update user location 3")
    this._logger.debug("UI", "getUpdatedUserLocation function", { clientFunction: "getUpdatedUserLocation", component: "Map" });

    if (navigator.geolocation) {
      this.lobservable.subscribe((pos) =>
        this.onLocationSuccess(pos), this.error.bind(this));
    } else {
      alert("Geolocation is not supported by this browser.");
    }
  }


  onLocationSuccess(location) {
    // alert("onLocationSuccess");
    console.log(location,"location 4")
    let latLng1 = {
      latLng: { lat: location.coords.latitude, lng: location.coords.longitude },
      accuracy: location.coords.accuracy, altitude: location.coords.altitude, altitudeAccuracy: location.coords.altitudeAccuracy,
      heading: location.coords.heading, speed: location.coords.speed, loctimestamp: location.coords.timestamp,
      userName: this.userObj['userName'], userUUID: this.userObj['userUUID'], eventId: this.eventObj['eventUUID'],
      currentTS: new Date().getTime()
    };

    let latLng2 = {
      latLng: { lat: location.coords.latitude, lon: location.coords.longitude }, accuracy: location.coords.accuracy,
      altitude: location.coords.altitude, altitudeAccuracy: location.coords.altitudeAccuracy, heading: location.coords.heading,
      speed: location.coords.speed, loctimestamp: location.coords.timestamp, userName: this.userObj['userName'],
      userUUID: this.userObj['userUUID'], eventUUID: this.eventObj['eventUUID'], eventName: this.eventObj['eventName'],
      currentTS: new Date().getTime()
    };

    // console.log(latLng1,latLng2,"latLng2")
    this._locservice.updateLocation(latLng1);
    if (this._appContext.hmark[this.userObj['userUUID']]) {
      this._appContext.hmark[this.userObj['userUUID']].locationupdated(location);
    }
    this._appContext.selfUserCurLoc = location;
    this._appContext.currentlocation.next(location);
  }


  error() {
    // Code here
  }

  ngOnDestroy() {
    if (this.locationupdateid) {
      clearInterval(this.locationupdateid);
    }
  }

}
