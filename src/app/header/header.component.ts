import { Router } from "@angular/router";
import { Component, OnInit, ElementRef, ViewChild, Input, Inject, Output, EventEmitter } from "@angular/core";

import QRCode from 'qrcode';
// import { MatDialog, MatDialogConfig } from "@angular/material/dialog";

import { ApiService } from "./../service/api.service";
import { ContextService } from "./../service/context.service";
import { CommonService } from "./../service/common.service";
import { environment } from './../../environments/environment'
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { DomSanitizer } from "@angular/platform-browser";
import { TrackerApiService } from "../service/tracker-api.service";
import { LoggerService } from "../service/logger/logger.service";
import { FormControl, Validators } from "@angular/forms";
import { LocationEventService } from "../service/tracker-location.service";
import { EventService } from "../service/event.service";
import {
  SocialAuthService,
  SocialUser,
  GoogleLoginProvider
} from '@abacritt/angularx-social-login';
import { Subscription } from "rxjs";
declare global {
  interface Window { google: any; }
}
@Component({
  selector: "app-header",
  templateUrl: "./header.component.html",
  styleUrls: ["./header.component.scss"]
})

export class HeaderComponent implements OnInit {
  @ViewChild('qrCanvasss', { read: ElementRef }) qrCanvasss: ElementRef<HTMLCanvasElement>;
@Input() type; 
@Input()headerCompanyData;
  promptEvent: any;

  isMobileDevice = false;
  userNameControl = new FormControl('');
  emailControl = new FormControl('');
  otpRegisterControl = new FormControl('');
  loginEmailControl = new FormControl('');
  loginotpControl = new FormControl('');
  userName =""
  emailAddress = "";
  showRegister = false;
  showLogin = false;
  loginFlow = 0;
  loginEmail = "";
  loginOtp = "";
  textFound = "";
  registerFlow = 0;
  scannerEnabled = true;
  otp;
  verifyTitle = 'Welcome back! Please sign in to continue';
  signUpTitle = "User Sign-Up";
  showLogs = false;
  showLogsBtn = false;
  isLoginLoading = false;
  createURL = `${location.protocol}//${location.host}/meetings`;
  showVersion:boolean = false;
  // selectedSpeakerType= "Active";
  // speakerType = [{ value: "Active", icon: "speaking-users.png" }, { value: "Inactive", icon: "non-speaking-users.png" }];

  isConfirmLoading = false;
  registerErrorMessage = '';
  registerError = false;
  @Output() customerUpdateAddress = new EventEmitter<any>();
  private verifyEmailSub?: Subscription;
  constructor(
    public appContext: ContextService,
    // private dialog: MatDialog,
    private route: Router,
    // private dialogRef: MatDialogRef<CallingDialogComponent>,
    private api: ApiService,
    private trackerApi:TrackerApiService,
    private common: CommonService,
    public dialog: MatDialog,
    private domsanitizer: DomSanitizer,
    private _logger: LoggerService,
    private locservice: LocationEventService,
    private _event: EventService,
    private authService: SocialAuthService
  ) {
    this.appContext['version'] = environment.version;
    this.appContext.headerComponent = this;

    console.log("+++APPCONTEXT", this.appContext)
  }
  companyDetailsPopup(){
    this.dialog.open(CompanyDetailsPopup,
      {
        width:'600px',
        height:'350px',
        panelClass: 'company-details-div',
        data: this.headerCompanyData,
  
      }); 
  }
  showqr() {
    this.showRegister = true;
    this.registerFlow = 2;
    this.verifyTitle = 'Login on different device to Continue Meeting.'
    setTimeout(() => {
      if (this.qrCanvasss && this.appContext.currentUser?.userUUID) {
        QRCode.toCanvas(this.qrCanvasss.nativeElement, `${location.protocol}//${location.host}/create?email=` + this.appContext.currentUser.verifiedemail, function (error) {
          if (error) console.error(error)
          console.log('success!');
        })
      }
    }, 0);
  }

  scanSuccessHandler(event) {
    console.log("+++ event", event);
    this.textFound = event;
    if (event.indexOf("http") >= 0 || event.indexOf("https") >= 0) {
      location.href = event;
    }
  }

