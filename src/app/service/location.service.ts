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

  getObservable(): Observable<Position> {
    return this.observable;
  }

  getCurrentPosition(observer) {
    navigator.geolocation.getCurrentPosition(
      (position: Position) => {
        observer.next(position);
      },
      (error: PositionError) => {
        observer.error(error);
      }
    );
  }
}
