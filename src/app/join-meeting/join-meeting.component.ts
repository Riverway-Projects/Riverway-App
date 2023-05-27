import { Component } from "@angular/core";
import { Output, EventEmitter } from "@angular/core";
import {
  ActivatedRoute,
  Event,
  Router,
  RoutesRecognized,
} from "@angular/router";
import { ApiService } from "./../service/api.service";
import { ContextService } from "../service/context.service";
import { RtcService } from "./../service/rtc.service";
import { LoggerService } from "./../service/logger/logger.service";

import { environment } from "src/environments/environment";

@Component({
  selector: "app-join-meeting",
  templateUrl: "./join-meeting.component.html",
  styleUrls: ["./join-meeting.component.scss"],
})
export class JoinMeetingComponent {
  @Output() hide = new EventEmitter<any>();

  username: string;
  meetingData: any;
  isAgreed = this.appContext.currentUser?.isAgreed == "true" || false;

  constructor(
    public appContext: ContextService,
    private api: ApiService,
    private rtc: RtcService,
    private logger: LoggerService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.route.queryParams.subscribe((params) => {
      let otum = params.otum;
      this.api.meetingCheck(otum).subscribe({
        next: (data: any) => {
          if(data.status == 'failed') {
            this.appContext.showSnackBar('error', 'Something went wrong. Please try again', 2000);
            return;
          }
          
          this.meetingData = data;
          this.appContext.meetingCheckData = data;
        },
        error: () => {}
      });
    });
  }

  close() {
    this.hide.next(false);
    this.appContext.isActiveInMeeting = false;
  }

  joinConference() {
    if (!this.isAgreed) {
      return;
    }

    if (this.username.trim().length == 0) {
      this.username = "";
      return;
    }

    this.api.createUser({ userName: this.username }).subscribe((userData) => {
      // this.appContext.currentUser = userData['userObject']['userObj'];
      // this.appContext.currentUser['translate'] = false;
      // this.appContext.currentUser['translateLanguage'] = "en";
      // this.appContext.currentUser['autoPopup'] = false;
      // this.appContext.currentUser['autoPopupDelay'] = "5";

      // this.rtc.init(userData['userObject']['userObj']['token']);
      // this.rtc.waitUntilConnected().subscribe((data) => {
      //   this.hide.next(true);
      // });

      // this.api.updateUserDetails({ ...this.appContext.currentUser, userUUID: this.appContext.currentUser.userUUID, isAgreed: this.isAgreed }).subscribe(resp => {
      //   this.appContext.currentUser.isAgreed = this.isAgreed.toString()
      // })

      // if (environment.environment == 'production' || environment.environment == 'testing')
      //   this.logger.loggerinit(userData['userObject']['userObj']['token'], { user: userData['userObject']['userObj'] }, this.appContext.noTokenLogger);

      // this.logger.connectionObserver.subscribe(data => {
      //   this.logger.info("UI", `New user=>'${this.username.trim()}' created`, userData['userObject']['userObj']);
      // });  

      location.reload();
    });
  }
}
