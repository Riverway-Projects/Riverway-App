import { Component, OnInit, AfterViewInit, Injector, ViewChild, ViewContainerRef } from '@angular/core';
import { Observable, BehaviorSubject, Subject } from 'rxjs';
import { ContextService } from "../service/context.service";
import { SoundMeter } from "./../portal/soundmeter"

@Component({
  selector: 'app-participant-card',
  templateUrl: './participant-card.component.html',
  styleUrls: ['./participant-card.component.scss'],
})

export class ParticipantCardComponent implements AfterViewInit {
  @ViewChild("participantVideo") participantVideo;

  listenForView = new BehaviorSubject(HTMLElement);
  meetingHandler: any;
  participantFacade: any;
  participant: any = {};
  localStream = null;
  showStats = false;

  Object = Object;

  constructor(
    public appContext: ContextService,
  ) { }

  ngOnInit() {
    this.participant = this.participantFacade['participant'];
    console.log("card ngviewinit..", this.participantFacade, this.participantVideo);
  }

  initMeetingDialogHandler(meetingHandler) {
    this.meetingHandler = meetingHandler;
  }

  ngAfterViewInit() {
    if (this.participantFacade.isSelf() == true && this.localStream) {
      console.log("self user .. setting muted true");
      this.participantVideo.nativeElement.muted = true;
      this.participantVideo.nativeElement.srcObject = this.localStream;
    }
  }

  createObservers(meetingFacade) {
    try {
      this.participantFacade.onTrack().subscribe((remoteStream) => {
        if (remoteStream) {
          console.log("Received stream in participant card UI", remoteStream, this.participantFacade.isSelf())
          if (this.participantFacade.isSelf() == true) {
            console.log("self user .. setting muted true");
            this.localStream = remoteStream;
          }
          if (this.participantVideo)
            this.participantVideo.nativeElement.srcObject = remoteStream.streams ? remoteStream.streams[0] : remoteStream;
          console.log(" video set in view...", this.participantVideo, this.participantFacade);

          if (remoteStream.streams) {
            const soundMeter = new SoundMeter(new AudioContext());
            soundMeter.connectToSource(remoteStream.streams[0], (e) => {
              if (e) {
                alert(e);
                return;
              }
              this.participantFacade.soundMeter = soundMeter
            });
          }
        }
      });

      this.participantFacade.userStateChangeObsListener().subscribe((data) => {
        console.log("received data in participant card ..", data, this.participantFacade);
      });

      this.participantFacade.onScreenShare().subscribe((stream: any) => {
        if (stream) {
          this.appContext.screenshareStream = {
            stream: stream[0],
            user: this.participant
          };
          console.log("+++ GOT SCREEN SHARE in peer card");
        } else {
          // this.screenEl.nativeElement.srcObject = null;
          // this.isDisableScreenShare = false;
          this.appContext.screenshareStream = null;

        }
      })

      this.participantFacade.onConnect().subscribe((data: any) => {
        meetingFacade.attachScreen(this.participant);
      })
    } catch (error) {
      this.meetingHandler.logger.error("UI", "Angular exception handler inside createObservers() in participant-card.component", { error: error, participant: this.participantFacade });
    }
  }

  retryJoining() {
    this.participantFacade.retry((response) => {
      console.log(response);
    });
  }

  openPrivateChat() {
    this.participant['chatCount'] = 0;
    this.meetingHandler.privateChat(this.participantFacade['userUUID'])
  }

  rename() {
    if (this.participantFacade.isSelf()) {
      this.meetingHandler.showRenameBox = true;
      this.meetingHandler.rename = this.participant.userName;
      this.meetingHandler.renameUUID = this.participant.userUUID;
    }
  }

  debuggerWindow() {
    // Code here
    this.showStats = !this.showStats
  }

  toggleAV(type) { }
}
