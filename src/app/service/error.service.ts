import { Injectable } from '@angular/core';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzMessageService } from 'ng-zorro-antd/message';

@Injectable({
  providedIn: 'root'
})
export class ErrorService {
  constructor(private modal: NzModalService, private message: NzMessageService) { }

  showErrorPopup(title, message, cb?) {
    this.modal.error({
      nzTitle: title,
      nzContent: message,
      nzOnOk: cb,
      nzOkText: 'OK'
    });
  }

  showErrorMessage (message) {
    this.message.create('error', message);
  }
}
