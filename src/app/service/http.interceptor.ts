import { Injectable } from "@angular/core";
import {
  HttpInterceptor,
  HttpEvent,
  HttpRequest,
  HttpHandler,
} from "@angular/common/http";
import { Observable } from "rxjs";

@Injectable()
export class APIInterceptor implements HttpInterceptor {
  intercept(
    httpRequest: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {
    console.log(httpRequest,"httpRequest")
    console.log(httpRequest?.url.includes("customer/taskInfo?ots"),"customer matching")
    let token;
    let headers = {
      //   ulmId,
      };
    // let ulmId = sessionStorage.getItem("ulm_sid");
    if(httpRequest?.url.includes("customer/taskInfo?ots") || 
      httpRequest?.url.includes("customer/updateDetails") ||
      httpRequest?.url.includes("customer/feedback")){
    }else{
    if(
      httpRequest?.url.includes("task/updateDetails") ||
      httpRequest?.url.includes("task/updateTaskDesc") ||
      httpRequest?.url.includes("task/updateCustMob") || 
      httpRequest?.url.includes("task/updateCustAddr") || 
      httpRequest?.url.includes("task/createTask") || 
      httpRequest?.url.includes("task/updateTaskStatus") ||
      httpRequest?.url.includes("tracker/updateCompany") ||
      httpRequest?.url.includes("tracker/getEventDetails") ||
      httpRequest?.url.includes("tracker/updateUserDetails") ||
      httpRequest?.url.includes("tracker/updateRider") ||
      httpRequest?.url.includes("tracker/updateEventDetails") ||
      httpRequest?.url.includes("tracker/getAllUsers")){
      token = localStorage.getItem("trackereventtoken");
    }else{
      token = localStorage.getItem("trackertoken");
    }
   
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    }
    const reqCopy = httpRequest.clone({
      setHeaders: headers,
    });
    //can set new header
    //any alteration in httpRequest can be done here
    return next.handle(reqCopy);
  }

}
