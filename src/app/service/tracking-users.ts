import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
// import * as io from 'socket.io-client';
import io from 'socket.io-client';
import { Observable, Subscriber } from 'rxjs';
import { LoggerService } from './logger/logger.service';
import { ContextService } from './context.service';

@Injectable({
  providedIn: 'root'
})
export class TrackingUsersService {
  public socket: any;
  public socket1: any;

  constructor(public http:HttpClient,private logger:LoggerService,private appcontext:ContextService) { 
    this.init();
  }
  init() {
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
   
    this.socket = io('https://locservice.onrender.com/', { transports : ['websocket'] });
    this.socket.on("disconnect", (msg:any) => {
      console.log("tracker users Socket disconnect called", msg);
      this.logger.error("UI","tracker users Socket disconnect called",{data:this.appcontext?.currentUser,msg:msg});
      //if(this.connected == true)
   
    });

    this.socket.on("reconnecting", () => {
      console.log("tracker users Socket Reconnecting .... ");
      this.logger.error("UI","tracker users Socket Reconnecting .... ",{data:this.appcontext?.currentUser});
      
    });

    this.socket.on("reconnect_error", () => {
      console.log("tracker users Socket Reconnect ERROR !");
      this.logger.error("UI","tracker users Socket Reconnect ERROR !",{data:this.appcontext?.currentUser});
    });

    this.socket.on("reconnect_failed", () => {
      console.log("tracker users Socket Reconnect FAILED !!!!!");
      this.logger.error("UI","tracker users Socket Reconnect FAILED !!!!!",{data:this.appcontext?.currentUser});
    });

    this.socket.on("connect", () => {
      console.log("tracker users Socket Connected");
      this.logger.error("UI","tracker users Socket Connected",{data:this.appcontext?.currentUser});
     
    });
    this.socket.on('sendUserLocation', (location:any) => {
      console.log(location,"tracker users location")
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
  listen(){
    // this.socket.emit('userIdReceived',);
    return new Observable((Subscriber)=>{
      this.socket.on('sendUserLocationFromMobile',(data:any)=>{
        Subscriber.next(data)
      })
    })
  }
  emit(eventname:any,data:any){
    this.socket.emit(eventname,data);
  }
  sendLoc(id:any){
    this.socket.emit('userIdReceived',id);
  }
  
  getLoc(){
    this.socket.on('sendUserLocation', (location:any) => {
      console.log(location,"tracker users location")
      // alert("socket enter")
        let observer = location; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
        // if (observer) {
        //   this.logger.debug("Fascade", 'fenceEnter', { user: this.appContext.currentUser, location: location });
          observer.next(location);
        // }
        return observer;
      });
  
  
    
  }
  getData(){
    return this.http.get('https://jsonplaceholder.typicode.com/posts');
  }
  getID(id:any){
    return this.http.get(`https://jsonplaceholder.typicode.com/posts/${id}`);
  }

  sendGfList(data){
    console.log(data,"data in socket sendgflist");
    this.logger.info("UI","[tracking users] getgflist emit",{data:data})
    this.socket.emit('getgflist',data);
  }
//changed to single emit
  browserlocationPublished(data){
    console.log(data,"send the browser location")
    // this.socket.emit('userIdReceived',);
    //change the event name to single emiting location streaming
    this.logger.info("UI","[tracking users] userLocationUpdated emit",{data:data})
    this.socket.emit('userLocationUpdated',data);
  }
  receivingLocationFromSocket(){
    return new Observable((Subscriber)=>{
      this.socket.on('sendUserLocation',(data:any)=>{
        console.log(data,"location data check from socket")
        Subscriber.next(data)
      })
    })
  }
  trackFromUpdated(data){
    console.log(data,"data track from updated socket")
    this.logger.info("UI","[tracking users] trackFromUpdated emit",{data:data})
    this.socket.emit('trackFromUpdated',data);
  }
  sendUserLocationFromBrowser(){
    // this.socket.emit('userIdReceived',);
    return new Observable((Subscriber)=>{
      this.socket.on('sendUserLocationFromBrowser',(data:any)=>{
        Subscriber.next(data)
      })
    })
  }

  locationPublished(){
    // this.socket.emit('userIdReceived',);
    return new Observable((Subscriber)=>{
      this.socket.on('locationPublished',(data:any)=>{
        Subscriber.next(data)
      })
    })
  }

  userAddedEmit(userobj){
    console.log(userobj,"send the browser location")
    // this.socket.emit('userIdReceived',);
    this.logger.info("UI","[tracking users] userAddedCl emit",{data:userobj})
    this.socket.emit('userAddedCl',userobj);
  }
  userAddedOn(){
    // this.socket.emit('userIdReceived',);
    return new Observable((Subscriber)=>{
      this.socket.on('userJoinedCl',(data:any)=>{
        Subscriber.next(data)
      })
    })
  }
  sendUpdatedUserDetail(){
    // this.socket.emit('userIdReceived',);
    return new Observable((Subscriber)=>{
      this.socket.on('sendUpdatedUserDetail',(data:any)=>{
        // alert("on")
        Subscriber.next(data)
      })
    })
  }
  greyColorMarkerSocket(){
    // this.socket.emit('userIdReceived',);
    return new Observable((Subscriber)=>{
      this.socket.on('GreyOutMarker',(data:any)=>{
        // alert("on")
        Subscriber.next(data)
      })
    })
  }
  userDetailsUpdateEmit(userobj){
    console.log(userobj,"send the browser location")
    // this.socket.emit('userIdReceived',);
    this.logger.info("UI","[tracking users] userDetailUpdated emit",{data:userobj})
    this.socket.emit('userDetailUpdated',userobj);
  }
}
