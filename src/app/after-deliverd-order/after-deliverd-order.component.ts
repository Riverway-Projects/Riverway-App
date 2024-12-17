import { Component, Input, OnInit, } from '@angular/core';
import { TrackerApiService } from '../service/tracker-api.service';
import { PlatformLocation } from '@angular/common';


import { Pipe, PipeTransform } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { LoggerService } from '../service/logger/logger.service';

// @Pipe({
//   name: 'customDate'
// })
// export class CustomDatePipe implements PipeTransform {

//   transform(value: number, format: string = 'YYYY-MM-DD HH:mm:ss'): string {
//     const date = new Date(value);
//     const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' };
//     return new Intl.DateTimeFormat('en-US', options).format(date);
//   }
// }

@Component({
  selector: 'app-after-deliverd-order',
  templateUrl: './after-deliverd-order.component.html',
  styleUrls: ['./after-deliverd-order.component.scss'],
})
export class AfterDeliverdOrderComponent implements OnInit {
@Input() type; 
@Input()headerCompanyData;
currentUrl: string = '';
cleanUrl: string = '';


  constructor(private pLocation: PlatformLocation,private _api?: TrackerApiService,
    private toastr?: ToastrService,  private _logger?: LoggerService,
  ) { }

  ngOnInit() {
      // Use window.location to get the full URL
      const currentUrl = window.location.href;
      // Parse the URL using the URL object to easily manipulate it
      const url = new URL(currentUrl);
      // Use the pathname (without query params) and combine it with the origin
      // this.cleanUrl = `${url.origin}${url.pathname}`;
      this.cleanUrl = `${url.origin}`; 
      
    this._api.getTaskOtsDetailsForCustomer(this.headerCompanyData?.task?.ots).subscribe((res:any)=>{
      console.log(res,"res ots")
     this.headerCompanyData = res;
    },error1=>{
      console.log(error1?.error?.message,"error1");
    this.toastr.error(error1?.error?.message);
    this._logger.error("UI","customer side getotsdetails",error1?.error)
    })
    // console.log(this.headerCompanyData, "customer view data checking")
  }
}
