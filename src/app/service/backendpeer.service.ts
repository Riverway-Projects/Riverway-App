import { Injectable } from '@angular/core';

import { ConnectionClient } from "../../func/connectionclient";

@Injectable({
  providedIn: 'root'
})
export class BackendpeerService {
  userUUID: any;
  meetingUUID: any;
  localStream: any;
  connectionClient: any;
  backendpeer: any;
  userIDTrackMap: any;
  remoteVideos: any;
  videos: any;
  streams: any;
  ontrack: any;
  connected: any;

  constructor() {

    this.videos = document.createElement('div');
    this.videos.className = 'grid';
    document.body.appendChild(this.videos);
    //  this.videos.appendChild(this.remoteVideo);
    this.streams = {};
    this.connected = false;
  }


  async connect(userUUID, meetingUUID, localStream, ontrack) {
    this.userUUID = userUUID;
    this.meetingUUID = meetingUUID;
    this.localStream = localStream;
    this.ontrack = ontrack;
    this.connectionClient = new ConnectionClient(this.userUUID, this.meetingUUID, {}, this.beforeAnswer.bind(this), this.localStream);
    this.backendpeer = null;
    this.backendpeer = await this.connectionClient.updateConnection({});
    //   let res = this.connectionClient.getMeetingTracks(this.userUUID,this.meetingUUID);

    //this.update();
    console.log('backedn peer created', this.backendpeer);
    this.connected = true;
  }


  async beforeAnswer(peerConnection) {
    console.log("Before Answer", this.localStream);
    this.localStream.getTracks().forEach(track => peerConnection.addTrack(track, this.localStream));

  }

  getMeetingTracks() {
    return this.connectionClient.getMeetingTracks(this.userUUID, this.meetingUUID);
    //  await backendpeer.setRemoteDescription(remotePeerConnection.localDescription);
  }

  async update(meetingData) {
    if (this.connectionClient == null) return;
    await this.connectionClient.updateConnection();
    //  await this.connectionClient.getMeetingTracks(this.userUUID,this.meetingUUID);
    console.log('Connection Updated ... get Meeting Tracks now..');
    let received = await this.getMeetingTracks();
    console.log("Received::", received);
    //  const received = await response1.json();
    this.userIDTrackMap = received.id;
    console.log("User ID List::", this.userIDTrackMap);
    console.log('Before mapping video tracks', this.streams);
    this.mapUserTracks();
    if (this.streams[meetingData.to] != undefined) {
      console.log('calling on track', this.streams[meetingData.to]);
      this.ontrack(this.streams[meetingData.to], meetingData);
    }
  }

  // async update() {
  //   console.log('updating');
  //   if(this.connected == false) return;
  //   let received = await this.getMeetingTracks();
  //   console.log("Received::",received);
  //   //const received = await response1.json();
  //   this.userIDTrackMap = received.id;
  //   let remotePeerConnection = received.connection;
  //    await this.backendpeer.setRemoteDescription(remotePeerConnection.localDescription);
  //    this.mapUserTracks();
  // //  console.log(this.backendpeer.getReceivers());
  // //  this.assign(this.backendpeer);
  // }

  async videoUpdate(userUUID, videoElem) {
    //  await this.update();
    let track = this.getVideoTrack(userUUID);
    console.log("Got Track::", track);
    videoElem.srcObject = track;
  }

  assign(peerConnection) {
    var receivers = peerConnection.getReceivers().map(receiver => receiver.track);
    console.log("Before Answer PeerConnection Receivers", peerConnection.getReceivers());

    receivers.forEach((receiver) => {
      if (receiver.kind != "audio") {

        let newarray = [receiver];
        let remoteVideo = document.createElement('video');
        document.body.appendChild(remoteVideo);
        remoteVideo.autoplay = true;

        const remoteStream = new MediaStream(newarray);
        console.log("remoteStream ==", remoteStream);
        remoteVideo.srcObject = remoteStream;
      } else { console.log('Skipping audio streams'); }
    });
  }

  getVideoTrack(userUUID) {
    console.log('getVideo track', this.backendpeer);
    return this.streams[userUUID];
  }

  mapUserTracks() {

    var receivers = this.backendpeer.getReceivers().map(receiver => receiver.track);
    console.log(receivers);
    let videoTracks = receivers.filter(function (item) { return item['kind'] == 'video'; });
    let audioTracks = receivers.filter(function (item) { return item['kind'] == 'audio'; });
    let mapAudio = {};
    let mapVideo = {};
    console.log('Video Tracks Filter', videoTracks, audioTracks);
    videoTracks.forEach((video, index) => {
      if (this.userIDTrackMap[index] != this.userUUID && this.streams[this.userIDTrackMap[index]] == undefined) {
        mapVideo[this.userIDTrackMap[index]] = video;
        //this.vstreams[this.userIDTrackMap[index]] = new MediaStream([videoTracks]);
        //  console.log("Added Track for user .. calling ontrack",this.userIDTrackMap[index],this.streams[this.userIDTrackMap[index]]);
        //  let meetingData = {to:this.userIDTrackMap[index]}
        //  this.ontrack(this.vstreams[this.userIDTrackMap[index]],meetingData);
      }
    });
    audioTracks.forEach((audio, index) => {
      if (this.userIDTrackMap[index] != this.userUUID && this.streams[this.userIDTrackMap[index]] == undefined) {
        mapAudio[this.userIDTrackMap[index]] = audio;
        //this.vstreams[this.userIDTrackMap[index]] = new MediaStream([videoTracks]);
        //  console.log("Added Track for user .. calling ontrack",this.userIDTrackMap[index],this.streams[this.userIDTrackMap[index]]);
        //  let meetingData = {to:this.userIDTrackMap[index]}
        //  this.ontrack(this.vstreams[this.userIDTrackMap[index]],meetingData);
      }
    });
    console.log("Mapping Complete:::", mapVideo, mapAudio);
    this.userIDTrackMap.forEach((user) => {
      if (mapVideo[user] != undefined && mapAudio[user] != undefined) {
        console.log('Adding stream for user', user);
        this.streams[user] = new MediaStream([mapVideo[user], mapAudio[user]]);
      }
    });
    console.log("Streams  Complete", this.streams);
  }


  getAudioTrack(userUUID) {
    var receivers = this.backendpeer.getReceivers().map(receiver => receiver.track);
    console.log(this.backendpeer.getReceivers());
    let audioTracks = receivers.filter(function (item) { return item['kind'] == 'video'; });
    audioTracks.forEach((audioTrack, index) => {
      if (this.userIDTrackMap[index] == userUUID) {
        return new MediaStream([audioTrack]);
      }
    });
    return null;
  }

}
