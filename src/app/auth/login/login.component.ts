import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroupDirective, NgForm, Validators } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';
import { ApiService } from './../../service/api.service'
import { ContextService } from './../../service/context.service'
import { MatDialogRef } from '@angular/material/dialog';
import { CommonService } from './../../service/common.service'
import { Router } from '@angular/router';
import { SocialAuthService, GoogleLoginProvider, FacebookLoginProvider } from 'angularx-social-login';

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
  emailFormControl = new FormControl('', [Validators.required, Validators.email]);
  passwordFormControl = new FormControl('', [Validators.required]);
  phoneNumberFormControl = new FormControl('', [Validators.required]);
  otpFormControl = new FormControl('', [Validators.required]);
  matcher = new MyErrorStateMatcher();
  disabledButton = false;
  toggleEmail = false;
  isLogin = 0

  constructor(private api: ApiService, private appContext: ContextService, public common: CommonService, public dialogRef: MatDialogRef<LoginComponent>, private router: Router, private socialAuth: SocialAuthService) { }

  ngOnInit() {
    this.socialAuth.authState.subscribe(user => {
      if (!this.appContext.currentUser && user) {
        this.api.login({ email: user.email, password: user.id })
          .subscribe((data: any) => {
            if (data.status == 'success') {
              location.reload();
            } else if (data.code == 404) {
              this.disabledButton = false
              this.appContext.showSnackBar('error', "Email or password is wrong.", 2000);
            } else {
              this.disabledButton = false
              this.appContext.showSnackBar('error', "Failed", 2000);
            }
          })
      }
    })
  }

  login() {
    this.disabledButton = true
    this.api.login({ email: this.emailFormControl.value, password: this.passwordFormControl.value })
      .subscribe((data: any) => {
        if (data.status == 'success') {
          location.reload();
        } else if (data.code == 404) {
          this.disabledButton = false
          this.appContext.showSnackBar('error', "Email or password is wrong.", 2000);
        } else {
          this.disabledButton = false
          this.appContext.showSnackBar('error', "Failed", 2000);
        }
      })
  }

  loginSms() {
    this.disabledButton = true
    this.api.loginSmsSend({ phone: this.phoneNumberFormControl.value })
      .subscribe((data: any) => {
        if (data.status) {
          this.disabledButton = false
          this.isLogin = 1;
        }
      })
  }

  // getPhone() {
  //   return `+${this.defaultCountry}${this.phoneNumberFormControl.value}`
  // }
  
  loginOTPVerify() {
    this.api.loginSmsVerify({ phone: this.phoneNumberFormControl.value, otp: this.otpFormControl.value }).subscribe((e: any) => {
      if (e.status == 'success') {
        location.reload();
      } else {
        this.disabledButton = false
        this.appContext.showSnackBar('error', 'Entered OTP is incorrect/ expired.', 2000);
      }
    })
  }

  toggleEmailPhone() {
    this.toggleEmail = !this.toggleEmail;
  }

  cancel(): void {
    this.dialogRef.close();
    this.appContext.isActiveInMeeting = false;
  }

  loginWithGoogle(): void {
    this.socialAuth.signIn(GoogleLoginProvider.PROVIDER_ID)
      .catch(data => {
        this.socialAuth.signOut();
        this.router.navigate(['login']);
      });
  }

  loginWithFacebook(): void {
    this.socialAuth.signIn(FacebookLoginProvider.PROVIDER_ID)
      .catch(data => {
        this.socialAuth.signOut();
        this.router.navigate(['login']);
      });
  }
}
