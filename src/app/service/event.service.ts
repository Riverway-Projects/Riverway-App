import { BehaviorSubject, Observable, of, Subject } from "rxjs";
import { Injectable } from "@angular/core";

import io from "socket.io-client";
import { Utility } from "src/assets/util";

import { ContextService } from "./context.service";
import { LoggerService } from './logger/logger.service';
import { HttpClient } from "@angular/common/http";
  /** 🔹 Define interface inside the service */
  export interface GeoFenceEvent {
  gfUUID: string;
  fenceName: string;
  gfUserUUID: string;   // 👈 from socket
  userName?: string;    // 👈 we will map in component
  eventType: 'fenceEnter' | 'fenceExit' | 'thresEnter' | 'thresExit';
  receivedAt: number;  
  distanceInMeters?: number;    
  unit?: 'M' | 'KM';
  }

@Injectable({
  providedIn: "root"
})
export class EventService {
  public connectionStatusSubject = new BehaviorSubject<string>('disconnected');
  connectionStatus$ = this.connectionStatusSubject.asObservable();
  private url;
  private socket;
  subscribedata: any;
  connected = false;
  gotSocketIDTrigger;
  firstTimeConnect = false;

  public test = new Subject();
  connectedObs = new Subject();
  reconnectedObs = new Subject();
  disconnectedObs = new Subject();
  waitForConnectionTrigger = new Subject();

  panToUserSubject = new Subject<object>();
  lastSeenSubject = new Subject<string>();
private riderList: any[] = []; // load riders from API or local data
  gfListData: any[] = [];
  constructor(protected appContext: ContextService, protected logger: LoggerService,public http:HttpClient) { }

  init(token) {
    let utility = new Utility();
    this.url = utility.getEventSocketURL("");

    // this.socket = io(this.url, {
    //   query: { token: token }
    // });
    
    // this.socket = io(this.url, {
    //   query: { token, device: 'web' },
    //   transports : ['websocket']
    // });
    // this.socket = io(this.url, { transports : ['websocket'] });

    // if (this.subscribedata != null) {
    //   this.socket.emit("subscribe", this.subscribedata);
    //   alert("socket emit")
    // }
    this.socket = io(this.url, {
      query: { token: token },
      transports: ['websocket'],
      upgrade: false
      // reconnection: true,
      // reconnectionDelay: 1000,
      // reconnectionDelayMax: 5000,
      // reconnectionAttempts: Infinity
    });

    this.listeners();
  }

