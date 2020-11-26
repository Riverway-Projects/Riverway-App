import { Injectable } from '@angular/core';
import { NzModalService } from 'ng-zorro-antd/modal';

@Injectable({
  providedIn: 'root'
})
export class ErrorService {
  constructor(private modal: NzModalService) { }

  showErrorPopup(title, message, cb?) {
    this.modal.error({
      nzTitle: title,
      nzContent: message,
      nzOnOk: cb,
      nzOkText: 'OK'
    });
  }
}
