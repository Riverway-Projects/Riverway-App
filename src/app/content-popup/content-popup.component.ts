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
  statusShowFun(data:any){
    
    let utcTS =  new Date().toISOString();
     let t1 = new Date(utcTS);
     let t2 = new Date(data);
    let gap =  Math.abs(t1.getTime() - t2.getTime()) / 1000;
    let res;
    if(gap < 60){
     res = Math.floor(gap) + 'secs';
     
    }
    if(gap >= 60 && gap < 3600){
      let hour = Math.floor(gap / 60);
     
      res = hour + 'mins'
    }
    if(gap >= 3600 && gap < 86400){
     let day = Math.floor(gap / 3600);
     res = day + 'hours'
   }
   if(gap >= 86400){
     let day = Math.floor(gap / 86400);
     res = day + 'days'
   }
     // this.timeGap
     return res;
   }
  navigateRoute(data){
    this.router.navigate([data]);
    this.dialogRef.close('');
  }
  get getvalue(): boolean {
    return !!localStorage.getItem('trackertoken');
  }
}
