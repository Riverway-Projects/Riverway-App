import { Component, Input, OnInit } from '@angular/core';

@Component({
  selector: 'app-meeting-controls',
  templateUrl: './meeting-controls.component.html',
  styleUrls: ['./meeting-controls.component.scss'],
})
export class MeetingControlsComponent implements OnInit {
  @Input('selfUserData') selfUserData: any;
  showParticipantsWindow:Boolean = false;

  constructor() { }

  ngOnInit() {}

  flipCamera() {
    // Code here
  }

  drawIo() {
    let drawApp = window.open('', 'draw.io', 'top=50,left=250,width=900,height=600');

    setTimeout(() => {
      drawApp.location.href = "https://app.diagrams.net/";
      drawApp.document.title = "Quickmeet Drawingboard";
    }, 1000)
  }
}
