import { Component, OnInit } from '@angular/core';
import { ApiService } from '../service/api.service';
import { ContextService } from '../service/context.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-report-issue',
  templateUrl: './report-issue.component.html',
  styleUrls: ['./report-issue.component.css','../../assets/css/style-iw.css']
})
export class ReportIssueComponent implements OnInit {

  ReportIssueForm: FormGroup;
  reportSubmitted: boolean = false;

  constructor(private _api: ApiService,
    private _appContext: ContextService, private formBuilder: FormBuilder) { }

  ngOnInit() {

    //Form
    this.ReportIssueForm = this.formBuilder.group({
      ReportIssueComment: ['', Validators.required],
      ReportIssueFullName: ['', Validators.required],
      ReportIssuePhoneno: ['', Validators.required],
      ReportIssueEmailId: ['', [Validators.required, Validators.email]]
    });


    var uploadField = document.getElementById("file");
    uploadField.onchange = function() {
      var sizee = (<HTMLInputElement>document.getElementById("file")).files[0].size;
        if(sizee > 5242880){
          alert("File size exceeds 5 MB");
          (<HTMLInputElement>document.getElementById("file")).value = "";
        };
    };


    //ngoninit end here
  }

  // convenience getter for easy access to form fields
  get f1() { return this.ReportIssueForm.controls; }

  // Submit data fun
  FormreportIssueData() {
    this.reportSubmitted = true;
    // stop here if form is invalid
    if (this.ReportIssueForm.invalid) {
        return;
    }
    $('#isreportIssueModal').toggleClass('show in');
    console.log(this.ReportIssueForm.value);
    alert('Reported successfully');
    this.ReportIssueForm.reset();
    (<HTMLInputElement>document.getElementById("file")).value = "";
    this.reportSubmitted = false;
  }

  // Hide Modal
  closeModalWithComponent(ModalStatusCall) {
    // Get Direction Modal handle
    if (ModalStatusCall === "isReportIssueModal") {
      // $('#isReportIssueModal').toggleClass('show in');
      this._appContext.reportIssueModal = false;
    }
  }

}
