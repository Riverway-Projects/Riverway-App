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
import {
  SocialAuthService,
  GoogleLoginProvider,
  FacebookLoginProvider,
} from "angularx-social-login";
import { data } from "jquery";

export class MyErrorStateMatcher implements ErrorStateMatcher {
  isErrorState(
    control: FormControl | null,
    form: FormGroupDirective | NgForm | null
  ): boolean {
    const isSubmitted = form && form.submitted;
    return !!(
      control &&
      control.invalid &&
      (control.dirty || control.touched || isSubmitted)
    );
  }
}

@Component({
  selector: "app-feedback",
  templateUrl: "./feedback.component.html",
  styleUrls: ["./feedback.component.scss"],
})
export class FeedbackComponent implements OnInit {
  feedbackData = {};
  feedbackFormControl = new FormControl("", Validators.required);
  emailFormControl = new FormControl("", [
    Validators.required,
    Validators.email,
  ]);
  matcher = new MyErrorStateMatcher();
  disabledButton = false;

  constructor(
    private api: ApiService,
    private appContext: ContextService,
    public common: CommonService,
    public dialogRef: MatDialogRef<FeedbackComponent>
  ) {}

  ngOnInit() {}

  submitForm() {
    if (this.emailFormControl.value.trim() && this.feedbackFormControl.value.trim() !== "") {
      this.api.userFeedback({ email: this.emailFormControl.value, content: this.feedbackFormControl.value }).subscribe(data => {
        console.log("got response!");
      })
      this.appContext.showSnackBar(
        "success",
        "Thank you for your valuable feedback!",
        2000
      );
      this.disabledButton = true;
      this.dialogRef.close();
    }
  }

  cancel(): void {
    this.dialogRef.close();
    this.appContext.isActiveInMeeting = false;
  }
}
