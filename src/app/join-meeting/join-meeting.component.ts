import { Component } from "@angular/core";
import { Output, EventEmitter } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { ApiService } from "./../service/api.service";
import { ContextService } from "../service/context.service";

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
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.route.queryParams.subscribe((params) => {
      let otum = params.otum;
      this.api.meetingCheck(otum).subscribe((data: any) => {
        console.log("aasfasf2", data);

        if (data.status == "failed") {
          this.appContext.showSnackBar(
            "error",
            "Something went wrong. Please try again",
            2000
          );
          return;
        }

        this.meetingData = data;
        this.appContext.meetingCheckData = data;
        this.appContext.checkAndEndTour("root");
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
      const {
        userObj: { token },
      } = userData;
      
      if (token) {
        localStorage.setItem("token", token);
      }
      location.reload();
    });
  }
}
