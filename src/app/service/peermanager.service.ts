import { Injectable } from '@angular/core';
import {BackendpeerService} from './backendpeer.service'
@Injectable({
  providedIn: 'root'
})
export class PeermanagerService {

  //list of endtoend peerconnections
  // one backendpeerservice object
  //choice to connect thru backend or endtoend
  constructor(private bpeer_s:BackendpeerService) {

  }

  createpeer() {
  //  this.bpeer_s.createpeer();
  }

  connect(userUUID,meetingUUID,localStream,handleTrack) {
    this.bpeer_s.connect(userUUID,meetingUUID,localStream,handleTrack);
  }

  getVideoTrack(userUUID) {
    return this.bpeer_s.getVideoTrack(userUUID);
  }

  getAudioTrack(userUUID) {
    return this.bpeer_s.getAudioTrack(userUUID);
  }

  update(meetingData) {
    return this.bpeer_s.update(meetingData);
  }

  videoUpdate(userUUID,videoElem) {
    this.bpeer_s.videoUpdate(userUUID,videoElem)
  }

  getMeetingTracks() {
  return  this.bpeer_s.getMeetingTracks();
  }


}
