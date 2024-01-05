import { Component, ComponentFactoryResolver, Injector } from '@angular/core';
import { ContextService } from '../../service/context.service';
import { GeofenceinfowindowComponent } from '../geofenceinfowindow/geofenceinfowindow.component';
import { LoggerService } from 'src/app/service/logger/logger.service';

@Component({
  selector: 'app-geofencemarker',
  templateUrl: './geofencemarker.component.html',
  styleUrls: ['./geofencemarker.component.css']
})
export class GeofencemarkerComponent  {

  div_: any;
  panes: any;
  infowindow_: any;
  infoWindow:any; // Bound to the CustomMarker
  map_: any;
  latLng_: any;
  geoFenceObj;
  geofenceDetails;

  constructor(private appContext: ContextService, private resolver: ComponentFactoryResolver,
    private injector: Injector) {
      // super();
    }

    initGeoFenceMarker(location, geoFenceObj, geofenceDetails, gfCircleNumber) {
      this.map_ = this.appContext.map;
      this.div_ = null;
      this.geofenceDetails=geofenceDetails;
      // const factory = this.resolver.resolveComponentFactory(GeofenceinfowindowComponent);
      // const geoFenceIWMarker = factory.create(this.injector, [], null);
      // popupComponentRef.instance.initCM(latLng1, this.map, { userObject: this.userObj, sanitizer: this._sanitizer, isSelf: true }, null);
      // geoFenceIWMarker.instance.initGeoFenceIW(this.appContext.currentUser, geoFenceObj, geofenceDetails, gfCircleNumber);
      // alert("geoFenceIWMarker");
      // console.log(geoFenceIWMarker.instance,"geoFenceIWMarker.instance checking")
      // this.infoWindow = geoFenceIWMarker.instance;
      // this.infowindow_ = geoFenceIWMarker.instance.getContent();
      // $('.geofence_container').css('display', 'block');
      // $('.chat_box').css('display', 'block');
      
      this.geoFenceObj = geoFenceObj;

      if(location) {
        // this.setMap(this.map_);
        this.setPosition(location);
      }
    }

    draw() {
      var projection, point;
      // if (this.div_
      //   && (projection = this.getProjection())
      //   && (point = projection.fromLatLngToDivPixel(this.latLng_)))
      //   {
      //     this.div_.style.left = point.x - 0 + 'px';
      //     this.div_.style.top = point.y - 0 + 'px';
      //   }
      //   else {
      //     // nothing to do, yet, until initialized through onAdd
      //     console.log("WARNING: CustomMarker draw is called before initialization! USERID: ");
      //   }
      };

      onAdd() {
        this.div_ = document.createElement('div');
        var img = document.createElement('img');
        img.className="adduser"; 
        img.src = "assets/images/gfsettings.png";
        img.setAttribute('style', 'width: 30px; height:30px;transform:translate(10%,-50%);z-index:10000;')
        this.div_.style.position='absolute';
        this.div_.appendChild(img);
        this.div_.infowindow_ = this.infowindow_;
        this.div_.appendChild(this.infowindow_);
        var me = this;
        if(this.geofenceDetails['visible']=='false') {
          this.toggleVisible(false);
        }
        

        // initially hide the infowindow
        this.infowindow_.style.display = "none";
        // this.panes = this.getPanes();
        this.panes.overlayLayer.appendChild(this.div_);
        this.panes.overlayMouseTarget.appendChild(this.div_);
        google.maps.event.addDomListener(img, 'click', function(e2) {
          if(!localStorage.getItem("tip-shown")) {
            // $('.geo-tip').css('display', 'block');
            localStorage.setItem("tip-shown", "1");
          }
          if (window.matchMedia('(max-width: 767px)').matches) {
            // $('a.location_pin').css('display', 'none');
            $('body').toggleClass('hidelocation');
        }
        }.bind(this));
        
      }

      panGFIW = function (latLng) {
        var center = latLng; // a
        // console.log(center);
        var offsetX = 0.43; // move center one half map width left
        var offsetY = 0.28; // move center one quarter map height down
        var span = this.map.getBounds().toSpan(); // a latLng - # of deg map
        var newCenter = {
          lat: center.lat() + span.lat() * offsetY,
          lng: center.lng() + span.lng() * offsetX
        };
        this.map.panTo(newCenter);
      };

      onRemove() {
        this.div_.parentNode.removeChild(this.div_);
        this.div_=null;
      };

      addInfoWindow(map) {
        // alert("add info window");
        console.log(map,"map checking")
        this.infowindow_.close();
        this.infowindow_.open(map, this);
       
      }

      onLocationUpdate(location) {
        // if(!this.getMap()){
        //   this.setMap(this.map_);
        // }
        // this.setPosition(location);
      }

      getPosition() {
        return this.latLng_;
      };

      setPosition(latLng_) {
        this.latLng_ = latLng_;
        // if(this.getMap()){ // is the marker added to the map
        //   this.draw(); // FORCE Re-Drawing the marker for the new location
        // }
        // this.setMap(this.map_);
        // this.infoWindow.setPosition(latLng_);
      };

      toggleVisible(toggleStatus) {
        if(toggleStatus){
          this.div_.style.visibility = 'visible';
        }
        else{
          this.div_.style.visibility = 'hidden';
        }
      }

    }
