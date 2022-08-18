import { Component, OnInit, Output, EventEmitter } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from "@angular/forms";
import { ApiService } from '../../service/api.service';
import { ContextService } from '../../service/context.service';

@Component({
  selector: 'app-createmeeting',
  templateUrl: './createmeeting.component.html',
  styleUrls: ['./createmeeting.component.scss'],
})

export class CreatemeetingComponent implements OnInit {
  @Output() hide = new EventEmitter<any>();
  @Output() meetingData = new EventEmitter<any>();

  display: Boolean = true;
  pattern = /^[0-9a-zA-z ]/;
  isSubmitted: Boolean = false;
  isOnlyScreen = "true"
  registerForm: FormGroup;
  disableCreateButton = false
  isAgreed = this.appContext.currentUser?.isAgreed == 'true' || false;

  constructor(private api: ApiService, private appContext: ContextService, private formBuilder: FormBuilder) { }

  ngOnInit() {
    this.registerForm = this.formBuilder.group({
      meetingName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(23), Validators.pattern(/^[0-9a-zA-Z ]/)]],
    });

    this.appContext.isActiveInMeeting = true;
  }

  close() {
    this.hide.next({ hide: "true" });
  }

  // convenience getter for easy access to form fields
  get form() { return this.registerForm.controls; }

  createMeeting() {
    this.isSubmitted = true;
    let regex = new RegExp(this.pattern);
    this.disableCreateButton = true

    if (this.registerForm.value.meetingName && regex.test(this.registerForm.value.meetingName)
      && this.registerForm.value.meetingName.length > 2 && this.registerForm.value.meetingName.length < 24) {
      setTimeout(() => {
        this.api.createMeeting(this.registerForm.value.meetingName).subscribe((meetingData: any) => {
          this.api.updateMeetingDetails({ meetingUUID: meetingData.meetingData.meetingUUID, isOnlyScreen: this.isOnlyScreen.toString() })
            .subscribe(scheduleMeetingData => {
              if(meetingData.meetingData)
                meetingData.meetingData.isOnlyScreen = this.isOnlyScreen.toString()
              this.meetingData.next(meetingData);
              this.disableCreateButton = false
            })

            this.api.updateUserDetails({ ...this.appContext.currentUser, userUUID: this.appContext.currentUser.userUUID, isAgreed: this.isAgreed }).subscribe(resp => {
              this.appContext.currentUser.isAgreed = this.isAgreed.toString()
            })
        })
      }, 100);
    }
  }
}