  verifyEmail(type) {
    if(type === 'donthaveaccount'){
      this.closeLogin();
    }
    // alert('Verify')
    // if (this.appContext.meetingCheckData['user']['userUUID'] || this.appContext.currentUser) {
    //   this.showRegister = true
    // } else {
    //   this.common.createUser.next(true);
    // }
    this.showRegister = true;
    this.emailControl.setValidators([Validators.required,Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)]);
    this.emailControl.setValue('');
    if (!this.getvalue) {
      this.userNameControl.setValidators(Validators.required);
      this.userNameControl.setValue('');
      // this.emailControl.setValidators(Validators.required);
    } else {
      this.userNameControl.clearValidators();
      // this.emailControl.clearValidators();
    }
    this.userNameControl.updateValueAndValidity();
    this.emailControl.updateValueAndValidity();
    this.trackerApi.triggerVerifyEmail('');
  }
  registerCancel() {
    this.emailAddress = '';
    this.otp = null;
    this.showRegister = false;
    this.isConfirmLoading = false;
  
    setTimeout(() => {
      this.registerFlow = 0;
      this.userNameControl.clearValidators();
      this.emailControl.clearValidators();
      this.emailControl.updateValueAndValidity();
      this.userNameControl.updateValueAndValidity();
    }, 100);
  }
  installPwa(): void {
    this.promptEvent.prompt();
  }

  openDebug() {
    this.common.debugOpen.next(true);
  }

  ngOnInit() {
    const currentUrl = window.location.href;
    if (
      currentUrl.includes('tracker-dev.riverway.in') ||
      currentUrl.includes('localhost:4200')
    ) {
      this.showVersion = true;
    }
  
    window.addEventListener('beforeinstallprompt', event => {
      this.promptEvent = event;
    });

    // this.appContext.verifyEmailTrigger.subscribe((data) => {
    //   if (data == "") return;

    //   if (data == "close") {
    //     this.showRegister = false;
    //     return;
    //   }

    //   if (data !== "") {
    //     this.showRegister = true;
    //   }
    // });

    if (window.innerWidth < 992) {
      this.isMobileDevice = true;
    } else {
      this.isMobileDevice = false;
    }

    window.addEventListener('resize', e => {
      if (window.innerWidth < 992) {
        this.isMobileDevice = true;
      } else {
        this.isMobileDevice = false;
      }
    })

    if (location.href.indexOf("meet.riverway.in") < 0) {
      this.showLogsBtn = true;
    }

    this.authService.authState.subscribe((user) => {
      console.log(user,"user checking");
      this.trackerApi.oauthGoogle(user.idToken).subscribe((res:any)=>{
        console.log(res,"res checking");
        this.appContext.showSnackBar('info',res?.message, 5000);
        setTimeout(()=>{
          if (res.statusCode == 200) {
            localStorage.setItem("trackertoken",res?.data?.token);
            location.reload();
          }
        })
      },(err:any)=>{
        this.appContext.showSnackBar('error',err?.error?.message,4000);
        console.log(err)
      })

     
    });

    this.verifyEmailSub = this.trackerApi.verifyEmail$.subscribe((data:any) => {
      if(this.appContext?.currentUser?.email == undefined && data == 'show'){
        this.verifyEmail('');
      }
      if(data == 'register'){
        this.registerpopuplogin();
      }
      
    });

  }
 
  get getvalue(): boolean {
    return !!localStorage.getItem('trackertoken');
  }
  toggle() {
    this.appContext.sidebarActive = !this.appContext.sidebarActive;
  }

  showLogsDialog() {
    this.showLogs = true;
  }

  closeMeetingDialog() {
    this.appContext.meetingDialogsArray.filter(meeting => {
      if (meeting.instance.meetingDetails.meetingUUID == this.appContext['currentMeeting']['meetingUUID']) {
        meeting.instance.leaveMeeting = true;
      }
    });
  }

  testAddSelfCardUI() {
    this.appContext.meetingDialogsArray.filter(meeting => {
      if (meeting.instance.meetingDetails.meetingUUID == this.appContext['currentMeeting']['meetingUUID']) {
        meeting.instance.testAddSelfCardUI();
      }
    });
  }

  renameMeetingTitle() {
    if (this.appContext.currentMeeting.createdby === this.appContext.currentUser['userUUID']) {// Host
      this.appContext.meetingDialogsArray.filter(meeting => {
        if (meeting.instance.meetingDetails.meetingUUID == this.appContext['currentMeeting']['meetingUUID']) {
          meeting.instance.showRenameMeetingTitle = true;
          meeting.instance.meetingName = this.appContext['currentMeeting']['meetingName'];
        }
      });
    }
  }

  // logout() {
    // if(this.appContext.currentActiveMeeting)
    //   this.appContext.currentActiveMeeting.disconnectUser();

    // this.api.leaveEvent().subscribe(e => {
    //   location.reload();
    // })
  // }

  closeLogs() {
    this.showLogs = false;
  }

 

  register() {
    this.isConfirmLoading = true;
    this.registerError = false;
    if(this.getvalue){
    this._logger.info("UI", "req input for registerMailForOtp", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailControl.value});
    this.trackerApi.registerMailForOtp(this.emailControl.value).subscribe((e: any) => {
      this._logger.info("UI", "registerMailForOtp resp", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailControl.value,res:e});
      console.log(e,"e checking")
      if (e.statusCode == 200) {
        this.appContext.showSnackBar('info',e?.message, 2000);
        this.isConfirmLoading = false;
        // this.registerFlow = 0;
        this.registerFlow = 1;
        this.emailControl.setValidators([Validators.required,Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)]);
        this.otpRegisterControl.setValidators(Validators.required);
        this.emailControl.updateValueAndValidity();
        this.otpRegisterControl.updateValueAndValidity();
      }
      else {
        this.appContext.showSnackBar('error',e?.message, 2000);
        this._logger.error("UI", "registerMailForOtp", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailControl.value,res:e});
        this.isConfirmLoading = false;
        // this.registerCancel();
      }
    },err=>{
      console.log(err,"err checking")
      
      this._logger.error("UI", "registerMailForOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailControl.value,res:err});
      // this.registerCancel();
      // if(err?.error?.statusCode == 409){
      
        // this.isConfirmLoading = false;
        // this.appContext.showSnackBar('error',"This email is already registered. Try logging in instead.", 4000);
        // this.registerCancel();
      // }else{
        this.isConfirmLoading = false;
        this.appContext.showSnackBar('error',err?.error?.message, 5000);
      //   this.registerCancel();
      // }

    })
    }else{
     this._logger.info("UI","create user Input",{userName:this.emailControl.value})
      this.trackerApi.registerMailWithUser(this.userNameControl.value).subscribe((res:any)=>{
        this._logger.info("UI","user created sucess fully",{userUUID:res?.data?.userUUID});
        localStorage.setItem("trackertoken",res?.data?.token);
        this.appContext.currentUser = res?.data;
        this.trackerApi.registerMailForOtp(this.emailControl.value).subscribe((e: any) => {
          this._logger.info("UI", "registerMailForOtp resp", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailControl.value,res:e});
          console.log(e,"e checking")
          if (e.statusCode == 200) {
            this.appContext.showSnackBar('info',e?.message, 2000);
            this.isConfirmLoading = false;
            // this.registerFlow = 0;
            this.registerFlow = 1;
            this.emailControl.setValidators([Validators.required,Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)]);
            this.otpRegisterControl.setValidators(Validators.required);
            this.emailControl.updateValueAndValidity();
            this.otpRegisterControl.updateValueAndValidity();
          }else {
            this.isConfirmLoading = false;
            this.appContext.showSnackBar('error',e?.message, 4000);
            this._logger.error("UI", "registerMailForOtp", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailControl.value,res:e});
            // this.registerCancel();
          }
        },err=>{
          console.log(err,"err checking ")
          this.isConfirmLoading = false;
          this.appContext.showSnackBar('error',err?.error?.message, 2000);
          this._logger.error("UI", "registerMailForOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailControl.value,res:err});
         
          // this.registerCancel();
          // if(err?.error?.statusCode == 409){
      
          //   this.isConfirmLoading = false;
          //   this.appContext.showSnackBar('error',"This email is already registered. Try logging in instead.", 4000);
          //   // this.registerCancel();
          // }else{
          //   this.isConfirmLoading = false;
          //   this.appContext.showSnackBar('error',err?.error?.message, 2000);
          //   this.registerCancel();
          // }
        })
      },err=>{
        this.appContext.showSnackBar('error',err?.error?.message, 2000);
        this._logger.error("UI", "registerMailForOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailControl.value,res:err});
        this.registerCancel();
      })
    }
  }
  registerpopuplogin(){
    this.showLogin = true;
    this.loginEmailControl.setValidators([Validators.required,Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)]);
    this.loginEmailControl.updateValueAndValidity();
    this.registerCancel();
    this.trackerApi.triggerVerifyEmail('');
  }
  registerResendotp(){
    this.trackerApi.registerMailForOtp(this.emailControl.value).subscribe((e: any) => {
      this._logger.info("UI", "registerMailForOtp resp", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailControl.value,res:e});
      console.log(e,"e checking")
      if (e.statusCode == 200) {
        this.appContext.showSnackBar('info',e?.message, 2000);
        this.isConfirmLoading = false;
        // this.registerFlow = 0;
        // this.registerFlow = 1;
        // this.emailControl.setValidators([Validators.required, Validators.email]);
        // this.otpRegisterControl.setValidators(Validators.required);
        // this.emailControl.updateValueAndValidity();
        // this.otpRegisterControl.updateValueAndValidity();
      }
      else{
        this.isConfirmLoading = false;
        this.appContext.showSnackBar('error',e?.message, 2000);
        this._logger.error("UI", "registerMailForOtp", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailControl.value,res:e});
        // this.registerCancel();
      }
    },err=>{
      console.log(err,"err checking")
      this.appContext.showSnackBar('error',err?.error?.message, 2000);
      this._logger.error("UI", "registerMailForOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailControl.value,res:err});
      // this.registerCancel();

    })
  }

  registerOTPVerify() {
    this.isConfirmLoading = true;
    this._logger.info("UI", "registerMailWithOtp req input", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailControl.value,otp:this.otpRegisterControl.value});
    this.trackerApi.registerMailWithOtp(this.emailControl.value, this.otpRegisterControl.value).subscribe((e: any) => {
      this._logger.info("UI", "registerMailWithOtp res", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailControl.value,otp:this.otpRegisterControl.value,res:e});
      if (e.statusCode == 201) {
        this.appContext.showSnackBar('info', 'OTP Verify Success', 2000);
        // this.api.updateUserDetails({ ...this.appContext.currentUser, verifiedemail: this.emailControl.value })
        //   .subscribe(e => {
            this.isConfirmLoading = false;
            this.appContext.currentUser.email = this.emailControl.value;
            this.appContext.showSnackBar('info', 'Email Updated', 2000);
            this.registerFlow = 0;
            this.otp = null;
            this.emailAddress = '';
            this.showRegister = false;
            location.reload();
          // })
      } else {
        this.isConfirmLoading = false;
        this.registerError = true;
        this.registerErrorMessage = "Entered OTP is incorrect/ expired.";
        this.appContext.showSnackBar('error', "Error", 2000);
        this._logger.error("UI", "registerMailForOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailControl.value,res:"Entered OTP is incorrect/ expired."});
        
      }
    },err=>{
      this.isConfirmLoading = false;
      this.appContext.showSnackBar('error',err?.error?.message, 2000);
      this._logger.error("UI", "registerMailWithOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailControl.value,res:err});
    })
  }

  login() {
    this.isLoginLoading = true;
    this._logger.info("UI", "registerOtp req input", { component: "header",mail:this.loginEmailControl.value});
    this.trackerApi.registerOtp(this.loginEmailControl.value).subscribe((e: any) => {
      this.isLoginLoading = false;
      if (e.statusCode == 200) {
        this.appContext.showSnackBar('info',e?.message, 2000);
        this.loginFlow = 1;
        this.otpRegisterControl.setValidators(Validators.required);
        this.otpRegisterControl.updateValueAndValidity();
      }
      this._logger.info("UI", "registerOtp response", { component: "header",mail:this.loginEmailControl.value,res:e});
    },err=>{
      this.isLoginLoading = false;
      this.appContext.showSnackBar('error',err?.error?.message, 2000);
      this._logger.error("UI", "registerMailWithOtp error", { component: "header",mail:this.loginEmailControl.value,res:err});
      this.otpRegisterControl.setValue(null);
      this.otpRegisterControl.clearValidators();
    })
  }

  verifyOTP() {
    this.isLoginLoading = true
    this.trackerApi.verifyLoginWithOTP(this.loginEmailControl.value, this.loginotpControl.value).subscribe((e: any) => {
      if (e.statusCode == 201) {
        this.appContext.showSnackBar('info',e?.message, 2000);
        localStorage.setItem("trackertoken",e?.data?.userToken);
        location.reload();
      }
      // if (e.status) {
      //   this.api.loginAsUser(this.loginEmail).subscribe((e: any) => {
      //     if (e.status === 'success') {
      //       this.appContext.showSnackBar('info', 'Success', 2000);
      //       location.reload()
      //     }
      //     if (e.status !== 'success') {
      //       this.appContext.showSnackBar('error', 'Error login.', 2000);
      //     }

      //     this.isLoginLoading = false
      //   })
      // }
    },err=>{
      this.isLoginLoading = false;
      this.appContext.showSnackBar('error',err?.error?.message, 2000);
      this._logger.error("UI", "registerMailWithOtp error", { component: "header", mail:this.emailAddress,res:err});
    })
  }
