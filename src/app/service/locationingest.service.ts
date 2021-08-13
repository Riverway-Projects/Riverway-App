import * as io from 'socket.io-client';
import { Injectable } from '@angular/core';
import { Utility } from 'src/assets/util';
import { ContextService } from './context.service';

@Injectable({
  providedIn: 'root'
})
export class LocationingestService {
  private url;
  private socket;
  private TRACE = true;
  private LIVETRACE = false;

  constructor(private _appContext: ContextService) {
    let utility = new Utility();
    this.url = utility.getSocketUrl('astro/locdata');

    if (this._appContext.currentUser == undefined) return;

    if (this.LIVETRACE == false) return;

    this.socket = io(this.url + "?token=" + this._appContext.socketToken + "&app=TTEX&user=" + this._appContext.currentUser['userUUID']);

    this.socket.on('connect', () => {
      console.log('Location Logger Socket Connected')

    });
    this.socket.on('disconnect', (msg) => {
      console.log("Location Logger Socket disconnect called", msg);
    });


    this.socket.on('reconnecting', () => {
      console.log('Location Logger Socket Reconnecting .... ')

    });

    this.socket.on('reconnect_error', () => {
      console.log('Location Logger Socket Reconnect ERROR !')

    });

    this.socket.on('reconnect_failed', () => {
      console.log('Location Logger Socket Reconnect FAILED !!!!!')

    });
  }

  ingest(errorcode, message1, data) {
    if (this._appContext.currentUser == undefined) return;
    if (this.TRACE)

      var item = {
        logType: "location",
        log: 'webclient',
        app: 'QuickTracker',
        Appversion: '1.1',
        message: message1,
        data: data
      };

    if (this.LIVETRACE == false) return;
    //  console.log('Emitting to location logger socker', item);
    this.socket.emit('log.info', item);
  }
}