  listeners() {
    // debugger;
    this.socket.userLocationUpdatedObservers = {};
    this.socket.userDetailUpdatedObservers = {};
    this.socket.userRemovedObservers = {};
    this.socket.userDetailUpdatedCMObservers = {};
    this.socket.thresEnter = {};
    this.socket.thresExit = {};
    this.socket.fenceEnter = {};
    this.socket.fenceExit = {};
    this.socket.deleteGfAg = {};
    this.socket.publishGfAg = {};
    this.socket.updateGfFenceAg = {};
    this.socket.updateGfUsrListAg = {};
    this.socket.userRemovedObservers = {};
    this.socket.userDetailUpdatedObservers = {};
    this.socket.userLocationUpdatedObservers = {};
    this.socket.userDetailUpdatedCMObservers = {};
    this.socket.on("disconnect", (msg) => {
      this.connectionStatusSubject.next('disconnected');
      console.log("EVENT Socket disconnect called", msg, this.firstTimeConnect);
      this.logger.error("UI","EVENT Socket disconnect called",{data:this.appContext?.currentUser,msg:msg})
      //if(this.connected == true)
      this.waitForConnectionTrigger.next("disconnected");
      this.disconnectedObs.next(true);
      this.connected = false;
    });

    this.socket.on('reconnect', (res) => {
      this.connectionStatusSubject.next('connected');
      console.log("EVENT Socket Reconnecting .... ");
      this.logger.error("UI","EVENT Socket Reconnecting .... ",{data:this.appContext?.currentUser})
      this.disconnectedObs.next(true);
      this.connected = false;
    });
    this.socket.on('reconnect_attempt', (attemptNumber) => {
      this.connectionStatusSubject.next('reconnecting');
      this.logger.info("UI", "socket reconnecting", "reconnecting");
      console.log(`Reconnecting (attempt #${attemptNumber})`);
    });
    this.socket.on("reconnect_error", () => {
      this.connectionStatusSubject.next('reconnect_error');
      this.logger.error("UI","EVENT Socket reconnect_error .... ",{data:this.appContext?.currentUser})
      console.log("EVENT Socket Reconnect ERROR !");
    });

    this.socket.on("reconnect_failed", () => {
      this.connectionStatusSubject.next('reconnect_failed');
      this.logger.error("UI","EVENT Socket reconnect_failed .... ",{data:this.appContext?.currentUser})
      console.log("EVENT Socket Reconnect FAILED !!!!!");
    });

    this.socket.on("connect", () => {
      this.connectionStatusSubject.next('connected');
      this.logger.info("UI","EVENT Socket connect .... ",{data:this.appContext?.currentUser})
      console.log("EVENT Socket Connected",this.url);
      this.connected = true;
      if (this.firstTimeConnect) {
        this.logger.error("UI","EVENT Socket reconnected .... ",{data:this.appContext?.currentUser})
        this.waitForConnectionTrigger.next("reconnected");
        this.reconnectedObs.next(true);
      } else {
        this.firstTimeConnect = true
        this.logger.info("UI","EVENT Socket connected .... ",{data:this.appContext?.currentUser})
        this.waitForConnectionTrigger.next("connected");
        this.connectedObs.next(true);
      }
    });

    this.socket.on("error", (data) => {
      this.connectionStatusSubject.next('error');
      this.logger.error("UI","EVENT Socket error connection ....",{data:this.appContext?.currentUser,msg:data})
      console.log("EVENT Socket error connection .... ", data);
    });
    // this.socket.on("UserRemoved", user => {
    //   let observer = this.socket.userRemovedObservers[user.userObject.userUUID]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
    //   if (observer) {
    //     observer.next(user);
    //   }
    // });

    // this.socket.on("disconnect", msg => {
    // });

    // this.socket.on("reconnecting", () => {
    //   console.log("Socket Reconnecting .... ");
    //   this.logger.debug("12000", "socket Reconnecting", "Reconnecting");
    // });
    // this.socket.on("error", () => {
    //   console.log("Socket ERROR Cannot Connect .... ");
    //   this.logger.debug("12000", "socket connect Error Reconnecting", "Socket Error");
    // });
    // // this.socket.on("connecting", () => {
    // //   console.log("Socket connecting .... ");
    // // this.logger.debug(12000, "socket Reconnecting", "Reconnecting");
    // // });

    // this.socket.on("reconnect_error", () => {
    //   console.log("Socket Reconnect ERROR !");
    //   this.logger.debug("12000", "Socket Reconnect Error", "Reconnect Error");
    // });

    // this.socket.on("reconnect_failed", () => {
    //   console.log("Socket Reconnect FAILED !!!!!");
    //   this.logger.debug("12000", "Socket Reconnect Failed", "Reconnect Failed");
    // });

    // this.socket.on("connect", () => {
    //   this.logger.debug("Fascade", 'Event socket connected', { user: this.appContext.currentUser });
    //   this.connected = true;
    //   setTimeout(() => {
    //     // if (this.subscribedata != null)
    //       this.socket.emit("subscribe", this.subscribedata);
    //   }, 500);
    //   // this.waitForConnectionTrigger.next("connected");
    // });






    ////////////////////////////


    // this.socket.on('userLoc', function (data) {
    //   //  console.log(data);
    // })

   

    // this.socket.on('userLoc', (location) => {
    //   // console.log('Not Expected on this socket::Location Update from',location.userUUID);
    //   //  let observer = this.socket.userLocationUpdatedObservers[location.userUUID]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
    //   //  if (observer) {
    //   //    observer.next(location);
    //   //  }
    // });

    // this.socket.on('UserUpdated', (user) => {
    //   let observer = this.socket.userDetailUpdatedObservers[user.userUUID]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
    //   let observer1 = this.socket.userDetailUpdatedCMObservers[user.userUUID];
    //   if (observer) {
    //     this.logger.debug("Fascade", 'UserDetailUpdated', { user: this.appContext.currentUser });
    //     observer.next(user);
    //   }
    //   if (observer1) {
    //     this.logger.debug("Fascade", 'UserDetailUpdatedCM', { user: this.appContext.currentUser });
    //     observer1.next(user);
    //   }
    // });

    // this.socket.on('UserRemoved', (user) => {
    //   let observer = this.socket.userRemovedObservers[user.userObject.userUUID]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
    //   if (observer) {
    //     this.logger.debug("Fascade", 'UserRemoved', { user: this.appContext.currentUser });
    //     observer.next(user);
    //   }
    // });

    // this.socket.on('thresEnter', (location) => {
    //   console.log(location,"location thres enter")
    //   let observer = this.socket.thresEnter[location.ownerId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
    //   if (observer) {
    //     this.logger.debug("Fascade", 'thresEnter', { user: this.appContext.currentUser, location: location });
    //     observer.next(location);
    //   }
    // });

    // this.socket.on('publishGfAg', (data) => {
    //   let observer = this.socket.publishGfAg[data.ownerId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
    //   if (observer) {
    //     this.logger.debug("Fascade", 'publishGfAg', { user: this.appContext.currentUser, data: data });
    //     observer.next(data);
    //   }
    // });

    // this.socket.on('updateGfFenceAg', (data) => {
    //   let observer = this.socket.updateGfFenceAg[data.fenceId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
    //   if (observer) {
    //     this.logger.debug("Fascade", 'updateGfFenceAg', { user: this.appContext.currentUser, data: data });
    //     observer.next(data);
    //   }
    // });

    // this.socket.on('updateGfUsrListAg', (data) => {
    //   let observer = this.socket.updateGfUsrListAg[data.fenceId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
    //   if (observer) {
    //     this.logger.debug("Fascade", 'updateGfUsrListAg', { user: this.appContext.currentUser, data: data });
    //     observer.next(data);
    //   }
    // });

    // this.socket.on('deleteGfAg', (data) => {
    //   let observer = this.socket.deleteGfAg[data.fenceId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
    //   if (observer) {
    //     this.logger.debug("Fascade", 'deleteGfAg', { user: this.appContext.currentUser, data: data });
    //     observer.next(data);
    //   }
    // });

    // this.socket.on('thresExit', (location) => {
    //   console.log(location,"location thres")
    //   let observer = this.socket.thresExit[location.ownerId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
    //   if (observer) {
    //     this.logger.debug("Fascade", 'thresExit', { user: this.appContext.currentUser, location: location });
    //     observer.next(location);
    //   }
    // });

    // this.socket.on('fenceEnter', (location) => {
    //   let observer = this.socket.fenceEnter[location.ownerId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
    //   if (observer) {
    //     this.logger.debug("Fascade", 'fenceEnter', { user: this.appContext.currentUser, location: location });
    //     observer.next(location);
    //   }
    // });

    // this.socket.on('fenceExit', (location) => {
    //   let observer = this.socket.fenceExit[location.ownerId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
    //   if (observer) {
    //     this.logger.debug("Fascade", 'fenceExit', { user: this.appContext.currentUser, location: location });
    //     observer.next(location);
    //   }
    // });

    // this.socket.on('disconnect', (msg) => {
    //   this.logger.debug("Fascade", "event socket - disconnect called", msg);
    // });

    // // this.socket.on('connect', () => {
    // //   this.logger.debug("Fascade", "event socket connected", { user: this.appContext.currentUser });
    // //   if (this.subscribedata != null) this.socket.emit('subscribe', this.subscribedata);
    // //   if (this.subscribedata != null) this.socket.emit('subscribeuser', this.subscribedata);
    // // });

    // this.socket.on('reconnecting', () => {
    //   this.logger.debug("Fascade", "socket Reconnecting", { user: this.appContext.currentUser });
    // });

    // this.socket.on('error', () => {
    //   this.logger.debug("Fascade", "socket connect Error Reconnecting", { user: this.appContext.currentUser });
    // });

    // this.socket.on('connecting', () => {
    //   this.logger.debug("Fascade", "socket Reconnecting", { user: this.appContext.currentUser });
    // });

    // this.socket.on('reconnect_error', () => {
    //   this.logger.debug("Fascade", "Socket Reconnect Error", { user: this.appContext.currentUser });
    // });

    // this.socket.on('reconnect_failed', () => {
    //   this.logger.debug("Fascade", "Socket Reconnect Failed", { user: this.appContext.currentUser });
    // });

    // this.socket.on('publishGfAg', (data) => {
    //   this.socket.emit('publishGf', data);
    // });

    // this.socket.on('updateGfFenceAg', (data) => {
    //   this.socket.emit('updateGfFence', data);
    // });

    // this.socket.on('updateGfUsrListAg', (data) => {
    //   this.socket.emit('updateGfUsrList', data);
    // });

    // this.socket.on('deleteGfAg', (data) => {
    //   this.socket.emit('deleteGf', data);
    // });

  }
  waitUntilConnected() {
    if (this.connected == true) return of();
    return this.connectedObs;
  }