loginResendotp(){
  this._logger.info("UI", "registerOtp resend req input", { component: "header",mail:this.loginEmailControl.value});
    this.trackerApi.registerOtp(this.loginEmailControl.value).subscribe((e: any) => {
      this.isLoginLoading = false;
      if (e.statusCode == 200) {
        this.appContext.showSnackBar('info',e?.message, 2000);
       // this.loginFlow = 1;
        this.loginotpControl.setValidators(Validators.required);
        this.loginotpControl.updateValueAndValidity();
      }
      this._logger.info("UI", "registerOtp resend response", { component: "header",mail:this.loginEmailControl.value,res:e});
    },err=>{
      this.isLoginLoading = false;
      this.appContext.showSnackBar('error',err?.error?.message, 2000);
      this._logger.error("UI", "registerMailWithOtp error", { component: "header",mail:this.loginEmailControl.value,res:err});
      this.otpRegisterControl.setValue(null);
      this.otpRegisterControl.clearValidators();
    })
}
logout(){
 if(this.appContext?.eventData?.eventUUID){
    let ed = {
      eventUUID:this.appContext?.eventData?.eventUUID
    }
    console.log(ed,"ed checking")
    this.trackerApi.exitGroup(ed).subscribe((res:any)=>{
      this._logger.info("UI","exitGroup API response",{ component: "header logout",eventUUID: this.appContext.eventData['eventUUID'],userUUID: this.appContext.currentUser?.userUUID,data:res});
      console.log(res,"exit group response")
      this._event.disconnectSocketfromclient();
      this.locservice.disconnectSocketfromclient();
      localStorage.clear();
      location.reload();
      
    },err=>{
      this._logger.error("UI","exitGroup API error",{ component: "header",eventUUID: this.appContext.eventData['eventUUID'],userUUID: this.appContext.currentUser['userUUID'],error:err?.error});
    })
  }else{
    localStorage.clear();
    location.reload();
  }
  
 
  
}
  closeLogin() {
    this.showLogin = false;
    this.loginFlow = 0;
    this.isLoginLoading = false
  }
  //rider details slide start
  gridMenu() {
    document.getElementById('sidebarMenu').style.transform = "translateX(0px)";
  }
  closeGrid() {
    document.getElementById('sidebarMenu').style.transform = "translateX(350px)";
  }
  //rider details slide end
  getsanitizeprofileurl(data){
    return this.domsanitizer.bypassSecurityTrustUrl(data);
  }

  updateAddress(){
    this.customerUpdateAddress.emit();
  }
  ngOnDestroy() {
    this.verifyEmailSub?.unsubscribe(); // clean up
  }
}

//Company Details Popup Start
@Component({
  selector: 'company-details',
  templateUrl: './companyDetails-popup.html',
  styleUrls: ['./header.component.scss', '../map/style-iw.css']
})

export class CompanyDetailsPopup implements OnInit {
  constructor(@Inject(MAT_DIALOG_DATA) public data: any) { }

  ngOnInit() {
    console.log(this.data, "Customer data checking")
  }


}


//Company Details Popup End