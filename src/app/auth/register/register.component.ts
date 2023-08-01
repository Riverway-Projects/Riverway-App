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
import { LoggerService } from "./../../service/logger/logger.service";
import { MatDialogRef } from "@angular/material/dialog";
import {
  SocialAuthService,
  GoogleLoginProvider,
  FacebookLoginProvider,
} from "angularx-social-login";
import * as moment from 'moment';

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
  defaultCountry = 91;
  telInpRef = null;

  constructor(
    private api: ApiService,
    private appContext: ContextService,
    public common: CommonService,
    public dialogRef: MatDialogRef<RegisterComponent>,
    private socialAuth: SocialAuthService,
    private logger: LoggerService
  ) {}

  ngOnInit() {
    this.socialAuth.authState.subscribe((user) => {
      if (!this.appContext.currentUser && user && this.isRegisterWithGoogle) {
        this.api
          .createUser({
            userName: user.name,
            email: user.email,
            password: user.id,
            kind: "oauth",
            provider: user.provider,
          })
          .subscribe({
            next: (data) => {
              this.appContext.showSnackBar("info", "Account created.", 2000);
              this.logger.info("UI", "Ouath login success", data);
              location.reload();
            },
            error: (error) => {
              this.logger.error("UI", "Ouath login error", error);
            },
          });
      }
    });

    if(moment.tz.guess() == 'Asia/Calcutta') {
      this.toggleEmail = false;
    }

    this.appContext.checkAndEndTour('root');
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
      if (e.code == 409) {
        this.register = 0;
        this.disabledButton = false;
        this.appContext.showSnackBar("error", e.msg, 2000);
        this.logger.error("UI", "Email already exists", e);
      } else if (e.status == 200) {
        this.appContext.showSnackBar("info", "OTP Sent", 2000);
        this.register = 1;
        this.disabledButton = false;
        this.logger.info("UI", "OTP sent to email", e);
      } else {
        this.register = 0;
        this.disabledButton = false;
        this.appContext.showSnackBar("error", e.error, 2000);
        this.logger.error("UI", "Failed to send OTP.", e);
      }
    });
  }

  telInputObject(obj) {
    this.telInpRef = obj;
  }

  onCountryChange(e) {
    if(e.dialCode != 91) {
      this.appContext.showSnackBar("warning", "We currently provide support exclusively for India, with plans to include other countries in the near future.", 2000);
      if(this.telInpRef) {
        this.telInpRef.setCountry('in');
      }
      return;
    }

    this.logger.info("UI", "Country code changed", {
      previousCode: this.defaultCountry,
      countryCode: e.dialCode,
    });
    this.defaultCountry = e.dialCode;
  }

  getPhone() {
    return `+${this.defaultCountry}${this.phoneNumberFormControl.value}`;
  }

  submitFormPhone() {
    this.disabledButton = true;
    if (this.isValidPhone) {
      let phone = this.getPhone().replace(/ /g, "");
      this.api.sendSms(phone).subscribe((e: any) => {
        if (e.status == 409) {
          this.register = 0;
          this.disabledButton = false;
          this.appContext.showSnackBar("error", e.msg, 2000);
          this.logger.error("UI", "Phone number already exists", e);
        } else if (e.status == 200) {
          this.appContext.showSnackBar("info", `OTP Sent: ${phone}`, 2000);
          this.logger.info("UI", `Registration - OTP Sent - ${phone}`, {
            phone,
          });
          this.register = 1;
        } else {
          this.appContext.showSnackBar("error", e.error, 2000);
          this.logger.error("UI", "Registration - " + e.error, {
            phone,
          });
        }

        this.disabledButton = false;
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
      this.disabledButton = false;
      this.appContext.showSnackBar("error", "Invalid phone number.", 2000);
      return false;
    }
  }

  registerOTPVerify() {
    this.disabledButton = true;

    // email otp verification
    if (this.toggleEmail) {
      this.api
        .verifyEmailOTP(this.emailFormControl.value, this.otpFormControl.value)
        .subscribe((e: any) => {
          if (e.status) {
            this.logger.info("UI", `Email OTP verification Success`, {});

            if (
              this.appContext.currentUser?.userUUID &&
              !this.appContext.currentUser?.email
            ) {
              this.logger.info("UI", `Session Exists: update email`, {});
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
                  this.logger.info(
                    "UI",
                    `User registration with email success.`,
                    {}
                  );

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
              "Entered Email OTP is incorrect/ expired.",
              2000
            );
            this.logger.error("UI", `Entered OTP is incorrect/ expired.`, e);
          }
        });
    } else {
      // sms otp verification
      let phone = this.getPhone();

      this.api
        .verifySmsOTP(phone, this.otpFormControl.value)
        .subscribe((e: any) => {
          if (e.status) {
            this.logger.info("UI", `SMS Registration - OTP Verified`, {
              name: this.nameFormControl.value,
            });
            this.api
              .createUser({
                userName: this.nameFormControl.value,
                phone: phone,
              })
              .subscribe((data) => {
                this.logger.info("UI", `SMS Registration Success`, {
                  name: this.nameFormControl.value,
                });
                this.appContext.showSnackBar("info", "Account created.", 2000);
                location.reload();
              });
          } else {
            this.disabledButton = false;
            this.logger.error("UI", `SMS Registration - ${e.error.Details}`, {
              name: this.nameFormControl.value,
            });
            this.appContext.showSnackBar(
              "error",
              e.error.Details || "Entered OTP is incorrect/ expired.",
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

  switchToLogin() {
    this.common.auth.next("login");
    this.logger.info("UI", "Switched to login", {});
  }

  toggleEmailPhone() {
    this.logger.info(
      "UI",
      this.toggleEmail
        ? "Clicked Register with phone"
        : "Clicked Register with email",
      {}
    );
    this.toggleEmail = !this.toggleEmail;
  }

  loginWithGoogle(): void {
    this.isRegisterWithGoogle = true;
    this.logger.info("UI", "Clicked google button", {});
    this.socialAuth.signIn(GoogleLoginProvider.PROVIDER_ID).catch((data) => {
      if (data.error) {
        this.logger.info(
          "UI",
          "Register Oauth popup closed - google."
        );
        return;
      }

      if (data.message?.includes("signIn")) {
        this.logger.error(
          "UI",
          "Third-party cookies are blocked. Please allow cookies"
        );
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
    this.logger.info("UI", "Clicked facebook button", {});
    this.socialAuth.signIn(FacebookLoginProvider.PROVIDER_ID).catch((data) => {
      if (data.error) {
        this.logger.info(
          "UI",
          "Register Oauth popup closed - google."
        );
        return;
      }

      this.logger.error(
        "UI",
        "Third-party cookies are blocked. Please allow cookies",
        {}
      );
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
