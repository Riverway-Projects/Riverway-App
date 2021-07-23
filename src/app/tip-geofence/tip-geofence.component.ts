import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-tip-geofence',
  templateUrl: './tip-geofence.component.html',
  styleUrls: ['./tip-geofence.component.css']
})
export class TipGeofenceComponent implements OnInit {

  constructor() { }

  ngOnInit() {
  }
  closeTipGeo(){
    $('.geo-tip').css('display', 'none');
  }
}
