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
@Input() showRequests:Boolean;
requestsListLength=0;
requestsList= [];

  constructor() { }

  ngOnInit() {

    console.log(" Host enabled ..",this.host)
  }
  async ngAfterViewInit() {
    let requests = await this.host.getRequests();
    this.requestsList = requests['data'];
    console.log("request in host component....",this.requestsList);
    console.log("request length",this.requestsList.length);
    this.requestsListLength = this.requestsList.length;
    this.host.joinReqListener().subscribe((data)=> {
      this.requestsList = data['data'];
      console.log("request in host component....",this.requestsList);
      console.log("request length",this.requestsList.length);
      this.requestsListLength = this.requestsList.length;
    })
  }

  approveRequest(key,value) {
   this.host.approveRequest(key,value);
  }

}
