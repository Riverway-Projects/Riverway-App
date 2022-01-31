import { Component } from '@angular/core';
import { Input, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-host-approval',
  templateUrl: './host-approval.component.html',
  styleUrls: ['./host-approval.component.scss'],
})

export class HostApprovalComponent {
  @Input() meetingFacade: any;
  @Output() hide = new EventEmitter<boolean>();

  constructor() { }

  close() {
    this.hide.emit(true);
  }

}
