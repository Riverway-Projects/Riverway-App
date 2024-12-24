import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { Utility } from 'src/assets/util';
import io from 'socket.io-client';

import { TrackerApiService } from './tracker-api.service';
import { ContextService } from './context.service';
import { LoggerService } from './logger/logger.service';

@Injectable({
  providedIn: 'root'
})

export class LocationEventService {
  private connectionStatusSubject = new BehaviorSubject<string>('disconnected');
  connectionStatus$ = this.connectionStatusSubject.asObservable();
  private url;
  private socket;
  subscribedata: any;

  panToUserSubject = new Subject<object>();
  lastSeenSubject = new Subject<string>();

  constructor(protected _appContext: ContextService, protected logger: LoggerService, protected api: TrackerApiService) {
    let utility = new Utility();
    this.url = utility.getLocationUrl('');

    console.log(this.url, this._appContext,"testing token");
    this.locationInit();
  }
 
  locationInit() {
    // this.listeners();
  }

  listeners(token,source) {
    // alert("location socket")
    let utility = new Utility();
    this.url = utility.getLocationUrl('');
    this.socket = io(this.url, {
      query: { token: token,source:source },
      transports: ['websocket'],
      upgrade: false
      // reconnection: true,
      // reconnectionDelay: 1000,
      // reconnectionDelayMax: 5000,
      // reconnectionAttempts: Infinity
    });



    // setInterval(() => {
    //   if (!this.socket.connected) {
    //     if (this.subscribedata != null) this.socket.emit('subscribe', this.subscribedata);
    //   }
    // }, 500);
  

    
    this.socket.on('disconnect', (msg) => {
      this.connectionStatusSubject.next('disconnected');
      console.log("tracker-location socket",msg)
      this.logger.debug("UI", "tracker-location socket - disconnect called", {data:this._appContext?.currentUser,msg:msg});
      
    });

    this.socket.on('connect', () => {
      this.connectionStatusSubject.next('connected');
      this.logger.debug("UI", "tracker-location Socket connected", {data:this._appContext?.currentUser});
      console.log("tracker-location socket connected")
      
      if (this.subscribedata != null) this.socket.emit('subscribe', this.subscribedata);
    });

    this.socket.on('reconnect', (res) => {
      console.log("tracker-location socket reconnect" )
      this.connectionStatusSubject.next('connected');
      this.logger.debug("UI", "socket connected", "connected");
     
    });
    this.socket.on('reconnect_attempt', (attemptNumber) => {
      this.connectionStatusSubject.next('reconnecting');
      this.logger.debug("UI", "socket reconnecting", "reconnecting");
      console.log(`Reconnecting (attempt #${attemptNumber})`);
    });

    this.socket.on('reconnect_error', () => {
      console.log("tracker-location socket error")
      this.connectionStatusSubject.next('reconnect_error');
      this.logger.debug("UI", "Socket Reconnect Error",{data:this._appContext?.currentUser});
     
    });

    this.socket.on('reconnect_failed', () => {
      console.log("tracker-location socket reconnect failed" )
      this.connectionStatusSubject.next('reconnect_failed');
      this.logger.debug("UI", "Socket Reconnect Failed",{data:this._appContext?.currentUser});

    });

    // this.socket.on('userLoc', function (data) {
    //   console.log('tracker-location Socket +++');
    // })

    this.socket.userLocationUpdatedObservers = {};

    // this.socket.on('userLoc', (location) => {
    //   // var t = new Date().getTime() - location.currentTS;
    //   console.log('Location Update from', location.userUUID, new Date().getTime() - location.currentTS + 'ms');
    //   let observer = this.socket.userLocationUpdatedObservers[location.userUUID]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
    //   if (observer) {
    //     observer.next(location);
    //   }
    // });
  }

  groupEventsSubscribe(data) {
    this.subscribedata = data;
    this.socket.emit('subscribe', data);
  }

  groupEventsUnsubscribe(data) {
    this.socket.emit('unsubscribe', data);
  }

  userEventsSubscribe(data) {
    this.subscribedata = data;
    this.socket.emit('subscribeuser', data);

  }

  userEventsUnsubscribe(data) {
    this.socket.emit('unsubscribeuser', data);
  }

  updateLocation = (location) => {
    this.logger.info("UI","[tracker location service]userLocationUpdated emit",{data:location})
    this.socket.emit('userLocationUpdated', location);
  }
  updateSocketLocation = (location) => {
    this.logger.info("UI","[tracker location service]socketLoc emit",{data:location})
    this.socket.emit('socketLoc', location);
    // this.socket.emit('userLocationUpdated',location);
  }

  userLocationUpdated = (userId) => {
    let observervable = Observable.create((observer) => {
      this.socket.userLocationUpdatedObservers[userId] = observer;
    });
    return observervable
  }
  getsocketlocation(){
    // this.socket.emit('userIdReceived',);
    return new Observable((Subscriber)=>{
      this.socket.on('locationPublished',(data:any)=>{
        Subscriber.next(data)
      })
    })
  }
  userLoc(){
    // this.socket.emit('userIdReceived',);
    return new Observable((Subscriber)=>{
      this.socket.on('userLoc',(data:any)=>{
        Subscriber.next(data)
      })
    });
  }
 
  userRoomSubscribe(userUUID) {
    return new Observable((Subscriber) => {
      this.socket.on("userLoc:" + userUUID, (data: any) => {
        data.userUUID = userUUID
        Subscriber.next(data);
      });
    });
  }
  userRoomUnSubscribe(userUUID,locationHandler){
    this.socket.off
      ('userLoc:'+ userUUID,locationHandler);
      


  }
  taskSubscribe(data) {
    // alert("task subscribe")
    console.log(data,"data check")
    // this.subscribedata = data;
    console.log(data,"event socket data")
    setTimeout(() => {
      this.socket.emit("subscribeTask", data);
    }, 500);
  }
  directionsUpdatedEmit(data) {
    console.log(data,"directions emit")
      this.socket.emit("directionsUpdated",data);
  }
  disconnect() {
    this.socket.emit("subscribeTask",{});
}
directionsOn(){
  return new Observable((Subscriber)=>{
    this.socket.on('directions',(data:any)=>{
      Subscriber.next(data)
    })
  });
}
disconnectSocket(){
  return new Observable((Subscriber)=>{
    this.socket.on('disconnected',(data:any)=>{
      Subscriber.next(data)
    })
  });
}
disconnectSocketfromclient(){
  if (!this.socket) {
    console.warn('Socket is not defined. Nothing to disconnect.');
    return;
  }
  this.socket.disconnect();
  console.log('Socket disconnected successfully.');
}
riderLocForCustomer(){
  // this.socket.emit('userIdReceived',);
  return new Observable((Subscriber)=>{
    this.socket.on('riderLoc',(data:any)=>{
      Subscriber.next(data)
    })
  });
}
}
