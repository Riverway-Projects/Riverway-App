import { Injectable, Output, EventEmitter } from '@angular/core'

@Injectable()
export class globalNotification {

  @Output() listenShowNotification: EventEmitter<boolean> = new EventEmitter();
  @Output() listenHideNotification: EventEmitter<boolean> = new EventEmitter();
  @Output() listenAcceptNotification: EventEmitter<boolean> = new EventEmitter();

  showNotification (data) {
    this.listenShowNotification.emit(data);
  }

  hideNotification () {
    this.listenHideNotification.emit();
  }

  acceptCall(data) {
    this.listenAcceptNotification.emit(data);
  }
}