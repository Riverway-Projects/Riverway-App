import { Component, OnInit, ViewChild, ViewContainerRef } from '@angular/core';

@Component({
  selector: 'app-participant-card',
  templateUrl: './participant-card.component.html',
  styleUrls: ['./participant-card.component.scss'],
})
export class ParticipantCardComponent implements OnInit {
  @ViewChild("participantVideo", { read: ViewContainerRef }) participantVideo;

  participantProp:any;

  constructor() { }

  ngOnInit() {}

  initOntrack() {
    this.participantProp.onTrack().subscribe((rstream) => {
      this.participantVideo.srcObject = rstream;
    });
  }
}
