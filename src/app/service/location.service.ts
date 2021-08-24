import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LocationService {
  observable: any;

  constructor() {
    this.observable = new Observable(this.getCurrentPosition);
  }

  getObservable(): Observable<any> {
    return this.observable;
  }

  getCurrentPosition(observer) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        observer.next(position);
      },
      (error) => {
        observer.error(error);
      }
    );
  }
}
