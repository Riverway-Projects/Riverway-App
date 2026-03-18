import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SubscriptionService {
  subscription: any;

  private _entitlement: any = null;
  readonly entitlement$ = new BehaviorSubject<any>(null);

  get entitlement(): any {
    return this._entitlement;
  }

  set entitlement(value: any) {
    this._entitlement = value;
    this.entitlement$.next(value);
  }

  constructor() { }
}
