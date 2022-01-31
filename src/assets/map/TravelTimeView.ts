export class TravelTimeView extends google.maps.OverlayView {
  latlng: any;
  map_:any;
  div_:any;
  traveltime: any;
  traveldistance: any;
  route: any;
  drawlatlng:any;
  domangle:any;
  constructor(locationstr, private map,traveltime,traveldistance,route){
    super();
    this.map = map;
    this.setMap(map);
    this.updatedata(locationstr,traveltime,traveldistance,route);
  }

  removeData() {
    //this.setMap(null);
    //this.setVisible(false);
    this.div_.parentNode.removeChild(this.div_);
  }

  updatedata(locationstr,traveltime,traveldistance,route) {
    let str = locationstr.split(',');
    this.latlng = new google.maps.LatLng(Number(str[0]),Number(str[1]));

    var ttime = traveltime;
    ttime = ttime.replace(' hours','h');
    ttime = ttime.replace(' mins','m');
    ttime = ttime.replace(' min','m');
    ttime = ttime.replace(' hour','m');
    this.traveltime = ttime;

    this.traveldistance = traveldistance;
    this.setLocationandDOMAngle(route);
  }

  setLocationandDOMAngle(route) {
    var high = this.getCenterLeg(route);
    this.drawlatlng = route.routes[0].legs[0].steps[high].start_location;
    let ang = this.angleforhighleg(route,high,this.map_);
    this.domangle =  this.convertMapsAngleToDOMAngle(ang);
  }

  getHighestLeg(response) {
    //  return Math.floor((response.routes[0].legs[0].steps.length) / 2);
    var max = 0; var store=0;var i =0;
    if(response.routes[0].legs[0].steps.length >5)  i = 5;
    for(;i < response.routes[0].legs[0].steps.length;i++) {
      var cur = response.routes[0].legs[0].steps[i].distance.value;
      if(max < cur) { max = cur; store = i;}
    }
    return store;
  }

  getCenterLeg(response) {
    return this.computeHalfwayLegOne(response);
  }

  computeHalfway(result) {
    var halfway = Math.floor(this.computeTotalDistanceLegOne(result)/2);
    var total = 0;
    var myroute = result.routes[0];
    for (var i = 0; i < myroute.legs.length; i++) {
      total += myroute.legs[i].distance.value;
      if(total>halfway) {
        return i;
      }
    }
    return 0;
  }

  computeTotalDistanceLegOne(result) {
    var total = 0;
    var myroute = result.routes[0].legs[0];
    for (var i = 0; i < myroute.steps.length; i++) {
      total += myroute.steps[i].distance.value;
    }

    return total;
  }

  computeHalfwayLegOne(result) {
    var halfway = Math.floor(this.computeTotalDistanceLegOne(result)/2);

    var total = 0;
    var myroute = result.routes[0].legs[0];

    for (var i = 0; i < myroute.steps.length; i++) {
      total += myroute.steps[i].distance.value;

      if(total>halfway) {

        return i;
      }
    }
    return 0;
  }

  angleforhighleg(response,i,map) {
    var start = response.routes[0].legs[0].steps[i].start_location;
    var end = response.routes[0].legs[0].steps[i].end_location;
    var ang = this.getAngle2(start,end);
    return ang;
  }

  getAngle2(ll1, ll2)   {
    var heading = google.maps.geometry.spherical.computeHeading(ll1,ll2);
    return heading;
  }

  convertMapsAngleToDOMAngle(ang) {
    var newang = 0;
    if(ang < 0 ) ang = ang + 180;

    newang = ang - 90;
    return newang;
  }

  setLocation(locationstr) {
    // Code here
  }

  onAdd() {
    this.div_ = document.createElement('DIV');

    this.div_.innerHTML = this.traveltime;
    let width = "55px";
    if(this.traveltime.length == 0) return;
    if(this.traveltime.length < 4) width ="35px";
    var overlayProjection = this.getProjection();
    if(overlayProjection == undefined) return;

    var position = overlayProjection.fromLatLngToDivPixel(this.drawlatlng);

    this.div_.style.left = position.x + 'px';
    this.div_.style.top = position.y+ 'px';
    this.div_.style.background = "yellow";
    this.div_.style.color = "#555";
    this.div_.style.width = width;
    this.div_.style.border = "1px solid #555";
    this.div_.style.borderRadius ="3px";
    this.div_.style.position='absolute';
    this.div_.style.padding = "2px 2px";
    this.div_.style.webkitTransform = 'rotate('+this.domangle+'deg)';
    this.div_.style.mozTransform    = 'rotate('+this.domangle+'deg)';
    this.div_.style.msTransform     = 'rotate('+this.domangle+'deg)';
    this.div_.style.oTransform      = 'rotate('+this.domangle+'deg)';
    this.div_.style.transform       = 'rotate('+this.domangle+'deg)';
    // We add an overlay to a map via one of the map's panes.

    var panes = this.getPanes();
    panes.floatPane.appendChild(this.div_);
  }


  draw() {
    var width = "55px";
    if(this.traveltime.length == 0) return;
    var overlayProjection = this.getProjection();
    var position = overlayProjection.fromLatLngToDivPixel(this.drawlatlng);
    if(this.traveltime.length < 4) width ="35px";
    if(this.div_== undefined) return;
    this.div_.style.left = String(position.x) + 'px';
    this.div_.style.top = String(position.y) + 'px';
    this.div_.style.background = "yellow";
    this.div_.style.color = "#555";
    this.div_.style.width = "width";
    this.div_.style.border = "1px solid #555";
    this.div_.style.webkitTransform = 'rotate('+this.domangle+'deg)';
    this.div_.style.mozTransform    = 'rotate('+this.domangle+'deg)';
    this.div_.style.msTransform     = 'rotate('+this.domangle+'deg)';
    this.div_.style.oTransform      = 'rotate('+this.domangle+'deg)';
    this.div_.style.transform       = 'rotate('+this.domangle+'deg)';

    this.div_.innerHTML = this.traveltime;
  }

}
