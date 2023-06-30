import { Component } from '@angular/core';
import { Output, EventEmitter } from '@angular/core';

import { ApiService } from "./../service/api.service";
import { ContextService } from '../service/context.service';
import { RtcService } from "./../service/rtc.service";
import { LoggerService } from './../service/logger/logger.service';

import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-join-meeting',
  templateUrl: './join-meeting.component.html',
  styleUrls: ['./join-meeting.component.scss']
})

export class JoinMeetingComponent {
  @Output() hide = new EventEmitter<boolean>();

  username: string;
  meetingData: any;

  constructor(public appContext: ContextService, private api: ApiService, private rtc: RtcService, private logger: LoggerService) {
    this.meetingData = JSON.parse(JSON.stringify(this.appContext.meetingCheckData));
  }

  close() {
    this.hide.emit(true);
  }

  joinConference() {
    if (this.username.trim().length == 0) {
      this.username = "";
      return;
    }

    this.api.createUser(this.username).subscribe(userData => { //  joinNewUserByLink
      this.appContext.currentUser = userData['userObject']['userObj'];
      this.appContext.currentUser['translate'] = false;
      this.appContext.currentUser['translateLanguage'] = "en";
      this.appContext.currentUser['autoPopup'] = false;
      this.appContext.currentUser['autoPopupDelay'] = "5";
      //udhay sir said remove it no need rtc socket in tracker
      // this.rtc.init(userData['userObject']['userObj']['token']);
      // this.rtc.waitUntilConnected().subscribe((data) => {
        this.hide.emit(true);
      // });

      if (environment.environment == 'production' || environment.environment == 'testing')
        this.logger.loggerinit(userData['userObject']['userObj']['token'], { user: userData['userObject']['userObj'] });

      this.logger.connectionObserver.subscribe(data => {
        this.logger.info("UI", `New user=>'${this.username.trim()}' created`, userData['userObject']['userObj']);
      });
    });
  }
}
