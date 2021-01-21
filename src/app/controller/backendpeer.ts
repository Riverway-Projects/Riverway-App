import { Injectable } from '@angular/core';

import * as io from "socket.io-client";

import {Injector} from '@angular/core';
import {ConnectionClient} from "./backendpeerconnect";
//import {LoggerService} from "../service/logger/logger.service";
import {Observable,BehaviorSubject,Subject} from 'rxjs';
import {Peermanager} from './peermanager';

@Injectable({
  providedIn: 'root'
})
export class Backendpeer extends Peermanager {
  userUUID:any;
  meetingUUID:any;
  localStream:any;
  connectionClient:any;
  backendpeer:any;
  userIDTrackMap:any;
  connected:any;
  streams:any;
  logger:any;
  backendpeerConnectObs:any;
  datachannel:any;
  trackTrigger = [];
  inprocess:any;
  connectObservables = {};
  disconnectObservables = {};
  retryObservables = {};
  trackObservables = [];
  newUser;


  constructor(inject: Injector)  {
    super();

    //  this.videos.appendChild(this.remoteVideo);
    this.streams = {};
    this.connected = false;
    //this.logger = inject.get(LoggerService);
    this.backendpeerConnectObs = new Subject();
    this.inprocess = false;
  }

  backendpeerConnected() {
    if(this.connected == true) this.backendpeerConnectObs.next("connected");
  }

  addUser(toUserUUID) {
    if (this.connectObservables[toUserUUID] == undefined) {
      this.connectObservables[toUserUUID] = new Subject();
      this.disconnectObservables[toUserUUID] = new Subject();
      this.retryObservables[toUserUUID] = new Subject();
      this.trackObservables[toUserUUID] = new Subject();

      console.log("adduser ....", toUserUUID, this.trackObservables);
    }
  //  this.trackTrigger[anotheruser] = false;
  }

  get() {
    console.log('get meeting tracks backendpeer..')
    this.connectionClient.getMeetingTracks(this.userUUID,this.meetingUUID);
  }


  async connect(userUUID,meetingUUID,localStream?) {
  //  super.connect(userUUID,meetingUUID);
  if (this.connectObservables[userUUID] == undefined) {
    this.connectObservables[userUUID] = new Subject();
    this.disconnectObservables[userUUID] = new Subject();
    this.retryObservables[userUUID] = new Subject();
    this.trackObservables[userUUID] = new BehaviorSubject(null);
    //  this.newUser[toUserUUID] = new BehaviorSubject(null);
    console.log("adduser ....", userUUID, this.trackObservables);
  }

    this.userUUID=userUUID;
    this.meetingUUID=meetingUUID;
    this.localStream=localStream;
    console.log("Connect Called .....................localstream=",localStream);

    this.connectionClient = new ConnectionClient(this.userUUID,this.meetingUUID,{},this.beforeAnswer.bind(this),this.localStream,this.logger);
    this.backendpeer = null;
    //      this.logger.debug(2001,"Initiating PeerConnection with backend",{userUUID:this.userUUID,meetingUUID:this.meetingUUID});
    await this.connectionClient.createConnection();
    //    this.logger.debug(2002,"Completed PeerConnection with backend",{userUUID:this.userUUID,meetingUUID:this.meetingUUID});
    console.log('backedn peer created ok ....',this.userUUID);
    this.connected = true;
    await this.getandupdate();

    this.backendpeerConnectObs.next("connected");
  }




  async beforeAnswer(peerConnection) {
    console.log("Before Answer",this.localStream);
      this.localStream.getTracks().forEach(track => peerConnection.addTrack(track, this.localStream));
      this.dataChannel(peerConnection);
  }

  close() {
    this.connectionClient.close();
  }

  async beforeOffer(peerConnection) {
      this.localStream.getTracks().forEach(track => peerConnection.addTrack(track, this.localStream));
  }


  dataChannel(peerConnection) {
    peerConnection.addEventListener('datachannel', this.onDataChannel.bind(this));
  }

  async getandupdate() {
    console.log("Get and update ",this.inprocess);
    if(this.inprocess == true) return;
    this.inprocess = true;
    await this.get();
    setTimeout(() => {
    this.update();
    this.inprocess = false;
  },5000);
  }

async onMessage({ data }) {
  let d = JSON.parse(data);
  console.log("data channel message:",d,d.state);
  if(d.state == "connected") {
    this.getandupdate();
  }
  if(d.state == "disconnected") {
  //  this.trackTrigger[user] = true;
  }
}


onDataChannel({ channel }) {
    this.datachannel = channel;
    this.datachannel.addEventListener('message', this.onMessage.bind(this));
    // console.log("Sending ping ..");
    // dataChannel.send("ping");
  }


  async update() {
    if(this.connectionClient == null) return;

    let ret  = await this.connectionClient.updateConnection();
    console.log("update connection response",ret);
    this.backendpeer = ret.peer;
    this.userIDTrackMap = ret.id;
      this.mapUserTracks();

  }

  mapUserTracksold() {

    var receivers = this.backendpeer.getReceivers().map(receiver => receiver.track);
    console.log(receivers);
    let videoTracks = receivers.filter(function (item) { return item['kind'] == 'video'; });
    let audioTracks = receivers.filter(function (item) { return item['kind'] == 'audio'; });
    let mapAudio = {};
    let mapVideo = {};
    let keys = Object.keys(this.userIDTrackMap);

    videoTracks.forEach((video, index) => {
      let userId = keys[index];
      if(userId != this.userUUID) {
        mapVideo[userId] = video;
      }
    });
    audioTracks.forEach((audio, index) => {
      let userId = keys[index];
      if(userId != this.userUUID) {
        mapAudio[userId] = audio;
      }
    });

    keys.forEach((user) => {
      if(user!=this.userUUID) {
        if(this.userIDTrackMap[user].state == "inactive") {
          this.streams[user] = undefined;
          this.disconnectObservables[user].next("disconnected");
        } else {
          this.streams[user] = new MediaStream([mapVideo[user],mapAudio[user]]);
          if(this.trackObservables[user]==undefined) {
            this.addUser(user);
          }
            if(this.trackTrigger[user] == false) {
            this.trackObservables[user].next(this.streams[user]);
            console.log("stream available and trigger:"+user);
          }
            this.trackTrigger[user] = true;
        }

      }

    });
    console.log("mapped streams ...",this.streams);
  }

  mapUserTracks() {

    var receivers = this.backendpeer.getReceivers().map(receiver => receiver.track);
    console.log(receivers);
    let videoTracks = receivers.filter(function (item) { return item['kind'] == 'video'; });
    let audioTracks = receivers.filter(function (item) { return item['kind'] == 'audio'; });
    let mapAudio = {};
    let mapVideo = {};
    let keys = Object.keys(this.userIDTrackMap);

      this.userIDTrackMap.forEach((user,index) => {
        let userId=user['id'];
        let state = user['state'];

      if(user==this.userUUID) { return;}
        console.log("Mapping Stream .. ",userId,state);
        if(state == "inactive") {
          this.streams[userId] = undefined;
          this.disconnectObservables[userId].next("disconnected");
        } else {
          this.streams[userId] = new MediaStream([videoTracks[index],audioTracks[index]]);
          if(this.trackObservables[userId]==undefined) {
            this.newUser.next(userId);
            this.addUser(userId);
          }
            if(this.trackTrigger[userId] == false) {
            this.trackObservables[userId].next(this.streams[userId]);
            console.log("stream available and trigger:"+userId);
          }
            this.trackTrigger[userId] = true;
        }

    });
    console.log("mapped streams ...",this.streams);
  }

  reset() {

  }

}
