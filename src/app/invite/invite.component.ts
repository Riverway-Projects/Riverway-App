import { Component, OnInit, Input } from "@angular/core";
import { ContextService } from "../service/context.service";
import { Platform } from "@angular/cdk/platform";
import { LoggerService } from "../service/logger/logger.service";
import * as $ from "jquery";
import * as _ from "lodash";

@Component({
  selector: "app-invite",
  templateUrl: "./invite.component.html",
  styleUrls: ["./invite.component.scss"],
})
export class InviteComponent implements OnInit {
  otum;
  meetingName;
  createbyName;
  meetingObj = null;

  constructor(
    public appContext: ContextService,
    public platform: Platform,
    private logger: LoggerService
  ) {}

  ngOnInit() {
    this.appContext.checkAndEndTour('root');
  }

  ngAfterViewInit() {
    this.meetingObj =
      this.appContext.inviteMeetingDetails || this.appContext.currentMeeting;
    this.otum = this.meetingObj?.meetingOTUM;
    this.meetingName = this.meetingObj?.meetingName;
    this.createbyName = this.meetingObj?.createbyName;
  }

  ngOnDestroy() {
    this.appContext.inviteMeetingDetails = null;
    this.appContext.showMeetingInvite = false;
  }

  shareLink(kind: string) {
    const {
      type,
      scheduleMeetStart,
      scheduleMeetEnd,
      scheduleMeetDate,
      meetingName,
      createbyName,
      tz_abbr,
    } = this.meetingObj;

    try {
      let meetingLink =
        document.location.origin + "/joinconference?otum=" + this.otum + (this.appContext.isServer ? "": "&p2p=true");
      let conferenceTopic = _.capitalize(this.meetingName);
      let shareLinkTemplate = `${this.appContext.currentUser.userName} is inviting you to join ${conferenceTopic}.\n\nJoin using link: \n${meetingLink}\n\nJoin using Conference Code: ${this.otum}`;

      if (type == "scheduled") {
        shareLinkTemplate = this.appContext.generateInvite({
          otum: this.otum,
          meetingName: meetingName,
          scheduleMeetStart,
          scheduleMeetEnd,
          meeting: this.meetingObj,
        }, false);
      } 

      if (kind == "copy-clipboard") {
        let $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(shareLinkTemplate).select();
        document.execCommand("copy");
        $temp.remove();

        this.appContext.showSnackBar(
          "success",
          `Link Copied To Clipboard`,
          2000
        );
      } else if (kind == "iOS") {
        window.open(
          `https://apps.apple.com/us/app/unlimitedmeetings/id1545107625`
        );
      } else if (kind == "whatsapp") {
        window.open(
          `https://api.whatsapp.com/send?text=${encodeURIComponent(
            shareLinkTemplate
          )}`
        );
      } else if (kind == "twitter") {
        window.open(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(
            shareLinkTemplate
          )}`
        );
      } else if (kind == "gmail") {
        if (!this.platform.ANDROID && !this.platform.IOS) {
          window.open(`https://mail.google.com/mail/u/0/?fs=1
          &body=${encodeURIComponent(shareLinkTemplate)}&tf=cm`);
          // &su=*${this.appContext.currentUser.userName}* is inviting you to join *${conferenceTopic}*
        } else if (this.platform.ANDROID || this.platform.IOS) {
          window.open(
            `mailto:?subject=&body=${encodeURIComponent(shareLinkTemplate)}`
          );
        }
      } else if (kind == "sms") {
        window.open(`sms:?=&body=${encodeURIComponent(shareLinkTemplate)}`);
      } else if (kind == "copy-link") {
        var $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(meetingLink).select();
        console.log(meetingLink)
        document.execCommand("copy");
        $temp.remove();
        this.appContext.showSnackBar(
          "success",
          `Link Copied To Clipboard`,
          2000
        );
      } else if (kind == "copy-code") {
        var $temp = $("<textarea></textarea>");
        $("body").append($temp);
        $temp.val(this.otum).select();
        document.execCommand("copy");
        $temp.remove();
        this.appContext.showSnackBar(
          "success",
          `Conference Code Copied To Clipboard`,
          2000
        );
      }

      this.logger.info(
        "UI",
        `User=>'${this.appContext.currentUser.userName}' Shared a invite through ${kind} in the meeting => '${this.meetingName}'`,
        {}
      );
    } catch (error) {
      console.error(error);
      this.logger.error(
        "UI",
        "Angular exception handler inside shareLink() in meeting-dialog.component",
        error
      );
    }
  }
}
