import { Component, OnInit } from '@angular/core';
import { Input, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-host-approval',
  templateUrl: './host-approval.component.html',
  styleUrls: ['./host-approval.component.scss'],
})

export class HostApprovalComponent implements OnInit {
  @Input() host: any
  @Input() meeting: any;
  @Input() showRequests: Boolean;
  @Output() hide = new EventEmitter<any>();

  requestsListLength = 0;
  requestsList = [];

  constructor() { }

  ngOnInit() {
    console.log(" Host enabled ..", this.host)
  }

  async ngAfterViewInit() {
    let requests = await this.host.getRequests();
    this.requestsList = requests['data'];
    this.requestsListLength = this.requestsList.length;
    console.log("request in host component....", this.requestsList, this.requestsList.length);

    this.host.joinReqListener().subscribe((data) => {
      this.requestsList = data['data'];
      console.log("request in host component....", this.requestsList, this.requestsList.length);
      this.requestsListLength = this.requestsList.length;
    })
  }

  async approveRequest(key, value) {
    let requests = await this.host.approveRequest(key, value);
    // approve request sends approve request, also returns fresh list of pending approvals.
    this.requestsList = requests['data'];
    this.requestsListLength = this.requestsList.length;
    console.log("request in host component....", this.requestsList, this.requestsList.length);
  }

  close() {
    this.hide.next();
  }

}
