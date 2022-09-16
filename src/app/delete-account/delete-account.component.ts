import { Component, OnInit } from "@angular/core";
import {
  FormControl,
  FormGroupDirective,
  NgForm,
  Validators,
} from "@angular/forms";
import { ErrorStateMatcher } from "@angular/material/core";
import { ApiService } from "./../service/api.service";
import { ContextService } from "./../service/context.service";
import { CommonService } from "./../service/common.service";
import { MatDialogRef } from "@angular/material/dialog";
import { LoggerService } from "../service/logger/logger.service";

import {
  SocialAuthService,
  GoogleLoginProvider,
  FacebookLoginProvider,
} from "angularx-social-login";
import { data } from "jquery";

@Component({
  selector: "app-feedback",
  templateUrl: "./delete-account.component.html",
  styleUrls: ["./delete-account.component.scss"],
})
export class DeleteAccountComponent implements OnInit {
  feedbackData = {};
  feedbackFormControl = new FormControl("", Validators.required);
  emailFormControl = new FormControl("", [
    Validators.required,
    Validators.email,
  ]);
  nameFormControl = new FormControl("", [Validators.required]);
  disabledButton = false;

  constructor(
    private api: ApiService,
    private appContext: ContextService,
    public common: CommonService,
    public logger: LoggerService,
    public dialogRef: MatDialogRef<DeleteAccountComponent>
  ) {}

  ngOnInit() {}

  submitForm() {
    console.log("cliked delete YES");

    this.disabledButton = true;
    this.logger.info("UI", "Yes Delete account Clicked", {});
    this.api.deleteAccount().subscribe({
      next: (data) => {
        this.appContext.showSnackBar(
          "success",
          "Account Deleted Successfully!",
          2000
        );
        this.logger.info("UI", "Account Deleted", data);
        this.disabledButton = false;
        this.dialogRef.close();
        window.location.reload();
      },
      error: (error) => {
        this.disabledButton = false;
        this.appContext.showSnackBar("error", "Error Deleting Account.", 2000);
        this.logger.error("UI", "Error Deleting Account.", error);
      },
    });
  }

  cancel(): void {
    this.dialogRef.close();
    this.appContext.isActiveInMeeting = false;
  }
}
