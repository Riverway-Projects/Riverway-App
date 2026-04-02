import { Component, Inject, OnInit, ViewChild } from "@angular/core";
import { ContextService } from "../service/context.service";
import { TrackerApiService } from "../service/tracker-api.service";
import { ApiService } from "../service/api.service";
import { LoggerService } from "./../service/logger/logger.service";
import { FormBuilder, FormGroup, Validators } from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from "@angular/material/dialog";
import { HttpClient } from "@angular/common/http";
import { Router } from "@angular/router";
import { Platform } from "@angular/cdk/platform";

declare var Razorpay: any;
@Component({
  selector: "app-subscription",
  templateUrl: "./subscription.component.html",
  styleUrls: ["./subscription.component.scss"],
})
export class SubscriptionComponent implements OnInit {
  userForm: FormGroup;
  planData;
  loading: boolean = false;
  plansLoading = true;
  ctaLoading: string | null = null;
  pendingPlan: any = null;
  showFreeConfirm = false;
  successBanner = { visible: false, message: "" };
  successRedirectPending = false;
  constructor(
    public dialog: MatDialog,
    public _appContext?: ContextService,
    private _api?: TrackerApiService,
    private api?: ApiService,
    private logger?: LoggerService,
    private http?: HttpClient,
    private router?: Router,
    public platform?: Platform,
  ) {}

