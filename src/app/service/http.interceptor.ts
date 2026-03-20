import { Injectable } from "@angular/core";
import {
  HttpInterceptor,
  HttpEvent,
  HttpRequest,
  HttpHandler,
  HttpErrorResponse,
  HttpClient,
} from "@angular/common/http";
import { Observable, from, of, throwError, timer } from "rxjs";
import { timeout, catchError, retryWhen, mergeMap, switchMap } from "rxjs/operators";
import { ToastrService } from "ngx-toastr";

@Injectable()
export class APIInterceptor implements HttpInterceptor {
  private retryQueue: HttpRequest<any>[] = [];
  private isOnline = navigator.onLine;
  private readonly REQUEST_TIMEOUT = 10000; // ⏳ Timeout: 10 seconds
  private readonly MAX_RETRIES = 3; // 🔄 Retry attempts
  private readonly RETRY_DELAYS = [10000, 20000, 40000]; // ⏳ Retry intervals: 2s, 4s, 8s

  constructor(private http: HttpClient, private toastr: ToastrService) {
    // Listen for internet reconnection
    // window.addEventListener('online', () => this.retryFailedRequests());
    // window.addEventListener('offline', () => this.isOnline = false);
  }
  intercept(
    httpRequest: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {
    console.log(httpRequest, "httpRequest")
    console.log(httpRequest?.url, httpRequest?.url.includes("address/pickup"), "customer matching")
    let token;
    let reqCopy;
    let headers = {
      //   ulmId,
    };
    // let ulmId = sessionStorage.getItem("ulm_sid");
    if (httpRequest?.url.includes("customer/taskInfo?ots") ||
      httpRequest?.url.includes("customer/updateDetails") ||
      httpRequest?.url.includes("customer/feedback") ||
      httpRequest?.url.includes("customer/report") ||
      httpRequest?.url.includes("oauth/google") ||
      httpRequest?.url.includes("customer/setPreferences") ||
      httpRequest?.url.includes("customer/updatePreferences") ||
      httpRequest?.url.includes("customer/getPreferences")) {
    } else {
      if (
        httpRequest?.url.includes("admin/closeTask") ||
        httpRequest?.url.includes("admin/unassignTask") ||
        httpRequest?.url.includes("address/pickup") ||
        httpRequest?.url.includes("api/tracker/address") ||
        httpRequest?.url.includes("api/gf") ||
        httpRequest?.url.includes("api/task/getEventTasks") ||
        httpRequest?.url.includes("task/updateDetails") ||
        httpRequest?.url.includes("task/updateTaskDesc") ||
        httpRequest?.url.includes("task/updateCustMob") ||
        httpRequest?.url.includes("task/updateCustAddr") ||
        httpRequest?.url.includes("task/createTask") ||
        httpRequest?.url.includes("task/assignTask") ||
        httpRequest?.url.includes("task/auditLogs?taskId") ||
        httpRequest?.url.includes("task/updateTaskStatus") ||
        httpRequest?.url.includes("tracker/updateCompany") ||
        httpRequest?.url.includes("tracker/getEventDetails") ||
        httpRequest?.url.includes("tracker/updateUserDetails") ||
        httpRequest?.url.includes("tracker/updateRider") ||
        httpRequest?.url.includes("tracker/updateEventDetails") ||
        httpRequest?.url.includes("tracker/feedback") ||
        httpRequest?.url.includes("tracker/report") ||
        httpRequest?.url.includes("task/getTasksOf") ||
        httpRequest?.url.includes("payment/subscription") ||
        httpRequest?.url.includes("tracker/getAllUsers")) {
        token = localStorage.getItem("trackereventtoken");
      } else {
        token = localStorage.getItem("trackertoken");
      }

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    }
    reqCopy = httpRequest.clone({
      setHeaders: headers,
    });
    //can set new header
    //any alteration in httpRequest can be done here
    return next.handle(reqCopy).pipe(
      timeout(this.REQUEST_TIMEOUT), // ⏳ Timeout: 10 seconds
      retryWhen((errors) =>
        errors.pipe(
          mergeMap((error, attempt) => {

            if (error instanceof HttpErrorResponse) {
              console.log(error, "error checking")
              return throwError(() => error);
            }
            if (attempt >= this.MAX_RETRIES) {
              console.error(`Request failed after ${attempt + 1} attempts:`, error);
              return throwError(() => new Error("Request failed after retries"));
            }
            console.warn(`Retrying request... Attempt ${attempt + 1}`);
            return timer(this.RETRY_DELAYS[attempt] || 5000); // ⏳ Use retry delays
          })
        )
      ),
      catchError((error: any) => {
        console.log(error, "catch error")
        if (!navigator.onLine) {
          console.warn('No internet connection. Request saved for retry:', httpRequest.url);
          // this.retryQueue.push(reqCopy);
          // this.isOnline = false;
          this.toastr.error("offline")
          return throwError(() => new Error('No internet connection'));
        }
        console.error("HTTP Error interceptor:", error);
        if (error instanceof HttpErrorResponse) {
          console.log(error, "catch error")
          return throwError(() => error);
          // this.toastr.error(error?.name)
        } else {
          // this.toastr.error("Request Timeout or Max Retries Reached.")
          console.error("Request Timeout or Max Retries Reached.");
        }

      })
    );
  }

  // private retryFailedRequests() {
  //   alert("retry")
  //   if (this.isOnline) return; // Prevent duplicate triggers

  //   console.log('Internet reconnected! Retrying failed requests...');
  //   this.isOnline = true;

  //   // Process each stored request
  //   from(this.retryQueue).pipe(
  //     switchMap((req) => this.retryRequest(req))
  //   ).subscribe({
  //     complete: () => this.retryQueue = [] // Clear queue after successful retries
  //   });
  // }

  // private retryRequest(req: HttpRequest<any>): Observable<any> {
  //   alert("retry req")
  //   console.log('Retrying request:', req.url);
  //   //return of(req); // Simulating retry, replace with actual HTTP request logic
  //   return this.http.request(req); // 🔥 Actually send the API request again
  // }

}
