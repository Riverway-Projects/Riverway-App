import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CommonService {
  screenShareObs = new Subject();
  requestListObs = new Subject();
  approveRequestObs = new Subject();
  debugOpen = new Subject();
  hostWantsTounMuteObs = new Subject();
  leaveMeetingObs = new Subject();
  screenShareStream = new Subject();
  nextMessageAwait = new Subject();
  createUser = new Subject();
  auth = new Subject();
  feedback = new Subject();
  deleteAccount = new Subject();
  participantRename = new Subject()
  constructor() { }
}