  ngOnInit() {
    console.log(this._appContext?.currentUser, "this.appContext?.currentUser");
    this._api.getSubscriptionlist().subscribe({
      next: (res: any) => {
        console.log(res, "res checking");
        this.planData = res.data;
        this.planData = this.planData.sort((a, b) => a.order - b.order);
        this.plansLoading = false;
      },
      error: (err) => {
        console.error("Failed to load plans", err);
        this.plansLoading = false;
      },
    });
  }
  userPopup(item) {
    const dialogRef = this.dialog.open(UserDetailsPopup, {
      width: "400px !important",
      height: "400px",
      panelClass: "user-details-popup",
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        console.log("User Form Data:", item);
        // Do something with the returned data
        // this.paynow(result,item);
      }
    });
  }

  paynow(plan: any, confirmed: boolean = false) {
    this.logger?.info("Subscription", "User initiated subscription change", {
      planId: plan?.id,
      planName: plan?.name,
      userEmail: this._appContext?.currentUser?.email,
    });

    console.log(
      plan,
      this._appContext?.currentUser,
      "→ Selected item and plan",
    );

    if (this._appContext?.currentUser?.email === undefined && this._appContext?.currentUser?.phone === undefined) {
      this.logger?.info("Subscription", "User not registered.", {
        planId: plan?.id,
        planName: plan?.name,
        userEmail: this._appContext?.currentUser?.email,
      });

      this._api.triggerVerifyEmail("show");
      return;
    }

    // Free/trial confirmation before activating
    if (
      (plan?.price === 0 || plan?.name?.toLowerCase().includes("free")) &&
      !confirmed
    ) {
      this.logger?.info("Subscription", "Confirm free plan.", {
        planId: plan?.id,
        planName: plan?.name,
        userEmail: this._appContext?.currentUser?.email,
      });

      this.pendingPlan = plan;
      this.showFreeConfirm = true;
      return;
    }

    this.ctaLoading = plan?.name;
    this.loading = true;

    const payload = {
      planId: plan.id,
      rpPlanId: plan.razorpayPlanId,
    };

    console.log(payload, "payload checking");

    this._api.createOrderByLambda(payload).subscribe({
      next: (response: any) => {
        console.log("css", response);

        // Free or trial plan — no payment required
        if (plan.id == "free" && response?.status == "success") {
          this.loading = false;
          this.ctaLoading = null;
          this.successBanner = {
            visible: true,
            message: response.message || "Free plan activated successfully!",
          };
          this.successRedirectPending = true;

          this.logger?.info("Subscription", "Labmda: Created free plan order", {
            planId: plan?.id,
            planName: plan?.name,
            userEmail: this._appContext?.currentUser?.email,
          });
          return;
        }

        if (plan.id != "free") {
          this.logger?.info(
            "Subscription",
            `Labmda: Created ${plan?.id} plan order`,
            {
              planId: plan?.id,
              planName: plan?.name,
              userEmail: this._appContext?.currentUser?.email,
              subscription_id: response.subscriptionId,
              key: response.key,
            },
          );
        }

        const options = {
          key: response.key,
          subscription_id: response.subscriptionId,
          name: "Tracker",
          description: `A payment of ₹${plan.price} will be charged now. Tracker, will then charge ₹${plan.price} every month. You can cancel your subscription anytime.`,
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
            console.log(
              paymentResponse?.razorpay_subscription_id,
              "paymentResponse?.razorpay_subscription_id",
            );
            this.ctaLoading = null;
            // this.loading = false;
            this.pollSubscriptionStatus(
              paymentResponse?.razorpay_subscription_id,
            );

            this.logger?.info("Subscription", `Razorpay: payment success`, {
              planId: plan?.id,
              planName: plan?.name,
              userEmail: this._appContext?.currentUser?.email,
              subscription_id: paymentResponse.razorpay_subscription_id,
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
            });
          },

          modal: {
            ondismiss: () => {
              console.log("Payment popup closed by user");
              this.loading = false;
              this.ctaLoading = null;

              this.logger?.info("Subscription", `Razorpay: Dialog closed`, {
                planId: plan?.id,
                planName: plan?.name,
                userEmail: this._appContext?.currentUser?.email,
                subscription_id: response.subscriptionId,
                key: response.key,
              });
            },
          },
        };

        const rzp = new Razorpay(options);
        rzp.open();

        this.logger?.info("Subscription", `Razorpay: Dialog opened`, {
          planId: plan?.id,
          planName: plan?.name,
          userEmail: this._appContext?.currentUser?.email,
          subscription_id: response.subscriptionId,
          key: response.key,
        });
        // this.loading = false;
        this.ctaLoading = null;
      },
      error: (error) => {
        this.logger?.info("Subscription", `Lambda: Error creating order`, {
          planId: plan?.id,
          planName: plan?.name,
          userEmail: this._appContext?.currentUser?.email,
          error: error?.message || "Unknown error",
        });

        console.error("Payment Error:", error);
        this.loading = false;
        this.ctaLoading = null;
      },
    });
  }

  pollSubscriptionStatus(
    subscriptionId: string,
    maxAttempts = 5,
    delayMs = 10000,
  ) {
    let attempt = 0;
    this.loading = true;
    const checkStatus = () => {
      attempt++;
      console.log(`🔁 Checking subscription status (attempt ${attempt})...`);
      //need to add tracker endpoint here
      this.api
        .getSubscription()
        .subscribe({
          next: (res: any) => {
            console.log(
              res,
              subscriptionId,
              res?.data?.subscription?.RPSubId,
              "subscription res checking",
            );
            if (res?.data?.subscription?.RPSubId == subscriptionId) {
              this.loading = false;
              console.log("✅ Subscription activated via webhook:", res);
              this.successBanner = {
                visible: true,
                message: "Subscription activated successfully!",
              };
              this.successRedirectPending = true;
            } else if (attempt < maxAttempts) {
              console.log("⏳ Still processing, retrying...");
              setTimeout(checkStatus, delayMs);
            } else {
              this.loading = false;
              this.successBanner = {
                visible: true,
                message:
                  "Activation is processing — please refresh in a few seconds.",
              };
            }
          },
          error: (err) => {
            console.error("❌ Error fetching subscription:", err);
            if (attempt < maxAttempts) {
              setTimeout(checkStatus, delayMs);
            } else {
              this.successBanner = {
                visible: true,
                message: "Something went wrong while verifying subscription.",
              };
              this.loading = false;
            }
          },
        });
    };

    checkStatus();
  }

  cancelSubscription(item) {
    const dialogRef = this.dialog.open(CancelSubscriptionPopup, {
      width: "600px !important",
      height: "500px",
      panelClass: "cancelSubscription-popup",
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result?.type === "submit") {
        console.log("User Form Data:", item);

        const cancel = {
          subscription_id:
            this._appContext?.currentUser?.subscription?.subscriptionId,
        };
        // this.http.post<any>('https://qyhgvxwnu1.execute-api.ap-south-1.amazonaws.com/dev/cancel-subscription', cancel)
        this._api.cancelSubscriptionByLambda(cancel).subscribe((response) => {
          // console.log(response, "cancel response")
          this.router.navigate([""]);
        });
      }
    });
  }

  shareMail() {
    // const subject = `${this.EVENTNAME} - Join the Tracker`;
    // const body = `Hi,\n\nPlease join ${this.EVENTNAME} using the link below:\n\n${this.SHARE_URL}\n\nThanks,\nTracker Team`;
    const to = "abc@gmail.com";
    if (!this.platform.ANDROID && !this.platform.IOS) {
      // window.open(`https://mail.google.com/mail/u/0/?fs=1
      // &body=${encodeURIComponent( this.SHARE_URL)}&tf=cm`);
      window.open(
        `https://mail.google.com/mail/u/0/?fs=1&tf=cm` +
          `&to=${encodeURIComponent(to)}` +
          `&subject=${encodeURIComponent("")}` +
          `&body=${encodeURIComponent("")}`,
      );
      // &su=*${this.appContext.currentUser.userName}* is inviting you to join *${conferenceTopic}*
    } else if (this.platform.ANDROID || this.platform.IOS) {
      // const subject = `${this.EVENTNAME} - Join the Tracker`;
      // const body = `You are invited to join ${this.EVENTNAME}.\n\nClick the link below to join:\n${this.SHARE_URL}\n\nThanks.`;

      window.open(
        `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent("")}&body=${encodeURIComponent("")}`,
      );
    }
  }

  confirmFreeTrial() {
    if (!this.pendingPlan) return;
    const plan = this.pendingPlan;
    this.showFreeConfirm = false;
    this.paynow(plan, true);
  }

  dismissFreeTrial() {
    this.showFreeConfirm = false;
    this.pendingPlan = null;
  }

  dismissSuccess() {
    this.successBanner = { visible: false, message: "" };
    if (this.successRedirectPending) {
      this.successRedirectPending = false;
      this.router.navigate([""]);
    }
  }
}
//User Details Popup Start

