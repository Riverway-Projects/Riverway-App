
// declare function require(name:string);

// const DefaultRTCPeerConnection = require('wrtc').RTCPeerConnection;
// const { RTCSessionDescription } = require('wrtc');

// import { environment } from '../../environments/environment';
// const TIME_TO_HOST_CANDIDATES = 3000;  // NOTE(mroberts): Too long. 

export class ConnectionClient {
  // options: any;
  // host: any;
  // prefix: any;
  // id: any;
  // userIDMap: any;
  // localStream: any;
  // meetingUUID;
  // callbackf: any;
  // localPeerConnection: any;
  // stereo: any;
  // logger: any;
  // userUUID: any;

  // constructor(id, meetingUUID, options = {}, callbackf, stream, logger) {

  //   this.host = environment.conferenceServer;
  //   this.stereo = true;
  //   this.userUUID = id;
  //   this.meetingUUID = meetingUUID;
  //   this.localStream = stream;
  //   this.callbackf = callbackf;
  //   console.log(this.callbackf);
  //   this.logger = logger;
  //   if (stream == undefined) {
  //     //   this.logger.error(3001,"Attempting connection with backend without stream",{userUUID:this.userUUID,meetingUUID:this.meetingUUID});
  //   }
  //   this.id = id;
  //   this.options = {
  //     RTCPeerConnection: DefaultRTCPeerConnection,
  //     clearTimeout,
  //     setTimeout,
  //     timeToHostCandidates: TIME_TO_HOST_CANDIDATES,
  //     stereo: false,
  //     ...options
  //   };

  //   this.localPeerConnection = new this.options.RTCPeerConnection({
  //     sdpSemantics: 'unified-plan'
  //   });
  //   //  this.updateConnection(this.callbackf);
  //   this.localPeerConnection.addEventListener('icecandidate', e => this.onIceCandidate(this.localPeerConnection, e));
  //   this.localPeerConnection.addEventListener('iceconnectionstatechange', e => this.onIceStateChange(this.localPeerConnection, e));
  //   this.localPeerConnection.addEventListener('track', this.gotRemoteStream);

  // }

  // onIceCandidate(peer, e) {
  //   //  console.log("ConnectionClient::ICE Candidate",peer,e);
  // }

  // gotRemoteStream(e) {
  //   //  console.log("ConnectionClient::Got Remote Stream ..",e);
  // }

  // onIceStateChange(peer, e) {
  //   //  console.log("ConnectionClient::ICE State Change..",peer,e);
  //   //  this.logger.debug(3003,"ICE State Change",{userUUID:this.userUUID,meetingUUID:this.meetingUUID});
  // }

  // // createConnection = async (callbackf = undefined) => {
  // // //console.log("Update Connection Called .....................");
  // //   let offer = this.localPeerConnection.createOffer();
  // //   this.localPeerConnection.setLocalDescription(offer);
  // //   const response1 = await fetch(`${this.host}/connections`, {
  // //     method: 'POST',
  // //     body: JSON.stringify({userUUID:this.id,meetingUUID:this.meetingUUID,offer:offer}),
  // //     headers: {
  // //       'Content-Type': 'application/json'
  // //     }
  // //   });
  // //   const received = await response1.json();
  // //   const remotePeerConnection = received.connection;
  // //   this.userIDMap = received.id;
  // //   const { id } = remotePeerConnection;
  // //   await this.localPeerConnection.setRemoteDescription(remotePeerConnection.localDescription);
  // //   //this.logger.debug(3004,"Received Offer",{userUUID:this.userUUID,meetingUUID:this.meetingUUID,remotePeerConnection});
  // //
  // //
  // // }

  // createConnection = async (callbackf = undefined) => {
  //   //console.log("Update Connection Called .....................");
  //   const response1 = await fetch(`${this.host}/connections`, {
  //     method: 'POST',
  //     body: JSON.stringify({ userUUID: this.id, meetingUUID: this.meetingUUID }),
  //     headers: {
  //       'Content-Type': 'application/json'
  //     }
  //   });
  //   const received = await response1.json();
  //   const remotePeerConnection = received.connection;
  //   this.userIDMap = received.id;
  //   const { id } = remotePeerConnection;
  //   console.log("received ...", received);
  //   //this.logger.debug(3004,"Received Offer",{userUUID:this.userUUID,meetingUUID:this.meetingUUID,remotePeerConnection});

  //   try {
  //     await this.localPeerConnection.setRemoteDescription(remotePeerConnection.localDescription);
  //     console.log("applied offer from backend ..callback to add tracks");
  //     //   this.localStream.getTracks().forEach(track => localPeerConnection.addTrack(track, this.localStream));
  //     if (this.callbackf != undefined) this.callbackf(this.localPeerConnection);
  //     const originalAnswer = await this.localPeerConnection.createAnswer();
  //     const updatedAnswer = new RTCSessionDescription({
  //       type: 'answer',
  //       sdp: this.stereo ? this.enableStereoOpus(originalAnswer.sdp) : originalAnswer.sdp
  //     });

