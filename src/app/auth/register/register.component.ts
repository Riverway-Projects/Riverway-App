import { Component, OnInit } from "@angular/core";
import {
  FormControl,
  FormGroupDirective,
  NgForm,
  Validators,
} from "@angular/forms";
import { ErrorStateMatcher } from "@angular/material/core";
import { ApiService } from "./../../service/api.service";
import { ContextService } from "./../../service/context.service";
import { CommonService } from "./../../service/common.service";
import { MatDialogRef } from "@angular/material/dialog";
import {
  SocialAuthService,
  GoogleLoginProvider,
  FacebookLoginProvider,
} from "angularx-social-login";
import { Ng2TelInputModule } from "ng2-tel-input";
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
  selector: "app-register",
  templateUrl: "./register.component.html",
  styleUrls: ["./register.component.scss"],
})
export class RegisterComponent implements OnInit {
  emailFormControl = new FormControl("", [
    Validators.required,
    Validators.email,
  ]);
  nameFormControl = new FormControl(
    this.appContext.currentUser?.userName || "",
    [Validators.required]
  );
  passwordFormControl = new FormControl("", [
    Validators.required,
    Validators.minLength(6),
  ]);
  confirmPasswordFormControl = new FormControl("", [Validators.required]);
  phoneNumberFormControl = new FormControl("", [Validators.required]);
  otpFormControl = new FormControl("", [Validators.required]);
  matcher = new MyErrorStateMatcher();
  register = 0; // 0 is register form, 1 otp form
  disabledButton = false;
  isRegisterWithGoogle = false;
  isRegisterWithFacebook = false;
  toggleEmail = true;

  constructor(
    private api: ApiService,
    private appContext: ContextService,
    public common: CommonService,
    public dialogRef: MatDialogRef<RegisterComponent>,
    private socialAuth: SocialAuthService
  ) {}

  ngOnInit() {
    this.socialAuth.authState.subscribe((user) => {
      if (!this.appContext.currentUser && user && this.isRegisterWithGoogle) {
        this.api
          .createUser({
            userName: user.name,
            email: user.email,
            password: user.id,
          })
          .subscribe((data) => {
            this.appContext.showSnackBar("info", "Account created.", 2000);
            location.reload();
          });
      }
    });
  }

  submitForm() {
    if (
      this.passwordFormControl.value.trim() !==
      this.confirmPasswordFormControl.value.trim()
    ) {
      this.appContext.showSnackBar(
        "error",
        "Password and confirm password are not same.",
        2000
      );
      return;
    }

    this.disabledButton = true;

    this.api.sendMail(this.emailFormControl.value).subscribe((e: any) => {
      if (e.status == 200) {
        this.appContext.showSnackBar("info", "OTP Sent", 2000);
        this.register = 1;
        this.disabledButton = false;
      }
    });
  }

  submitFormPhone() {
    this.disabledButton = true;
    if (this.isValidPhone) {
      this.api
        .sendSms(this.phoneNumberFormControl.value)
        .subscribe((e: any) => {
          if (e.status == 200) {
            this.appContext.showSnackBar("info", "OTP Sent", 2000);
            this.register = 1;
            this.disabledButton = false;
          }
        });
    }
  }

  isValidPhone(phoneNumber) {
    var found = phoneNumber.search(
      /^(\+{1}\d{2,3}\s?[(]{1}\d{1,3}[)]{1}\s?\d+|\+\d{2,3}\s{1}\d+|\d+){1}[\s|-]?\d+([\s|-]?\d+){1,2}$/
    );
    if (found > -1) {
      return true;
    } else {
      return false;
    }
  }

  registerOTPVerify() {
    this.disabledButton = true;
    if (this.toggleEmail) {
      this.api
        .verifyEmailOTP(this.emailFormControl.value, this.otpFormControl.value)
        .subscribe((e: any) => {
          if (e.status) {
            if (
              this.appContext.currentUser?.userUUID &&
              !this.appContext.currentUser?.email
            ) {
              // update user
              this.api
                .createUserEmailUpdate({
                  userUUID: this.appContext.currentUser?.userUUID,
                  userName: this.nameFormControl.value,
                  email: this.emailFormControl.value,
                  password: this.passwordFormControl.value,
                })
                .subscribe((data) => {
                  this.appContext.showSnackBar(
                    "info",
                    "Account created.",
                    2000
                  );
                  location.reload();
                });
            } else {
              this.api
                .createUser({
                  userName: this.nameFormControl.value,
                  email: this.emailFormControl.value,
                  password: this.passwordFormControl.value,
                })
                .subscribe((data) => {
                  this.appContext.showSnackBar(
                    "info",
                    "Account created.",
                    2000
                  );
                  location.reload();
                });
            }
          } else {
            this.disabledButton = false;
            this.appContext.showSnackBar(
              "error",
              "Entered OTP is incorrect/ expired.",
              2000
            );
          }
        });
    } else {
      this.api
        .verifySmsOTP(
          this.phoneNumberFormControl.value,
          this.otpFormControl.value
        )
        .subscribe((e: any) => {
          if (e.status) {
            if (
              this.appContext.currentUser?.userUUID &&
              !this.appContext.currentUser?.email
            ) {
              // update user
              this.api
                .createUserEmailUpdate({
                  userUUID: this.appContext.currentUser?.userUUID,
                  userName: this.nameFormControl.value,
                  email: this.emailFormControl.value,
                  password: this.passwordFormControl.value,
                })
                .subscribe((data) => {
                  this.appContext.showSnackBar(
                    "info",
                    "Account created.",
                    2000
                  );
                  location.reload();
                });
            } else {
              this.api
                .createUser({
                  userName: this.nameFormControl.value,
                  phone: this.phoneNumberFormControl.value,
                })
                .subscribe((data) => {
                  this.appContext.showSnackBar(
                    "info",
                    "Account created.",
                    2000
                  );
                  location.reload();
                });
            }
          } else {
            this.disabledButton = false;
            this.appContext.showSnackBar(
              "error",
              "Entered OTP is incorrect/ expired.",
              2000
            );
          }
        });
    }
  }

  cancel(): void {
    this.dialogRef.close();
    this.appContext.isActiveInMeeting = false;
  }

  toggleEmailPhone() {
    this.toggleEmail = !this.toggleEmail;
  }

  loginWithGoogle(): void {
    this.isRegisterWithGoogle = true;
    this.socialAuth.signIn(GoogleLoginProvider.PROVIDER_ID).catch((data) => {
      console.log("Google Error: ", data);
      if (data.message.includes("signIn")) {
        this.appContext.showSnackBar(
          "error",
          "Third-party cookies are blocked. Please allow cookies",
          5000
        );
      }
    });
  }

  loginWithFacebook(): void {
    this.isRegisterWithGoogle = true;
    this.socialAuth.signIn(FacebookLoginProvider.PROVIDER_ID).catch((data) => {
      console.log("Facebook Error: ", data);
      this.appContext.showSnackBar(
        "error",
        "Third-party cookies are blocked. Please allow cookies",
        5000
      );
    });
  }

  logoutGoogle() {
    this.socialAuth.signOut();
  }
}
