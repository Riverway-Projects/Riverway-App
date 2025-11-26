import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { LoggerService } from '../service/logger/logger.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-content-popup',
  templateUrl: './content-popup.component.html',
  styleUrls: ['./content-popup.component.scss'],
 
})
export class ContentPopupComponent implements OnInit {

  constructor(public dialogRef: MatDialogRef<ContentPopupComponent>, dialog: MatDialog, @Inject(MAT_DIALOG_DATA) public data: any, private toaster: ToastrService,
  private _logger:LoggerService,private router: Router) { }

  ngOnInit() {
    console.log(this.data,"data checking")
  }
  onLoginClick() {
    this.dialogRef.close('show');
  }

  onRegisterClick() {
    this.dialogRef.close('register');
  }
  closemodal(){
    this.dialogRef.close('');
  }
  navigateRoute(data){
    this.router.navigate([data]);
    this.dialogRef.close('');
  }
  get getvalue(): boolean {
    return !!localStorage.getItem('trackertoken');
  }
}
