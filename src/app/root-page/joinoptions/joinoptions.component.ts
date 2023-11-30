import { Component, OnInit } from "@angular/core";
import { Input, Output, EventEmitter } from "@angular/core";

import { ApiService } from "../../service/api.service";
import { ContextService } from "../../service/context.service";
import { LoggerService } from "../../service/logger/logger.service";
import { RtcService } from "../../service/rtc.service";
import { CommonService } from "../../service/common.service";

import * as _ from "lodash";
import * as moment from "moment";

@Component({
  selector: "app-joinoptions",
  templateUrl: "./joinoptions.component.html",
  styleUrls: ["./joinoptions.component.scss"],
})
export class JoinoptionsComponent implements OnInit {
  @Input() meetingDetails: any;
  @Output() userInput = new EventEmitter<any>();
  @Output() hide = new EventEmitter<any>();

  moment = moment;
  display: Boolean = true;
  isAudioOn: boolean = false;
  isDisabledCreateMeetBtn: Boolean = false;
  isOnlyScreen = "false";
  disableJoinButton = false;
  subscribers = [];

  constructor(
    private api: ApiService,
    private appContext: ContextService,
    private logger: LoggerService,
    private rtc: RtcService,
    private common: CommonService
  ) {}

  ngOnInit() {
    this.appContext.isActiveInMeeting = true;
    this.isOnlyScreen = this.meetingDetails.isOnlyScreen;
    this.appContext.checkAndEndTour('root');
  }

  // ngAfterViewInit() {
  //   setTimeout(() => {
  //     this.joinMeeting("withoutVideo");
  //   }, 0);
  // }

  joinMeeting(kind) {
    const _audio = new Audio("assets/audio/doorbell.mp3");
    _audio.load();
    _audio.addEventListener("canplaythrough", () => {
      this.appContext.doorBellSound = _audio;
    });

    this.disableJoinButton = true;
    this.logger.setMeeting(this.meetingDetails);
    this.api
      .getMeetingDetails(this.meetingDetails.meetingUUID)
      .subscribe((newMeetingData: any) => {
        let meetingDetails = newMeetingData.meetingData;

        if (
          meetingDetails.meetingEnded == "true" &&
          meetingDetails.createdby !== this.appContext.currentUser.userUUID
        ) {
          this.appContext.showSnackBar("error", `Meeting has ended.`, 5000);
          this.common.nextMessageAwait.next({
            main: "Meeting Has Ended!",
            sub: "Meeting you are trying to join has ended.",
          });

          this.disableJoinButton = false;
          return;
        }

        this.appContext.avSelected.videoKind = kind;
        this.appContext.avSelected.audioKind = this.isAudioOn;
        
        this.userInput.next({
          audioKind: this.isAudioOn,
          videoKind: kind,
          cb: () => {
            this.disableJoinButton = false;
          },
        });
        this.logger.info("UI", `Join button click in join window.`, {
          audio: this.isAudioOn,
          video: kind,
          meetingName: this.meetingDetails.meetingName,
        });
      });
  }

  close() {
    let self = this;
    let isMeetingNewlyCreated = _.some(
      this.appContext.newlyCreatedMeetings,
      function (meeting) {
        return meeting.meetingUUID == self.meetingDetails["meetingUUID"];
      }
    );

    if (
      isMeetingNewlyCreated &&
      this.appContext.recentMeetings &&
      this.appContext.meetingCheckData?.allMeetings
    ) {
      this.appContext.recentMeetings.unshift(this.meetingDetails);
      this.appContext.meetingCheckData["allMeetings"].unshift(
        this.meetingDetails
      );
    }
    this.hide.next(true);
    this.appContext.isActiveInMeeting = false;
  }
}
