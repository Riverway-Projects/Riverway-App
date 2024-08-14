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
    console.log(httpRequest?.url.includes("task/createTask"),"matching")
    let token;
    // let ulmId = sessionStorage.getItem("ulm_sid");
    if(httpRequest?.url.includes("task/createTask") || 
      httpRequest?.url.includes("task/updateTaskStatus") ||
      httpRequest?.url.includes("tracker/updateCompany") ||
      httpRequest?.url.includes("tracker/getEventDetails")){
      token = localStorage.getItem("trackereventtoken");
    }else{
      token = localStorage.getItem("trackertoken");
    }
   
    let headers = {
    //   ulmId,
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const reqCopy = httpRequest.clone({
      setHeaders: headers,
    });
    //can set new header
    //any alteration in httpRequest can be done here
    return next.handle(reqCopy);
  }
}
