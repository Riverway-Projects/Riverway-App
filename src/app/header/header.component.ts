import { Router } from "@angular/router";
import { Component, OnInit, ElementRef, ViewChild } from "@angular/core";

import QRCode from 'qrcode';
// import { MatDialog, MatDialogConfig } from "@angular/material/dialog";

import { ApiService } from "./../service/api.service";
import { ContextService } from "./../service/context.service";
import { environment } from './../../environments/environment'

@Component({
  selector: "app-header",
  templateUrl: "./header.component.html",
  styleUrls: ["./header.component.scss"]
})

export class HeaderComponent implements OnInit {
  @ViewChild('qrCanvasss', { read: ElementRef }) qrCanvasss: ElementRef<HTMLCanvasElement>;

  // showMsg = false;
  // showVideo = false;
  // showAudio = false;
  promptEvent: any;

  showMeetingControls = false;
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
  createURL = `${location.protocol}//${location.host}/create`
  // selectedSpeakerType= "Active";
  // speakerType = [{ value: "Active", icon: "speaking-users.png" }, { value: "Inactive", icon: "non-speaking-users.png" }];

  isConfirmLoading = false;
  registerErrorMessage = '';
  registerError = false;

  constructor(
    public appContext: ContextService,
    // private dialog: MatDialog,
    private route: Router,
    // private dialogRef: MatDialogRef<CallingDialogComponent>,
    private api: ApiService
  ) {
    this.appContext['version'] = environment.version;
    this.appContext.headerComponent = this;
  }

  showqr() {
    this.showRegister = true;
    this.registerFlow = 2;
    this.verifyTitle = 'Scan QR Code to Continue Meeting On Any Device.'
    setTimeout(() => {
      if (this.qrCanvasss && this.appContext.currentUser.userUUID && this.appContext.allUsersObj[this.appContext.currentUser.userUUID]) {
        QRCode.toCanvas(this.qrCanvasss.nativeElement, `${location.protocol}//${location.host}/create?email=` + this.appContext.allUsersObj[this.appContext.currentUser.userUUID].verifiedemail, function (error) {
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

  installPwa(): void {
    this.promptEvent.prompt();
  }

  ngOnInit() {
    window.addEventListener('beforeinstallprompt', event => {
      this.promptEvent = event;
    });

    /*this.appContext.changeRouteTrigger.subscribe((url) => {
      if (url == "") return;
      let routeData = this.appContext.parseURL(url);

      if (routeData.currentPath == 'group' || routeData.currentPath == 'ind') {
        this.showMsg = true;
        this.showAudio = true;
        this.showVideo = true;
      } else if (routeData.currentPath == '/') {
        this.showMsg = false;
        this.showAudio = false;
        this.showVideo = false;
      }
    });*/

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

    if (window.innerWidth < 800) {
      this.showMeetingControls = true;
    } else {
      this.showMeetingControls = false;
    }

    window.addEventListener('resize', e => {
      if (window.innerWidth < 800) {
        this.showMeetingControls = true;
      } else {
        this.showMeetingControls = false;
      }
    })

    if (location.href.indexOf("meet.riverway.in") < 0) {
      this.showLogsBtn = true;
    }
  }

  toggle() {
    this.appContext.sidebarActive = !this.appContext.sidebarActive;
  }

  showLogsDialog() {
    this.showLogs = true;
  }

  /* showCallingModal(type) {
    let isGroup = this.appContext.currentActivePath == "group";
    const dialogConfig = new MatDialogConfig();

    dialogConfig.autoFocus = true;
    dialogConfig.closeOnNavigation = true;
    dialogConfig.disableClose = true;
    dialogConfig.height = "400px";
    dialogConfig.width = "400px";

    let currentSelectedUser: any = this.appContext.currentSelectedUser;
    let name = isGroup ? "Group" : currentSelectedUser.userName;
    dialogConfig.data = {
      username: name,
      type,
      status: "Initializing . . ."
    };

    this.dialogRef = this.dialog.open(CallingDialogComponent, dialogConfig);
    this.dialogRef.afterClosed().subscribe((data) => {
      if (!isGroup) {
        if (data && data.status == 'reject') {
          this.route.navigate([
            `chat/${this.appContext.getCurrentSelectedUserIndex()}`
          ]);
          this.appContext.resetSingleConnection();
        }
      }
    });

    this.dialogRef.afterOpened().subscribe(() => {
      this.appContext.callingDialogRef.componentInstance.status =
        "Initializing . . .";

      if (isGroup) {
        this.appContext.groupCallOngoing = true;
        this.route.navigate([
          `${type == "audio" ? "group/call" : "group/video"}`
        ]);
      }

      if (!isGroup) {
        if (type == "audio") {
          this.appContext.singleConnection.audioOnGoing = true;
          this.appContext.singleConnection.videoOnGoing = false;
        } else {
          this.appContext.singleConnection.audioOnGoing = false;
          this.appContext.singleConnection.videoOnGoing = true;
        }

        this.route.navigate([
          `${type == "audio" ? "call" : "video"}/${
          this.appContext.getCurrentSelectedUserIndex()
          }`
        ]);
      }
    });
  }

  joincall() {
    this.appContext.groupCallOngoing = true;
    this.route.navigate(["/group/video"]);
  }

  navigateToMsg() {
    if (this.appContext.currentActivePath == "group") {
      this.route.navigate([`group/chat`]);
    }

    if (this.appContext.currentActivePath == "ind") {
      this.route.navigate([`chat/${this.appContext.getCurrentSelectedUserIndex()}`]);
    }
  } */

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
    this.api.sendMail(this.emailAddress).subscribe((e: any) => {
      if (e.status == 200) {
        this.appContext.showSnackBar('info', 'OTP Sent', 2000);
        this.isConfirmLoading = false;
        this.registerFlow = 1;
      }
    })
  }

  registerOTPVerify() {
    this.isConfirmLoading = true;
    this.api.verifyEmailOTP(this.emailAddress, this.otp).subscribe((e: any) => {
      if (e.status) {
        this.appContext.showSnackBar('info', 'OTP Verify Success', 2000);
        this.api.updateUserDetails({ ...this.appContext.allUsersObj[this.appContext.currentUser.userUUID], verifiedemail: this.emailAddress })
          .subscribe(e => {
            this.isConfirmLoading = false;
            this.appContext.allUsersObj[this.appContext.currentUser.userUUID].verifiedemail = this.emailAddress;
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
      }
    })
  }

  login() {
    this.api.sendMail(this.loginEmail).subscribe((e: any) => {
      if (e.status == 200) {
        this.appContext.showSnackBar('info', 'OTP Sent', 2000);
        this.loginFlow = 1;
      }
    })
  }

  verifyOTP() {
    this.api.verifyOTP(this.loginEmail, this.loginOtp).subscribe((e: any) => {
      if (!e.status) {
        this.appContext.showSnackBar('error', 'Error login.', 2000);
      }
      if (e.status) {
        this.api.loginAsUser(this.loginEmail).subscribe((e: any) => {
          if (e.status === 'success') {
            this.appContext.showSnackBar('info', 'Success', 2000);
            location.reload()
          }
          if (e.status !== 'success') {
            this.appContext.showSnackBar('error', 'Error login.', 2000);
          }
        })
      }
    })
  }

  closeLogin() {
    this.showLogin = false;
    this.loginFlow = 0;
  }
}
