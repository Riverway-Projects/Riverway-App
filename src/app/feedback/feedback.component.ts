import { Component, OnInit } from '@angular/core';
import { FeedbackModalComponent } from '../feedback-modal/feedback-modal.component';
import { MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'app-feedback',
  templateUrl: './feedback.component.html',
  styleUrls: ['./feedback.component.scss'],
})
export class FeedbackComponent implements OnInit {

  constructor(public dialog?: MatDialog,) { }

  ngOnInit() {
    this.feedbackPopup();
  }
  feedbackPopup() {
    // this.dialog.open(CustomerReviewPopup, {
    //   width: "500px",
    //   height: "500px",
    //   panelClass: "review-coming-popup",
    //   data: [this.customerDetails, this.headerCompanyData],
    // });
    let data ={
      type:'sms-customer',
      name:null,
      phone:null,
      email:null,
      token:null
    }
    this.dialog.open(FeedbackModalComponent, {
      data: data
      // panelClass: "review-coming-popup",

      });
  
  }
}
