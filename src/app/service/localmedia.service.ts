import { Injectable } from '@angular/core';
import {Subject} from 'rxjs'

@Injectable({
  providedIn: 'root'
})
export class LocalmediaService {
mediaAvailable = new Subject();
  constructor() { }

  getMedia() {

    navigator.mediaDevices.getUserMedia({ audio: true, video: true }).then(async (stream: MediaStream) => {
        this.mediaAvailable.next(stream);
    });
    return this.mediaAvailable;
  }
}
