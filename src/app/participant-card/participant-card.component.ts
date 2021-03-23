import { Component, OnInit, AfterViewInit, Injector, ViewChild, ViewContainerRef } from '@angular/core';
import { Observable, BehaviorSubject, Subject } from 'rxjs';
// import * as $ from "jquery";
// import { ContextService } from '../service/context.service';

@Component({
  selector: 'app-participant-card',
  templateUrl: './participant-card.component.html',
  styleUrls: ['./participant-card.component.scss'],
})

export class ParticipantCardComponent implements AfterViewInit {
  @ViewChild("participantVideo") participantVideo;

  listenForView = new BehaviorSubject(HTMLElement);
  viewObserver;
  participantFacade: any;
  participant: any = {};

  constructor() { }

  ngOnInit() {
    console.log("card ngviewinit..", this.participantFacade, this.participantVideo);
    this.participant = this.participantFacade['participant'];
  }

  ngAfterViewInit() {
    this.participantFacade.onTrack().subscribe((remoteStream) => {
      if (remoteStream) {
        console.log("Received stream in participant card UI", this.participantFacade.isSelf())
        if (this.participantFacade.isSelf() == true) {
          console.log("self user .. setting muted true");
          this.participantVideo.nativeElement.muted = true;
        }
        this.participantVideo.nativeElement.srcObject = remoteStream.streams ? remoteStream.streams[0] : remoteStream;
        console.log(" video set in view...", this.participantFacade);
      }
    });

    this.participantFacade.userStateChangeObsListener().subscribe((data) => {
      console.log("received data in participant card ..", data, this.participantFacade);
    });
  }

  retryJoining() {
    this.participantFacade.retry((response) => {
      console.log(response);
    });
  }

  rename() { }

  toggleAV(type) { }
}