@Component({
  selector: "user-details",
  templateUrl: "./user-details-popup.html",
  styleUrls: ["./subscription.component.scss", "../map/style-iw.css"],
})
export class UserDetailsPopup implements OnInit {
  userForm: FormGroup;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    private dialogRef: MatDialogRef<UserDetailsPopup>,
    private formBuilder: FormBuilder,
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
      mobile: [null, [Validators.required, Validators.pattern(mobilePattern)]],
    });
  }

  getErrorEmail() {
    const emailControl = this.userForm.get("email");
    return emailControl.hasError("required")
      ? "Email is required"
      : emailControl.hasError("pattern")
        ? "Not a valid email address"
        : "";
  }

  getErrorMobile() {
    const mobileControl = this.userForm.get("mobile");
    return mobileControl.hasError("required")
      ? "Mobile is required"
      : mobileControl.hasError("pattern")
        ? "Not a valid mobile number"
        : "";
  }

  cancelUserForm() {
    this.userForm.reset();
    this.dialogRef.close(); // Close popup
  }

  submitUserForm() {
    if (this.userForm.valid) {
      console.log("Form Submitted:", this.userForm.value);
      this.dialogRef.close(this.userForm.value); // Send data back to parent
    }
  }
}
//User Details Popup End

//Cancel Subscription Popup Start

@Component({
  selector: "cancelSubscription-popup",
  templateUrl: "./cancelSubscription-popup.html",
  styleUrls: ["./subscription.component.scss", "../map/style-iw.css"],
})
export class CancelSubscriptionPopup implements OnInit {
  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    private dialogRef: MatDialogRef<CancelSubscriptionPopup>,
  ) {}

  ngOnInit() {}
  cancelSubscription() {
    this.dialogRef.close({ type: "submit", data: this.data });
  }
}
