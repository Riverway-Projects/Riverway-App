import { Component, OnInit } from '@angular/core';
import {Input,Output,EventEmitter} from '@angular/core';
@Component({
  selector: 'app-host-approval',
  templateUrl: './host-approval.component.html',
  styleUrls: ['./host-approval.component.scss'],
})
export class HostApprovalComponent implements OnInit {
@Input() host:any
@Input() meeting:any;
requestsListLength=0;
requestsList= [];
showRequests = false;
  constructor() { }

  ngOnInit() {

    console.log(" Host enabled ..")
  }
  async ngAfterViewInit() {
    let requests = await this.host.getRequests();
    console.log("request in host component....",requests);
  }

  approveRequest(key,value) {

  }

}
