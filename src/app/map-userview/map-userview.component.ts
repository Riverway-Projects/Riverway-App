
import { Component, OnInit, Sanitizer, HostBinding, ComponentFactoryResolver, Injector } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

import { ApiService } from '../service/api.service';
import { EventService } from '../service/event.service';
import { ContextService } from "../service/context.service";

import { LoggerService } from '../service/logger/logger.service';
import { LocationingestService } from '../service/locationingest.service';
import { LocationService } from '../service/location.service';

import { MarkerComponent } from '../marker/marker.component';
import { TrackerEventService } from '../service/tracker-event.service';

// import * as $ from 'jquery';
// import { environment } from '../../environments/environment';
// import { createGroupService } from '../service/creategroup.service';

declare var google: any;

@Component({
  selector: 'app-map-userview',
  templateUrl: './map-userview.component.html',
  styleUrls: ['./map-userview.component.css']
})
export class MapUserviewComponent implements OnInit {

  eventObj;
  userObj;
  locationupdateid;
  hmark = {};
  bounds = null;
  errorval = false;
  first = true;
  errorFlag = true;
  showCreate = false;
  directions;
  token;
  searchText;
  apiURL;
  alertDict = {};
  showTip = false;
  androidloc = false;
  map;
  // : google.maps.Map;
  lobservable: any;
  infowindow: any;
  marker: any;
  viewUser: any;


  @HostBinding('class.is-open')
  isOpen = false;

  constructor(private _api: ApiService, public sanitizer: Sanitizer, private resolver: ComponentFactoryResolver,
    private _appContext: ContextService, private _event: EventService, private injector: Injector,
    private _logger: LoggerService, private _locationservice: LocationService, private locservice: TrackerEventService,
    private _locationingest: LocationingestService, private _sanitizer: DomSanitizer,
    // private createGroupService: createGroupService,
  ) {

    this._logger.debug("UI", 'Map Constructor', { component: "MapUserView" });

    var user = this._appContext.viewUser;
    this.viewUser = {
      isSelf: false,
      sanitizer: this._sanitizer,
      userObject: user
    };
  }

  ngOnInit() {
    console.log('Ng On init at map userView')
    var mapOptions = {
      zoom: 17,
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 0,
      streetViewControl: false,
      clickableIcons: false,
      mapTypeControl: false,
      center: new google.maps.LatLng(13.0827, 80.2707),
    };

    this._logger.debug("UI", "Initialize Map Component", { component: "MapUserView", });

    this.map = new google.maps.Map(document.getElementById('map'), mapOptions);
    this._appContext.map = this.map;

    //    if (this.viewUser['userObject']['userUUID'] != this.userObj.userUUID && !this._appContext.hmark[this.viewUser['userObject']['userUUID']]) {
    this._logger.debug("UI", "MAp User View", { viewUser: this.viewUser, component: "MapUserView" });
    this.viewUser['eventObject'] = null;
    let marker = this.createCM(null, this.viewUser);
    this._appContext.hmark[this.viewUser['userObject']['userUUID']] = marker;
    this._appContext.userDict[this.viewUser['userObject']['userUUID']] = this.viewUser['userObject'];

    var sdata = { userUUID: this.viewUser['userObject']['userUUID'], userName: this.viewUser['userObject']['userName'], source: "web" }
    this.locservice.userEventsSubscribe(sdata);
    //  }
  }



  createCM(latLng, userDetails) {
    this._logger.debug("UI", "Map User View Create custom marker Object", { clientFunction: "createCM", component: "MapUserView" });

    let factory = this.resolver.resolveComponentFactory(MarkerComponent);
    let marker = factory.create(this.injector, [], null);
    // marker.instance.initCM(latLng, userDetails);
    marker.instance.setAtCenter();

    if (this.viewUser['userObject']['lastLoc']) {
      setTimeout(() => {
        let lastlocJson = {};
        lastlocJson['latLng'] = JSON.parse(this.viewUser['userObject']['lastLoc']);
        marker.instance.locationupdated(lastlocJson);
      }, 2000);
    }
    return marker.instance;
  }


}
