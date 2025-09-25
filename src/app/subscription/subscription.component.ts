import { Component, Inject, OnInit, ViewChild } from '@angular/core';
import { ContextService } from '../service/context.service';
import { TrackerApiService } from '../service/tracker-api.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { HttpClient } from '@angular/common/http';

declare var Razorpay: any;
@Component({
  selector: 'app-subscription',
  templateUrl: './subscription.component.html',
  styleUrls: ['./subscription.component.scss'],
})
export class SubscriptionComponent implements OnInit {
  userForm: FormGroup;
  constructor(public dialog: MatDialog, public _appContext?: ContextService,
    private _api?: TrackerApiService,private http?: HttpClient) { }

  ngOnInit() {
        console.log(this._appContext?.currentUser,"this.appContext?.currentUser")
        this.http.get<any>('http://localhost:5000/api/payment/orders')
        .subscribe((order) => {
console.log(order,"all orders")
        })


  }
  userPopup(price,type){
    const dialogRef = this.dialog.open(UserDetailsPopup, {
      width: '400px !important',
      height: '400px',
      panelClass: 'user-details-popup'
    });
  
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        console.log('User Form Data:', result,price,type);
        // Do something with the returned data
        this.paynow(result,price,type);
      }
    });
  
  }
  paynow(item,price,type){

    const payload = {
      ...item,
      plan: type,
      project:"Tracker",
      amount: price // convert to paise
    };
    console.log(payload,"paylod req")
    this.http.post<any>('http://localhost:5000/api/payment/create-order', payload)
    .subscribe((order) => {
      console.log(order,"order response")
      const options = {
        key: order.key,
        amount: price,
        currency: "INR",
        name: "Tracker",
        project:"Tracker",
        description: type + " Subscription",
        order_id: order.orderId,
        notes: {                          // ✅ Add here
          project: "Tracker",
          plan: type,
          customer_email: item.email
        },
        prefill: {
          name: item.name,
          email: item.email,
          contact: item.mobile
        },
        handler: function (response: any) {
          console.log(response,"response handler")
          alert("Payment Success: " + response);
        }
      };

      const rzp = new Razorpay(options);
      rzp.open();
    });



    // const options: any = {
    //   key: 'rzp_test_RIHqJiOFqMCuDH',
    //   amount: 50000,
    //   currency: 'INR',
    //   name: 'Your App',
    //   description: 'Test Transaction',
    //   prefill: {
    //     name: "venu",
    //     email: "abc@gmail.com",
    //     contact: "9182735315"
    //   },
    //   handler: (response: any) => {
    //     console.log("Payment success:", response);
    //   }
    // };
    // const rzp1 = new (window as any).Razorpay(options);
    // rzp1.open();
  }
}
//User Details Popup Start

@Component({
  selector: 'user-details',
  templateUrl: './user-details-popup.html',
  styleUrls: ['./subscription.component.scss', '../map/style-iw.css']
})

export class UserDetailsPopup implements OnInit {
  userForm: FormGroup;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    private dialogRef: MatDialogRef<UserDetailsPopup>,
    private formBuilder: FormBuilder
  ) {}

  ngOnInit() {
    this.createUserForm();
  }

  createUserForm() {
    const emailRegex: RegExp =
      /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
    const mobilePattern: RegExp = /^((\+91-?)|0)?[0-9]{10}$/;

    this.userForm = this.formBuilder.group({
      name: [null, [Validators.required]],
      email: [null, [Validators.required, Validators.pattern(emailRegex)]],
      mobile: [null, [Validators.required, Validators.pattern(mobilePattern)]]
    });
  }

  getErrorEmail() {
    const emailControl = this.userForm.get('email');
    return emailControl.hasError('required')
      ? 'Email is required'
      : emailControl.hasError('pattern')
      ? 'Not a valid email address'
      : '';
  }

  getErrorMobile() {
    const mobileControl = this.userForm.get('mobile');
    return mobileControl.hasError('required')
      ? 'Mobile is required'
      : mobileControl.hasError('pattern')
      ? 'Not a valid mobile number'
      : '';
  }

  cancelUserForm() {
    this.userForm.reset();
    this.dialogRef.close(); // Close popup
  }

  submitUserForm() {
    if (this.userForm.valid) {
      console.log('Form Submitted:', this.userForm.value);
      this.dialogRef.close(this.userForm.value); // Send data back to parent
    }
  }
}
//User Details Popup End