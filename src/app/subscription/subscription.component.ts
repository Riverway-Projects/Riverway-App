import { Component, Inject, OnInit, ViewChild } from '@angular/core';
import { ContextService } from '../service/context.service';
import { TrackerApiService } from '../service/tracker-api.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Platform } from '@angular/cdk/platform';

declare var Razorpay: any;
@Component({
  selector: 'app-subscription',
  templateUrl: './subscription.component.html',
  styleUrls: ['./subscription.component.scss'],
})
export class SubscriptionComponent implements OnInit {
  userForm: FormGroup;
  planData;
  loading:boolean= false;
  constructor(public dialog: MatDialog, public _appContext?: ContextService,
    private _api?: TrackerApiService, private http?: HttpClient, private router?: Router,
    public platform?: Platform) { }

  ngOnInit() {
    console.log(this._appContext?.currentUser, "this.appContext?.currentUser")
    this._api.getSubscriptionlist().subscribe((res: any) => {
      console.log(res, "res checking")
      this.planData = res.data;
      console.log("planData")
    })


  }
  userPopup(item) {
    const dialogRef = this.dialog.open(UserDetailsPopup, {
      width: '400px !important',
      height: '400px',
      panelClass: 'user-details-popup'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        console.log('User Form Data:', item);
        // Do something with the returned data
        // this.paynow(result,item);
      }
    });

  }

  // paynow(item,price,type, planId?){

  //   const payload = {
  //     ...item,
  //     plan: type,
  //     project:"Tracker",
  //     amount: price // convert to paise
  //   };
  //     // ✅ If planId is passed, include it
  // if (planId) {
  //   payload.planId = planId;
  // }
  //   console.log(payload,"paylod req")
  //   this.http.post<any>('http://localhost:3000/dev/order', payload)
  //   .subscribe((order) => {
  //     console.log(order,"order response")
  //     const options = {
  //       key: order.key,
  //       amount: price,
  //       currency: "INR",
  //       name: "Tracker",
  //       project:"Tracker",
  //       description: type + " Subscription",
  //       order_id: order.orderId,
  //       notes: {                          // ✅ Add here
  //         project: "Tracker",
  //         plan: type,
  //         customer_email: item.email
  //       },
  //       prefill: {
  //         name: item.name,
  //         email: item.email,
  //         contact: item.mobile
  //       },
  //       handler: function (response: any) {
  //         console.log(response,"response handler")
  //         alert("Payment Success: " + response);
  //       }
  //     };

  //     const rzp = new Razorpay(options);
  //     rzp.open();
  //   });



  //   // const options: any = {
  //   //   key: 'rzp_test_RIHqJiOFqMCuDH',
  //   //   amount: 50000,
  //   //   currency: 'INR',
  //   //   name: 'Your App',
  //   //   description: 'Test Transaction',
  //   //   prefill: {
  //   //     name: "venu",
  //   //     email: "abc@gmail.com",
  //   //     contact: "9182735315"
  //   //   },
  //   //   handler: (response: any) => {
  //   //     console.log("Payment success:", response);
  //   //   }
  //   // };
  //   // const rzp1 = new (window as any).Razorpay(options);
  //   // rzp1.open();
  // }
  paynow(plan: any) {
    console.log(plan, this._appContext?.currentUser, "→ Selected item and plan");
    if(this._appContext.currentUser?.email == undefined){
      this._api.triggerVerifyEmail('show');
    }else{
      const payload = {
        ...this._appContext?.currentUser,
        project: "Tracker",
        plan: plan // send full plan object
      };
      console.log(payload, "payload checking");
  
      // Call backend Lambda to create subscription
      // http://localhost:3000
      // https://tl7ubcjzyf.execute-api.ap-south-1.amazonaws.com/dev/order
      // this.http.post<any>('https://qyhgvxwnu1.execute-api.ap-south-1.amazonaws.com/dev/order', payload)
       this._api.createOrderByLambda(payload) 
      .subscribe((response:any) => {
  
          // Free or trial plan — no payment required
          if (response?.data?.data?.paymentId == null && response?.data?.data?.status == "active") {
            alert("✅ Free or trial plan activated successfully!");
            console.log("Free plan activation:", response);
            this.router.navigate([""]);
            return;
          }
  
          // Paid subscription — open Razorpay Checkout
          const amount = Number(plan?.price) || 0;
          // const options = {
          //   key: response.key,
          //   subscription_id: response.subscriptionId, // 🔹 important for auto-debit
          //   name: "Tracker",
          //   description: `Tracker will then charge 99 every month. You can cancel your subscription anytime.`,
          //   notes: {
          //     project: "Tracker",
          //     plan: plan.name,
          //     planId: plan.razorpayPlanId,
          //     customer_email: this._appContext?.currentUser.email,
          //     description: `Tracker will then charge 99 every month. You can cancel your subscription anytime.`,
  
          //   },
          //   prefill: {
          //     name: this._appContext?.currentUser.userName,
          //     email: this._appContext?.currentUser.email,
  
  
          //   },
          //   handler: function (paymentResponse: any) {
          //     console.log("Payment Success:", paymentResponse);
          //     alert("✅ Subscription authorization successful!");
          //     // location.reload();
          //   }
          // };
  
          const options = {
            key: response.key,
            subscription_id: response.subscriptionId, // important for subscription auto-debit
            name: "Tracker",
            description:
              "ℹ To begin your subscription, a payment of ₹ 99 will be charged now. Tracker, will then charge ₹ 99 every month until 24 Sep 2125. showing like this only will need add this one You can cancel your subscription anytime.",
            notes: {
              project: "Tracker",
              plan: plan.name,
              planId: plan.razorpayPlanId,
              customer_email: this._appContext?.currentUser.email,
            },
            prefill: {
              name: this._appContext?.currentUser.userName,
              email: this._appContext?.currentUser.email,
            },
            theme: {
              color: "#3399cc",
            },
            handler: (paymentResponse: any) => {
              console.log("Payment Success:", paymentResponse);
              // setTimeout(() => {
              //   this.router.navigate([""]);
              //   // location.reload();
              // }, 10000);
              console.log(paymentResponse?.razorpay_subscription_id,"paymentResponse?.razorpay_subscription_id")
              this.pollSubscriptionStatus(paymentResponse?.razorpay_subscription_id);
            }
          };
  
  
  
  
          const rzp = new Razorpay(options);
          rzp.open();
  
        }, error => {
          console.error("Payment Error:", error);
          // alert("Something went wrong. Please try again later.");
        });
    }
    
  
  }

  pollSubscriptionStatus(subscriptionId: string, maxAttempts = 15, delayMs = 10000) {
    let attempt = 0;
  this.loading = true;
    const checkStatus = () => {
      attempt++;
      console.log(`🔁 Checking subscription status (attempt ${attempt})...`);
  //need to add tracker endpoint here
      this._api.getSubscriptionByEmail(this._appContext.currentUser?.email).subscribe({
        next: (res: any) => {
          console.log(res,subscriptionId,"subscription res checking")
          if (res?.data?.subscriptionId == subscriptionId) {
            this.loading = false;
            console.log("✅ Subscription activated via webhook:", res);
            alert("Subscription activated successfully!");
            this.router.navigate([""]);
          } else if (attempt < maxAttempts) {
            console.log("⏳ Still processing, retrying...");
            setTimeout(checkStatus, delayMs);
          } else {
            this.loading = false;
            console.warn("⚠️ Subscription still not active after waiting. Please refresh later.");
            alert("Payment received, but processing might take a few more seconds. Please refresh later.");
          }
        },
        error: (err) => {
          console.error("❌ Error fetching subscription:", err);
          if (attempt < maxAttempts) {
            setTimeout(checkStatus, delayMs);
          } else {
            alert("Something went wrong while verifying subscription.");
            this.loading = false;
          }
        }
      });
    };
  
    checkStatus();
  }
  

  cancelSubscription(item) {

    const dialogRef = this.dialog.open(CancelSubscriptionPopup, {
      width: '600px !important',
      height: '500px',
      panelClass: 'cancelSubscription-popup'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result?.type === "submit") {
        console.log('User Form Data:', item);


        const cancel = {
          subscription_id: this._appContext?.currentUser?.subscription?.subscriptionId
        }
        // this.http.post<any>('https://qyhgvxwnu1.execute-api.ap-south-1.amazonaws.com/dev/cancel-subscription', cancel)
        this._api.cancelSubscriptionByLambda(cancel)
          .subscribe((response) => {
            // console.log(response, "cancel response")
            this.router.navigate([""]);
          })
      }
    });
  }

  shareMail(){
    // const subject = `${this.EVENTNAME} - Join the Tracker`;
    // const body = `Hi,\n\nPlease join ${this.EVENTNAME} using the link below:\n\n${this.SHARE_URL}\n\nThanks,\nTracker Team`;
    const to = 'abc@gmail.com'
    if (!this.platform.ANDROID && !this.platform.IOS) {
            // window.open(`https://mail.google.com/mail/u/0/?fs=1
            // &body=${encodeURIComponent( this.SHARE_URL)}&tf=cm`);
            window.open(
              `https://mail.google.com/mail/u/0/?fs=1&tf=cm` +
              `&to=${encodeURIComponent(to)}` +
              `&subject=${encodeURIComponent('')}` +
              `&body=${encodeURIComponent('')}`
            );
            // &su=*${this.appContext.currentUser.userName}* is inviting you to join *${conferenceTopic}*
          } else if (this.platform.ANDROID || this.platform.IOS) {
            // const subject = `${this.EVENTNAME} - Join the Tracker`;
            // const body = `You are invited to join ${this.EVENTNAME}.\n\nClick the link below to join:\n${this.SHARE_URL}\n\nThanks.`;
            
            window.open(
              `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent('')}&body=${encodeURIComponent('')}`
            );
          }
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
  ) { }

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

//Cancel Subscription Popup Start

@Component({
  selector: 'cancelSubscription-popup',
  templateUrl: './cancelSubscription-popup.html',
  styleUrls: ['./subscription.component.scss', '../map/style-iw.css']
})

export class CancelSubscriptionPopup implements OnInit {
  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    private dialogRef: MatDialogRef<CancelSubscriptionPopup>
  ) { }

  ngOnInit() {

  }
  cancelSubscription() {
    this.dialogRef.close({ type: "submit", data: this.data })
  }
}