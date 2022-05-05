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
  selector: 'app-forgot-pwd',
  templateUrl: './forgot-pwd.component.html',
  styleUrls: ['./forgot-pwd.component.scss'],
})
export class ForgotPwdComponent implements OnInit {
  emailFormControl = new FormControl('', [Validators.required, Validators.email]);
  passwordFormControl = new FormControl('', [Validators.required, Validators.minLength(6)]);
  confirmPasswordFormControl = new FormControl('', [Validators.required]);
  matcher = new MyErrorStateMatcher();
  otpFormControl = new FormControl('', [Validators.required]);
  disabledButton = false;
  forgot = 0;

  constructor(private api: ApiService, private appContext: ContextService, public common: CommonService, public dialogRef: MatDialogRef<ForgotPwdComponent>, private router: Router, private socialAuth: SocialAuthService) { }

  ngOnInit() {}

  forgotPass() {
    alert("forgot pass");
  }

  cancel(): void {
    this.dialogRef.close();
    this.appContext.isActiveInMeeting = false;
  }

  submitForm() {
    if (!this.emailFormControl.value.trim()) {
      this.appContext.showSnackBar('error', 'Please enter email!', 2000);
      return;
    }
    this.disabledButton = true
    this.api.sendMail(this.emailFormControl.value, true).subscribe((e: any) => {
      if (!e.status && e.code == 404) {
        this.appContext.showSnackBar('error', 'Email is not registered', 2000);
        this.disabledButton = false
      }
      if (e.status == 200) {
        this.appContext.showSnackBar('info', 'OTP Sent', 2000);
        this.forgot = 1;
        this.disabledButton = false
      }
    })
  }

  forgotPassOTPVerify() {
    this.disabledButton = true
    this.api.verifyEmailOTP(this.emailFormControl.value, this.otpFormControl.value).subscribe((e: any) => {
      if (e.status) {
        this.forgot = 2;
        this.disabledButton = false;
      } else {
        this.disabledButton = false
        this.appContext.showSnackBar('error', 'Entered OTP is incorrect/ expired.', 2000);
      }
    })
  }

  submitNewPassForm() {
    if (this.passwordFormControl.value.trim() !== this.confirmPasswordFormControl.value.trim()) {
      this.appContext.showSnackBar('error', 'New password and confirm password are not same.', 2000);
      return;
    }

    this.api.sendMail(this.emailFormControl.value).subscribe((e: any) => {
      if (e.status == 200) {
        this.api.createUserPasswordUpdate({ userUUID: this.appContext.currentUser?.userUUID, email: this.emailFormControl.value, password: this.passwordFormControl.value })
          .subscribe(data => {
            console.log("UPDATE PASS", data);
            this.appContext.showSnackBar('info', 'Password Updated Successful! Please login using new password.', 2000);
            this.cancel();
        })
        this.disabledButton = false
      }
    })
  }
}
