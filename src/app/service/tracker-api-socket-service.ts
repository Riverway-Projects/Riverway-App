import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
// import * as io from 'socket.io-client';
import io from 'socket.io-client';
import { Observable, Subscriber } from 'rxjs';
import { Utility } from 'src/assets/util';
import { LoggerService } from './logger/logger.service';
import { ContextService } from './context.service';

@Injectable({
  providedIn: 'root'
})
export class TrackerApiSocketService {
    private url;
    private socket;

  constructor(public http:HttpClient,private logger:LoggerService,public appContext: ContextService) { 
    let utility = new Utility();
    this.url = utility.getTrackerApiSocketUrl('');
  }
  trackerApiSocketServiceinit(token) {
    // alert("in it")
    //testing start
    // this.socket1 = io('https://elpislocationservice.herokuapp.com/', { transports : ['websocket']});
    // this.socket1 = io({
    //   path: 'http://localhost:3000/',
    //   forceNew: true,
    //   reconnectionAttempts: 3,
    //   timeout: 2000,
    //   transports: [
    //     'websocket'
    //   ]
    // });
    // this.socket1.on("disconnect", (msg:any) => {
    //   console.log("tracker users Socket1 disconnect called", msg);
    //   //if(this.connected == true)
   
    // });

    // this.socket1.on("reconnecting", () => {
    //   console.log("tracker users Socket1 Reconnecting .... ");
    //   ;
    // });

    // this.socket1.on("reconnect_error", () => {
    //   console.log("tracker users Socket1 Reconnect ERROR !");
    // });

    // this.socket1.on("reconnect_failed", () => {
    //   console.log("tracker users Socket1 Reconnect FAILED !!!!!");
    // });

    // this.socket1.on("connect", () => { 
    //   console.log("tracker users Socket1 Connected");
     
    // });


    //testing end
   
    this.socket = io(this.url, {
        query: { token: token },
        transports: ['websocket'],
        upgrade: false
        // reconnection: true,
        // reconnectionDelay: 1000,
        // reconnectionDelayMax: 5000,
        // reconnectionAttempts: Infinity
      });
    this.socket.on("disconnect", (msg:any) => {
      console.log("tracker api Socket new disconnect called", msg);
      this.logger.error("UI","tracker api Socket new disconnect called",{data:this.appContext?.currentUser,msg:msg});
      //if(this.connected == true)
   
    });

    this.socket.on("reconnecting", () => {
      console.log("tracker api Socket new Reconnecting .... ");
      this.logger.error("UI","tracker api Socket new Reconnecting .... ",{data:this.appContext?.currentUser});
      ;
    });

    this.socket.on("reconnect_error", () => {
      console.log("tracker api Socket new Reconnect ERROR !");
      this.logger.error("UI","tracker api Socket new Reconnect ERROR ! ",{data:this.appContext?.currentUser});
    });

    this.socket.on("reconnect_failed", () => {
      console.log("tracker api Socket new Reconnect FAILED !!!!!");
      this.logger.error("UI","tracker api Socket new Reconnect FAILED !!!!! ",{data:this.appContext?.currentUser});
    });

    this.socket.on("connect", () => {
      console.log("tracker api Socket new Connected");
      this.logger.info("UI","tracker api Socket new Connected ",{data:this.appContext?.currentUser});
    });
    this.socket.on('sendUserLocation', (location:any) => {
      console.log(location,"tracker  new location")
      // alert("socket enter")
        // let observer = this.socket.fenceEnter[location.ownerId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
        // if (observer) {
        //   this.logger.debug("Fascade", 'fenceEnter', { user: this.appContext.currentUser, location: location });
        //   observer.next(location);
        // }
      });
  
  // return sub;
    // return this.http.get('https://jsonplaceholder.typicode.com/posts');
    // }
   
   
  }
  userAddedToGroup(){
    // this.socket.emit('userIdReceived',);
    return new Observable((Subscriber)=>{
      this.socket.on('UserAddedcl',(data:any)=>{
        Subscriber.next(data)
      })
    })
  }
}
