import { Component, OnInit } from '@angular/core';
import { ViewChild } from "@angular/core";
import { FormControl, FormGroupDirective, NgForm, Validators } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';
import { ApiService } from './../../service/api.service'
import { ContextService } from './../../service/context.service'
import { MatDialogRef } from '@angular/material/dialog';
import { CommonService } from './../../service/common.service'
import { Router } from '@angular/router';
import { SocialAuthService, GoogleLoginProvider, FacebookLoginProvider } from 'angularx-social-login';
import { LoggerService } from './../../service/logger/logger.service';

export class MyErrorStateMatcher implements ErrorStateMatcher {
  isErrorState(control: FormControl | null, form: FormGroupDirective | NgForm | null): boolean {
    const isSubmitted = form && form.submitted;
    return !!(control && control.invalid && (control.dirty || control.touched || isSubmitted));
  }
}

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit {
  @ViewChild('phonenumberinput') phoneNumberInputRef: any;
  emailFormControl = new FormControl('', [Validators.required, Validators.email]);
  passwordFormControl = new FormControl('', [Validators.required]);
  phoneNumberFormControl = new FormControl('', [Validators.required]);
  otpFormControl = new FormControl('', [Validators.required]);
  matcher = new MyErrorStateMatcher();
  disabledButton = false;
  toggleEmail = false;
  isLogin = 0;
  defaultCountry = 91;
  telInpRef = null;

  constructor(private api: ApiService, private appContext: ContextService, public common: CommonService, public dialogRef: MatDialogRef<LoginComponent>, private router: Router, private socialAuth: SocialAuthService, private logger: LoggerService) { }

  ngOnInit() {
    this.socialAuth.authState.subscribe(user => {
      if (!this.appContext.currentUser && user) {
        this.api.login({ userName: user.name, email: user.email, password: user.id, kind: 'oauth', provider: user.provider })
          .subscribe((data: any) => {
            if (data.status == 'success') {
              this.logger.info("UI", `Oauth login success`, {});
              location.reload();
            } else if (data.code == 404) {
              this.disabledButton = false
              this.logger.error("UI", `Email or password is wrong.`, data);
              this.appContext.showSnackBar('error', "Email or password is wrong.", 2000);
            } else {
              this.disabledButton = false
              this.logger.error("UI", `Failed to login with email`, data);
              this.appContext.showSnackBar('error', "Failed to login with email", 2000);
            }
          })
      }
    })
    this.appContext.checkAndEndTour('root');
  }

  ngAfterViewInit() {
    console.log(this.phoneNumberInputRef)
    setTimeout(() => {
      this.phoneNumberInputRef.nativeElement.focus()
    }, 200);
  }

  login() {
    this.disabledButton = true
    this.api.login({ email: this.emailFormControl.value, password: this.passwordFormControl.value })
      .subscribe((data: any) => {
        if (data.status == 'success') {
          this.logger.info("UI", `Email login success`, {});
          location.reload();
        } else if (data.code == 404) {
          this.disabledButton = false
          this.logger.error("UI", `Email or password is wrong.`, data);
          this.appContext.showSnackBar('error', "Email or password is wrong.", 2000);
        } else {
          this.disabledButton = false
          this.appContext.showSnackBar('error', "Failed to login with email", 2000);
          this.logger.error("UI", `Failed to login with email`, data);
        }
      })
  }

  loginSms() {
    this.disabledButton = true
    let phone = this.getPhone();
    this.api.loginSmsSend({ phone })
      .subscribe({
        next: (data: any) => {
          if (data.status) {
            this.appContext.showSnackBar('success', "SMS OTP Sent", 2000);
            this.logger.info("UI", `Login sms sent.`, {});
            this.isLogin = 1;
          } else {
            this.appContext.showSnackBar('error', data.error?.Details || data.msg, 2000);
            this.logger.error("UI", data.error?.Details || data.msg, data);
          }

          this.disabledButton = false

        },
        error: error => {
          this.appContext.showSnackBar('error', "Error sending sms otp", 2000);
          this.logger.error("UI", `Error sending sms otp`, error);
        }
      })
  }

  switchToRegister() {
    this.common.auth.next("register");
    this.logger.info("UI", "Switched to register", {});
  }

  getPhone() {
    return `+${this.defaultCountry}${this.phoneNumberFormControl.value}`;
  }

  telInputObject(obj) {
    this.telInpRef = obj;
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

  loginOTPVerify() {
    let phone = this.getPhone();
    this.disabledButton = true;

    this.api.loginSmsVerify({ phone, otp: this.otpFormControl.value }).subscribe((e: any) => {
      if (e.status == 'success') {
        this.logger.info("UI", `Login sms verified.`, {});
        location.reload();
      } else if (e.error_2factor && e.error_2factor.Status == 'Error') {
        this.disabledButton = false
        this.logger.error("UI", e.error_2factor.Details, e);
        this.appContext.showSnackBar('error', e.error_2factor.Details, 2000);
      } else if (e.code == 404) {
        this.disabledButton = false
        this.logger.error("UI", `Phone is not registered.`, e);
        this.appContext.showSnackBar('error', "Phone is not registered. Please register", 2000);
      } else {
        this.disabledButton = false
        this.logger.error("UI", `Entered OTP is incorrect/ expired.`, {});
        this.appContext.showSnackBar('error', 'Entered OTP is incorrect/ expired.', 2000);
      }
    })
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

  cancel(): void {
    this.dialogRef.close();
    this.appContext.isActiveInMeeting = false;
  }

  loginWithGoogle(): void {
    this.logger.info("UI", "Clicked continue with google", {});
    this.socialAuth.signIn(GoogleLoginProvider.PROVIDER_ID)
      .catch(data => {
        if (data.error) {
          this.logger.info(
            "UI",
            "Login Oauth popup closed - google."
          );
          return;
        }

        this.socialAuth.signOut();
        this.logger.error( 
          "UI",
          "Error google login",
          { error: data }
        );
        this.appContext.showSnackBar(
          "error",
          "Error google login",
          5000
        );
      });
  }

  loginWithFacebook(): void {
    this.logger.info("UI", "Clicked continue with facebook", {});
    this.socialAuth.signIn(FacebookLoginProvider.PROVIDER_ID)
      .catch(data => {

        if (data.error) {
          this.logger.info(
            "UI",
            "Login Oauth popup closed - google."
          );
          return;
        }

        this.socialAuth.signOut();
        this.logger.error(
          "UI",
          "Error facebook login",
          { error: data }
        );
        this.appContext.showSnackBar(
          "error",
          "Error facebook login",
          5000
        );
      });
  }
}