  sendPeerStatus(data) {
    this.socket.emit("peerStatus", data)
  }
  waitForConnection() {
    return Observable.create((observer) => {
      this.waitForConnectionTrigger = observer;
    });
  }

  listenForUsernames() {
    return Observable.create(observer => {
      this.socket.on("usernames", data => {
        observer.next(data);
      });
    });
  }

  groupEventsSubscribe(data) {
    this.subscribedata = data;
    this.socket.emit("subscribe", data);
    this.logger.info("UI","subscribe in event socket",data);
  }

  groupEventsUnsubscribe(data) {
    this.socket.emit("unsubscribe", data);
    this.logger.info("UI","unsubscribe in event socket",data);
  }

  userEventsSubscribe(data) {
    // alert("event socket data")
    console.log(data,"data check")
    this.subscribedata = data;
    console.log(data,"event socket data")
    setTimeout(() => {
      this.socket.emit("subscribeuser", data);
      this.logger.info("UI","subscribeuser in event socket",data);
    }, 500);
  }

  taskSubscribe(data) {
    // alert("task subscribe")
    console.log(data,"data check")
    // this.subscribedata = data;
    console.log(data,"event socket data")
    setTimeout(() => {
      this.socket.emit("subscribeTask", data);
      this.logger.info("UI","subscribetask",data);
    }, 500);
  }

