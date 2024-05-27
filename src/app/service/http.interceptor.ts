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
    // let ulmId = sessionStorage.getItem("ulm_sid");
    const token = localStorage.getItem("trackertoken");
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
