import { ActivatedRoute, Router } from "@angular/router";
import { Component, OnInit, OnChanges, OnDestroy, SimpleChanges, ElementRef, ViewChild, Input, Inject, Output, EventEmitter } from "@angular/core";
import QRCode from 'qrcode';
// import { MatDialog, MatDialogConfig } from "@angular/material/dialog";

import { TrackerApiService } from '../service/tracker-api.service';
import { ContextService } from "./../service/context.service";
import { CommonService } from "./../service/common.service";
import { EventService } from "../service/event.service";
import { environment } from './../../environments/environment'
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { DomSanitizer } from "@angular/platform-browser";
import { LoggerService } from "../service/logger/logger.service";
import { FormControl, Validators } from "@angular/forms";
import { LocationEventService } from "../service/tracker-location.service";
import * as moment from "moment";
import {
  SocialAuthService,
  SocialUser,
  GoogleLoginProvider
} from '@abacritt/angularx-social-login';
import { Subscription } from "rxjs";
import { ReportIssueComponent } from "../report-issue/report-issue.component";
declare global {
  interface Window { google: any; }
}
@Component({
  selector: "app-header",
  templateUrl: "./header.component.html",
  styleUrls: ["./header.component.scss"]
})

export class HeaderComponent implements OnInit, OnChanges, OnDestroy {
  @ViewChild('qrCanvasss', { read: ElementRef }) qrCanvasss: ElementRef<HTMLCanvasElement>;
  @Input() type;
  @Input() headerCompanyData;
  promptEvent: any;

  isMobileDevice = false;
  userNameControl = new FormControl('');
  emailControl = new FormControl('', [Validators.required]);
  otpRegisterControl = new FormControl('');
  loginEmailControl = new FormControl('');
  loginotpControl = new FormControl('');

  // Notification settings properties
  showNotificationDialog = false;
  hasActiveNotifications = false;
  preferencesLoaded = false;
  isLoadingPreferences = false;
  notificationSettings = {
    distanceEnabled: false,
    timeEnabled: false
  };

  // Subscription management
  private distanceThresholdSubscription?: Subscription;
  private timeThresholdSubscription?: Subscription;

  // Notification dialog tracking
  private currentDistanceNotificationDialog?: MatDialogRef<DeliveryNotificationModal>;
  private currentTimeNotificationDialog?: MatDialogRef<DeliveryNotificationModal>;

  // Form controls for notification settings
  distanceControl = new FormControl('', [Validators.required, Validators.min(0.1), Validators.max(50)]);
  distanceUnitControl = new FormControl('kilometers');
  timeControl = new FormControl('', [Validators.required, Validators.min(1), Validators.max(1440)]);
  timeUnitControl = new FormControl('minutes');

  // Contact information form controls for notifications
  notificationEmailControl = new FormControl({value: '', disabled: true}, [Validators.required, Validators.email]);
  notificationPhoneControl = new FormControl('', [Validators.pattern(/^[\+]?[1-9][\d]{0,15}$/)]);

  userName = ""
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
  showVersion: boolean = false;
  // selectedSpeakerType= "Active";
  // speakerType = [{ value: "Active", icon: "speaking-users.png" }, { value: "Inactive", icon: "non-speaking-users.png" }];

