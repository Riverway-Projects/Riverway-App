import { Component, OnInit, Output, EventEmitter } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from "@angular/forms";
import { ApiService } from '../../service/api.service';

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
  isOnlyScreen: Boolean = false;
  registerForm: FormGroup;

  constructor(private api: ApiService, private formBuilder: FormBuilder) { }

  ngOnInit() {
    this.registerForm = this.formBuilder.group({
      meetingName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(23), Validators.pattern(/^[0-9a-zA-Z ]/)]],
    });
  }

  close() {
    this.hide.next({ hide: "true" });
  }

  // convenience getter for easy access to form fields
  get form() { return this.registerForm.controls; }

  createMeeting() {
    this.isSubmitted = true;
    let regex = new RegExp(this.pattern);

    if (this.registerForm.value.meetingName && regex.test(this.registerForm.value.meetingName)
      && this.registerForm.value.meetingName.length > 2 && this.registerForm.value.meetingName.length < 24) {
      this.api.createMeeting(this.registerForm.value.meetingName).subscribe((meetingData: any) => {
        this.api.updateMeetingDetails({ meetingUUID: meetingData.meetingData.meetingUUID, isOnlyScreen: this.isOnlyScreen.toString() })
          .subscribe(scheduleMeetingData => {
            if(meetingData.meetingData)
              meetingData.meetingData.isOnlyScreen = this.isOnlyScreen.toString()
            this.meetingData.next(meetingData);
          })
      })
    }
  }
}