  //     await this.localPeerConnection.setLocalDescription(updatedAnswer);
  //     console.log("applied answer from backend ..");
  //     //this.logger.debug(3005,"Send Answer to Remote with post",{userUUID:this.userUUID,meetingUUID:this.meetingUUID});
  //     await fetch(`${this.host}/connections/${id}/remote-description`, {
  //       method: 'POST',
  //       body: JSON.stringify({ userUUID: this.id, meetingUUID: this.meetingUUID, desc: this.localPeerConnection.localDescription }),
  //       headers: {
  //         'Content-Type': 'application/json'
  //       }
  //     });
  //     console.log("responese for post answer received..");
  //     //  this.logger.debug(3006,"Answer Complete",{userUUID:this.userUUID,meetingUUID:this.meetingUUID});
  //     console.log("returning...", this.localPeerConnection, this.userIDMap);
  //     return { peer: this.localPeerConnection, id: this.userIDMap };
  //   } catch (error) {
  //     this.logger.error("Facade", "Angular exception handler inside createConnection() in backendpeerconnection.ts Facade", error);
  //   }
  // }

  // updateConnection = async (callbackf = undefined) => {
  //   //console.log("Update Connection Called .....................");
  //   const response1 = await fetch(`${this.host}/connections`, {
  //     method: 'POST',
  //     body: JSON.stringify({ userUUID: this.id, meetingUUID: this.meetingUUID }),
  //     headers: {
  //       'Content-Type': 'application/json'
  //     }
  //   });
  //   const received = await response1.json();
  //   const remotePeerConnection = received.connection;
  //   this.userIDMap = received.id;
  //   const { id } = remotePeerConnection;
  //   console.log("received ...", received);
  //   //this.logger.debug(3004,"Received Offer",{userUUID:this.userUUID,meetingUUID:this.meetingUUID,remotePeerConnection});

  //   try {
  //     await this.localPeerConnection.setRemoteDescription(remotePeerConnection.localDescription);
  //     console.log("applied offer from backend ..");
  //     //   this.localStream.getTracks().forEach(track => localPeerConnection.addTrack(track, this.localStream));
  //     // if(callbackf != undefined) this.callbackf(this.localPeerConnection);
  //     const originalAnswer = await this.localPeerConnection.createAnswer();
  //     const updatedAnswer = new RTCSessionDescription({
  //       type: 'answer',
  //       sdp: this.stereo ? this.enableStereoOpus(originalAnswer.sdp) : originalAnswer.sdp
  //     });

  //     await this.localPeerConnection.setLocalDescription(updatedAnswer);
  //     console.log("applied answer from backend ..");
  //     //this.logger.debug(3005,"Send Answer to Remote with post",{userUUID:this.userUUID,meetingUUID:this.meetingUUID});
  //     await fetch(`${this.host}/connections/${id}/remote-description`, {
  //       method: 'POST',
  //       body: JSON.stringify({ userUUID: this.id, meetingUUID: this.meetingUUID, desc: this.localPeerConnection.localDescription }),
  //       headers: {
  //         'Content-Type': 'application/json'
  //       }
  //     });
  //     console.log("responese for post answer received..");
  //     //  this.logger.debug(3006,"Answer Complete",{userUUID:this.userUUID,meetingUUID:this.meetingUUID});
  //     console.log("returning...", this.localPeerConnection, this.userIDMap);
  //     return { peer: this.localPeerConnection, id: this.userIDMap };
  //   } catch (error) {
  //     this.logger.error("Facade", "Angular exception handler inside updateConnection() in backendpeerconnection.ts Facade", error);
  //   }
  // }

  // close() {
  //   this.localPeerConnection.close();
  // }

  // getMeetingTracks = async (userUUID, meetingUUID) => {
  //   let url = this.host + "/connections/getmeetingtracks";
  //   console.log(url);
  //   let a = await fetch(url, {
  //     method: 'POST',
  //     body: JSON.stringify({ userUUID: userUUID, meetingUUID: meetingUUID }),
  //     headers: {
  //       'Content-Type': 'application/json'
  //     }
  //   });
  //   const received = await a.json();
  //   return received;
  //   //  this.userIDMap = received.id;
  //   //return a;
  // }

  // getTrack = async (from, to) => {
  //   let url = this.host + "/gettrack";
  //   console.log(url);
  //   let a = await fetch(url, {
  //     method: 'POST',
  //     body: JSON.stringify({ from: from, to: to }),
  //     headers: {
  //       'Content-Type': 'application/json'
  //     }
  //   });
  //   let b = await a.json();
  //   console.log(b);
  // }

  // addTrack = async (id) => {
  //   let url = this.host + "/addtrack";
  //   console.log(url);
  //   let a = await fetch(url, {
  //     method: 'POST',
  //     body: JSON.stringify({ from: id }),
  //     headers: {
  //       'Content-Type': 'application/json'
  //     }
  //   });
  //   let b = await a.json();
  //   console.log(b);
  //   return b;
  // }

  // join = async (id) => {
  //   let url = this.host + "/join";
  //   console.log(url);
  //   console.log(this.id);
  //   let a = await fetch(url, {
  //     method: 'POST',
  //     body: JSON.stringify({ from: id }),
  //     headers: {
  //       'Content-Type': 'application/json'
  //     }
  //   });
  //   let b = await a.json();
  //   console.log(b);
  // }

  // enableStereoOpus(sdp) {
  //   return sdp.replace(/a=fmtp:111/, 'a=fmtp:111 stereo=1\r\na=fmtp:111');
  // }
}
