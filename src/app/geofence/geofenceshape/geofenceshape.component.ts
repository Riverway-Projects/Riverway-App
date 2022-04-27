import { Component, ComponentFactoryResolver, Inject, Injector } from '@angular/core';
import { TrackerApiService } from '../../service/tracker-api.service';
import { EventService } from '../../service/event.service';
// import { TrackerEventService } from '../../service/tracker-event.service';
import { ContextService } from '../../service/context.service';
import { GeofencemarkerComponent } from '../geofencemarker/geofencemarker.component';
import { LoggerService } from 'src/app/service/logger/logger.service';
import { GeofenceinfowindowComponent } from '../geofenceinfowindow/geofenceinfowindow.component';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
  selector: 'app-geofenceshape',
  templateUrl: './geofenceshape.component.html',
  styleUrls: ['./geofenceshape.component.css']
})
export class GeofenceshapeComponent extends google.maps.Circle {

  gfCircle;
  map;
  radius;
  // circleDeleteBtnPosn;
  geofenceDetails;
  geoFenceObj;
  geoFenceMarker;
  userObj;
  alertDict = {};
  mapCenter;

  constructor(private apiService: TrackerApiService, private eventService: EventService,
    public appContext: ContextService, private resolver: ComponentFactoryResolver,
    private injector: Injector, private _logger: LoggerService,
    public dialog: MatDialog ) {
      super();
      // alert("shape")
    }

    geoFenceInit(geofenceDetails, fenceObj, userObj, mapCenter) {
      // alert("geoFenceInit");
      console.log(geofenceDetails, fenceObj, userObj, mapCenter,"chekele")
      this.map = this.appContext.map;
      this.mapCenter = mapCenter;
      this.geofenceDetails = geofenceDetails;
      this.geoFenceObj = fenceObj;
      this.userObj = userObj;
      console.log( this.map,this.mapCenter,this.geofenceDetails,"gffg")
      let centre = geofenceDetails['centre'].split(',');
      
      this.drawGeofence(centre, geofenceDetails['radius'],geofenceDetails, fenceObj, userObj, mapCenter);
      this.drawAddPersonIcon();
      // this.drawDeleteFenceIcon();

      this.gfCircle.addListener('dragend', this.showNewCircle.bind(this));
      this.gfCircle.addListener('radius_changed', this.radiusChanged.bind(this));
      this.gfCircle.addListener('click', this.displayCircleOptions.bind(this))
      this.gfCircle.addListener('bounds_changed', this.boundsChanged.bind(this));
      // this.circleDeleteBtnPosn.addListener('click', this.deleteGeoFence.bind(this));
      $(this.geoFenceMarker.infowindow_).find('.teambox_delete').click(e => {
        $(this.geoFenceMarker.infowindow_).find('.custom-popover').toggle();
        $(this.geoFenceMarker.infowindow_).find('#delete-popover').click(e => {
          this.deleteGeoFence.bind(this)();
        });

        $(this.geoFenceMarker.infowindow_).find('#cancel-popover').click(e => {
          $(this.geoFenceMarker.infowindow_).find('.custom-popover').hide();
        });
      });

      if(geofenceDetails['visible'] == 'false'){
        // this.circleDeleteBtnPosn.setVisible(false);
        this.gfCircle.setVisible(false);
      }
      this.map.addListener('zoom_changed', function() {
      this.switchEditable();

    }.bind(this));
    this.map.addListener('tilesloaded', function() {
    this.switchEditable();

  }.bind(this));
    this.switchEditable();

    }

    switchEditable() {
      var bounds = this.map.getBounds();
      var start = bounds.getNorthEast();
      var end = bounds.getSouthWest();
      var dist = google.maps.geometry.spherical.computeDistanceBetween (start, end);
      console.log(dist);
      console.log(this.gfCircle.getRadius() * 2);
      let radius = this.gfCircle.getRadius();
      let diff = dist - (radius * 2);
      console.log(diff);
      if(diff < 0.7 * dist) {
        //console.log('setting draggable to false');
        this.gfCircle.setDraggable(false);
        this.gfCircle.setOptions({fillOpacity:0});
      } else {
      //  console.log('setting draggable to true');
        this.gfCircle.setDraggable(true);
        this.gfCircle.setOptions({fillOpacity:0.35});
      }
    }

    deleteGeoFence() {
      this._logger.info("UI", "Geo Fence Deleted", {component: "Geofenceshape", gfUUID: this.geoFenceObj['gfUUID'], fenceId: this.geoFenceObj['fenceId']});
      this.gfCircle.setMap(null);
      // this.circleDeleteBtnPosn.setMap(null);
      this.geoFenceMarker.setMap(null);
      this.apiService.deleteGeoFence(this.geoFenceObj['gfUUID']).subscribe((data) => {
      });
      delete this.appContext.geoFenceList[this.geoFenceObj['fenceId']];
    }

