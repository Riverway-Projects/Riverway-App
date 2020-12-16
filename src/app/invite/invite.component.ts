import { Component, OnInit, Input  } from '@angular/core';
import * as $ from "jquery";
import { _ } from 'lodash';

@Component({
  selector: 'app-invite',
  templateUrl: './invite.component.html',
  styleUrls: ['./invite.component.scss'],
})
export class InviteComponent implements OnInit {
  @Input('otum') otum: string;
  @Input('meetingName') meetingName: string;

  constructor() { }

  ngOnInit() {}

  shareLink(kind: string) {
    console.log(kind);
    let meetingLink = document.location.origin + "/joinconference?otum=" + this.otum;
    let meetingTopic = this.meetingName;
    let conferenceTopic = _.capitalize(meetingTopic);
    // let hostName = this.appContext.allUsersObj[this.createdby].userName.split('');
    let hostName = "James Bond";
    // let host = hostName[0].toUpperCase() + hostName.slice(1).join("");
    let shareLinkTemplate = `*${hostName}* is inviting you to join *${meetingTopic}*.\n\nJoin through web browser: \n${meetingLink}\n\nJoin through QuickMeet iOS App: ${meetingLink.replace(/http(s)?/g, "QuickMeet")}\n\nJoin using Conference Code: *${this.otum}*`;

    if (kind == "copy" || kind == "iOS") {
      var $temp = $("<textarea></textarea>");
      $("body").append($temp);
      $temp.val(shareLinkTemplate).select();
      document.execCommand("copy");
      $temp.remove();

      // this.appContext.showSnackBar('success', `Link Copied To Clipboard`, 2000);
    } else if (kind == "whatsapp") {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareLinkTemplate)}`);
    } else if (kind == "twitter") {
      window.open(
        `https://twitter.com/intent/tweet?text=${encodeURIComponent(
          shareLinkTemplate
        )}`
      );
    } else if (kind == "gmail") {
      window.location.href = `mailto:?subject=&body=${encodeURIComponent(
        shareLinkTemplate
      )}`;
    }
    else if (kind == "sms") {
      window.location.href = `sms:?=&body=${encodeURIComponent(
        shareLinkTemplate
      )}`;
    } else if (kind == "link") {
      var $temp = $("<textarea></textarea>");
      $("body").append($temp);
      $temp.val(meetingLink).select();
      document.execCommand("copy");
      $temp.remove();
    } else if (kind == "code") {
      var $temp = $("<textarea></textarea>");
      $("body").append($temp);
      $temp.val(this.otum).select();
      document.execCommand("copy");
      $temp.remove();
    }
  }
}
