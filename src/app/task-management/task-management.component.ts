import { Component, OnInit } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ApiService } from '../service/api.service';
import { TrackerApiService } from '../service/tracker-api.service';
import { ContextService } from '../service/context.service';
import {MatButtonModule} from '@angular/material/button';
// import { Observable, interval } from 'rxjs';
@Component({
  selector: 'app-task-management',
  templateUrl: './task-management.component.html',
  styleUrls: ['./task-management.component.scss'],
  
})
export class TaskManagementComponent implements OnInit {
  assignTaskForm: FormGroup;
  selectedTaskForm: FormGroup;
  currentAddres ={addr:null,lat:null,lon:null};
  currentTaskId;
  emailForm: FormGroup;
  mobileForm: FormGroup;
  toppings = new FormControl('');
  taskAssignupdateShow:boolean = false;
  panelOpenState:boolean = true;
  constructor(private toastr: ToastrService,public _appContext?: ContextService,private apiService?:ApiService,
    private _api?: TrackerApiService, private formBuilder?: FormBuilder) { }

  ngOnInit() {

    console.log(this._appContext,"app")
    this.taskAssignForm();
  }
  toppingList: string[] = ['Select All', 'Samee Shaik', 'Venugopal', 'Manoj',];
  taskAssignForm(){
    let emailregex: RegExp = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
    let mobNumberPattern: RegExp = /^((\\+91-?)|0)?[0-9]{10}$/
    let sta = {title:"assigned",id:0}
    this.selectedTaskForm = this.formBuilder.group({
      'selectedStatus':       [null,[Validators.required]],
    });
    this.selectedTaskForm.get('selectedStatus').setValue(sta)
    this.assignTaskForm = this.formBuilder.group({
      'email':       [null,[Validators.required, Validators.pattern(emailregex)]],
      'mobile':      [null, [Validators.required, Validators.pattern(mobNumberPattern)]],
      'address':     [null, [Validators.required]],
      'orderId':     [null, [Validators.required]],
      'custName':    [null, [Validators.required]],
      'description': [null, [Validators.required]]
   });
  }
  getTaskAssignErrorEmail() {
    return this.assignTaskForm.get('email').hasError('required') ? 'Email is required' :
      this.assignTaskForm.get('email').hasError('pattern') ? 'Not a valid emailaddress' :
     '';
  }
  getTaskAssignErrorMobile() {
    return this.assignTaskForm.get('mobile').hasError('required') ? 'Mobile is required' :
      this.assignTaskForm.get('mobile').hasError('pattern') ? 'Not a valid mobile number' :
     '';
  }
  addTaskAssign(item){
    console.log(this.assignTaskForm.value,"task data");
    let userUUID = item.userUUID.split(':')[1];
    // this.getGeoLocation(this.assignTaskForm.value.address).subscribe(res=>{
      // console.log(res.lat(),res.lng(),"address res")
      let data= {"task" : {
        "orderId": this.assignTaskForm.value.orderId,
        "taskerId": userUUID,
        "custName":this.assignTaskForm.value.custName,
        "custEmail":this.assignTaskForm.value.email,
        "custMob" : this.assignTaskForm.value.mobile,
        "custAddr" : this.currentAddres,
        // { "addr":this.assignTaskForm.value.address, "lat": res.lat(), "lon":res.lng()},
        "description" : this.assignTaskForm.value.description
    }
    }
    console.log(data,"final task data")
    // this._api.createTaskAssign(data).subscribe((res:any)=>{
    //   console.log(res,"task assign from api")
    //   this.toastr.info(res?.message);
    // },
    // err=>{
    //   console.log(err,"eror")
    //   this.toastr.error(err?.error?.message);
    // }
    // )

    // })
  
  
  }
  getErrorEmail() {
    return this.emailForm.get('email').hasError('required') ? 'Email is required' :
      this.emailForm.get('email').hasError('pattern') ? 'Not a valid emailaddress' :
     '';
  }
 
 
  getErrorMobile() {
    return this.mobileForm.get('mobile').hasError('required') ? 'Mobile is required' :
      this.mobileForm.get('mobile').hasError('pattern') ? 'Not a valid mobile number' :
     '';
  }
  handleAddressChange(address: any) {
    // console.log(address,"address")
    // this.userAddress = address.formatted_address
    // this.userLatitude = address.geometry.location.lat()
    // this.userLongitude = address.geometry.location.lng()
  }
}