  userEventsUnsubscribe(data) {
    this.socket.emit("unsubscribeuser", data);
    this.logger.info("UI","unsubscribeuser in event socket",data);
  }

  error(dataname, error) {
    console.log("Socket Events Error:" + dataname, error);
  }

  userAdded() {
    // alert("user added in event")
    return Observable.create(observer => {
      this.socket.on("UserAddedcl", message => {
        console.log(message,"message")
        observer.next(message);
        this.logger.info("UI","UserAddedcl",message)
      });
    });
  };

  userDetailUpdatedFor = userId => {
    let observervable = Observable.create(observer => {
      this.socket.userDetailUpdatedObservers[userId] = observer;
    });
    return observervable;
  };

  // userRemovedFor = userId => {
  //   let observervable = Observable.create(observer => {
  //     this.socket.userRemovedObservers[userId] = observer;
  //   });
  //   return observervable;
  // };

  // userDetailUpdated = () => {
  //   return Observable.create(observer => {
  //     this.socket.on("UserUpdated", userObj => { 
  //       observer.next(userObj);
  //     });
  //   });
  // };

  // userRemoved = () => {
  //   return Observable.create(observer => {
  //     this.socket.on("UserRemoved", userObj => {
  //       observer.next(userObj);
  //     });
  //   });
  //   this.socket.on("UserRemoved", user => {
  //       let observer = this.socket.userRemovedObservers[user.userObject.userUUID]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
  //       if (observer) {
  //         observer.next(user);
  //       }
  //     });
  // };

