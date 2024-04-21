import { Component, OnInit, Output, EventEmitter } from "@angular/core";
import { FormBuilder, FormGroup, Validators } from "@angular/forms";
import { ApiService } from "../../service/api.service";
import { LoggerService } from "../../service/logger/logger.service";
import { ContextService } from "../../service/context.service";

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
  cWindow: any = window;
  disableCreateButton = false;
  isAgreed = this.appContext.currentUser?.isAgreed == "true" || false;

  constructor(
    private api: ApiService,
    private appContext: ContextService,
    private formBuilder: FormBuilder,
    private logger: LoggerService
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
    const userExists = !!this.appContext.currentUser;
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
          userObject: {
            userObj: { token },
          },
        } = userData;

        this.appContext.currentUser = userData.userObject.userObj;
        this.appContext.userToken = token;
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
            this.disableCreateButton = false;

            this.logger.info("UI", `Created a meeting`, {
              ...this.appContext.removeTokenFromMeetingData(
                meetingData.meetingData
              ),
            });

            this.api
              .updateUserDetails({
                ...this.appContext.currentUser,
                userUUID: this.appContext.currentUser.userUUID,
                isAgreed: this.isAgreed,
              })
              .subscribe((resp) => {
                this.appContext.currentUser.isAgreed = this.isAgreed.toString();

                if (!userExists) {
                  this.cWindow.localStorage.setItem(
                    "refresh_dialog",
                    "join_meeting"
                  );
                  this.cWindow.localStorage.setItem(
                    "refresh_create_meeting",
                    meetingData.meetingData?.meetingUUID
                  );

                  location.reload();
                } else {
                  this.createMeetingOutput.next(meetingData);
                }
              });
          }
        });
    }
  }
}
