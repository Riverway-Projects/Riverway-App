import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { LoggerService } from '../service/logger/logger.service';
import { Router } from '@angular/router';
import { TrackerApiService } from '../service/tracker-api.service';

@Component({
  selector: 'app-content-popup',
  templateUrl: './content-popup.component.html',
  styleUrls: ['./content-popup.component.scss'],
 
})
export class ContentPopupComponent implements OnInit {

  constructor(public dialogRef: MatDialogRef<ContentPopupComponent>, dialog: MatDialog, @Inject(MAT_DIALOG_DATA) public data: any, private toaster: ToastrService,
  private _logger:LoggerService,private router: Router, private trackerApi?: TrackerApiService) { }

  ngOnInit() {
    console.log(this.data,"data checking")
  }
  onLoginClick() {
    // this.dialogRef.close('show');
  }

  onRegisterClick() {
    this.dialogRef.close('');
    this.trackerApi.triggerVerifyEmail('show')
    
  }
  closemodal(){
    this.dialogRef.close('');
  }
  statusShowFun(expiry: any) {
    const now = new Date().getTime();
    const expiryTS = new Date(expiry).getTime();
  
    const gap = expiryTS - now;
  
    // If expired
    if (gap <= 0) {
      return "Explorer Trial has expired. Please register to continue using the Free Trial without interruptions.";
    }
  
    const seconds = Math.floor(gap / 1000);
  
    let remaining = "";
  
    if (seconds < 60) {
      remaining = seconds + " secs";
    } else if (seconds < 3600) {
      remaining = Math.floor(seconds / 60) + " mins";
    } else if (seconds < 86400) {
      remaining = Math.floor(seconds / 3600) + " hours";
    } else {
      remaining = Math.floor(seconds / 86400) + " days";
    }
  
    return `Explorer Trial will end in ${remaining}. Please register to continue Free Trial to avoid interruptions.`;
  }
  
  
  navigateRoute(data){
    this.router.navigate([data]);
    this.dialogRef.close('');
  }
  get getvalue(): boolean {
    return !!localStorage.getItem('trackertoken');
  }
}