    displayCircleOptions(event) {
      // alert("click geofence")
      var bounds = new google.maps.LatLngBounds();
      bounds.union(this.gfCircle.getBounds());

      if (this.geoFenceMarker.infowindow_.style.display == "block") {
        // this.geoFenceMarker.infowindow_.style.display = "none";
        // this.map.fitBounds(bounds);
        // if (window.matchMedia('(max-width: 767px)').matches) {
        //   $('a.location_pin').css('display', 'flex');
        // }
      } else {
        this.geoFenceMarker.infowindow_.style.display = "block";
        bounds.extend(this.geoFenceMarker.infoWindow.getPosition());
        setTimeout(() => {
          this.panGFIW(this.geoFenceMarker.infoWindow.position);
        }, 1);
        if (window.matchMedia('(max-width: 767px)').matches) {
          $('a.location_pin').css('display', 'none');
      }
        // this.map.fitBounds(bounds, 50);
      }

      google.maps.event.trigger(this, "click");
    }

    panGFIW = function (latLng) {
      var center = latLng; // a
      // console.log(center);
      var offsetX = 0.30; // move center one half map width left
      var offsetY = 0.28; // move center one quarter map height down
      var span = this.map.getBounds().toSpan(); // a latLng - # of deg map
      var newCenter = {
        lat: center.lat() + span.lat() * offsetY,
        lng: center.lng() + span.lng() * offsetX
      };
      this.map.panTo(newCenter);
    };

    radiusChanged() {
      this.geofenceDetails['radius'] = this.gfCircle.getRadius();
      this._logger.info("UI", "Geo Fence radius changed", {component: "Geofenceshape", gfUUID: this.geoFenceObj['gfUUID'], fenceId: this.geoFenceObj['fenceId'], radius: this.gfCircle.getRadius()});
      this.apiService.updateGeofence(this.geoFenceObj['fenceId'], this.geofenceDetails).subscribe(data => {
        this.geofenceDetails = data['obj'];
      });

      if (this.gfCircle.getRadius() < 500) {
        this.gfCircle.setRadius(500);
      }
    }

    showNewCircle(event) {
      let center = this.gfCircle.getCenter();
      let latgf = center.lat().toString();
      let lnggf = center.lng().toString();
      let centre = latgf + "," + lnggf;
      this.geofenceDetails['centre'] = centre;
      this._logger.info("UI", "Geo Fence center changed", {component: "Geofenceshape", gfUUID: this.geoFenceObj['gfUUID'], fenceId: this.geoFenceObj['fenceId'], center: this.geofenceDetails['centre']});
      this.apiService.updateGeofence(this.geoFenceObj['fenceId'], this.geofenceDetails).subscribe(data => {
        this.geofenceDetails = data['obj'];
      });
    }

    boundsChanged() {
      // We use this event to position the add user icon in the center of circle
      // when we drag or change the size of circle
      let center = this.gfCircle.getCenter();
      // let deleteGFIconPosition = google.maps.geometry.spherical.computeOffset(this.gfCircle.getCenter(),this.gfCircle.getRadius(), 50);
      // this.circleDeleteBtnPosn.setPosition({lat: deleteGFIconPosition.lat(), lng: deleteGFIconPosition.lng()});
      this.geoFenceMarker.setPosition(center);
    }

    drawAddPersonIcon() {
      this.geoFenceMarker = this.createGeoFenceMarker(this.gfCircle.getCenter(), this.geoFenceObj, this.geofenceDetails);
    }

    createGeoFenceMarker(center, geoFenceObj, geofenceDetails) {
      let factory = this.resolver.resolveComponentFactory(GeofencemarkerComponent);
      let geofencemarker = factory.create(this.injector, [], null);
      let gfCircleNumber = this.appContext.allFences.length;
      geofencemarker.instance.initGeoFenceMarker(center, geoFenceObj, geofenceDetails, gfCircleNumber);
      return geofencemarker.instance;
    }

    // drawDeleteFenceIcon() {
      // let deleteGFIconPosition = google.maps.geometry.spherical.computeOffset(this.gfCircle.getCenter(),this.gfCircle.getRadius(), 50);
      // this.circleDeleteBtnPosn = new google.maps.Marker({
      //   position: {lat: deleteGFIconPosition.lat(), lng: deleteGFIconPosition.lng()},
      //   map: this.map,
      //   icon: {
      //     url: 'assets/images/delete_f.svg',
      //     scaledSize: new google.maps.Size(15, 15),
      //     anchor: new google.maps.Point(0, 0)
      //   }
      // });
    // }

