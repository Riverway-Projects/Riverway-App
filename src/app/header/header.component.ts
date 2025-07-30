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
  verifyTitle = 'Verify Your Email';
  showLogs = false;
  showLogsBtn = false;
  isLoginLoading = false;
  createURL = `${location.protocol}//${location.host}/meetings`
  // selectedSpeakerType= "Active";
  // speakerType = [{ value: "Active", icon: "speaking-users.png" }, { value: "Inactive", icon: "non-speaking-users.png" }];

  isConfirmLoading = false;
  registerErrorMessage = '';
  registerError = false;
  @Output() customerUpdateAddress = new EventEmitter<any>();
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

  verifyEmail() {
    // alert('Verify')
    // if (this.appContext.meetingCheckData['user']['userUUID'] || this.appContext.currentUser) {
    //   this.showRegister = true
    // } else {
    //   this.common.createUser.next(true);
    // }
    this.showRegister = true
  }

  installPwa(): void {
    this.promptEvent.prompt();
  }

  openDebug() {
    this.common.debugOpen.next(true);
  }

  ngOnInit() {
    window.addEventListener('beforeinstallprompt', event => {
      this.promptEvent = event;
    });

    this.appContext.verifyEmailTrigger.subscribe((data) => {
      if (data == "") return;

      if (data == "close") {
        this.showRegister = false;
        return;
      }

      if (data !== "") {
        this.showRegister = true;
      }
    });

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

  logout() {
    // if(this.appContext.currentActiveMeeting)
    //   this.appContext.currentActiveMeeting.disconnectUser();

    // this.api.leaveEvent().subscribe(e => {
    //   location.reload();
    // })
  }

  closeLogs() {
    this.showLogs = false;
  }

  registerCancel() {
    this.emailAddress = '';
    this.otp = null;
    this.showRegister = false;
    setTimeout(() => {
      this.registerFlow = 0;
    }, 100);
  }

  register() {
    this.isConfirmLoading = true;
    this.registerError = false;
    this._logger.info("UI", "req input for registerMailForOtp", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailAddress});
    this.trackerApi.registerMailForOtp(this.emailAddress).subscribe((e: any) => {
      this._logger.info("UI", "registerMailForOtp resp", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailAddress,res:e});
      console.log(e,"e checking")
      if (e.statusCode == 200) {
        this.appContext.showSnackBar('info',e?.message, 2000);
        this.isConfirmLoading = false;
        this.registerFlow = 1;
       
      }
    },err=>{
      console.log(err,"err checking")
      this.appContext.showSnackBar('error',err?.error?.message, 2000);
      this._logger.error("UI", "registerMailForOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailAddress,res:err});
      this.registerCancel();
    })
  }

  registerOTPVerify() {
    this.isConfirmLoading = true;
    this._logger.info("UI", "registerMailWithOtp req input", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailAddress,otp:this.otp});
    this.trackerApi.registerMailWithOtp(this.emailAddress, this.otp).subscribe((e: any) => {
      this._logger.info("UI", "registerMailWithOtp res", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailAddress,otp:this.otp,res:e});
      if (e.status) {
        this.appContext.showSnackBar('info', 'OTP Verify Success', 2000);
        this.api.updateUserDetails({ ...this.appContext.currentUser, verifiedemail: this.emailAddress })
          .subscribe(e => {
            this.isConfirmLoading = false;
            this.appContext.currentUser.verifiedemail = this.emailAddress;
            this.appContext.showSnackBar('info', 'Email Updated', 2000);
            this.registerFlow = 0;
            this.otp = null;
            this.emailAddress = '';
            this.showRegister = false;
          })
      } else {
        this.isConfirmLoading = false;
        this.registerError = true;
        this.registerErrorMessage = "Entered OTP is incorrect/ expired.";
        this.appContext.showSnackBar('error', "Error", 2000);
        this._logger.error("UI", "registerMailForOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailAddress,res:"Entered OTP is incorrect/ expired."});
        
      }
    },err=>{
      this.appContext.showSnackBar('error',err?.error?.message, 2000);
      this._logger.error("UI", "registerMailWithOtp error", { component: "header", userUUID: this.appContext.currentUser['userUUID'],mail:this.emailAddress,res:err});
    })
  }

  login() {
    this.isLoginLoading = true;
    this._logger.info("UI", "registerOtp req input", { component: "header",mail:this.emailAddress});
    this.trackerApi.registerOtp(this.loginEmail).subscribe((e: any) => {
      this.isLoginLoading = false
      if (e.statusCode == 200) {
        this.appContext.showSnackBar('info',e?.message, 2000);
        this.loginFlow = 1;
      }
      this._logger.info("UI", "registerOtp req input", { component: "header",mail:this.emailAddress,res:e});
    },err=>{
      this.appContext.showSnackBar('error',err?.error?.message, 2000);
      this._logger.error("UI", "registerMailWithOtp error", { component: "header",mail:this.emailAddress,res:err});
    })
  }

  verifyOTP() {
    this.isLoginLoading = true
    this.trackerApi.verifyLoginWithOTP(this.loginEmail, this.loginOtp).subscribe((e: any) => {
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
      this.appContext.showSnackBar('error',err?.error?.message, 2000);
      this._logger.error("UI", "registerMailWithOtp error", { component: "header", mail:this.emailAddress,res:err});
    })
  }

  closeLogin() {
    this.showLogin = false;
    this.loginFlow = 0;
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