  // eventUpdated = () => {
  //   return Observable.create(observer => {
  //     this.socket.on("EventDetailsUpdated", eventObj => {
  //       observer.next(eventObj);
  //     });
  //   });
  // };



  //////////////////     Tracker events     /////////////////////


  // userLocationGeoFence = () => {
  //   // To Observe Location change and pan all users to bounds
  //   return Observable.create((observer) => {
  //     this.socket.on('userLoc', (loc) => {
  //       observer.next(loc);
  //     });
  //   });
  //   this.socket.on('userLoc', (location) => {
  //       console.log('Not Expected on this socket::Location Update from',location.userUUID);
  //        let observer = this.socket.userLocationUpdatedObservers[location.userUUID]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
  //        if (observer) {
  //          observer.next(location);
  //        }
  //     });
  // }

  publishGF(data) {
    this.socket.emit('publishGF', data);
  }

  updateGfFence(data) {
    // alert("update gffence")
    this.socket.emit('updateGfFence socket call', data);
  }

  updateGfUsrList(data) {
    this.socket.emit('updateGfUsrList', data);
  }

  deleteGf(data) {
    this.socket.emit('deleteGf', data);
  }

  // userAdded = () => {
  //   return Observable.create((observer) => {
  //     this.socket.on('UserAdded', (message) => {
  //       observer.next(message);
  //     })
  //   });
  // }

  // thresEnter = (userId) => {
  //   let observervable = Observable.create((observer) => {
  //     this.socket.thresEnter['userId'] = observer;
  //   });
  //   console.log(observervable,"observervable enter")
  //   return observervable;
  // }

  // thresExit(userId) {
  //   let observervable = Observable.create((observer) => {
  //     this.socket.thresExit['userId'] = observer;
  //   });
  //   console.log(observervable,"observervable exit")
  //   return observervable;
  // }

//   fenceEnter(userUUID) {
//     // alert("fence enter");
//     // this.socket.fenceEnter['userUUID'] = userUUID;
//     // if (this.socket.fenceEnter['userUUID'])
//     //   return this.socket.fenceEnter[userUUID];
// // console.log(this.socket.fenceEnter,"this.socket.fenceEnter checking")
// // this.socket.on('fenceEnter', (location) => {
// //   console.log(location,"location checking")
// //     // var observer = this.socket.fenceEnter[location.ownerId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
// //     // if (observer) {
// //     //   this.logger.debug("Fascade", 'fenceEnter', { user: this.appContext.currentUser, location: location });
// //     //   observer.next(location);
// //     // }
// //   });
// //   return null;
//     // console.log(userUUID,"userId checking")
//     // let observervable = Observable.create((observer) => {
//     //   this.socket.fenceEnter['userId'] = observer;
//     //   console.log(this.socket.fenceEnter,"socket fence enter checking")
//     // });
//     // return observervable;
//     if (this.socket.fenceEnter[userUUID])
//     return this.socket.fenceEnter[userUUID];

//   let sub = new Subject();
//   // this.socket.fenceEnter[userUUID] = sub;
//   console.log("[EVENT_SERVICE] FENCE ENTER listener added ",this.socket.fenceEnter, userUUID)
//   // this.socket.on("fenceEnter", (location) => {
//   //   alert("socket on")
//   //   // if (location.userUUID === userUUID && this.socket.fenceEnter[location.userUUID]) {
//   //     console.log("[EVENT_SERVICE] got FENCE ENTER", location.userUUID)
//   //     this.socket.fenceEnter[location.userUUID].next(location);
//   //   // }

//   // });
//   this.socket.on('fenceEnter', (location) => {
//     // alert("socket enter")
//       let observer = this.socket.fenceEnter[location.ownerId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
//       if (observer) {
//         this.logger.debug("Fascade", 'fenceEnter', { user: this.appContext.currentUser, location: location });
//         observer.next(location);
//       }
//     });

// return sub;
//   // return this.http.get('https://jsonplaceholder.typicode.com/posts');
//   }

