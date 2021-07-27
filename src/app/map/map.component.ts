import { Component, OnInit, Sanitizer, HostBinding, Input, ComponentFactoryResolver, Injector, HostListener, ViewChild, ElementRef, Output, EventEmitter } from '@angular/core';
// import { DomSanitizer } from '@angular/platform-browser';

// import { ApiService } from '../service/api.service';
// import { EventService } from '../service/event.service';
import { ContextService } from "../service/context.service";
import { LoggerService } from '../service/logger/logger.service';

// import * as $ from 'jquery';
// import { MarkerComponent } from '../marker/marker.component';

declare var google: any;

@Component({
  selector: 'app-google-map',
  templateUrl: './map.component.html',
  styleUrls: ['./map.component.scss']
})
export class MapComponent implements OnInit {
  // @HostListener("window:beforeunload", ["$event"]) unloadHandler(event: Event) {
  //   this.logger.info("UI", 'Page Refreshed', { userUUID: this.appContext.currentUser });
  // }
  @ViewChild('map') mapRef: ElementRef;

  map: any;
  marker: any;
  zoom: number;
  display: Boolean = true;
  @Output() hide = new EventEmitter<any>();

  constructor(private logger: LoggerService, public appContext: ContextService) {
    this.logger.debug("UI", 'Initialize Map Component', { component: "Map" });
  }

  ngOnInit() {
    /* 
    $('#appsrc').click(function () {
      document.getElementsByClassName('floating_msg_bg')[0].setAttribute('style', 'display: none;');
    });

    document.getElementById('join_team_modal').addEventListener('click', function (e) {
      $("#join_team_modal").css("display", "none");
    }.bind(this));
*/

    /*
    let zoom = localStorage.getItem('cZoom'); // store the current zoom level in LS.

    var mapOptions = {
      zoom: parseInt(zoom) || 12,
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 0,
      streetViewControl: false,
      clickableIcons: false,
      mapTypeControl: false,
      center: new google.maps.LatLng(13.0827, 80.2707),
      zoomControl: true,
      zoomControlOptions: {
        position: google.maps.ControlPosition.RIGHT_CENTER
      },
    };
    this._logger.debug("UI", "Google Map Options", { component: "Map", googleMapsOptions: mapOptions, clientFunction: "ngOnInit" });

    this.map = new google.maps.Map(document.getElementById('map'), mapOptions);
    this._appContext['googleMap'] = this.map;

    google.maps.event.addListener(this.map, 'zoom_changed', (event) => {
      localStorage.setItem('cZoom', this.map.getZoom().toString());
    });

    google.maps.event.addListener(this.map, 'center_changed', () => {
      // this._appContext.mapCenter[0] = this.map.getCenter().lat();
      // this._appContext.mapCenter[1] = this.map.getCenter().lng();
    });
    */

  }

  location: Object = { lat: 13.0827, lng: 80.2707 };

  ngAfterViewInit() {
    // setTimeout(() => {
    this.map = new google.maps.Map(this.mapRef.nativeElement, {
      zoom: 17,
      streetViewControl: false,
      mapTypeControl: false,

      // zoom,
      // minZoom: zoom - 3,
      // maxZoom: zoom + 3,
      // restriction: {
      //   latLngBounds: {
      //     north: -10,
      //     south: -40,
      //     east: 160,
      //     west: 100,
      //   },
      // },

      // heading: 90,
      // center: this.location,
      // mapTypeId: 'terrain' // 'satellite', 'hybrid', 'terrain', 'roadmap'(Default)
    });
    // this.marker = new google.maps.Marker({
    //   position: this.location,
    //   map: this.map
    // });

    // var src = 'https://developers.google.com/maps/documentation/javascript/examples/kml/westcampus.kml';
    var src = 'https://www.google.com/maps/d/u/0/kml?forcekml=1&mid=1SWabjfZmN6bHHcBOkwieBZupusIrwhiL';
    var kmlLayer = new google.maps.KmlLayer(src, {
      suppressInfoWindows: false,
      preserveViewport: true,
      map: this.map
    });

    // var kmlLayer = new google.maps.KmlLayer({
    //   url: 'https://www.google.com/maps/d/u/0/kml?forcekml=1&mid=1SWabjfZmN6bHHcBOkwieBZupusIrwhiL'
    // });
    // kmlLayer.setMap(this.map);


    google.maps.event.addListener(kmlLayer, 'defaultviewport_changed', function () {
      var bounds = kmlLayer.getDefaultViewport();
      this.map.setCenter(bounds.getCenter());
    });

    // }, 2000)
  }

  close() {
    this.hide.next(true);
  }
}