  isConfirmLoading = false;
  registerErrorMessage = '';
  registerError = false;
  @Output() customerUpdateAddress = new EventEmitter<any>();
  private verifyEmailSub?: Subscription;
  profileedit;
  get planDaysRemaining(): number | null {
    const expiresAt = this.appContext?.currentUser?.entitlement?.expiresAt;
    if (!expiresAt) return null;

    const expiry = moment(expiresAt);
    if (!expiry.isValid()) return null;

    const today = moment().startOf("day");
    const daysLeft = expiry.startOf("day").diff(today, "days");
    return daysLeft >= 0 ? daysLeft : 0;
  }
  remainingTime: number = 0;
isResendDisabled: boolean = false;
timerInterval: any;
  constructor(
    public appContext: ContextService,
    // private dialog: MatDialog,
    private router: Router,
    private route: ActivatedRoute,
    // private dialogRef: MatDialogRef<CallingDialogComponent>,
    private trackerApi: TrackerApiService,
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
  }
  companyDetailsPopup() {
    this.dialog.open(CompanyDetailsPopup,
      {
        width: '600px',
        height: '350px',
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
        })
      }
    }, 0);
  }

  scanSuccessHandler(event) {
    this.textFound = event;
    if (event.indexOf("http") >= 0 || event.indexOf("https") >= 0) {
      location.href = event;
    }
  }
  editprofilebysms(type) {

    if (type === 'editsms') {
      this.closeLogin();
    }

    this.showRegister = true;
    this.profileedit = "sms";
    this.emailControl.setValidators(Validators.required);
    this.emailControl.updateValueAndValidity();
    this.trackerApi.triggerVerifyEmail('');
  }

  reSendOtpeditsms() {
    this.startResendTimer();
    let editotpsms = {
      "phone": `+91${this.emailControl.value}`
    }
    this._logger.info("UI", "req input for resendOtpeditsms", { component: "header", userUUID: this.appContext.currentUser['userUUID'], phone: this.emailControl.value });
    this.trackerApi.sendotpeditsms(editotpsms).subscribe((e: any) => {
      this.isConfirmLoading = true;
      this.registerError = false;

      this._logger.info("UI", "resendOtpeditsms resp", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: e });
      console.log(e, "e checking")

      this.appContext.showSnackBar('info', e?.message, 2000);
      this.isConfirmLoading = false;
      this.otpRegisterControl.reset();
      this.otpRegisterControl.setValidators([Validators.required]);
      this.otpRegisterControl.updateValueAndValidity();

    }, err => {
      console.log(err, "err checking")

      this._logger.error("UI", "resendOtpeditsms error", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: err });
      // this.registerCancel();
      // if(err?.error?.statusCode == 409){

      // this.isConfirmLoading = false;
      // this.appContext.showSnackBar('error',"This email is already registered. Try logging in instead.", 4000);
      // this.registerCancel();
      // }else{
      this.isConfirmLoading = false;
      this.appContext.showSnackBar('error', err?.error?.message, 5000);
      //   this.registerCancel();
      // }

    })

  }
  sendOtpeditsms() {
    let editotpsms = {
      "phone": `+91${this.emailControl.value}`
    }
    this._logger.info("UI", "req input for sendOtpeditsms", { component: "header", userUUID: this.appContext.currentUser['userUUID'], phone: this.emailControl.value });
    this.trackerApi.sendotpeditsms(editotpsms).subscribe((e: any) => {
      this.isConfirmLoading = true;
      this.registerError = false;

      this._logger.info("UI", "sendOtpeditsms resp", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: e });
      console.log(e, "e checking")

      this.appContext.showSnackBar('info', e?.message, 2000);
      this.isConfirmLoading = false;
      // this.registerFlow = 0;
      this.registerFlow = 1;
      // this.emailControl.setValidators([Validators.required,Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)]);
      // this.otpRegisterControl.setValidators(Validators.required);
      this.emailControl.setValidators([Validators.required]);
      this.emailControl.updateValueAndValidity();
      this.otpRegisterControl.reset();
      this.otpRegisterControl.setValidators([Validators.required]);
      this.otpRegisterControl.updateValueAndValidity();

    }, err => {
      console.log(err, "err checking")

      this._logger.error("UI", "sendOtpeditsms error", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: err });
      // this.registerCancel();
      // if(err?.error?.statusCode == 409){

      // this.isConfirmLoading = false;
      // this.appContext.showSnackBar('error',"This email is already registered. Try logging in instead.", 4000);
      // this.registerCancel();
      // }else{
      this.isConfirmLoading = false;
      this.appContext.showSnackBar('error', err?.error?.message, 5000);
      //   this.registerCancel();
      // }

    })

  }
  OTPVerifyeditsms() {
    this.isConfirmLoading = true;
    this._logger.info("UI", "OTPVerifyeditsms req input", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, otp: this.otpRegisterControl.value });
    let otpsms = {
      "phone": `+91${this.emailControl.value}`,
      "otp": this.otpRegisterControl.value
    }

    this.trackerApi.verifyotpeditsms(otpsms).subscribe((e: any) => {
      this._logger.info("UI", "OTPVerifyeditsms res", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, otp: this.otpRegisterControl.value, res: e });
      if (e.status == "success") {
        this.appContext.showSnackBar('info', 'OTP Verify Success', 2000);
        // this.api.updateUserDetails({ ...this.appContext.currentUser, verifiedemail: this.emailControl.value })
        //   .subscribe(e => {
        this.isConfirmLoading = false;
        // // this.appContext.currentUser.email = this.emailControl.value;
        // const isMobile = /^[6-9]\d{9}$/.test(this.emailControl.value);

        //   if (isMobile) {
        //     this.appContext.currentUser['phone'] = `+91${this.emailControl.value}`;
        //   } else {
        //     this.appContext.currentUser['email'] = this.emailControl.value;
        //   }
        // this.appContext.showSnackBar('info', 'Email Updated', 2000);
        // this.registerFlow = 0;
        // this.otp = null;
        // this.emailAddress = '';
        // this.showRegister = false;
        location.reload();
        // })
      } else {
        this.isConfirmLoading = false;
        this.registerError = true;
        this.registerErrorMessage = "Entered OTP is incorrect/ expired.";
        this.appContext.showSnackBar('error', "Error", 2000);
        this._logger.error("UI", "registerMailForOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: "Entered OTP is incorrect/ expired." });

      }
    }, err => {
      this.isConfirmLoading = false;
      this.appContext.showSnackBar('error', err?.error?.message, 2000);
      this._logger.error("UI", "registerMailWithOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: err });
    })

  }
  verifyEmail(type) {
    if (type === 'donthaveaccount') {
      this.closeLogin();
    }
    // alert('Verify')
    // if (this.appContext.meetingCheckData['user']['userUUID'] || this.appContext.currentUser) {
    //   this.showRegister = true
    // } else {
    //   this.common.createUser.next(true);
    // }
    this.showRegister = true;
    // this.emailControl.setValidators([Validators.required,Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)]);
    // this.emailControl.setValue('');
    if (!this.getvalue) {
      this.userNameControl.setValidators([
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(32)
      ]);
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


  // private applyDynamicValidation(control: FormControl,value: string) {
  //   if(this.profileedit == "sms"){
  //     // Only numbers → mobile validation
  //     control.setValidators([
  //       Validators.required,
  //       // Validators.pattern(/^[6-9]\d{9}$/)
  //       Validators.pattern(/^\d{10}$/)
  //     ]);
  // }
  //   else if (!value) {
  //     control.setValidators([Validators.required]);
  //   } 
  //   else if (/^\d+$/.test(value)) {
  //     // Only numbers → mobile validation
  //     control.setValidators([
  //       Validators.required,
  //       // Validators.pattern(/^[6-9]\d{9}$/)
  //       Validators.pattern(/^\d{10}$/)
  //     ]);
  //   } 

  //   else {
  //     // Otherwise treat as email
  //     control.setValidators([
  //       Validators.required,
  //       Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
  //     ]);
  //   }

  //   control.updateValueAndValidity({ emitEvent: false });
  // }

  private applyDynamicValidation(control: FormControl, value: string) {

    // 🔥 SMS mode → Always mobile validation only
    if (this.profileedit === "sms") {
      control.setValidators([
        Validators.required,
        Validators.pattern(/^\d{10}$/) // strictly 10 digits only
      ]);
    }

    // Normal mode logic
    else {
      if (!value) {
        control.setValidators([Validators.required]);
      }
      else if (/^\d+$/.test(value)) {
        // Only numbers → mobile validation
        control.setValidators([
          Validators.required,
          Validators.pattern(/^\d{10}$/)
        ]);
      }
      else {
        // Email validation
        control.setValidators([
          Validators.required,
          Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
        ]);
      }
    }

    control.updateValueAndValidity({ emitEvent: false });
  }

  isMobileInput(control: FormControl): boolean {
    if (this.profileedit === "sms") {
      return true;
    }
    if (!control?.value) return false;

    return /^\d+$/.test(control.value);
  }

  installPwa(): void {
    this.promptEvent.prompt();
  }

  openDebug() {
    this.common.debugOpen.next(true);
  }

  ngOnChanges(changes: SimpleChanges) {
    // Load notification preferences when headerCompanyData becomes available
    // Check if we have a token in headerCompanyData instead of just relying on localStorage
    if (changes['headerCompanyData'] && changes['headerCompanyData'].currentValue &&
      this.type === 'deliverycomp' && this.headerCompanyData?.token) {

      // Initialize contact information from the new customer data
      this.initializeContactInformation();

      // Load notification preferences when headerCompanyData becomes available (only once)
      if (!this.preferencesLoaded) {
        setTimeout(() => {
          this.loadNotificationPreferences();
        }, 500);
      }

      this.subscribeToNotificationEvents();
    }
  }

  ngAfterViewInit() {
    // Add a fallback to load preferences after a delay if they haven't been loaded yet
    setTimeout(() => {
      if (!this.preferencesLoaded && this.headerCompanyData?.token) {
        this.loadNotificationPreferences();
      }
    }, 1000);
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

    // const ots = this.route.snapshot.queryParamMap.get('ots');
    // const feedback = this.route.snapshot.queryParamMap.get('feedback');

    // if(ots){
    //   if ((window as any).google?.accounts?.id) {
    //     (window as any).google.accounts.id.cancel();
    //   }
    //   return;
    // }else{
    //   this.authService.authState.subscribe((user) => {
    //     console.log(user,"user checking");
    //     this.trackerApi.oauthGoogle(user.idToken).subscribe((res:any)=>{
    //       console.log(res,"res checking");
    //       this.appContext.showSnackBar('info',res?.message, 5000);
    //       setTimeout(()=>{
    //         if (res?.status == "success") {
    //           localStorage.setItem("trackertoken",res?.data?.token);
    //           location.reload();
    //         }
    //       })
    //     },(err:any)=>{
    //       this.appContext.showSnackBar('error',err?.error?.message,4000);
    //       console.log(err)
    //     })


    //   });
    // }
    const ots = this.route.snapshot.queryParamMap.get('ots');

    if (ots) {
      // 🔴 Stop Google one-tap / popup
      if ((window as any).google?.accounts?.id) {
        (window as any).google.accounts.id.cancel();
      }
      console.log("OTS present → Google login disabled");
      return;
    } else {

      this.authService.authState.subscribe((user) => {

        // 🔴 If popup closed OR user not logged in
        if (!user) {
          console.log("Google popup closed or user not logged in");
          return;
        }

        console.log(user, "user checking");

        this.trackerApi.oauthGoogle(user.idToken).subscribe((res: any) => {

          console.log(res, "res checking");

          this.appContext.showSnackBar('info', res?.message, 5000);

          if (res?.status == "success") {
            localStorage.setItem("trackertoken", res?.data?.token);
            location.reload();
          }

        }, (err: any) => {
          this.appContext.showSnackBar('error', err?.error?.message, 4000);
          console.log(err)
        });

      });

    }
    this.verifyEmailSub = this.trackerApi.verifyEmail$.subscribe((data: any) => {
      if (this.appContext?.currentUser?.email == undefined && data == 'show') {
        this.verifyEmail('');
      }
      if (data == 'register') {
        this.registerpopuplogin();
      }

    });

    this.emailControl.valueChanges.subscribe(value => {
      this.applyDynamicValidation(this.emailControl, value);
    });
    this.loginEmailControl.valueChanges.subscribe(value => {
      this.applyDynamicValidation(this.loginEmailControl, value);
    });

    // Note: Notification preferences are loaded in ngOnChanges when headerCompanyData becomes available
  }

  ngOnDestroy() {
    // Clean up subscriptions
    if (this.distanceThresholdSubscription) {
      this.distanceThresholdSubscription.unsubscribe();
    }
    if (this.timeThresholdSubscription) {
      this.timeThresholdSubscription.unsubscribe();
    }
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
    if (this.getvalue) {
      this._logger.info("UI", "req input for registerMailForOtp", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value });
      this.trackerApi.registerMailForOtp(this.emailControl.value).subscribe((e: any) => {
        this._logger.info("UI", "registerMailForOtp resp", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: e });
        console.log(e, "e checking")
        if (e.status == "success") {
          this.appContext.showSnackBar('info', e?.message, 2000);
          this.isConfirmLoading = false;
          // this.registerFlow = 0;
          this.registerFlow = 1;
          // this.emailControl.setValidators([Validators.required,Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)]);
          // this.otpRegisterControl.setValidators(Validators.required);
          this.emailControl.setValidators([Validators.required]);
          this.emailControl.updateValueAndValidity();
          this.otpRegisterControl.reset();
          this.otpRegisterControl.setValidators(Validators.required);
          this.otpRegisterControl.updateValueAndValidity();
        }
        else {
          this.appContext.showSnackBar('error', e?.message, 2000);
          this._logger.error("UI", "registerMailForOtp", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: e });
          this.isConfirmLoading = false;
          // this.registerCancel();
        }
      }, err => {
        console.log(err, "err checking")

        this._logger.error("UI", "registerMailForOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: err });
        // this.registerCancel();
        // if(err?.error?.statusCode == 409){

        // this.isConfirmLoading = false;
        // this.appContext.showSnackBar('error',"This email is already registered. Try logging in instead.", 4000);
        // this.registerCancel();
        // }else{
        this.isConfirmLoading = false;
        this.appContext.showSnackBar('error', err?.error?.message, 5000);
        //   this.registerCancel();
        // }

      })
    } else {
      this._logger.info("UI", "create user Input", { userName: this.emailControl.value })
      this.trackerApi.registerMailWithUser(this.userNameControl.value).subscribe((res: any) => {
        this._logger.info("UI", "user created sucess fully", { userUUID: res?.data?.userUUID });
        localStorage.setItem("trackertoken", res?.data?.token);
        this.appContext.currentUser = res?.data;
        this.trackerApi.registerMailForOtp(this.emailControl.value).subscribe((e: any) => {
          this._logger.info("UI", "registerMailForOtp resp", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: e });
          console.log(e, "e checking")
          if (e.status == "success") {
            this.appContext.showSnackBar('info', e?.message, 2000);
            this.isConfirmLoading = false;
            // this.registerFlow = 0;
            this.registerFlow = 1;
            // this.emailControl.setValidators([Validators.required,Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)]);
            this.otpRegisterControl.reset();
            this.otpRegisterControl.setValidators(Validators.required);
            // this.emailControl.updateValueAndValidity();

            this.otpRegisterControl.updateValueAndValidity();
          } else {
            this.isConfirmLoading = false;
            this.appContext.showSnackBar('error', e?.message, 4000);
            this._logger.error("UI", "registerMailForOtp", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: e });
            // this.registerCancel();
          }
        }, err => {
          console.log(err, "err checking ")
          this.isConfirmLoading = false;
          this.appContext.showSnackBar('error', err?.error?.message, 2000);
          this._logger.error("UI", "registerMailForOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: err });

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
      }, err => {
        this.appContext.showSnackBar('error', err?.error?.message, 2000);
        this._logger.error("UI", "registerMailForOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: err });
        this.registerCancel();
      })
    }
  }
  registerpopuplogin() {
    this.showLogin = true;
    this.loginEmailControl.setValidators([Validators.required, Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)]);
    this.loginEmailControl.updateValueAndValidity();
    this.registerCancel();
    this.trackerApi.triggerVerifyEmail('');
  }
  startResendTimer() {
    this.remainingTime = 60;
    this.isResendDisabled = true;
  
    this.timerInterval = setInterval(() => {
      this.remainingTime--;
  
      if (this.remainingTime <= 0) {
        clearInterval(this.timerInterval);
        this.isResendDisabled = false;
      }
    }, 1000);
  }
  registerResendotp() {
    this.startResendTimer();
    this.trackerApi.registerMailForOtp(this.emailControl.value).subscribe((e: any) => {
      this.isConfirmLoading = false;
      this._logger.info("UI", "registerMailForOtp resp", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: e });
      console.log(e, "e checking")
      if (e.status == "success") {
        this.appContext.showSnackBar('info', e?.message, 2000);
        this.isConfirmLoading = false;
        // this.registerFlow = 0;
        // this.registerFlow = 1;
        // this.emailControl.setValidators([Validators.required, Validators.email]);
        this.otpRegisterControl.reset();
        this.otpRegisterControl.setValidators(Validators.required);
        // this.emailControl.updateValueAndValidity();
        this.otpRegisterControl.updateValueAndValidity();
      }
      else {
        this.isConfirmLoading = false;
        this.appContext.showSnackBar('error', e?.message, 2000);
        this._logger.error("UI", "registerMailForOtp", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: e });
        // this.registerCancel();
      }
    }, err => {
      this.isConfirmLoading = false;
      console.log(err, "err checking")
      this.appContext.showSnackBar('error', err?.error?.message, 2000);
      this._logger.error("UI", "registerMailForOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: err });
      // this.registerCancel();

    })
  }

  registerOTPVerify() {
    this.isConfirmLoading = true;
    this._logger.info("UI", "registerMailWithOtp req input", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, otp: this.otpRegisterControl.value });
    this.trackerApi.registerMailWithOtp(this.emailControl.value, this.otpRegisterControl.value).subscribe((e: any) => {
      this._logger.info("UI", "registerMailWithOtp res", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, otp: this.otpRegisterControl.value, res: e });
      if (e.status == "success") {
        this.appContext.showSnackBar('info', 'OTP Verify Success', 2000);
        // this.api.updateUserDetails({ ...this.appContext.currentUser, verifiedemail: this.emailControl.value })
        //   .subscribe(e => {
        this.isConfirmLoading = false;
        // this.appContext.currentUser.email = this.emailControl.value;
        const isMobile = /^[6-9]\d{9}$/.test(this.emailControl.value);

        if (isMobile) {
          this.appContext.currentUser['phone'] = `+91${this.emailControl.value}`;
        } else {
          this.appContext.currentUser['email'] = this.emailControl.value;
        }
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
        this._logger.error("UI", "registerMailForOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: "Entered OTP is incorrect/ expired." });

      }
    }, err => {
      this.isConfirmLoading = false;
      this.appContext.showSnackBar('error', err?.error?.message, 2000);
      this._logger.error("UI", "registerMailWithOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'], mail: this.emailControl.value, res: err });
    })
  }

  login() {
    this.isLoginLoading = true;
    this._logger.info("UI", "registerOtp req input", { component: "header", mail: this.loginEmailControl.value });
    this.trackerApi.registerOtp(this.loginEmailControl.value).subscribe((e: any) => {
      this.isLoginLoading = false;
      if (e.status == "success") {
        this.appContext.showSnackBar('info', e?.message, 2000);
        this.loginFlow = 1;
        this.loginotpControl.reset();
        this.loginotpControl.setValidators(Validators.required);
        this.loginotpControl.updateValueAndValidity();
      }
      this._logger.info("UI", "registerOtp response", { component: "header", mail: this.loginEmailControl.value, res: e });
    }, err => {
      this.isLoginLoading = false;
      this.appContext.showSnackBar('error', err?.error?.message, 2000);
      this._logger.error("UI", "registerMailWithOtp error", { component: "header", mail: this.loginEmailControl.value, res: err });
      this.loginotpControl.setValue(null);
      this.loginotpControl.clearValidators();
    })
  }

  verifyOTP() {
    this.isLoginLoading = true
    this.trackerApi.verifyLoginWithOTP(this.loginEmailControl.value, this.loginotpControl.value).subscribe((e: any) => {
      if (e?.status == "success") {
        this.appContext.showSnackBar('info', e?.message, 2000);
        localStorage.setItem("trackertoken", e?.data?.userToken);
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
    }, err => {
      this.isLoginLoading = false;
      this.appContext.showSnackBar('error', err?.error?.message, 2000);
      this._logger.error("UI", "registerMailWithOtp error", { component: "header", mail: this.emailAddress, res: err });
    })
  }
  loginResendotp() {
    this.startResendTimer();
    this._logger.info("UI", "registerOtp resend req input", { component: "header", mail: this.loginEmailControl.value });
    this.trackerApi.registerOtp(this.loginEmailControl.value).subscribe((e: any) => {
      this.isLoginLoading = false;
      // if (e.status == "success") {
        this.appContext.showSnackBar('info', e?.message, 2000);
        // this.loginFlow = 1;
        this.loginotpControl.reset();
        this.loginotpControl.setValidators(Validators.required);
        this.loginotpControl.updateValueAndValidity();
      // }
      this._logger.info("UI", "registerOtp resend response", { component: "header", mail: this.loginEmailControl.value, res: e });
    }, err => {
      this.isLoginLoading = false;
      this.appContext.showSnackBar('error', err?.error?.message, 2000);
      this._logger.error("UI", "registerMailWithOtp error", { component: "header", mail: this.loginEmailControl.value, res: err });
      this.loginotpControl.setValue(null);
      this.loginotpControl.clearValidators();
    })
  }
  logout() {
    if (this.appContext?.eventData?.eventUUID) {
      let ed = {
        eventUUID: this.appContext?.eventData?.eventUUID
      }
      console.log(ed, "ed checking")
      this.trackerApi.exitGroup(ed).subscribe((res: any) => {
        this._logger.info("UI", "exitGroup API response", { component: "header logout", eventUUID: this.appContext.eventData['eventUUID'], userUUID: this.appContext.currentUser?.userUUID, data: res });
        console.log(res, "exit group response")
        this._event.disconnectSocketfromclient();
        this.locservice.disconnectSocketfromclient();
        localStorage.clear();
        location.reload();

      }, err => {
        this._logger.error("UI", "exitGroup API error", { component: "header", eventUUID: this.appContext.eventData['eventUUID'], userUUID: this.appContext.currentUser['userUUID'], error: err?.error });
      })
    } else {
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
  getsanitizeprofileurl(data) {
    return this.domsanitizer.bypassSecurityTrustUrl(data);
  }

  updateAddress() {
    this.customerUpdateAddress.emit();
  }

  // Notification Settings Methods
  openNotificationDialog() {
    this.showNotificationDialog = true;

    // Initialize contact information from existing customer data first
    this.initializeContactInformation();

    // Always try to load preferences if not already loaded and we have a token
    if (!this.preferencesLoaded && this.headerCompanyData?.token) {
      this.loadNotificationPreferences();
    } else if (!this.preferencesLoaded) {
      // Only reset form if we can't load preferences
      this.resetNotificationForm();
    }

    // Ensure contact information is populated even if no preferences exist
    if (!this.notificationEmailControl.value && !this.notificationPhoneControl.value) {
      this.initializeContactInformation();
    }
  }

  closeNotificationDialog() {
    this.showNotificationDialog = false;
    // Don't reset form - keep values to show what's currently saved
  }

  private initializeContactInformation() {
    // Initialize email from customer data if available
    let customerEmail = '';
    let customerPhone = '';

    // Try to get email from various sources
    if (this.headerCompanyData?.task?.custEmail) {
      customerEmail = this.headerCompanyData.task.custEmail;
    } else if (this.headerCompanyData?.task?.customerEmail) {
      customerEmail = this.headerCompanyData.task.customerEmail;
    } else if (this.headerCompanyData?.customer?.email) {
      customerEmail = this.headerCompanyData.customer.email;
    } else if (this.headerCompanyData?.custEmail) {
      customerEmail = this.headerCompanyData.custEmail;
    } else if (this.headerCompanyData?.email) {
      customerEmail = this.headerCompanyData.email;
    } else if (this.appContext?.currentUser?.verifiedemail) {
      customerEmail = this.appContext.currentUser.verifiedemail;
    }

    // Try to get phone from customer data if available
    if (this.headerCompanyData?.task?.custPhone) {
      customerPhone = this.headerCompanyData.task.custPhone;
    } else if (this.headerCompanyData?.task?.custMobile) {
      customerPhone = this.headerCompanyData.task.custMobile;
    } else if (this.headerCompanyData?.task?.customerPhone) {
      customerPhone = this.headerCompanyData.task.customerPhone;
    } else if (this.headerCompanyData?.customer?.phone) {
      customerPhone = this.headerCompanyData.customer.phone;
    } else if (this.headerCompanyData?.custPhone) {
      customerPhone = this.headerCompanyData.custPhone;
    } else if (this.headerCompanyData?.custMobile) {
      customerPhone = this.headerCompanyData.custMobile;
    } else if (this.headerCompanyData?.phone) {
      customerPhone = this.headerCompanyData.phone;
    }

    // Set the form controls with existing data
    this.notificationEmailControl.setValue(customerEmail);
    this.notificationPhoneControl.setValue(customerPhone);

    // Clear validators initially, add them back when needed
    this.notificationEmailControl.clearValidators();
    this.notificationPhoneControl.clearValidators();
    this.notificationEmailControl.updateValueAndValidity();
    this.notificationPhoneControl.updateValueAndValidity();
  }

  onDistanceCheckboxChange() {
    if (this.notificationSettings.distanceEnabled) {
      this.distanceControl.setValidators([Validators.required, Validators.min(0.1), Validators.max(50)]);
      this.enableContactValidation();
    } else {
      this.distanceControl.clearValidators();
      this.distanceControl.setValue('');
      this.updateContactValidation();
    }
    this.distanceControl.markAsTouched();
    this.distanceControl.updateValueAndValidity();
  }

  onTimeCheckboxChange() {
    if (this.notificationSettings.timeEnabled) {
      this.timeControl.setValidators([Validators.required, Validators.min(1), Validators.max(1440)]);
      this.enableContactValidation();
    } else {
      this.timeControl.clearValidators();
      this.timeControl.setValue('');
      this.updateContactValidation();
    }
    this.timeControl.markAsTouched();
    this.timeControl.updateValueAndValidity();
  }

  private enableContactValidation() {
    this.notificationEmailControl.setValidators([Validators.required, Validators.email]);
    this.notificationPhoneControl.setValidators([Validators.pattern(/^[\+]?[1-9][\d]{0,15}$/)]);
    this.notificationEmailControl.markAsTouched();
    this.notificationPhoneControl.markAsTouched();
    this.notificationEmailControl.updateValueAndValidity();
    this.notificationPhoneControl.updateValueAndValidity();
  }

  private updateContactValidation() {
    // Only disable contact validation if both distance and time are disabled
    if (!this.notificationSettings.distanceEnabled && !this.notificationSettings.timeEnabled) {
      this.notificationEmailControl.clearValidators();
      this.notificationPhoneControl.clearValidators();
      this.notificationEmailControl.updateValueAndValidity();
      this.notificationPhoneControl.updateValueAndValidity();
    }
  }

  isNotificationFormValid(): boolean {
    // Check if any notification type is enabled
    const hasNotifications = this.notificationSettings.distanceEnabled || this.notificationSettings.timeEnabled;

    // If notifications are enabled, validate contact information
    if (hasNotifications) {
      // Email is required
      if (this.notificationEmailControl.invalid) {
        return false;
      }
      // Phone is optional, but if provided, must be valid
      if (this.notificationPhoneControl.value && this.notificationPhoneControl.invalid) {
        return false;
      }
    }

    // Validate individual notification fields if they are enabled
    if (this.notificationSettings.distanceEnabled && this.distanceControl.invalid) {
      return false;
    }

    if (this.notificationSettings.timeEnabled && this.timeControl.invalid) {
      return false;
    }

    return true;
  }

  getNotificationPreview(): string {
    const notifications = [];

    if (this.notificationSettings.distanceEnabled && this.distanceControl.value) {
      const distanceValue = this.distanceControl.value;
      const kilometers = parseFloat(distanceValue);
      const miles = kilometers * 0.621371; // Convert km to miles
      notifications.push(`when delivery is within ${kilometers} km (${miles.toFixed(1)} miles)`);
    }

    if (this.notificationSettings.timeEnabled && this.timeControl.value) {
      const timeSeconds = this.convertToSeconds(this.timeControl.value, this.timeUnitControl.value);
      const timeDisplay = this.getTimeDisplay(timeSeconds);
      notifications.push(`when delivery is ${timeDisplay} away`);
    }

    if (notifications.length === 0) return '';

    // Add contact information to the preview
    const emailText = this.notificationEmailControl.value || 'your email';
    const phoneText = this.notificationPhoneControl.value || 'your phone';

    return `You will be notified via SMS (${phoneText}) and/or email (${emailText}) ${notifications.join(' and ')}.`;
  }

  private getTimeDisplay(seconds: number): string {
    const minutes = seconds / 60;
    const hours = minutes / 60;

    if (hours >= 1) {
      const remainingMinutes = minutes % 60;
      if (remainingMinutes > 0) {
        return `${Math.floor(hours)} hour${Math.floor(hours) > 1 ? 's' : ''} ${Math.round(remainingMinutes)} minute${Math.round(remainingMinutes) > 1 ? 's' : ''}`;
      } else {
        return `${Math.floor(hours)} hour${Math.floor(hours) > 1 ? 's' : ''}`;
      }
    } else if (minutes >= 1) {
      return `${Math.round(minutes)} minute${Math.round(minutes) > 1 ? 's' : ''}`;
    } else {
      return `${seconds} second${seconds > 1 ? 's' : ''}`;
    }
  }

  convertToMeters(value: number, unit: string): number {
    switch (unit) {
      case 'kilometers':
        return value * 1000;
      case 'miles':
        return value * 1609.34; // 1 mile = 1609.34 meters
      case 'meters':
      default:
        return value;
    }
  }

  convertToSeconds(value: number, unit: string): number {
    switch (unit) {
      case 'hours':
        return value * 3600;
      case 'minutes':
        return value * 60;
      case 'seconds':
      default:
        return value;
    }
  }

  saveNotificationSettings() {
    if (!this.isNotificationFormValid()) {
      this.appContext.showSnackBar('error', 'Please fill in all required fields', 2000);
      return;
    }

    const settings = {
      distance: this.notificationSettings.distanceEnabled ?
        this.convertToMeters(this.distanceControl.value, this.distanceUnitControl.value) : null,
      time: this.notificationSettings.timeEnabled ?
        this.convertToSeconds(this.timeControl.value, this.timeUnitControl.value) : null,
      email: this.notificationEmailControl.value,
      phone: this.notificationPhoneControl.value
    };

    // Get customer token
    const customerToken = this.headerCompanyData?.token;

    if (!customerToken) {
      this.appContext.showSnackBar('error', 'Authentication required. Please refresh the page.', 3000);
      return;
    }

    // Determine success message based on whether notifications are being enabled or disabled
    const isDisabling = !this.notificationSettings.distanceEnabled && !this.notificationSettings.timeEnabled;
    const successMessage = isDisabling ?
      'Notifications disabled successfully!' :
      'Notification settings saved successfully!';

    // Always use updateCustomerNotificationPreferences regardless of whether preferences exist
    this.trackerApi.updateCustomerNotificationPreferences(settings, customerToken).subscribe({
      next: (response: any) => {
        this.updateNotificationStatus();
        this.appContext.showSnackBar('success', successMessage, 2000);
        // Reload preferences to ensure form stays in sync with saved data
        this.preferencesLoaded = false;
        this.loadNotificationPreferences();
        const distanceKey = `delivery_distance_notif_${this.headerCompanyData?.task?.taskId || 'default'}`;
        const timeKey = `delivery_time_notif_${this.headerCompanyData?.task?.taskId || 'default'}`;

        sessionStorage.removeItem(distanceKey);
        sessionStorage.removeItem(timeKey);
        this.closeNotificationDialog();
      },
      error: (error) => {
        // If update fails, try setting new preferences
        this.trackerApi.setCustomerNotificationPreferences(settings, customerToken).subscribe({
          next: (response: any) => {
            this.updateNotificationStatus();
            this.appContext.showSnackBar('success', successMessage, 2000);
            // Reload preferences to ensure form stays in sync with saved data
            this.preferencesLoaded = false;
            this.loadNotificationPreferences();
            this.closeNotificationDialog();
          },
          error: (error) => {
            this.appContext.showSnackBar('error', 'Failed to save notification settings. Please try again.', 3000);
          }
        });
      }
    });
  }

  private loadNotificationPreferences() {
    // Prevent multiple simultaneous calls
    if (this.preferencesLoaded || this.isLoadingPreferences) {
      return;
    }

    // Get customer token
    const customerToken = this.headerCompanyData?.token;

    if (!customerToken) {
      this.resetNotificationForm();
      return;
    }

    this.isLoadingPreferences = true;

    this.trackerApi.getCustomerNotificationPreferences(customerToken).subscribe({
      next: (response: any) => {
        this.preferencesLoaded = true;
        this.isLoadingPreferences = false;

        if (response && response.data) {
          const preferences = response.data;

          // Populate the form with existing preferences
          this.populateNotificationForm(preferences);
          this.updateNotificationStatus();
        } else {
          this.resetNotificationForm();
        }
      },
      error: (error) => {
        this.preferencesLoaded = true;
        this.isLoadingPreferences = false;
        this.resetNotificationForm();
      }
    });
  }

  private populateNotificationForm(preferences: any) {
    // Use setTimeout to ensure UI is ready
    setTimeout(() => {
      // Parse distance and time from API response
      let distance = preferences.distance;
      let time = preferences.time;

      // Convert string values to numbers if needed
      if (distance && typeof distance === 'string') {
        distance = parseFloat(distance);
      }
      if (time && typeof time === 'string') {
        time = parseFloat(time);
      }

      // Populate contact information - prioritize saved preferences, fallback to current customer data
      if (preferences.email) {
        this.notificationEmailControl.setValue(preferences.email);
      } else {
        // If no saved email, use current customer email but don't override if already set
        if (!this.notificationEmailControl.value) {
          this.initializeContactInformation();
        }
      }

      if (preferences.phone) {
        this.notificationPhoneControl.setValue(preferences.phone);
      } else {
        // If no saved phone, use current customer phone but don't override if already set
        if (!this.notificationPhoneControl.value) {
          this.initializeContactInformation();
        }
      }

      // Handle distance preferences
      if (distance && distance > 0) {
        this.notificationSettings.distanceEnabled = true;

        // Always display distance in kilometers for consistency (distance is in meters from API)
        const distanceInKm = distance / 1000;
        this.distanceControl.setValue(distanceInKm);
        this.distanceUnitControl.setValue('kilometers');

        this.onDistanceCheckboxChange();
      }

      // Handle time preferences
      if (time && time > 0) {
        this.notificationSettings.timeEnabled = true;

        // Convert seconds back to appropriate unit for display
        let timeValue = time;
        let timeUnit = 'seconds';

        if (time >= 3600) {
          timeValue = time / 3600;
          timeUnit = 'hours';
        } else if (time >= 60) {
          timeValue = time / 60;
          timeUnit = 'minutes';
        }

        this.timeControl.setValue(Math.round(timeValue * 100) / 100); // Round to 2 decimal places
        this.timeUnitControl.setValue(timeUnit);

        this.onTimeCheckboxChange();
      }

      // Update notification status to make bell icon active if notifications are enabled
      this.updateNotificationStatus();
    }, 100);
  }

  private resetNotificationForm() {
    this.notificationSettings = {
      distanceEnabled: false,
      timeEnabled: false
    };

    this.distanceControl.setValue('');
    this.distanceControl.clearValidators();
    this.distanceControl.updateValueAndValidity();

    this.timeControl.setValue('');
    this.timeControl.clearValidators();
    this.timeControl.updateValueAndValidity();

    // Reset contact information - but don't clear values, just validators
    this.notificationEmailControl.clearValidators();
    this.notificationEmailControl.updateValueAndValidity();
    this.notificationPhoneControl.clearValidators();
    this.notificationPhoneControl.updateValueAndValidity();

    this.distanceUnitControl.setValue('kilometers');
    this.timeUnitControl.setValue('minutes');
  }

  private updateNotificationStatus() {
    // Update status based on current form state instead of localStorage
    this.hasActiveNotifications = this.notificationSettings.distanceEnabled || this.notificationSettings.timeEnabled;
  }

  private subscribeToNotificationEvents() {
    // Clean up existing subscriptions
    if (this.distanceThresholdSubscription) {
      this.distanceThresholdSubscription.unsubscribe();
    }
    if (this.timeThresholdSubscription) {
      this.timeThresholdSubscription.unsubscribe();
    }

    // Check if eventService is available
    if (!this._event) {
      return;
    }

    try {

      this._event.taskStatusUpdated().subscribe((data: any) => {
        if (data?.room == "task") {
          if (data?.taskStatus == 2) {
            this.currentDistanceNotificationDialog.close();
            this.currentDistanceNotificationDialog = undefined;
            this.currentTimeNotificationDialog.close();
            this.currentTimeNotificationDialog = undefined;
          }
        }
      });

      // Subscribe to distance threshold notifications
      this.distanceThresholdSubscription = this._event.custPrefDistanceThreshold().subscribe((data: any) => {
        if (this.headerCompanyData?.task?.taskStatus != '2') {
          const distanceKey = `delivery_distance_notif_${this.headerCompanyData?.task?.taskId || 'default'}`;
          if (!sessionStorage.getItem(distanceKey)) {
            sessionStorage.setItem(distanceKey, 'shown');
            this.showDeliveryNotification('distance', data);
          }
        }
      });

      // Subscribe to time threshold notifications
      this.timeThresholdSubscription = this._event.custPrefTimeThreshold().subscribe((data: any) => {
        if (this.headerCompanyData?.task?.taskStatus != '2') {
          const timeKey = `delivery_time_notif_${this.headerCompanyData?.task?.taskId || 'default'}`;
          if (!sessionStorage.getItem(timeKey)) {
            sessionStorage.setItem(timeKey, 'shown');
            this.showDeliveryNotification('time', data);
          }
        }
      });
    } catch (error) {
    }
  }

  private showDeliveryNotification(type: 'distance' | 'time', data: any) {
    // Create notification message based on type
    let message = '';
    let title = 'Delivery Update';

    if (type === 'distance') {
      let distance = data.distanceInMeters || 500;

      // Parse string distances like "1 KM", "500 M"
      if (typeof distance === 'string') {
        const distanceMatch = distance.match(/(\d+(?:\.\d+)?)\s*(KM|M|METER|KILOMETER)/i);
        if (distanceMatch) {
          const value = parseFloat(distanceMatch[1]);
          const unit = distanceMatch[2].toLowerCase();
          distance = unit.startsWith('k') ? value * 1000 : value; // Convert to meters
        } else {
          distance = 0; // fallback
        }
      }

      const kilometers = (distance / 1000).toFixed(1);
      const miles = (distance / 1609.34).toFixed(1);
      message = `🚚 Your delivery is now within ${kilometers} km (${miles} miles) of your location!`;
      title = 'Delivery Approaching';

    } else if (type === 'time') {
      // Handle string format like "11 Minutes" or numeric values
      let time = data.timeInSeconds || 300;

      // Parse string times like "11 Minutes", "5 Hours"
      if (typeof time === 'string') {
        const timeMatch = time.match(/(\d+(?:\.\d+)?)\s*(MINUTE|HOUR|SECOND|MIN|HR|SEC)/i);
        if (timeMatch) {
          const value = parseFloat(timeMatch[1]);
          const unit = timeMatch[2].toLowerCase();
          if (unit.startsWith('h')) {
            time = value * 3600; // hours to seconds
          } else if (unit.startsWith('m')) {
            time = value * 60; // minutes to seconds
          } else {
            time = value; // already in seconds
          }
        } else {
          time = 300; // fallback
        }
      }

      const timeDisplay = this.getTimeDisplay(time);
      message = `⏰ Your delivery will arrive in approximately ${timeDisplay}!`;
      title = 'Delivery ETA Update';
    }

    // Show a more prominent notification modal
    this.showDeliveryAlertModal(title, message, data, type);
  }

  private showDeliveryAlertModal(title: string, message: string, data: any, type: 'distance' | 'time' = 'distance') {
    // Extract and parse distance and time from data - handle string formats
    let distance = data?.distance || data?.distanceRemaining || data?.distanceThreshold || data?.value;
    let time = data?.time || data?.timeRemaining || data?.timeThreshold || data?.duration || data?.value;

    // Parse string distances like "1 KM", "500 M"
    if (typeof distance === 'string') {
      const distanceMatch = distance.match(/(\d+(?:\.\d+)?)\s*(KM|M|METER|KILOMETER)/i);
      if (distanceMatch) {
        const value = parseFloat(distanceMatch[1]);
        const unit = distanceMatch[2].toLowerCase();
        distance = unit.startsWith('k') ? value * 1000 : value; // Convert to meters
      } else {
        distance = null;
      }
    }

    // Parse string times like "11 Minutes", "5 Hours"
    if (typeof time === 'string') {
      const timeMatch = time.match(/(\d+(?:\.\d+)?)\s*(MINUTE|HOUR|SECOND|MIN|HR|SEC)/i);
      if (timeMatch) {
        const value = parseFloat(timeMatch[1]);
        const unit = timeMatch[2].toLowerCase();
        if (unit.startsWith('h')) {
          time = value * 3600; // hours to seconds
        } else if (unit.startsWith('m')) {
          time = value * 60; // minutes to seconds
        } else {
          time = value; // already in seconds
        }
      } else {
        time = null;
      }
    }

    const modalData = {
      message: message,
      distance: distance,
      time: time
    };

    try {
      const isDistance = type === 'distance';
      // Stack only when both are visible; otherwise use the default top position
      const otherIsOpen = isDistance
        ? !!this.currentTimeNotificationDialog
        : !!this.currentDistanceNotificationDialog;
      const topPosition = isDistance ? '70px' : (otherIsOpen ? '270px' : '70px');

      // Close the existing dialog of the same type only
      if (isDistance && this.currentDistanceNotificationDialog) {
        this.currentDistanceNotificationDialog.close();
        this.currentDistanceNotificationDialog = undefined;
      } else if (!isDistance && this.currentTimeNotificationDialog) {
        this.currentTimeNotificationDialog.close();
        this.currentTimeNotificationDialog = undefined;
      }

      // Open the notification dialog for this type
      const dialogRef = this.dialog.open(DeliveryNotificationModal, {
        width: '280px',
        height: 'auto',
        maxHeight: '180px',
        minHeight: '140px',
        panelClass: 'delivery-notification-modal',
        data: modalData,
        disableClose: false,
        autoFocus: false,
        hasBackdrop: false,
        position: {
          top: topPosition,
          right: '20px'
        }
      });

      if (isDistance) {
        this.currentDistanceNotificationDialog = dialogRef;
        dialogRef.afterClosed().subscribe(() => {
          this.currentDistanceNotificationDialog = undefined;
        });
      } else {
        this.currentTimeNotificationDialog = dialogRef;
        dialogRef.afterClosed().subscribe(() => {
          this.currentTimeNotificationDialog = undefined;
        });
      }
    } catch (error) {
      // Error opening notification modal - fail silently
      this.currentDistanceNotificationDialog = undefined;
      this.currentTimeNotificationDialog = undefined;
    }
  }
}

//Company Details Popup Start
@Component({
  selector: 'company-details',
  templateUrl: './companyDetails-popup.html',
  styleUrls: ['./header.component.scss', '../map/style-iw.css']
})

export class CompanyDetailsPopup implements OnInit {
  constructor(public dialog: MatDialog, @Inject(MAT_DIALOG_DATA) public data: any,
    private domsanitizer: DomSanitizer,
    public dialogRef: MatDialogRef<CompanyDetailsPopup>) { }

  ngOnInit() {
    console.log(this.data, "Customer data checking")
  }
  getsanitizeprofileurl(data) {
    return this.domsanitizer.bypassSecurityTrustUrl(data);
  }
  reportAIssuePopup() {

    let data = {
      type: 'customer',
      name: this.data?.task?.custName,
      phone: this.data?.task?.custMob,
      email: this.data?.task?.custEmail,
      token: this.data?.token
    }
    let reportdialog = this.dialog.open(ReportIssueComponent, {
      data: data,
      // panelClass: "review-coming-popup",

    });
    this.dialogRef.close();
  }


}


//Company Details Popup End

//Delivery Notification Modal Start
@Component({
  selector: 'delivery-notification-modal',
  template: `
    <div class="delivery-notification-container">
      <div class="notification-header">
        <h2 class="notification-title">🚚 Delivery Update</h2>
        <button mat-icon-button (click)="closeModal()" class="close-button">
          <mat-icon>close</mat-icon>
        </button>
      </div>
      
      <div class="notification-content">
        <div class="notification-icon">
          <i class="fa fa-truck" aria-hidden="true"></i>
        </div>
        <p class="notification-message">{{ data.message }}</p>
        
        <div class="notification-details" *ngIf="data.distance || data.time">
          <div class="detail-item" *ngIf="data.distance">
            <i class="fa fa-map-marker" aria-hidden="true"></i>
            <span>Distance: {{ formatDistance(data.distance) }}</span>
          </div>
          <div class="detail-item" *ngIf="data.time">
            <i class="fa fa-clock-o" aria-hidden="true"></i>
            <span>ETA: {{ formatTime(data.time) }}</span>
          </div>
        </div>
        
        <div class="notification-actions">
          <button mat-raised-button color="primary" (click)="closeModal()" class="action-button">
            <i class="fa fa-check" aria-hidden="true"></i>
            Got it!
          </button>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./header.component.scss']
})
export class DeliveryNotificationModal implements OnInit {
  constructor(
    public dialogRef: MatDialogRef<DeliveryNotificationModal>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) { }

  ngOnInit() {
    // Remove auto-close functionality for user control
  }

  closeModal() {
    this.dialogRef.close();
  }

  formatDistance(distance: number): string {
    if (!distance || isNaN(distance)) return 'Unknown';

    const meters = Math.round(distance);
    if (meters < 1000) {
      return `${meters}m`;
    } else {
      const km = (meters / 1000).toFixed(1);
      return `${km}km`;
    }
  }

  formatTime(time: number): string {
    if (!time || isNaN(time)) return 'Unknown';

    const seconds = Math.round(time);
    if (seconds < 60) {
      return `${seconds}s`;
    } else {
      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = seconds % 60;
      if (minutes < 60) {
        return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
      } else {
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;
        return `${hours}h ${remainingMinutes}m`;
      }
    }
  }
}
//Delivery Notification Modal End