  // fenceExit = (userUUID) => {
  //   // alert("fence exit")
  //   // let observervable = Observable.create((observer) => {
  //   //   this.socket.fenceExit['userId'] = observer;
  //   //   console.log(this.socket.fenceExit,"socket dfence exit checking")
  //   // });
  //   // return observervable;
  //   if (this.socket.fenceExit[userUUID])
  //   return this.socket.fenceExit[userUUID];

  // let sub = new Subject();
  // this.socket.fenceExit[userUUID] = sub;
  // console.log("[EVENT_SERVICE] FENCE Exit listener added ",this.socket.fenceExit, userUUID)
  // // this.socket.on("fenceExit", (location) => {
  // //   alert("socket on")
  // //   if (location.userUUID === userUUID && this.socket.fenceExit[location.userUUID]) {
  // //     console.log("[EVENT_SERVICE] got FENCE ENTER", location.userUUID)
  // //     this.socket.fenceExit[location.userUUID].next(location);
  // //   }
  // // });
  // this.socket.on('fenceExit', (location) => {
  //   // alert("socket exit") 
  //     let observer = this.socket.fenceExit[location.ownerId]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
  //     if (observer) {
  //       this.logger.debug("Fascade", 'fenceExit', { user: this.appContext.currentUser, location: location });
  //       observer.next(location);
  //     }
  //   });

  // return sub
  // }
  
private mapEvent(eventType: GeoFenceEvent['eventType'], raw: any): GeoFenceEvent {
  // Try to get rider’s preference (if gfListData injected/available here)
  let unit: 'M' | 'KM' | undefined;
  const gf = this.gfListData?.find(g => g.gfUUID === raw.gfUUID);
  if (gf) {
    const userPref = gf.gfUsers.find((u: any) => u.userUUID === raw.gfUserUUID);
    unit = userPref?.distanceUnit || 'M';
  }

  return {
    gfUUID: raw.gfUUID,
    fenceName: raw.fenceName,
    gfUserUUID: raw.gfUserUUID,
    eventType,
    receivedAt: raw._receivedAt || Date.now(),
    distanceInMeters: raw.distanceInMeters,
    unit
  };
}
  geoFenceEnter(): Observable<GeoFenceEvent> {
    return new Observable(observer => {
      this.socket.on('fenceEnter', (data: any) => {
        console.log('🔹 fenceEnter event received:', data);
        observer.next(this.mapEvent('fenceEnter', data));
      });
    });
  }

  geoFenceExit(): Observable<GeoFenceEvent> {
    return new Observable(observer => {
      this.socket.on('fenceExit', (data: any) => {
        console.log('🔹 fenceExit event received:', data);
        observer.next(this.mapEvent('fenceExit', data));
      });
    });
  }

  geoFenceThresEnter(): Observable<GeoFenceEvent> {
    return new Observable(observer => {
      this.socket.on('thresEnter', (data: any) => {
        console.log('🔹 thresEnter event received:', data);
        observer.next(this.mapEvent('thresEnter', data));
      });
    });
  }

  geoFenceThresExit(): Observable<GeoFenceEvent> {
    return new Observable(observer => {
      this.socket.on('thresExit', (data: any) => {
        console.log('🔹 thresExit event received:', data);
        observer.next(this.mapEvent('thresExit', data));
      });
    });
  }
// Subject that will broadcast geofence events
  private eventSubject = new Subject<any>();

  // Observable for components to subscribe
  event$ = this.eventSubject.asObservable();

  // 👇 Call this method from GeofenceComponent
  publishEvent(event: any) {
    this.eventSubject.next(event);
  }
  publishGfAg = (userId) => {
    let observervable = Observable.create((observer) => {
      this.socket.publishGfAg[userId] = observer;
    });
    return observervable;
  }

