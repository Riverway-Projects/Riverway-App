import { Component, Inject, OnInit } from '@angular/core';
import { ApiService } from '../service/api.service';

import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ContextService } from '../service/context.service';
import { MatDialogRef,MAT_DIALOG_DATA } from '@angular/material/dialog';
import { TrackerApiService } from '../service/tracker-api.service';
import { LoggerService } from '../service/logger/logger.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-feedback-modal',
  templateUrl: './feedback-modal.component.html',
  styleUrls: ['./feedback-modal.component.scss','../../assets/css/style-iw.css']
})
export class FeedbackModalComponent implements OnInit {
  
  feedbackForm: FormGroup;
  submitted: boolean = false;
  loading: boolean;

  constructor(private _api: ApiService,private trackerApiService:TrackerApiService,
    private _appContext: ContextService, private formBuilder: FormBuilder,public dialogRef: MatDialogRef<FeedbackModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,public logger:LoggerService,private toastr: ToastrService) { }


  ngOnInit() {
    console.log(this.data,"feedback data")
    //Form

    // this.feedbackForm = this.formBuilder.group({
    //   feedbackComment: ['', Validators.required],
    //   rating:['',Validators.required],
    //   feedbackFullName: ['', Validators.required],
    //   feedbackPhoneno: ['',[Validators.pattern(/^\d{10}$/)]],
    //   feedbackEmailId: ['', [Validators.required, Validators.email]],
    // });
  //   let phone = this.data?.phone || '';
  // // Remove +91 if present
  // if (phone.startsWith('+91')) {
  //   phone = phone.replace('+91', '');
  // }
    this.feedbackForm = this.formBuilder.group({
      review: ['', Validators.required],
      ratings: ['', Validators.required],
      // name: [this.data?.name, Validators.required],
      // phone: [phone ? phone:"", [Validators.pattern(/^\d{10}$/)]],
      // email: [this.data.email ? this.data.email:"",
      //     [
              
      //         Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/)
      //       ]
      // ]
    }
    // , {
    //   validators: this.atLeastOneContactValidator
    // }
    );
//     var rating_length;
//     //RatingJS
//     $('.rating-container i').on('click', function () {
//       $('.rating-container i').removeClass('active');
//       $(this).nextAll('i').addClass('active');
//       $(this).addClass('active');
//       rating_length = $(this).nextAll('i').length + 1;
      
//       console.log("Feedback Rating Here" + rating_length);
      
//       // this.rating = rating_length;
//       if ($(this).prevAll('i').length <= 2) {
//         $('.rating-val').text(rating_length);
//       }
//       else {
//         $('.rating-val').text(rating_length);
//       }
//     // }.bind(this));
//     });
//     this.rating = rating_length ? rating_length: 0;
// console.log(this.rating,"this.rating")
  }
  atLeastOneContactValidator(group: any) {
    const phone = group.get('phone')?.value;
    const email = group.get('email')?.value;
  
    if (!phone && !email) {
      return { contactRequired: true };
    }
  
    return null;
  }

    // convenience getter for easy access to form fields
    get f() { return this.feedbackForm.controls; }
    // getRating(val){
    //   this.rating = val;
    //   console.log(this.rating,"rating")
    // }
    FormFeedBackData() {
      this.loading = true;
      this.submitted = true;
console.log(this._appContext.currentUser)
console.log(this.feedbackForm,"this.feedbackForm")
// let userobj = this._appContext.currentuserObj;
// userobj['fcomment'] = this.feedbackForm.value.feedbackComment;
// // userobj['fname'] =  this.feedbackForm.value.feedbackFullName;
// // userobj['fphone'] = this.feedbackForm.value.feedbackPhoneno;
// // userobj['femail'] = this.feedbackForm.value.feedbackEmailId;
// userobj['frating'] = this.rating ;
// console.log(userobj,"userobj checking")
      // stop here if form is invalid $('.rating-val').val()
      if (this.feedbackForm.invalid) {
        this.loading = true;
          return;

      }
      console.log(this.feedbackForm.value);
    //   let reqfeedback = 
    //   {
    //     "ratings": this.feedbackForm.value.rating,
    //     "review": this.feedbackForm.value.feedbackComment,
    //     "type": this._appContext?.eventData?.eventCreator == this._appContext?.currentUser?.userUUID ? 'admin':'rider'
    // }
    const payload = {
      ...this.feedbackForm.value
      
    };
    if(this.data?.type == "admin"){
      payload.type = this._appContext?.eventData?.eventCreator ===
      this._appContext?.currentUser?.userUUID
        ? 'admin'
        : 'rider';
     this.logger.info("UI",`feed back request input admin/rider web`,payload);
    }else{
      this.logger.info("UI",`feed back request input customer web`,payload);
    }
    console.log(this.feedbackForm.value,"reqfeedback")
   
  
    this.trackerApiService.sendFeedBack(payload,this.data).subscribe((res:any)=>{
      this.loading = false;
      this.logger.info("UI","feed back response admin/rider web",res);
      this.toastr.info(res?.message);
      this.feedbackForm.reset();
      this.submitted = false;
      this.dialogRef.close();
    },
    err=>{
      this.loading = false;
      this.dialogRef.close();
      this.toastr.error(err?.error?.message);
      this.logger.error("UI", "feed back error admin/rider web", err?.error);
    }
    )
  
    
    
   
    //   this._api.updateUserDetails(userobj).subscribe((res) => {
    //   console.log(res,'Feedback updated');
    // });
    // this.closeModalWithComponent('isFeedbackModal')
    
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
