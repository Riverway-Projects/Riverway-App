import { Component, OnInit, Output, EventEmitter } from "@angular/core";
import { FormBuilder, FormGroup, Validators } from "@angular/forms";
import { ApiService } from "../../service/api.service";
import { LoggerService } from "../../service/logger/logger.service";
import { ContextService } from "../../service/context.service";
import { JanusService } from "../../service/janus.service";

@Component({
  selector: "app-createmeeting",
  templateUrl: "./createmeeting.component.html",
  styleUrls: ["./createmeeting.component.scss"],
})
export class CreatemeetingComponent implements OnInit {
  @Output() hide = new EventEmitter<any>();
  @Output() createMeetingOutput = new EventEmitter<any>();

  display: Boolean = true;
  pattern = /^[0-9a-zA-z ]/;
  isSubmitted: Boolean = false;
  isOnlyScreen = "true";
  registerForm: FormGroup;
  disableCreateButton = false;
  isAgreed = this.appContext.currentUser?.isAgreed == "true" || false;

  constructor(
    private api: ApiService,
    private appContext: ContextService,
    private formBuilder: FormBuilder,
    private logger: LoggerService,
    private janusApi: JanusService
  ) {}

  ngOnInit() {
    this.registerForm = this.formBuilder.group({
      meetingName: [
        "",
        [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(23),
          Validators.pattern(/^[0-9a-zA-Z ]/),
        ],
      ],
      userName: [
        "",
        [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(23),
          Validators.pattern(/^[0-9a-zA-Z ]/),
        ],
      ],
    });

    this.appContext.isActiveInMeeting = true;
    this.appContext.checkAndEndTour("root");
  }

  close() {
    this.hide.next({ hide: "true" });
  }

  // convenience getter for easy access to form fields
  get form() {
    return this.registerForm.controls;
  }

  async createMeeting() {
    if (!this.isAgreed) {
      return;
    }

    this.isSubmitted = true;
    let regex = new RegExp(this.pattern);
    this.disableCreateButton = true;

    if (!this.appContext.currentUser) {
      let userData = await this.api
        .createUser({ userName: this.registerForm.value.userName })
        .toPromise();

      if (userData.status !== "success") {
        this.appContext.showSnackBar(
          "error",
          "Error creating user. Please try again.",
          2000
        );
        return;
      } else {
        const {
          userObj: { token },
        } = userData;

        this.appContext.currentUser = userData.userObj;

        if (token) {
          localStorage.setItem("token", token);
        }
      }
    }

    if (
      this.registerForm.value.meetingName &&
      regex.test(this.registerForm.value.meetingName) &&
      this.registerForm.value.meetingName.length > 2 &&
      this.registerForm.value.meetingName.length < 24
    ) {
      this.api
        .createMeeting({
          meetingName: this.registerForm.value.meetingName,
          isOnlyScreen: this.isOnlyScreen.toString(),
        })
        .subscribe(async (meetingData: any) => {
          if (meetingData.status == "failed") {
            this.disableCreateButton = false;
            this.isSubmitted = false;
            this.appContext.showSnackBar(
              "error",
              "Error creating meeting. Please try again.",
              2000
            );
            this.logger.error("UI", `Error creating meeting.`, meetingData);
          } else {
            const { meetingOTUM, meetingName, meetingUUID } = meetingData;

            if (!this.appContext.isServer) {
              this.logger.info("UI", `Created a meeting`, {
                meetingUUID: meetingData.meetingUUID,
              });
              this.createMeetingOutput.next(meetingData);
              return;
            }

            try {
              let { data: abRoom } = await this.janusApi.createRoom(
                "ab",
                Number(meetingOTUM),
                meetingName,
                meetingUUID
              );
              let { data: vrRoom } = await this.janusApi.createRoom(
                "vr",
                Number(meetingOTUM),
                meetingName,
                meetingUUID
              );

              if (
                abRoom.response.audiobridge == "created" &&
                vrRoom.response.videoroom == "created"
              ) {
                this.logger.info("UI", `Created a meeting`, {
                  meetingUUID: meetingData.meetingUUID,
                });
                this.createMeetingOutput.next(meetingData);
              }
            } catch (e) {
              this.appContext.showSnackBar(
                "error",
                "Error creating meeting. Please try again.",
                2000
              );
            } finally {
              this.disableCreateButton = false;
            }

            this.api
              .updateUserDetails({
                ...this.appContext.currentUser,
                userUUID: this.appContext.currentUser.userUUID,
                isAgreed: this.isAgreed,
              })
              .subscribe((resp) => {
                this.appContext.currentUser.isAgreed = this.isAgreed.toString();
              });
          }
        });
    }
  }
}