  updateGfFenceAg(fenceId) {
    // alert("updateGfFenceAg")
    // let observervable = Observable.create((observer) => {
    //   this.socket.updateGfFenceAg[fenceId] = observer;
    // });
    // return observervable;
    if (this.socket.updateGfFenceAg[fenceId])
    return this.socket.updateGfFenceAg[fenceId];

  let sub = new Subject();
  this.socket.updateGfFenceAg[fenceId] = sub;
  console.log("[EVENT_SERVICE] updateGfFenceAg listener added ",this.socket.updateGfFenceAg,fenceId)
  this.socket.on('updateGfFenceAg', (data) => {
      this.socket.emit('updateGfFence', data);
    });

  return sub
  }

  updateGfUsrListAg = (fenceId) => {
    let observervable = Observable.create((observer) => {
      this.socket.updateGfUsrListAg[fenceId] = observer;
    });
    return observervable;
  }

  deleteGfAg = (fenceId) => {
    let observervable = Observable.create((observer) => {
      this.socket.deleteGfAg[fenceId] = observer;
    });
    return observervable;
  }

  allUserLocationUpdateReceive = () => {
    // To Observe Location change and pan all users to bounds
    return Observable.create((observer) => {
      this.socket.on('userLoc', (loc) => {
        observer.next(loc);
      });
    });
    this.socket.on('userLoc', (location) => {
        console.log('Not Expected on this socket::Location Update from',location.userUUID);
         let observer = this.socket.userLocationUpdatedObservers[location.userUUID]; // NOTE: this points to socket object as this callback is called from socket listener as set in the constructor
         if (observer) {
           observer.next(location);
         }
      });
  }

  // userDetailUpdatedFor = (userId) => {
  //   let observervable = Observable.create((observer) => {
  //     this.socket.userDetailUpdatedObservers[userId] = observer;
  //   });
  //   return observervable
  // }

  userDetailUpdatedForCM = (userId) => {
    let observervable = Observable.create((observer) => {
      this.socket.userDetailUpdatedCMObservers[userId] = observer;
    });
    return observervable
  }

  adminTaskAssignToDelivery(){
    // this.socket.emit('userIdReceived',);
    return new Observable((Subscriber)=>{
      this.socket.on('taskAdded',(data:any)=>{
        Subscriber.next(data)
        this.logger.info("UI","taskAdded recived",data);
      })
    })
  }
  
  taskStatusUpdated(){
    // this.socket.emit('userIdReceived',);
    return new Observable((Subscriber)=>{
      this.socket.on('taskStatusUpdated',(data:any)=>{
        Subscriber.next(data)
        this.logger.info("UI","taskStatusUpdated recived",data)
      })
    })
  }
  taskDetailsUpdated(){
    // this.socket.emit('userIdReceived',);
    return new Observable((Subscriber)=>{
      this.socket.on('taskDetailsUpdated',(data:any)=>{
        Subscriber.next(data)
        this.logger.info("UI","taskDetailsUpdated recived",data)
      })
    })
  }
  taskAddressUpdated(){
    // this.socket.emit('userIdReceived',);
    return new Observable((Subscriber)=>{
      this.socket.on('taskAddrUpdated',(data:any)=>{
        Subscriber.next(data)
        this.logger.info("UI","taskAddrUpdated recived",data)
      })
    })
  }
  taskMobileUpdated(){
    // this.socket.emit('userIdReceived',);
    return new Observable((Subscriber)=>{
      this.socket.on('taskCustMobUpdated',(data:any)=>{
        Subscriber.next(data)
        this.logger.info("UI","taskCustMobUpdated recived",data);
      })
    })
  }
  taskAddrUpdatedClientEmit(data){
    this.socket.emit("TaskAddrUpdatedClient", data);
    this.logger.info("UI","TaskAddrUpdatedClient emiting",data);
  }
  userAddedtoGroupFromSocket(){
    return new Observable((Subscriber)=>{
      this.socket.on('UserAdded',(data:any)=>{
        // console.log(data,"location data check from socket")
        Subscriber.next(data)
        this.logger.info("UI","UserAdded recived",data);
      })
    })
  }
  userDetailsUpdateFromSocket(){
    return new Observable((Subscriber)=>{
      this.socket.on('UserUpdated',(data:any)=>{
        // console.log(data,"location data check from socket")
        Subscriber.next(data)
        this.logger.info("UI","UserUpdated recived",data);
      })
    });
  }

