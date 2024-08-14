import { Component, Inject, OnInit } from '@angular/core';
import { ApiService } from '../service/api.service';

import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ContextService } from '../service/context.service';
import { MatDialogRef,MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
  selector: 'app-feedback-modal',
  templateUrl: './feedback-modal.component.html',
  styleUrls: ['./feedback-modal.component.scss','../../assets/css/style-iw.css']
})
export class FeedbackModalComponent implements OnInit {
  rating:any;
  feedbackForm: FormGroup;
  submitted: boolean = false;

  constructor(private _api: ApiService,
    private _appContext: ContextService, private formBuilder: FormBuilder,public dialogRef: MatDialogRef<FeedbackModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any) { }


  ngOnInit() {

    //Form
    this.feedbackForm = this.formBuilder.group({
      feedbackComment: ['', Validators.required],
      feedbackFullName: ['', Validators.required],
      feedbackPhoneno: ['', [Validators.required]],
      feedbackEmailId: ['', [Validators.required, Validators.email]],
    });
    var rating_length;
    //RatingJS
    $('.rating-container i').on('click', function () {
      $('.rating-container i').removeClass('active');
      $(this).nextAll('i').addClass('active');
      $(this).addClass('active');
      rating_length = $(this).nextAll('i').length + 1;
      
      console.log("Feedback Rating Here" + rating_length);
      
      // this.rating = rating_length;
      if ($(this).prevAll('i').length <= 2) {
        $('.rating-val').text(rating_length);
      }
      else {
        $('.rating-val').text(rating_length);
      }
    // }.bind(this));
    });
    this.rating = rating_length;
  }

    // convenience getter for easy access to form fields
    get f() { return this.feedbackForm.controls; }
    getRating(val){
      this.rating = val;
    }
    FormFeedBackData() {
      this.submitted = true;
console.log(this._appContext.currentuserObj)
let userobj = this._appContext.currentuserObj;
userobj['fcomment'] = this.feedbackForm.value.feedbackComment;
userobj['fname'] =  this.feedbackForm.value.feedbackFullName;
userobj['fphone'] = this.feedbackForm.value.feedbackPhoneno;
userobj['femail'] = this.feedbackForm.value.feedbackEmailId;
userobj['frating'] = this.rating ;
console.log(userobj,"userobj checking")
      // stop here if form is invalid $('.rating-val').val()
      if (this.feedbackForm.invalid) {
          return;
      }
      $('#isFeedbackModal').toggleClass('show in');
      console.log(this.feedbackForm.value);
      alert('Submitted successfully');
      this.feedbackForm.reset();
      this.submitted = false;
      $('.rating-container i').removeClass('active');
     
      this._api.updateUserDetails(userobj).subscribe((res) => {
      console.log(res,'Feedback updated');
    });
    this.closeModalWithComponent('isFeedbackModal')
    }

  // FormFeedBackData(FeedbackComment: string, FeedbackProviderName: string, FeedbackProviderPhoneNo: string, FeedbackProviderEmailID: string) {
  //   console.log(FeedbackComment + FeedbackProviderName + FeedbackProviderPhoneNo + FeedbackProviderEmailID);
  //   let userobj = this._appContext.userObj;
  //   userobj['fcomment'] = FeedbackComment;
  //   userobj['fname'] =  FeedbackProviderName;
  //   userobj['fphone'] = FeedbackProviderPhoneNo;
  //   userobj['femail'] = FeedbackProviderEmailID;
  //   userobj['frating'] = this.rating;
  //   this._api.updateUserDetails(userobj).subscribe(() => {
  //     console.log('Feedback updated');
  //   });
  // }

  // Hide Modal
  closeModalWithComponent(ModalStatusCall) {
    // Get Direction Modal handle
    if (ModalStatusCall === "isFeedbackModal") {
      // $('#isFeedbackModal').toggleClass('show in');
      this._appContext.feedbackModal = false;
    }
  }
}