    drawGeofence(centre, radius,geofenceDetails, fenceObj, userObj, mapCenter) {
      this.geofenceDetails = geofenceDetails;
      this.geoFenceObj = fenceObj;
// alert("drawGeofence shape component")
this.appContext['currentmapCenter'] = mapCenter;
      this.appContext['currentgeofenceDetails'] = geofenceDetails;
      this.appContext['currentgeoFenceObj'] = fenceObj;
      this.appContext['currentuserObj'] = userObj;
      console.log(this.appContext.currentmapCenter,
          this.appContext.currentgeofenceDetails,
          this.appContext.currentgeofenceDetails,
          this.appContext.currentgeoFenceObj,
          this.appContext.currentuserObj,
          "this.appContext.currentGofenceDetails shape")
      let initialLatlng = new google.maps.LatLng(centre[0], centre[1]);
      let la = initialLatlng.lat();
      let lng = initialLatlng.lng()
      let isfenceExit = false;

      if(this.appContext.allFences.length == 0){
        la = initialLatlng.lat();
        lng = initialLatlng.lng();
      } else {
        let currentMapCenter = new google.maps.LatLng(this.mapCenter[0], this.mapCenter[1]);
        if (this.appContext.allFences.length > 0) {
          this.appContext.allFences.map((fence) => {
            if(!isfenceExit)
            isfenceExit = fence.getBounds().contains(currentMapCenter) && google.maps.geometry.spherical.computeDistanceBetween(fence.getCenter(), currentMapCenter) <= fence.getRadius();
          });
        }

        if(isfenceExit) {
          let mapCenterlatlng = new google.maps.LatLng(this.mapCenter[0], this.mapCenter[1]);
          let sides = [0, 90, 180, 270];
          // new fences created are placed with min 100 and max 300 meters from the center
          let rand1 = google.maps.geometry.spherical.computeOffset(mapCenterlatlng, Math.floor((Math.random() * 300) + 200), sides[this.appContext.allFences.length%4]);
          let rand2 = google.maps.geometry.spherical.computeOffset(mapCenterlatlng, Math.floor((Math.random() * 300) + 200), sides[this.appContext.allFences.length%4]);

          la = rand1.lat();
          lng = rand2.lng();

        } else {
          la = this.mapCenter[0];
          lng = this.mapCenter[1];
        }
      }
// alert("gfcircle");

      this.gfCircle = new google.maps.Circle({
        strokeColor: '#59d690',
        strokeOpacity: 0.8,
        strokeWeight: 5,
        fillColor: '#59d690',
        fillOpacity: 0.35,
        map: this.map,
        center: new google.maps.LatLng(la, lng),
        radius: parseFloat(radius),
        draggable: true,
        clickable: true,
        editable: true,
        zIndex: 0
      });
      this.map.setZoom(15);
      console.log(this.gfCircle,"this.gfCircle check")
      this.appContext.allFences.push(this.gfCircle);
    isfenceExit = false;
    //  let cityCircle = new google.maps.Circle(this.gfCircle);
      google.maps.event.addListener(this.gfCircle, 'click', e => {
        this.appContext['currentgeofenceDetails'] = this.geofenceDetails
        this.appContext['currentgeoFenceObj'] = this.geoFenceObj;
        this.onClick()
      })
      // function(ev) {
        // console.log(ev,"evfff")
        // alert("click geofence")
      //  alert("cliking on geofence");$('.geofence_container').css('display', 'block');

      //  $('.geofence_container').css('display', 'block');
      //  $('.chat_box1').css('display', 'block');
      // this.appContext.geofenceinfowindowShow = true;
      // geofenceinfowindowShow
      $('.geofenceinfowindowShow').css('display', 'block');
        // this.dialog.open(GeofenceinfowindowComponent,
        //   {
        //     width: '1000px',
        //     // height:'400px',
//         //   });
      // console.log(geofenceDetails, fenceObj, userObj, mapCenter,"geofence click");

       
        
        
        
        // ['mapCenter'] = mapCenter;
        // this.appContext.currentGofenceDetails['geofenceDetails'] = geofenceDetails;
        // this.appContext.currentGofenceDetails['geoFenceObj'] = fenceObj;
        // this.appContext.currentGofenceDetails['userObj'] = userObj;
        //  console.log(this.appContext.currentmapCenter,
        //   this.appContext.currentgeofenceDetails,
        //   this.appContext.currentgeofenceDetails,
        //   this.appContext.currentgeoFenceObj,
        //   this.appContext.currentuserObj,
        //   "this.appContext.currentGofenceDetails shape")
  
    // });
    
    }

    getGFCircleReference() {
      // alert("getGFCircleReference")
      return {gfCircle: this.gfCircle, fenceDetails: this.geoFenceObj};
    }

    toggleVisible(toggleStatus) {
      // this.circleDeleteBtnPosn.setVisible(toggleStatus);
      this.geoFenceMarker.toggleVisible(toggleStatus);
      this.gfCircle.setVisible(toggleStatus);
    }
    onClick(){
      this.appContext.geofenceinfowindowShow = true;
    }
  }

  