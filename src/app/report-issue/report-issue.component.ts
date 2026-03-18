import { Component, Inject, OnInit } from '@angular/core';
import { ApiService } from '../service/api.service';
import { ContextService } from '../service/context.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TrackerApiService } from '../service/tracker-api.service';
import { LoggerService } from '../service/logger/logger.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-report-issue',
  templateUrl: './report-issue.component.html',
  styleUrls: ['./report-issue.component.scss','../../assets/css/style-iw.css']
})
export class ReportIssueComponent implements OnInit {

  feedbackForm: FormGroup;
  submitted: boolean = false;
  selectedFile: File | null = null;
  loading: boolean;
  constructor(private _api: ApiService,private trackerApiService:TrackerApiService,
    private _appContext: ContextService, private formBuilder: FormBuilder,public dialogRef: MatDialogRef<ReportIssueComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,public logger:LoggerService,private toastr: ToastrService) { }


  ngOnInit() {
    //Form

    // this.feedbackForm = this.formBuilder.group({
    //   feedbackComment: ['', Validators.required],
    //   rating:['',Validators.required],
    //   feedbackFullName: ['', Validators.required],
    //   feedbackPhoneno: ['',[Validators.pattern(/^\d{10}$/)]],
    //   feedbackEmailId: ['', [Validators.required, Validators.email]],
    // });
    let phone = this.data?.phone || '';
    // Remove +91 if present
    if (phone.startsWith('+91')) {
      phone = phone.replace('+91', '');
    }
    this.feedbackForm = this.formBuilder.group({
      issue: ['', Validators.required],
      image: [null],
      // ratings: ['', Validators.required],
      name: [this.data?.name, Validators.required],
      phone: [phone ? phone:"", [Validators.pattern(/^\d{10}$/)]],
      email: [this.data?.email ? this.data?.email:"",
          [
              
              Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/)
            ]
      ]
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

    onFileChange(event: any) {
      const file = event.target.files[0];
    
      if (!file) return;
    
      const allowedTypes = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp'
      ];
    
      const maxSize = 5 * 1024 * 1024; // 5MB
    
      if (!allowedTypes.includes(file.type)) {
        this.feedbackForm.get('image')?.setErrors({ invalidType: true });
        return;
      }
    
      if (file.size > maxSize) {
        this.feedbackForm.get('image')?.setErrors({ maxSize: true });
        return;
      }
    
      this.selectedFile = file;
      this.feedbackForm.patchValue({ image: file });
      this.feedbackForm.get('image')?.updateValueAndValidity();
      console.log(this.selectedFile,"this.selectedFile")
    }
    
    FormFeedBackData() {
      this.loading = true;
      this.submitted = true;
console.log(this._appContext.currentUser)
console.log(this.feedbackForm,"this.feedbackForm")

      if (this.feedbackForm.invalid) {
        this.loading = false;
          return;
      }
      // $('#isFeedbackModal').toggleClass('show in');
      console.log(this.feedbackForm.value);

      const formData = new FormData();

      Object.keys(this.feedbackForm.value).forEach(key => {
    
        if (key === 'image') return;
    
        if (key === 'phone') {
    
          let phone = this.feedbackForm.value.phone;
    
          // Add +91 only if not already added
          if (phone && !phone.startsWith('+91')) {
            phone = '+91' + phone;
          }
    
          formData.append('phone', phone);
    
        } else {
          formData.append(key, this.feedbackForm.value[key]);
        }
    
      });
    
      if (this.selectedFile) {
        formData.append('image', this.selectedFile);
      }
    if(this.data?.type == "admin"){

    
      formData.append(
        'type',
        this._appContext?.eventData?.eventCreator ===
        this._appContext?.currentUser?.userUUID
          ? 'admin'
          : 'rider'
      );
      this.logger.info("UI","feed back request input admin/rider web",formData);
      }else{
        this.logger.info("UI","feed back request input customer web",formData);
      }
    console.log(this.feedbackForm.value,"reqfeedback")
    
    this.trackerApiService.reportissue(formData,this.data).subscribe((res:any)=>{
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
      if(this.data?.type == "admin"){
        this.logger.error("UI", "feed back error admin/rider web", err?.error);
      }else{
        this.logger.error("UI", "feed back error customer", err?.error);
      }
      
    }
    )
    
    // this.closeModalWithComponent('isReportIssueModal')
   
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
    if (ModalStatusCall === "isReportIssueModal") {
      $('#isReportIssueModal').toggleClass('show in');
      this._appContext.reportIssueModal = false;
    }
  }

}
