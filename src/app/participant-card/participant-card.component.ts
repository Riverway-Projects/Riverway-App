import { Component, OnInit, AfterViewInit, Injector, ViewChild, ViewContainerRef } from '@angular/core';
import { Observable, BehaviorSubject, Subject } from 'rxjs';
import * as $ from "jquery";

@Component({
  selector: 'app-participant-card',
  templateUrl: './participant-card.component.html',
  styleUrls: ['./participant-card.component.scss'],
})
export class ParticipantCardComponent implements AfterViewInit {
  @ViewChild("participantVideo") participantVideo;

  listenForView = new BehaviorSubject(HTMLElement);
  viewObserver;

  participantProp: any;

  constructor() { }

  ngAfterViewInit() {
    this.listenForView.next(this.participantVideo.nativeElement);
    setTimeout(() => { this.viewObserver.next(this) }, 1000);
    // this.viewObserver.next(this);
  }

  waitForView() {
    return Observable.create((observer) => {
      this.viewObserver = observer;
    });
  }

  initOntrack(participantRef, participantObject) {
    participantRef.listenForView.subscribe(e => {
      participantRef.waitForView().subscribe(e => {
        
        $(participantRef.participantVideo.nativeElement).wrap('<div style="width:200px; border: 1px solid black;"></div>').before(participantObject.participant['userName']);
        participantObject.onTrack().subscribe((rstream) => {
          participantRef.participantVideo.nativeElement.muted = true;
          participantRef.participantVideo.nativeElement.srcObject = rstream;
        });
      });
    });
  }

}