  // Customer notification preference threshold events
  custPrefDistanceThreshold(){
    return new Observable((Subscriber)=>{
      this.socket.on('custPrefDistanceThreshold',(data:any)=>{
        Subscriber.next(data)
        this.logger.info("UI","custPrefDistanceThreshold received customer side",data)
      })
    });
  }

  custPrefTimeThreshold(){
    return new Observable((Subscriber)=>{
      this.socket.on('custPrefTimeThreshold',(data:any)=>{
        Subscriber.next(data)
        this.logger.info("UI","custPrefTimeThreshold received customer side",data)
      })
    });
  }
  eventDetailsUpdateFromSocket(){
    return new Observable((Subscriber)=>{
      this.socket.on('EventDetailsUpdated',(data:any)=>{
        // console.log(data,"location data check from socket")
        Subscriber.next(data)
        this.logger.info("UI","EventDetailsUpdated recived",data);
      })
    })
  }
 userRemovedFromSocket(){
    return new Observable((Subscriber)=>{
      this.socket.on('UserRemoved',(data:any)=>{
        // console.log(data,"location data check from socket")
        Subscriber.next(data)
        this.logger.info("UI","UserRemoved recived",data);
      })
    })
  }
  disconnect() {
    this.socket.emit("subscribeTask",{});
    this.logger.info("UI","subscribeTask",this.appContext?.currentSelectedUser)
}
taskEta(){
  return new Observable((Subscriber)=>{
    this.socket.on('taskEta',(data:any)=>{
      // console.log(data,"location data check from socket")
      Subscriber.next(data)
      this.logger.info("UI","taskEta recived",data);
    })
  })
}
taskUnassigned(){
  return new Observable((Subscriber)=>{
    this.socket.on('TaskUnassigned',(data:any)=>{
      // console.log(data,"location data check from socket")
      Subscriber.next(data)
      this.logger.info("UI","TaskUnassigned recived",data);
    })
  })
}
taskReassigned(){
  return new Observable((Subscriber)=>{
    this.socket.on('TaskReassigned',(data:any)=>{
      // console.log(data,"location data check from socket")
      Subscriber.next(data)
      this.logger.info("UI","TaskReassigned recived",data);
    })
  })
}
addrApprovalStatus(){
  return new Observable((Subscriber)=>{
    this.socket.on('addrApprovalStatus',(data:any)=>{
      // console.log(data,"location data check from socket")
      Subscriber.next(data)
      this.logger.info("UI","addrApprovalStatus recived",data);
    })
  })
}
taskAdded(){
  return new Observable((Subscriber)=>{
    this.socket.on('taskAdded',(data:any)=>{
      Subscriber.next(data)
      this.logger.info("UI","taskAdded recived",data);
    })
  })
}
disconnectSocketfromclient(){
  if (!this.socket) {
    console.warn('Socket is not defined. Nothing to disconnect.');
    return;
  }
  this.socket.disconnect();
  this.logger.info("UI","event socket disconnected from client side sucessfully",this.appContext?.currentUser ? this.appContext?.currentUser
  :"");
  console.log('Socket disconnected successfully.');
}
  // userRemovedFor = (userId) => {
  //   let observervable = Observable.create((observer) => {
  //     this.socket.userRemovedObservers[userId] = observer;
  //   });
  //   return observervable
  // }

  // userDetailUpdated = () => {
  //   return Observable.create((observer) => {
  //     this.socket.on('UserUpdated', (userObj) => {
  //       observer.next(userObj);
  //     });
  //   });
  // }

  // userRemoved = () => {
  //   return Observable.create((observer) => {
  //     this.socket.on('UserRemoved', (userObj) => {
  //       observer.next(userObj);
  //     });
  //   });
  // }

  // eventUpdated = () => {
  //   return Observable.create((observer) => {
  //     this.socket.on('EventDetailsUpdated', (eventObj) => {
  //       observer.next(eventObj);
  //     });
  //   });
  // }

}
