import { Component, AfterViewInit, ElementRef, ViewChild, ViewContainerRef } from '@angular/core';
import { EventService } from '../service/event.service';
// import { ApiService } from '../service/api.service';
import { RtcService } from "../service/rtc.service";
import { LoggerService } from '../service/logger/logger.service';
import { ContextService } from "../service/context.service";
import { globalNotification } from '../service/globalnotification.service';

@Component({
  selector: 'app-markeriw',
  templateUrl: './markeriw.component.html',
  styleUrls: ['./markeriw.component.css']
})

export class MarkeriwComponent extends google.maps.InfoWindow implements AfterViewInit {
  model;
  globalModal;
  appContext;
  userData_: any;
  eventData_: any;
  rtc;
  isSelf: Boolean = false;
  profilePicImageSize: Number = 4194304;
  local_media_stream;
  servers;
  private peer_connection: RTCPeerConnection;
  peer_media_elements = {};
  peers;
  count: Number = 0;
  onVideoCall: Boolean = false;
  onAudioCall: Boolean = false;
  callAcceptCount: Number = 0;
  callAcceptStatus;
  selfUserMarker;
  usersList = [];
  infoWindowContent;
  disableVideoNotification: Boolean = false;

  @ViewChild('team_info_list') team_info_list: ElementRef;
  @ViewChild('other_users_part') other_users_part: ElementRef;
  @ViewChild('ttexUserInfowindow', { read: ViewContainerRef }) ttexUserInfowindow: any;

  constructor(private eventService: EventService, private rtcService: RtcService,
    private _logger: LoggerService, private _appContext: ContextService) {
    super({
      pixelOffset: new google.maps.Size(-9, -65)
    });
    this.appContext = _appContext.eventData;

    this._logger.debug("UI", "Marker InfoWindow Constructor", { currentUser: _appContext.currentUser });
  }

  ngAfterViewInit() {
    // this.initIW(this._appContext['currentUser']);

    // setTimeout(() => {
      this._appContext['infoWindowContent'] = null;
      // this._appContext['infoWindowContent'] = this.getTtexUserInfowindowContent();
      console.log(this.infoWindowContent);
    // }, 300)
  }

  initIW(userData) {
    // this._logger.debug("UI", "Marker InfoWindow Initialize Started.", { component: "Markeriw", userData: userData });
    this.local_media_stream = null;
    this.userData_ = userData['userObject'];
    this.eventData_ = this.appContext;
    this.isSelf = true; //userData['isSelf'];
    this.peers = {};

    this.servers = {
      iceServers: [
        {
          urls: [
            "turn:116.203.199.95:3478",
            "turn:116.203.129.198:3478",
            "turn:116.203.180.250:3478",
          ],
          username: "riverway",
          credential: "Apollo13",
        },
      ]
    };
    // this.peer_connection = new RTCPeerConnection(this.servers);

    this.globalModal = {
      displayPictureChangeModal: document.getElementById('info_dp_change_modal'),
      displayPictureChangeForm: document.getElementById('profilePicForm'),
      displayPictureChangeCloseBtn: document.getElementById('profilePicClose'),
      displayPictureChangeInput: document.getElementById('profilePicUrl'),
      displayPictureChangeErr: document.getElementById('profilePicErr'),
      displayPictureDelete: document.getElementById('profileDelete'),
      displayPictureChangeSizeErr: document.getElementById('profilePicSizeErr'),
      loaderModal: document.getElementsByClassName("screen_loder_wrapper")[0]
    }

    // this.globalModal.displayPictureDelete.addEventListener('click', function (e) {
    //   this.globalModal.displayPictureChangeModal.setAttribute('style', 'display: none;');
    //   this.apiService.deleteDP().subscribe((data) => {
    //     console.log(data);
    //     this.onUpdate(data['userDetails']);

    //     this._appContext.selfuserupdated.next(data['userDetails']);

    //   });
    // }.bind(this));

    this._appContext.userListUpdated.subscribe((userList: any) => {
      // this._logger.info(1002, 'User List Update Received', { eventObj: this.eventObj, userObj: this.userObj, component: "Navbar" });
      this.usersList = userList;

    });

    /* this.apiService.getChatHistory(userData['userObject']['userUUID']).subscribe(data => {
      if (data['chatHistory']) {
        var chatHistory = data['chatHistory'];
        if (chatHistory.length > 0) {
          for (let i = 0; i < chatHistory.length; i++) {
            let chat_json_parsed = JSON.parse(chatHistory[i]);
            let chat_to_name = chat_json_parsed['to_name'];
            let chat_from_name = userData['userObject']['userUUID'];
            let chat_msg = chat_json_parsed['msg'];
            let msgTimestamp = new Date(chat_json_parsed['timestamp']).getHours() + ":" + new Date(chat_json_parsed['timestamp']).getMinutes();
            if (chat_to_name == chat_from_name) {
              this.sendMessage(chat_msg, msgTimestamp, chat_json_parsed['ack_timestamp'], true);
            }
            else {
              this.receiveMessage(chat_msg, msgTimestamp, true)
            }
          }
        }
      }
    }); */


    this.eventService.userDetailUpdatedFor(userData['userObject']['userUUID']).subscribe((updateUser) => {
      // this._logger.debug("UI", "Marker InfoWindow User Details Update", { component: "Markeriw", updatedUserData: updateUser });
      try {
        this.onUpdate(updateUser);
      }
      catch (err) {
        console.log(err + " USERID: " + this.userData_['userUUID']);
      }
    });

    this.socketServices();

    // this._logger.debug("UI", "Marker InfoWindow Initialize Ended.", { component: "Markeriw", userData: userData });
  }


  socketServices() {
    /*
    this.rtcService.newMessageListen(userData['userObject']['userUUID']).subscribe((newMessage) => {
      let hour = (new Date(newMessage['timestamp']).getHours()).toString();
      let min = (new Date(newMessage['timestamp']).getMinutes().toString())
      if (Number(hour) >= 0 && Number(hour) <= 9)
        hour = '0' + hour;
      if (Number(min) >= 0 && Number(min) <= 9)
        min = '0' + min;
      let msgTimestamp = hour + ":" + min;

      if (newMessage['MsgType'] == "Group") {
        this.selfUserMarker = this._appContext.hmark[this._appContext.currentUser['userUUID']];
        this.receiveMessageGroup(newMessage.msg, msgTimestamp, null, false);
      } else {
        this.rtcService.msgRecievedSuccess(newMessage.ack_timestamp, userData['userObject']['userUUID']);
        let chatNotifyTone = new Audio('assets/audio/dew_drops.mp3');
        chatNotifyTone.play();
        this.receiveMessage(newMessage.msg, msgTimestamp, false)
      }
    });

    this.rtcService.triggerHoldListen(userData['userObject']['userUUID']).subscribe((data) => {
      this.model.audioStatus.innerHTML = "CALL ON HOLD";
      this.model.remoteTag.pause();
      this.model.videoTag.pause();
      this.model.audioCallHold.lastElementChild.setAttribute('class', 'fas fa-pause-circle fa-2x grey');
    });

    this.rtcService.callRequestListen(userData['userObject']['userUUID']).subscribe((callRequestData) => {
      this._logger.debug("UI", "Marker InfoWindow Call Request", { component: "Markeriw", userUUID: userData['userObject']['userUUID'], callRequestData: callRequestData });
      this.callAcceptStatus = callRequestData['call'];
      if (this.model.ringTone) {
        this.model.ringTone.currentTime = 0; // set the ringtone play time elapsed to 0.
        this.model.ringTone.play();
      }
      this.model.profilePage.setAttribute("style", "display: none;");
      this.model.videoPage.setAttribute("style", "display: none;");
      this.model.chatPage.setAttribute("style", "display:none;");
      this.model.call_accept_rejectPage.setAttribute("style", "display: block");
      this.model.call_accept_rejectPage.setAttribute("id", callRequestData.type);
      this.model.call_accept_rejectPage.getElementsByClassName('callerName')[0].innerHTML = userData['userObject']['userName'];
      this.model.call_accept_rejectPage.getElementsByClassName('callType')[0].innerText = callRequestData.type == "audio" ? "Incoming Audio Call" : "Incoming Video Call";
    });

    if (this.isSelf) {

      this.rtcService.setChannelDataInterval({ channel: this.appContext.eventUUID });
      this.rtcService.getChannelData().subscribe(data => {

        // check if there's group call ongoing.
        if (data.room && data.room.callerId) {
          this.model.joinGroupBtn.title = `Join on going ${data.room.callMode} call`;
          this.model.joinGroupBtn.setAttribute('style', 'display:block !important');
        } else {
          this.model.joinGroupBtn.title = ``;
          this.model.joinGroupBtn.setAttribute('style', 'display:none !important');
        }
      });

      this.rtcService.micMuteListen().subscribe(data => {
        this.model.audioPageMicGroupMute.click();
        this.model.videoPageMicGroupMute.click();
      });

      this.rtcService.videoMuteListen().subscribe(data => {
        this.model.videoPageVideoGroupMute.click();
      });

      this.rtcService.broadcastMicMuteListen().subscribe(data => {
        if (data.status == 'mute') {
          $(this.model.content).find(`.${data.mode}-${data.userUUID.split('User:')[1]} .fa-microphone-slash`).addClass('group_muted_control');
        } else {
          $(this.model.content).find(`.${data.mode}-${data.userUUID.split('User:')[1]} .fa-microphone-slash`).removeClass('group_muted_control');
        }
      });

      this.rtcService.broadcastVideoMuteListen().subscribe(data => {
        if (data.status == 'mute') {
          $(this.model.content).find(`.video-${data.userUUID.split('User:')[1]} .fa-video-slash`).addClass('group_muted_control');
        } else {
          $(this.model.content).find(`.video-${data.userUUID.split('User:')[1]} .fa-video-slash`).removeClass('group_muted_control');
        }
      });

      this.rtcService.disconectUserFromGroupListen().subscribe(data => {
        if (data.mode == 'audio')
          this.model.audioPageDisconnectCall.click();
        else
          this.model.videoPageDisconnectCall.click();
      });

      this.globalNotification.listenAcceptNotification.subscribe(data => {
        this.globalNotification.hideNotification();
        if (data.acceptType == 'withoutvideo' && data.notificationData.type == 'video') {
          this.disableVideoNotification = true;
        } else if (data.acceptType == 'reject') {
          this.model.rejectGroupCall.click();
          return;
        }

        this.model.acceptGroupCall.click();
      });

      this.apiService.getGroupChatHistory(this.appContext.eventUUID).subscribe(data => {
        if (data['chatHistory']) {
          var chatHistory = data['chatHistory'];
          if (chatHistory.length > 0) {
            for (let i = 0; i < chatHistory.length; i++) {
              let chat_json_parsed = JSON.parse(chatHistory[i]);
              let chat_from_name = chat_json_parsed['from_name'];
              let selfUserID = this.getSelfUserUUID();
              let chat_msg = chat_json_parsed['msg'];
              let msgTimestamp = new Date(chat_json_parsed['timestamp']).getHours() + ":" + new Date(chat_json_parsed['timestamp']).getMinutes();
              if (chat_from_name == selfUserID) {
                this.sendMessageGroup(chat_msg, msgTimestamp, '', true);
              }
              else {
                this.receiveMessageGroup(chat_msg, msgTimestamp, this._appContext.userDict[chat_from_name].userName, true);
              }
            }
          }
        }
      });

    }

    this.rtcService.groupCallListen().subscribe((callRequestData) => {
      if (this.isSelf) {
        this.globalNotification.showNotification({
          callType: 'group',
          type: callRequestData.callMode,
          caller: this._appContext.userDict[callRequestData.nick].userName,
          userUUID: callRequestData.nick
        });

        let callMode = callRequestData.callMode;
        Object.keys(this._appContext.hmark).map(userID => {
          this._appContext.hmark[userID].infoWindow.peer_connection = new RTCPeerConnection(this.servers);
        });

        // this.model.profilePage.setAttribute("style", "display: none;");
        // this.model.audioOngoingGroupPage.setAttribute('style', 'display:none;');
        // this.model.videoOngoingGroupPage.setAttribute('style', 'display:none;');
        // this.model.videoPageGroup.setAttribute('style', 'display:none;');
        // this.model.audioPageGroup.setAttribute("style", "display:none;");
        // this.model.content.setAttribute('style', 'display:block;');
        // this.model.call_accept_group_rejectPage.setAttribute('style', 'display:block;');
        this._appContext.groupCallMode = callMode;

        // if (callMode == 'audio') {
        //   this.model.call_accept_group_rejectPage.getElementsByClassName('callType')[0].innerText = "Incoming Group Audio Call";
        // } else {
        //   this.model.call_accept_group_rejectPage.getElementsByClassName('callType')[0].innerText = "Incoming Group Video Call";
        // }
      }
    });

    this.rtcService.groupAddPeerListen(userData['userObject']['userUUID']).subscribe((data) => {
      var peer_id = data.peer_id;
      this.rtcService.peers[data.to] = this._appContext.hmark[data.to].infoWindow.peer_connection;
      let infowindow = this._appContext.hmark[data.to].infoWindow;
      let peer = infowindow.peer_connection;

      peer.onicecandidate = function (event) {
        if (event.candidate) {
          this.rtcService.relayICECandidate(peer_id, event);
        }
      }.bind(this);

      var remote_media: any;
      peer.ontrack = function (event: any) {
        let callMode = this._appContext.groupCallMode;

        if ($(this.getSelfUserIW().model.content).find(`.${callMode}-${data.to.split('User:')[1]}`).length > 0) {
          return;
        }

        let parentVideo = this.createVideoParentElement(infowindow.userData_.userName || infowindow.userData_.userUUID, infowindow.userData_.userUUID, callMode);
        let videoElement = this.createVideoElement();
        parentVideo.append(videoElement);
        remote_media = videoElement;

        //remote_media.autoplay = true;
        if (remote_media.muted) {
          remote_media.muted = false;
        };

        remote_media.srcObject = event.streams[0];
        this.remote_video = remote_media;

        if (callMode == 'audio') {
          this.getSelfUserIW().model.audio_team_call_list_section.append(parentVideo)
        } else {
          this.getSelfUserIW().model.video_team_call_list_section.append(parentVideo)
        }

        // this.peer_media_elements[peer_id] = remote_media;
      }.bind(this)


      if (data.should_create_offer) {
        peer.createOffer().then(function (local_description: any) {
          peer.setLocalDescription(local_description,
            function () {
              // this.socket.emit('relaySessionDescription',
              // {'peer_id': peer_id, 'session_description': local_description});
              this.rtcService.relaySessionDescription(peer_id, local_description);
            }.bind(this),
            function () {
              alert("Offer setLocalDescription failed!");
            }
          );

        }.bind(this), function (error) {
          console.log("Error sending offer: ", error);
        });
      }
    });

    this.rtcService.groupSessionDescriptionListen(userData['userObject']['userUUID']).subscribe((data) => {

      var peer_id = data.peer_id;
      var peer = this._appContext.hmark[data.nick].infoWindow.peer_connection;
      var remote_description = data.session_description;

      var desc = new RTCSessionDescription(remote_description);
      peer.setRemoteDescription(desc,
        function () {
          if (remote_description.type == "offer") {
            peer.createAnswer(
              function (local_description: any) {
                peer.setLocalDescription(local_description,
                  function () {
                    this.rtcService.relaySessionDescription(peer_id, local_description);
                  }.bind(this),
                  function (error) {
                    console.log("+++ Answer setLocalDescription failed: ", error.toString());
                  }
                );
              }.bind(this),
              function (error) {
                console.log("+++ Error creating answer: ", error.toString());
                console.log(peer);
              });
          }
        }.bind(this),
        function (error) {
          console.log("+++ setRemoteDescription error: ", error);
        }
      );
      console.log("Description Object: ", desc);
    });

    this.rtcService.iceCandidate().subscribe((data) => {
      var peer = this._appContext.hmark[data.nick].infoWindow.peer_connection;
      var ice_candidate = data.ice_candidate;

      peer.addIceCandidate(new RTCIceCandidate(ice_candidate)).then(e => {
      }).catch(e => {
      });;
    });

    this.rtcService.callHoldListen(userData['userObject']['userUUID']).subscribe((holdDetails) => {
      this.model.audioCallHold.setAttribute('style', 'display: none;');
      this.model.remoteTag.pause();
      this.model.videoTag.pause();
      $(".customMarker-" + holdDetails['user'].split('User:')[1] + " .audioStatus").html("CALL ON HOLD");
      // this.model.audioStatus.innerHTML = "CALL ON HOLD";
    });

    this.rtcService.callUnHoldListen(userData['userObject']['userUUID']).subscribe((holdDetails) => {
      this.model.audioCallHold.setAttribute('style', 'display: inline-block;');
      this.model.remoteTag.play();
      this.model.videoTag.play();
      $(".customMarker-" + holdDetails['user'].split('User:')[1] + " .audioStatus").html("CONNECTED");
      // this.model.audioStatus.innerHTML = "CONNECTED";
    });

    this.rtcService.hangupListen(userData['userObject']['userUUID']).subscribe(() => {
      this.hangUp();
      this.model.videoPage.setAttribute('style', 'display:none');
      this.model.audioPage.setAttribute('style', 'display:none');
      this.model.chatPage.setAttribute('style', 'display:none');
      this.model.profilePage.setAttribute('style', 'display:block');
    });

    this.rtcService.removePeerListen(userData['userObject']['userUUID']).subscribe((config) => {
      this.onAudioCall = false;
      this.onVideoCall = false;
      this.model.audioStatus.innerHTML = "Calling";
      this.model.ringTone.pause();
      this.model.dialTone.pause();
      if (this.model.call_accept_rejectPage.getAttribute('style').split(': ')[1] == 'block') {
        this.model.call_accept_rejectPage.setAttribute('style', 'display:none');
        this.model.videoPage.setAttribute('style', 'display:none');
        this.model.audioPage.setAttribute('style', 'display:none');
        this.model.profilePage.setAttribute('style', 'display:block');
      }
      this.removePeer(config);
    });

    this.eventService.lastSeenSubject.subscribe((data: any) => {
      if (!this.isSelf) {
        if (data.userUUID == userData['userObject']['userUUID']) {
          if (data.changed) {
            this.model.lastSeen.setAttribute('style', 'text-align: center; font-size: 12px; display:block; color: #FFA500;');
            this.model.lastSeen.innerHTML = "LAST SEEN: " + data.lastSeen.toLocaleTimeString();
            $(".last_seen_chat").html("Last seen " + data.lastSeen.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }));
            $(".last_seen_chat").css({ color: "white", 'font-size': "10px" });

          }
          else {
            this.model.lastSeen.setAttribute('style', 'text-align: center; font-size: 12px; display:block; color: #00FF7F;');
            this.model.lastSeen.innerHTML = "ACTIVE";
            $(".last_seen_chat").html("<i class='fas fa-circle' style='color:#b5e550'></i> Online");
            $(".last_seen_chat").css({ color: "white", 'font-size': "10px" });
          }
        }
      }
    });

    this.rtcService.addPeerListen(userData['userObject']['userUUID']).subscribe((addPeer) => {
      this.model.dialTone.currentTime = 0;
      this.model.dialTone.pause();
      this.addPeer(addPeer);
    });

    this.rtcService.userBusyListen(userData['userObject']['userUUID']).subscribe((userBusyData) => {
      // this.model.dialTone.pause();
      // this.model.call_accept_rejectPage.setAttribute('style', 'display:none');
      // this.model.videoPage.setAttribute('style', 'display:none');
      // this.model.audioPage.setAttribute('style', 'display:none');
      // this.model.profilePage.setAttribute('style', 'display:block');
      // this.model.profileInfo.setAttribute('style','text-align: center; display:block; color: #DC143C;');
      // this.model.profileInfo.innerText="USER BUSY";
      // setTimeout(()=>{
      //   this.model.profileInfo.setAttribute('style','text-align: center; display:none; color: #DC143C;');
      //   this.model.profileInfo.innerText="";
      // }, 3000);
    });

    this.rtcService.userNotWillingNowToAttendCallListen(userData['userObject']['userUUID']).subscribe((notAttendData) => {
      this.hangUp();
      this.model.dialTone.pause();
      if (notAttendData.callMode == "audio") {
        this.model.audioPage.setAttribute('style', 'display:none');
        this.model.profilePage.setAttribute('style', 'display:block');
      }
      else {
        this.model.videoPage.setAttribute('style', 'display:none');
        this.model.profilePage.setAttribute('style', 'display:block');
      }
      this.model.profileInfo.setAttribute('style', 'text-align: center; display:block; color: #DC143C;');
      this.model.profileInfo.innerText = "CALL DECLINED";
      setTimeout(() => {
        this.model.profileInfo.setAttribute('style', 'text-align: center; display:none; color: #DC143C;');
        this.model.profileInfo.innerText = "";
      }, 3000);
    });

    this.rtcService.removePeerListenGroup().subscribe((data) => {
      if (this.isSelf) {
        this.hangUpGroup.bind(this)({ ...data, remove: true });
      }
    });

    this.rtcService.listenInitiatorLeaveGroup().subscribe(data => {
      if (this.isSelf) {
        this.hangUpGroup.bind(this)({ ...data, self: true, initiator: true });
      }
    });

    this.rtcService.listenShowAllGroup().subscribe(data => {
      if (this.isSelf) {
        this.hangUpGroup.bind(this)({ ...data, self: true, showAll: true });
      }
    });
    */
  }


  hangUpGroup({ self, to, remove, peer_id }) {
    if (this.peer_connection) {
      this.peer_connection.ontrack = null;
      this.peer_connection.oniceconnectionstatechange = null;
      this.peer_connection.onsignalingstatechange = null;
      this.peer_connection.onicegatheringstatechange = null;
      this.peer_connection.onnegotiationneeded = null;
      this.peer_connection.close();
      this.peer_connection = null;
    }

    if (this._appContext.groupCallTimeout) {
      clearTimeout(this._appContext.groupCallTimeout);
    }

    if (this.local_media_stream) {
      this.local_media_stream.getTracks().forEach(stream => stream.stop());
      this.local_media_stream = null;
    }

    // if(remove) {
    //   if (this.peer_media_elements) {
    //     if (peer_id in this.peer_media_elements) {
    //       this.peer_media_elements[peer_id].remove();
    //     }
    //     delete this.peer_media_elements[peer_id];
    //   }
    // }

    if (self) {
      Object.keys(this._appContext.hmark).map(userID => {
        if (this._appContext.hmark[userID].infoWindow.local_media_stream) {
          (<MediaStream>this._appContext.hmark[userID].infoWindow.local_media_stream).getTracks().forEach(stream => stream.stop());
          this._appContext.hmark[userID].infoWindow.local_media_stream = null;
          this._appContext.hmark[userID].infoWindow.peer_connection = null;
        }
      });

      this.closeGroupAllPages();

      if (this.model.profilePage.style.display !== 'none')
        this.model.profilePage.setAttribute("style", "display: block;");

      let videogroup = this.model.content.getElementsByClassName('team_call_list');
      $(videogroup).find('video').each((index, element) => {
        if (element.srcObject) {
          let stream = element.srcObject;
          // let tracks = stream.getTracks();
          // tracks.forEach(function (track) {
          //   track.stop();
          // });
          element.srcObject = null;
        }
      });

      if (this._appContext.groupCallMode == 'audio') {
        this.model.content.getElementsByClassName('audio team_call_list')[0].innerHTML = '';
      } else {
        this.model.content.getElementsByClassName('video team_call_list')[0].innerHTML = '';
      }

    } else {
      let uniqName = to.split('User:')[1];
      if (this._appContext.groupCallMode == 'audio') {
        $(`.audio-${uniqName}`).remove();
      } else {
        $(`.video-${uniqName}`).remove();
      }
    }
  }

  onUpdate(userData) {
    this.userData_ = userData;
    this.updateInfoWindow();
  }

  validateEmail(sEmail) {
    var reEmail = /^(?:[\w\!\#\$\%\&\'\*\+\-\/\=\?\^\`\{\|\}\~]+\.)*[\w\!\#\$\%\&\'\*\+\-\/\=\?\^\`\{\|\}\~]+@(?:(?:(?:[a-zA-Z0-9](?:[a-zA-Z0-9\-](?!\.)){0,61}[a-zA-Z0-9]?\.)+[a-zA-Z0-9](?:[a-zA-Z0-9\-](?!$)){0,61}[a-zA-Z0-9]?)|(?:\[(?:(?:[01]?\d{1,2}|2[0-4]\d|25[0-5])\.){3}(?:[01]?\d{1,2}|2[0-4]\d|25[0-5])\]))$/;
    if (!sEmail.match(reEmail)) {
      return false;
    }
    return true;
  }

  sanitizeImage(image) {
    return 'data:image/jpg;base64,' + image;
  }

  validatePhone(event) {
    var charCode = event.which || event.keyCode;
    console.log(charCode)

    if (charCode > 47 && charCode < 58)
      return true;
    else
      return false;
  }

  updateInfoWindow() {
    let model = this.model;
    model.userName.value = this.userData_.userName || "";
    model.emailLabel.innerHTML = this.userData_.useremail || "";
    model.mobileLabel.innerHTML = this.userData_.usermobile || "";
    model.emailLabel_o.innerHTML = this.userData_.useremail || "";
    model.mobileLabel_o.innerHTML = this.userData_.usermobile || "";
    model.profilePic.getElementsByTagName('img')[0].src = this.userData_.userimg ? this.sanitizeImage(this.userData_.userimg) : "assets/img/user-prof-pic.png";
    model.audioImg.src = this.userData_.userimg ? this.sanitizeImage(this.userData_.userimg) : "assets/img/user-prof-pic.png";
    model.callImg.src = this.userData_.userimg ? this.sanitizeImage(this.userData_.userimg) : "assets/img/user-prof-pic.png";
  }

  handleKeyUp(event: any) {
    // Code here
  }

  getTtexUserInfowindowContent() {
    // alert("get tedxx")
    try {
      var content = document.createElement('div');
      var selfUserPart = document.createElement('div');
      var otherUserPart = document.createElement('div');
      content.innerHTML = document.getElementById('ttexUserInfowindow').innerHTML;
      selfUserPart.innerHTML = document.getElementById('team_info_list').innerHTML;
      otherUserPart.innerHTML = document.getElementById('other_users_part').innerHTML;

      // content['selfUserPart'] = selfUserPart;
      // content['otherUserPart'] = selfUserPart;

      var userName = content.getElementsByClassName('profile_name')[0];
      var infoWinColor = content.getElementsByClassName('title_top_chat')[0];
      var emailEditField = content.getElementsByClassName('email_edit_field')[0];
      var otpEditField = content.getElementsByClassName('otp_edit_field')[0];
      var mobileEditField = content.getElementsByClassName('mobile_edit_field')[0];

      var mobileLabel = selfUserPart.getElementsByClassName('mobile_label')[0];
      var emailLabel = selfUserPart.getElementsByClassName('email_label')[0];
      var emailSubmit = selfUserPart.getElementsByClassName('email_submit')[0];
      var otpSubmit = selfUserPart.getElementsByClassName('otp_submit')[0];
      var mobileSubmit = selfUserPart.getElementsByClassName('mobile_submit')[0]
      var editEmail = selfUserPart.getElementsByClassName('editEmail')[0];
      var editOtp = selfUserPart.getElementsByClassName('editOtp')[0];
      var editMobile = selfUserPart.getElementsByClassName('editMobile')[0];
      var email_holder = selfUserPart.getElementsByClassName('email_holder_new')[0];
      var phone_holder = selfUserPart.getElementsByClassName('phone_holder')[0];
      var email_edit_input = selfUserPart.getElementsByClassName('email_edit_input')[0];
      var otp_edit_input = selfUserPart.getElementsByClassName('otp_edit_input')[0];
      var mobile_edit_input = selfUserPart.getElementsByClassName('mobile_edit_input')[0];
      var email_edit_field = selfUserPart.getElementsByClassName('email_edit_field')[0];
      var mobile_edit_field = selfUserPart.getElementsByClassName('mobile_edit_field')[0];
      var re_edit_email = selfUserPart.getElementsByClassName('re_edit_email')[0];
      var re_edit_phone = selfUserPart.getElementsByClassName('re_edit_phone')[0];
      var email_cancel = selfUserPart.getElementsByClassName('email_cancel')[0];
      var mobile_cancel = selfUserPart.getElementsByClassName('mobile_cancel')[0];
      var mobile_error_message = selfUserPart.getElementsByClassName('mobile_error_message')[0];
      var email_error_message = selfUserPart.getElementsByClassName('email_error_message')[0];

      var chatBtn = content.getElementsByClassName('team_chat_view')[0];
      var audioBtn = content.getElementsByClassName('team_user_call')[0];
      var videoBtn = content.getElementsByClassName('team_user_video_call')[0];
      var joinGroupBtn = content.getElementsByClassName('team_chat_join')[0];
      var chatBtnGroup: HTMLCollection;
      var videoBtnGroup: HTMLCollection;
      var videoBtnGroup: HTMLCollection;

      // let videoPageGroup = content.getElementsByClassName("chat_box groupbox user_video")[0];
      let videoPageGroup = content.getElementsByClassName("chat_box groupbox group_video")[0];
      let audioPageGroup = content.getElementsByClassName("chat_box groupbox user_audio")[0];
      let audiopage_list_row = content.getElementsByClassName("audiopage_list_row")[0];
      let videopage_list_row = content.getElementsByClassName("videopage_list_row")[0];
      let chatPageGroup = content.getElementsByClassName("chat_box groupbox chatwindow")[0];
      let audioOngoingGroupPage = content.getElementsByClassName("chat_box groupbox user_ongoing_audio")[0];
      let videoOngoingGroupPage = content.getElementsByClassName("chat_box groupbox user_ongoing_video")[0];
      let call_accept_group_rejectPage = content.getElementsByClassName("chat_box groupbox accept_reject_call")[0];
      let audio_team_call_list_section = audioOngoingGroupPage.getElementsByClassName("team_call_list")[0];
      let video_team_call_list_section = videoOngoingGroupPage.getElementsByClassName("team_call_list")[0];
      let audioStatusGroup = audioPageGroup.getElementsByClassName("audioStatusGroup")[0];
      let videoStatusGroup = videoPageGroup.getElementsByClassName("videoStatusGroup")[0];
      let videoPageMicGroupMute = videoOngoingGroupPage.getElementsByClassName("audio_mute")[0];
      let audioPageMicGroupMute = audioOngoingGroupPage.getElementsByClassName("audio_mute")[0];

      let videoPageVideoGroupMute = videoOngoingGroupPage.getElementsByClassName("video_mute")[0];
      let videoPageDisconnectCall = videoOngoingGroupPage.getElementsByClassName("call_cut")[0];
      let audioPageDisconnectCall = audioOngoingGroupPage.getElementsByClassName("call_cut")[0];
      let audioPageMessage = audioOngoingGroupPage.getElementsByClassName("audiopage_msg")[0];
      let videoPageMessage = videoOngoingGroupPage.getElementsByClassName("videopage_msg")[0];
      let close_audio_userlist = audioOngoingGroupPage.getElementsByClassName("close_audio_userlist")[0];
      let close_video_userlist = videoOngoingGroupPage.getElementsByClassName("close_video_userlist")[0];
      let audiomsg_btn_close = audioOngoingGroupPage.getElementsByClassName("audiomsg_btn_close")[0];
      let videomsg_btn_close = videoOngoingGroupPage.getElementsByClassName("videomsg_btn_close")[0];

      var mobileLabel_o = otherUserPart.getElementsByClassName('mobile_label_o')[0];
      var emailLabel_o = otherUserPart.getElementsByClassName('email_label_o')[0];

      var detailsEditParent = content.getElementsByClassName('sub_bottom_bx')[0];

      // Profile Picture
      var profilePicRef = content.getElementsByClassName("profile_user")[0];

      // chat selectors
      let senderMsg = content.getElementsByClassName('message')[0];
      let senderMsgGrp = content.getElementsByClassName('message_group')[0];


      let videoPage = content.getElementsByClassName("chat_box teambox user_video")[0];
      let videoCallHolder = content.getElementsByClassName("sub_bottom_bx team_video_call")[0];
      let call_accept_rejectPage = content.getElementsByClassName("chat_box teambox accept_reject_call")[0];
      let callImg = call_accept_rejectPage.getElementsByClassName('callImg')[0];
      let videoMute = videoPage.getElementsByClassName("btns video_mute")[0];
      let videoAudioMute = videoPage.getElementsByClassName("btns audio_mute")[0];
      let fullscreen = videoPage.getElementsByClassName("zoom_icon zoom_video")[0];
      let disconnectVideoCall = videoPage.getElementsByClassName("call_cut")[0];
      let video = videoPage.getElementsByClassName("video_ref")[0];

      if (this.userData_.useremail && this.userData_.useremail.length > 0) {
        email_holder.setAttribute('style', 'display:block');
        editEmail.setAttribute('style', 'display:none');
        email_edit_field.setAttribute('style', 'display:none');
      }

      if (this.userData_.usermobile && this.userData_.usermobile.length > 0) {
        phone_holder.setAttribute('style', 'display:block');
        editMobile.setAttribute('style', 'display:none');
        mobile_edit_field.setAttribute('style', 'display:none');
      }

      if (this.isSelf) {
        chatBtn.classList.add('self');
        audioBtn.classList.add('self');
        videoBtn.classList.add('self');
        joinGroupBtn.classList.add('self');

        var chatBtnGroup = content.getElementsByClassName('team_chat_view self');
        var audioBtnGroup = content.getElementsByClassName('team_user_call self');
        var videoBtnGroup = content.getElementsByClassName('team_user_video_call self');

        chatBtnGroup[0].addEventListener('click', e => {
          this.model.chatContainer.scrollTop = this.model.chatContainer.scrollHeight;
          this.makeGroupChat()
          this._appContext.hmark[this.userData_.userUUID].newGroupMessageCount = 0;
          $(".customMarkerSelf .customMarkerMessage").css('display', 'none');
          $("#newMsg").css('display', 'none');
          $(`.userlist-icons-${this._appContext.currentUser['userUUID'].split('User:')[1]} .message`).css('display', 'none');
        })

        videoBtnGroup[0].addEventListener('click', e => {
          this.makeGroupVideoCall();
        })

        audioBtnGroup[0].addEventListener('click', e => {
          this.makeGroupAudioCall();
        })

        joinGroupBtn.addEventListener('click', e => {

          let callMode = this._appContext.groupCallMode;
          this.closeGroupAllPages();

          this._logger.info("UI", "Marker InfoWindow Call Join Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Audio", callType: "Single" });

          let parentVideo = this.createVideoParentElement(this.userData_['userName'] + " (you)", this.userData_['userUUID'], callMode);
          let videoElement = this.createVideoElement();
          videoElement.muted = true;
          parentVideo.append(videoElement);

          Object.keys(this._appContext.hmark).map(userID => {
            this._appContext.hmark[userID].infoWindow.peer_connection = new RTCPeerConnection(this.servers);
          });

          this.setup_local_media_group(videoElement, function () {
            console.log("local video set up ");
          }, "join", callMode);

          if (callMode == 'audio') {
            this.getSelfUserIW().model.audio_team_call_list_section.append(parentVideo);
          } else {
            this.getSelfUserIW().model.video_team_call_list_section.append(parentVideo);
          }

        })

        detailsEditParent.addEventListener('click', function (e) {
        })

        let toAppend = content.getElementsByClassName("user_profile_bot")[0];
        if (toAppend) {
          toAppend.appendChild(selfUserPart);
        }

        editEmail.addEventListener('click', function (e) {
          email_holder.setAttribute('style', 'display:none');
          email_edit_field.setAttribute('style', 'display:block');
          (<HTMLInputElement>email_edit_input).value = (<HTMLInputElement>emailLabel).innerHTML;
          (<HTMLInputElement>email_edit_input).focus();
        })

        editMobile.addEventListener('click', function (e) {
          phone_holder.setAttribute('style', 'display:none');
          mobile_edit_field.setAttribute('style', 'display:block');
          (<HTMLInputElement>mobile_edit_input).value = (<HTMLInputElement>mobileLabel).innerHTML;
          (<HTMLInputElement>mobile_edit_input).focus();
        })

        re_edit_email.addEventListener('click', function (e) {
          email_holder.setAttribute('style', 'display:none');
          email_edit_field.setAttribute('style', 'display:block');
          (<HTMLInputElement>email_edit_input).value = (<HTMLInputElement>emailLabel).innerHTML;
          (<HTMLInputElement>email_edit_input).focus();
        })

        re_edit_phone.addEventListener('click', function (e) {
          phone_holder.setAttribute('style', 'display:none');
          mobile_edit_field.setAttribute('style', 'display:block');
          (<HTMLInputElement>mobile_edit_input).value = (<HTMLInputElement>mobileLabel).innerHTML;
          (<HTMLInputElement>mobile_edit_input).focus();
        })

        email_cancel.addEventListener('click', function (e) {
          email_error_message.setAttribute("style", "display:none")
          email_holder.setAttribute('style', 'display:block');
          email_edit_field.setAttribute('style', 'display:none');
        })

        mobile_cancel.addEventListener('click', function (e) {
          mobile_error_message.setAttribute("style", "display:none")
          phone_holder.setAttribute('style', 'display:block');
          mobile_edit_field.setAttribute('style', 'display:none');
        })

        email_edit_input.addEventListener('keyup', function (e: KeyboardEvent) {
          if (e.keyCode == 13) {
            (<HTMLInputElement>emailSubmit).click();
          }

          if (e.keyCode == 27) {
            (<HTMLInputElement>email_cancel).click();
          }
        });

        mobile_edit_input.addEventListener('keyup', function (e: KeyboardEvent) {
          if (e.keyCode == 13) {
            (<HTMLInputElement>mobileSubmit).click();
          }

          if (e.keyCode == 27) {
            (<HTMLInputElement>mobile_cancel).click();
          }
        });

        //Email submit
        email_edit_input.addEventListener('focus', function (e) {
          email_error_message.setAttribute("style", "display:none")
        });

        mobile_edit_input.addEventListener('focus', function (e) {
          mobile_error_message.setAttribute("style", "display:none")
        });

        emailSubmit.addEventListener('click', function () {
          globalModal.loaderModal.setAttribute('style', 'display:block'); // show loader
          email_error_message.setAttribute("style", "display:none");
          var email = (<HTMLInputElement>email_edit_input).value;

          if (!this.validateEmail(email.trim())) {
            globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
            email_error_message.setAttribute("style", "display:block");
            return;
          }

          email_holder.setAttribute('style', 'display:block');
          editEmail.setAttribute('style', 'display:none');
          email_edit_field.setAttribute('style', 'display:none');

          console.log(otpEditField);
          $("#otpedit").show();
          otpEditField.setAttribute('style', 'display:block');
          let currentUserData = this.userData_;
          currentUserData['useremail'] = email;

          this.apiService.mailSend(email).subscribe((data) => {
            globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
            this._logger.info("UI", "Self Marker InfoWindow Edited E-Mail", { component: "Markeriw", userUUID: this.userData_['userUUID'], markeremail: email });
            console.log(data)
          });

          emailEditField.setAttribute('style', 'display:none');
          emailLabel.setAttribute('style', 'display:block');
          (<HTMLInputElement>emailLabel).innerHTML = email;
        }.bind(this));

        otpSubmit.addEventListener('click', function () {
          globalModal.loaderModal.setAttribute('style', 'display:block'); // show loader
          email_error_message.setAttribute("style", "display:none");
          var email = (<HTMLInputElement>email_edit_input).value;
          var otp = (<HTMLInputElement>otp_edit_input).value;
          console.log(email, otp);

          email_holder.setAttribute('style', 'display:block');
          editOtp.setAttribute('style', 'display:none');
          otpEditField.setAttribute('style', 'display:none');
          let currentUserData = this.userData_;

          this.apiService.verifyEmail(otp, email).subscribe((data) => {
            currentUserData['useremail'] = email;
            currentUserData['verifiedemail'] = email;
            this.apiService.updateUserDetails(currentUserData).subscribe((data) => {
              globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
              this._logger.info("UI", "Self Marker InfoWindow Edited E-Mail", { component: "Markeriw", userUUID: this.userData_['userUUID'], markeremail: email });
            })
          });

          emailEditField.setAttribute('style', 'display:none');
          emailLabel.setAttribute('style', 'display:block');
          (<HTMLInputElement>emailLabel).innerHTML = email;
        }.bind(this));

        //Mobile submit
        mobileSubmit.addEventListener('click', function () {
          globalModal.loaderModal.setAttribute('style', 'display:block'); // show loader
          mobile_error_message.setAttribute("style", "display:none")
          var mobile = (<HTMLInputElement>mobile_edit_input).value;

          if (mobile.length !== 10) {
            globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
            mobile_error_message.setAttribute("style", "display:block")
            return;
          }

          phone_holder.setAttribute('style', 'display:block');
          editMobile.setAttribute('style', 'display:none')
          mobile_edit_field.setAttribute('style', 'display:none')
          let currentUserData = this.userData_;
          currentUserData['usermobile'] = mobile;

          this.apiService.updateUserDetails(currentUserData).subscribe((data) => {
            globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
            this._logger.info("UI", "Self Marker InfoWindow Edited Mobile Number", { component: "Markeriw", userUUID: this.userData_['userUUID'], markermobile: mobile });
          });

          mobileEditField.setAttribute('style', 'display:none');
          mobileLabel.setAttribute('style', 'display:block');
          (<HTMLInputElement>mobileLabel).innerHTML = mobile;
        }.bind(this));

        //focusout on email edit
        email_edit_input.addEventListener('focusout', (e) => {
          setTimeout(() => {
            var email = (<HTMLInputElement>email_edit_input).value;
            if (!this.validateEmail(email.trim())) {
              globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
              email_error_message.setAttribute("style", "display:block")
              return;
            }
            (<HTMLInputElement>email_cancel).click();
          }, 200);
        });

        //focusout on mobile edit
        mobile_edit_input.addEventListener('focusout', function (e) {
          setTimeout(() => {
            var mobile = (<HTMLInputElement>mobile_edit_input).value;

            if (mobile.length !== 10) {
              globalModal.loaderModal.setAttribute('style', 'display:none'); // hide loader
              mobile_error_message.setAttribute("style", "display:block")
              return;
            }
            (<HTMLInputElement>mobile_cancel).click();
          }, 200);
        });

        //userName.setAttribute('contenteditable', 'true');
        infoWinColor.classList.remove("blue_c_bg");

        // After editing UserName Listen to FocusOut Event Triggered
        userName.addEventListener('focusout', function () {
          if (globalModal != undefined && globalModal.loaderModal != undefined) {
            globalModal.loaderModal.setAttribute('style', 'display:block'); // show loader
          }
          let currentUserData = this.userData_;
          let currentUserName = currentUserData['userName'];
          let userNameVal = (<HTMLInputElement>userName).value;

          if (userNameVal != "" && userNameVal != undefined && userNameVal != currentUserName) {
            currentUserData['userName'] = userNameVal;
            this.apiService.updateUserDetails(currentUserData).subscribe((data) => {
              if (globalModal != undefined && globalModal.loaderModal != undefined)
                globalModal.loaderModal.setAttribute('style', 'display:none'); // show loader
              this._logger.info("UI", "Self Marker InfoWindow Edited User Name", { component: "Markeriw", userUUID: this.userData_['userUUID'], markerusername: userNameVal });
            })
          } else {
            (<HTMLInputElement>userName).value = currentUserData['userName'];
          }
        }.bind(this));

        userName.addEventListener('focus', function () {

          let userNameVal = (<HTMLInputElement>userName).value;
          $('input.profile_name').val("");
          setTimeout(() => {
            $('input.profile_name').val(userNameVal);
          }, 1);
        }.bind(this));

        userName.addEventListener('keyup', function (event) {
          if (event.keyCode == 13) {
            $('input.profile_name').blur();
          }
        }.bind(this));

        var globalModal = this.globalModal;
        profilePicRef.addEventListener('click', function () {
          globalModal.displayPictureChangeErr.setAttribute('style', 'display: none');
          globalModal.displayPictureChangeModal.setAttribute('style', 'display: block;');
        });

        /*
        globalModal.displayPictureChangeCloseBtn.addEventListener('click', function () {
          globalModal.displayPictureChangeModal.setAttribute('style', 'display: none;');
        });

        var FileUploadBtn = globalModal.displayPictureChangeInput;
        var imgsrc;
        var imgsize = 0;

        FileUploadBtn.onchange = function (event) {
          console.log("inside here 11");
          if (event.target.files && event.target.files[0]) {
            imgsrc = event.target.files[0];
            imgsize = event.target.files[0].size;
          }
        }

        globalModal.displayPictureChangeForm.addEventListener('click', function (e) {
          e.preventDefault();
          if (imgsize < this.profilePicImageSize) {
            if (imgsrc && imgsrc != "") {
              e.preventDefault();
              if (globalModal != undefined && globalModal.loaderModal != undefined) {
                globalModal.loaderModal.setAttribute('style', 'display:block')
                globalModal.displayPictureChangeErr.setAttribute('style', 'display: none');
              }
              this.apiService.uploadDP(imgsrc).subscribe((data) => {
                if (globalModal != undefined && globalModal.loaderModal != undefined)
                  globalModal.loaderModal.setAttribute('style', 'display:none');
                this.onUpdate(data['userDetails']);
                this._appContext.selfuserupdated.next(data['userDetails']);
                this._logger.info("UI", "Self Marker InfoWindow Edited Profile Picture", { component: "Markeriw", userUUID: this.userData_['userUUID'] });
              })
              globalModal.displayPictureChangeModal.setAttribute('style', 'display: none;');
              globalModal.displayPictureChangeSizeErr.setAttribute('style', 'display: none;');
            }
            else {
              e.preventDefault();
              globalModal.displayPictureChangeErr.setAttribute('style', 'display: block');
            }
          }
          else {
            globalModal.displayPictureChangeSizeErr.setAttribute('style', 'display: block;');
          }
        }.bind(this));
        */
      } else { // end of isSelf

        chatBtn.addEventListener('click', function () {
          this.makeChat();
          this.model.chatContainer.scrollTop = this.model.chatContainer.scrollHeight;
          this._appContext.hmark[this.userData_.userUUID].newMessageCount = 0;
          $(".customMarker .customMarkerMessage-" + this.userData_['userUUID'].split('User:')[1]).css('display', 'none');
          $("#newMsg").css('display', 'none');
          $(`.userlist-icons-${this.userData_['userUUID'].split('User:')[1]} .message`).css('display', 'none');
        }.bind(this));

        audioBtn.addEventListener('click', function () {
          this._logger.info("UI", "Marker InfoWindow Audio Call Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Audio", callType: "Single" });
          this.makeAudioCall(this.userData_['userUUID']);
        }.bind(this));

        //Video
        videoBtn.addEventListener('click', function () {
          this._logger.info("UI", "Marker InfoWindow Video Call Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Single" });
          this.makeVideoCall(this.userData_['userUUID']);
        }.bind(this));

        userName.setAttribute("readOnly", "true");
        if (this.userData_.usermobile) {
          (<HTMLInputElement>mobileLabel_o).innerHTML = this.userData_.usermobile;
        }
        else {
          (<HTMLInputElement>mobileLabel_o).innerHTML = " ";
        }

        if (this.userData_.usermail)
          (<HTMLInputElement>emailLabel_o).innerHTML = this.userData_.useremail;
        else {
          (<HTMLInputElement>emailLabel_o).innerHTML = " ";
        }

        let toAppend = content.getElementsByClassName("user_profile_bot")[0];
        if (toAppend) {
          toAppend.appendChild(otherUserPart);
        }
      }

      // Header Buttons
      let backBtn = content.getElementsByClassName("team_user_profile_back");

      // Profile
      let profilePage = content.getElementsByClassName("chat_box teambox user_profile")[0];

      // Chat
      let chatContainer = content.getElementsByClassName("in_view_middel")[0];
      let chatContainerGroup = content.getElementsByClassName("in_view_middel_group")[0];
      let chatPage = content.getElementsByClassName("chat_box teambox chatwindow")[0];
      let chatGroupPage = content.getElementsByClassName("chat_box groupbox chatwindow")[0];
      let sendButton = content.getElementsByClassName("send")[0];
      let smileyIcon = content.getElementsByClassName("smiler")[0];
      let smileyContainer = content.getElementsByClassName("smileyContainer")[0];

      //  Group chat
      let sendButtonGrp = content.getElementsByClassName("send_group")[0];

      // this.rtcService.msgRecievedAck().subscribe(d => {
      //   $("span#" + d.ack_timestamp).addClass('ack');
      // });

      let selfUserID = this.getSelfUserUUID();

      for (var i = 0; i < backBtn.length; i++) {
        backBtn[i].addEventListener('click', () => {
          chatGroupPage.setAttribute('style', 'display:none');

          this.closeGroupAllPages();
          this.getSelfUserIW().model.profilePage.setAttribute("style", "display: block;");

        });
      }

      sendButton.addEventListener('click', function () {
        let ack_timestamp = Date.now();
        let msgContent = this.model.senderMsg.value;
        this.sendMessage(msgContent, new Date().getHours() + ":" + new Date().getMinutes(), ack_timestamp);
        this.rtcService.chatSendMessage(this.userData_['userUUID'], msgContent, "single", ack_timestamp);
      }.bind(this));

      sendButtonGrp.addEventListener('click', function () {
        let ack_timestamp = Date.now();
        let msgContent = this.model.senderMsgGrp.value;
        this.sendMessageGroup(msgContent, new Date().getHours() + ":" + new Date().getMinutes(), ack_timestamp);
        this.rtcService.chatSendMessage(this.appContext.eventUUID, msgContent, "Group", ack_timestamp);
      }.bind(this));

      senderMsg.addEventListener('keyup', function (e: KeyboardEvent) {
        if (e.keyCode == 13) {
          (<HTMLInputElement>sendButton).click();
        }
      });

      senderMsgGrp.addEventListener('keyup', function (e: KeyboardEvent) {
        if (e.keyCode == 13) {
          (<HTMLInputElement>sendButtonGrp).click();
        }
      });

      smileyIcon.addEventListener('click', function (e) {
        smileyContainer.setAttribute('style', 'display: block;');
      })

      disconnectVideoCall.addEventListener('click', function () {
        this._logger.info("UI", "Marker InfoWindow Video Call Disconnect Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Single" });

        this.rtcService.disconnectMedia(this.userData_['userUUID'], "Single");
        this.hangUp();
        this.model.audioStatus.innerHTML = "Calling";
        this.model.videoPage.setAttribute('style', 'display:none;');
        this.model.profilePage.setAttribute('style', 'display:block;');
        this.model.chatPage.setAttribute("style", "display:none;");
        this.model.audioPage.setAttribute('style', 'display: none;');
      }.bind(this));

      videoPageDisconnectCall.addEventListener('click', function () {
        this._logger.info("UI", "Marker InfoWindow Video Call Disconnect Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Group" });
        this.rtcService.disconnectMediaGroup(this.appContext.eventUUID, "Group");
      }.bind(this));

      audioPageDisconnectCall.addEventListener('click', function () {
        this._logger.info("UI", "Marker InfoWindow Audio Call Disconnect Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Audio", callType: "Group" });
        this.rtcService.disconnectMediaGroup(this.appContext.eventUUID, "Group");
      }.bind(this));

      audioPageMessage.addEventListener('click', function () {
        $('.audiopage_list_row').html('');
        let audiopageMsgWrite = this.getSelfUserIW().model.content.getElementsByClassName("audiomsg_write_message")[0];
        let user;

        $(audiopageMsgWrite).find('.send_audiomsg').click((ev) => {
          if (user.userUUID) {
            this.rtcService.chatSendMessage(user.userUUID, $(audiopageMsgWrite).find('.audiomsg_input').val(), "single", Date.now());
            $(audiopageMsgWrite).find('.audiomsg_input').val('');
            $(".audiomsg_write_message").slideToggle("close");
          }
        });

        for (let index in this.usersList) {
          if (this.getSelfUserUUID() !== this.usersList[index].userUUID) {
            let audioMsgAnchor = document.createElement('a');
            audioMsgAnchor.addEventListener('click', function (e) {
              user = this.usersList[index];
              audiopageMsgWrite.setAttribute("style", "display:flex");
              $(audiopageMsgWrite).find('.audiomsg_receiver_text').html(this.usersList[index].userName);
            }.bind(this))
            //

            let audioMsgSpan = document.createElement('span');
            audioMsgSpan.className = "user_pic";

            let audioMsgUserImg = document.createElement('img');
            audioMsgUserImg.src = this.usersList[index].userimg ? this.usersList[index].userimg : 'assets/img/user-prof-pic.png';

            let audioMsgUserName = document.createElement('h3');
            audioMsgUserName.innerHTML = this.usersList[index].userName;

            audioMsgAnchor.appendChild(audioMsgSpan);
            audioMsgSpan.appendChild(audioMsgUserImg);
            audioMsgAnchor.appendChild(audioMsgUserName);
            this.getSelfUserIW().model.audiopage_list_row.appendChild(audioMsgAnchor);
          }
        }

        $(".audiopage_list").slideToggle("slow");

      }.bind(this))

      close_audio_userlist.addEventListener('click', (e) => {
        $(".audiopage_list").slideToggle("close");
      });

      audiomsg_btn_close.addEventListener("click", (e) => {
        $(".audiomsg_write_message").slideToggle("close");
      })

      // VIDEO PAGE MSG START

      videoPageMessage.addEventListener('click', function () {
        $('.videopage_list_row').html('');
        let videopageMsgWrite = this.getSelfUserIW().model.content.getElementsByClassName("videomsg_write_message")[0];
        let user;

        $(videopageMsgWrite).find('.send_videomsg').click((ev) => {
          if (user.userUUID) {
            this.rtcService.chatSendMessage(user.userUUID, $(videopageMsgWrite).find('.videomsg_input').val(), "single", Date.now());
            $(videopageMsgWrite).find('.videomsg_input').val('');
            $(".videomsg_write_message").slideToggle("close");
          }
        });

        for (let index in this.usersList) {
          if (this.getSelfUserUUID() !== this.usersList[index].userUUID) {
            let videoMsgAnchor = document.createElement('a');
            videoMsgAnchor.addEventListener('click', function (e) {
              user = this.usersList[index];
              videopageMsgWrite.setAttribute("style", "display:flex");
              $(videopageMsgWrite).find('.videomsg_receiver_text').html(this.usersList[index].userName);
            }.bind(this))
            //

            let videoMsgSpan = document.createElement('span');
            videoMsgSpan.className = "user_pic";

            let videoMsgUserImg = document.createElement('img');
            videoMsgUserImg.src = this.usersList[index].userimg ? this.usersList[index].userimg : 'assets/img/user-prof-pic.png';

            let videoMsgUserName = document.createElement('h3');
            videoMsgUserName.innerHTML = this.usersList[index].userName;

            videoMsgAnchor.appendChild(videoMsgSpan);
            videoMsgSpan.appendChild(videoMsgUserImg);
            videoMsgAnchor.appendChild(videoMsgUserName);
            this.getSelfUserIW().model.videopage_list_row.appendChild(videoMsgAnchor);
          }
        }

        $(".videopage_list").slideToggle("slow");

      }.bind(this))

      close_video_userlist.addEventListener('click', (e) => {
        $(".videopage_list").slideToggle("close");
      });

      videomsg_btn_close.addEventListener("click", (e) => {
        $(".videomsg_write_message").slideToggle("close");
      })

      // VIDEO PAGE MSG END

      videoMute.addEventListener('click', function () {
        let iclass = videoMute.lastElementChild;
        let contains_slash = iclass.lastElementChild.getAttribute('class').includes('slash');
        if (contains_slash) {
          this._logger.info("UI", "Marker InfoWindow Video Mute Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Single", mute: "false" });
          iclass.lastElementChild.setAttribute('class', 'fas fa-video fa-lg');
        }
        else {
          this._logger.info("UI", "Marker InfoWindow Video Mute Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Single", mute: "true" });
          iclass.lastElementChild.setAttribute('class', 'fas fa-video-slash fa-lg red');
        }
        this.local_media_stream.getVideoTracks()[0].enabled =
          !(this.local_media_stream.getVideoTracks()[0].enabled);
      }.bind(this));

      videoAudioMute.addEventListener('click', function () {
        let iclass = videoAudioMute.lastElementChild;
        let contains_slash = iclass.lastElementChild.getAttribute('class').includes('slash');
        if (contains_slash) {
          this._logger.info("UI", "Marker InfoWindow Audio Mute Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Single", mute: "false" });
          iclass.lastElementChild.setAttribute('class', 'fas fa-microphone fa-lg');
        }
        else {
          this._logger.info("UI", "Marker InfoWindow Audio Mute Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Single", mute: "true" });
          iclass.lastElementChild.setAttribute('class', 'fas fa-microphone-slash fa-lg red');
        }
        this.toggleAudio();
      }.bind(this));

      videoPageVideoGroupMute.addEventListener('click', function () {
        let iclass = videoPageVideoGroupMute.lastElementChild;
        let contains_slash = iclass.lastElementChild.getAttribute('class').includes('slash');
        if (contains_slash) {
          this.rtcService.broadcastVideoMuted('unmute', this.appContext.eventUUID);
          this._logger.info("UI", "Marker InfoWindow Video Mute Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Single", mute: "false" });
          iclass.lastElementChild.setAttribute('class', 'fas fa-video fa-lg');
        }
        else {
          this.rtcService.broadcastVideoMuted('mute', this.appContext.eventUUID);
          this._logger.info("UI", "Marker InfoWindow Video Mute Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Single", mute: "true" });
          iclass.lastElementChild.setAttribute('class', 'fas fa-video-slash fa-lg red');
        }

        Object.keys(this._appContext.hmark).map(userID => {
          this._appContext.hmark[userID].infoWindow.local_media_stream.getVideoTracks()[0].enabled =
            !(this._appContext.hmark[userID].infoWindow.local_media_stream.getVideoTracks()[0].enabled)
        });

      }.bind(this));

      videoPageMicGroupMute.addEventListener('click', function () {
        let iclass = videoPageMicGroupMute.lastElementChild;
        let contains_slash = iclass.lastElementChild.getAttribute('class').includes('slash');
        if (contains_slash) {
          this.rtcService.broadcastMicMuted('unmute', this.appContext.eventUUID, 'video');
          this._logger.info("UI", "Marker InfoWindow Audio Mute Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Single", mute: "false" });
          iclass.lastElementChild.setAttribute('class', 'fas fa-microphone fa-lg');
        }
        else {
          this.rtcService.broadcastMicMuted('mute', this.appContext.eventUUID, 'video');
          this._logger.info("UI", "Marker InfoWindow Audio Mute Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Single", mute: "true" });
          iclass.lastElementChild.setAttribute('class', 'fas fa-microphone-slash fa-lg red');
        }
        this.toggleGroupAudio();
      }.bind(this));

      audioPageMicGroupMute.addEventListener('click', function () {
        let iclass = audioPageMicGroupMute.lastElementChild;
        let contains_slash = iclass.lastElementChild.getAttribute('class').includes('slash');
        if (contains_slash) {
          this.rtcService.broadcastMicMuted('unmute', this.appContext.eventUUID, 'audio');
          this._logger.info("UI", "Marker InfoWindow Audio Mute Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Single", mute: "false" });
          iclass.lastElementChild.setAttribute('class', 'fas fa-microphone fa-lg');
        }
        else {
          this.rtcService.broadcastMicMuted('mute', this.appContext.eventUUID, 'audio');
          this._logger.info("UI", "Marker InfoWindow Audio Mute Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Single", mute: "true" });
          iclass.lastElementChild.setAttribute('class', 'fas fa-microphone-slash fa-lg red');
        }
        this.toggleGroupAudio();
      }.bind(this));

      fullscreen.addEventListener('click', function () {
        this._logger.info("UI", "Marker InfoWindow Video Full Screen Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Single" });

        // videoCallHolder.classList.add('flex_videos');
        if (this.model.remoteTag.requestFullscreen) {
          this.model.remoteTag.requestFullscreen();
        } else if (this.model.remoteTag.mozRequestFullScreen) {
          this.model.remoteTag.mozRequestFullScreen();
        } else if (this.model.remoteTag.webkitRequestFullscreen) {
          this.model.remoteTag.webkitRequestFullscreen();
        } else if (this.model.remoteTag.msRequestFullscreen) {
          this.model.remoteTag.msRequestFullscreen();
        }
      }.bind(this));

      for (var i = 0; i < backBtn.length; i++) {
        backBtn[i].addEventListener('click', function () {
          profilePage.setAttribute('style', 'display:block;');
          videoPage.setAttribute("style", "display:none;");
        });
      }


      // Reciever infowin
      let acceptCall = call_accept_rejectPage.getElementsByClassName("call-accept")[0];
      acceptCall.addEventListener('click', function () {
        this.model.ringTone.pause();
        let id = call_accept_rejectPage.getAttribute('id');
        if (id == "video") {
          this._logger.info("UI", "Marker InfoWindow Call Accept Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Single" });

          call_accept_rejectPage.setAttribute('style', 'display:none;');
          this.peer_connection = new RTCPeerConnection(this.servers);
          profilePage.setAttribute('style', 'display:none;');
          videoPage.setAttribute("style", "display:block;");
          chatPage.setAttribute('style', 'display:none');
          this.setup_local_media(video, function () {
            console.log("makeCall Local videosss  ");
          }, "accept", "video");
        }
        else {
          this._logger.info("UI", "Marker InfoWindow Call Accept Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Audio", callType: "Single" });

          call_accept_rejectPage.setAttribute('style', 'display:none;');
          this.peer_connection = new RTCPeerConnection(this.servers);
          this.model.audioProfName.innerText = this.userData_['userName'];
          profilePage.setAttribute('style', 'display:none;');
          audioPage.setAttribute("style", "display:block;");
          chatPage.setAttribute('style', 'display:none');
          this.setup_local_media(video, function () {
            console.log("makeCall Local videosss  ");
          }, "accept", "audio");
        }
      }.bind(this));

      let rejectCall = call_accept_rejectPage.getElementsByClassName("call-reject")[0];
      rejectCall.addEventListener('click', function () {
        this.model.ringTone.pause();
        this.model.dialTone.pause();
        let id = call_accept_rejectPage.getAttribute('id');
        if (id == "video") {
          this._logger.info("UI", "Marker InfoWindow Call Reject Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Video", callType: "Single" });

          this.rtcService.callAccept({ callStatus: "cancel", callMode: "video" });
          profilePage.setAttribute('style', 'display:block;');
          chatPage.setAttribute('style', 'display:none');
          call_accept_rejectPage.setAttribute("style", "display:none;");
        }
        else {
          this._logger.info("UI", "Marker InfoWindow Call Reject Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Audio", callType: "Single" });
          this.rtcService.callAccept({ callStatus: "cancel", callMode: "audio" });
          profilePage.setAttribute('style', 'display:block;');
          chatPage.setAttribute('style', 'display:none');
          call_accept_rejectPage.setAttribute("style", "display:none;");
        }
      }.bind(this));


      // GROUP  [ACCEPT REJECT]
      // Reciever infowin
      let acceptGroupCall = call_accept_group_rejectPage.getElementsByClassName("call-accept")[0];
      acceptGroupCall.addEventListener('click', function () {
        if (this._appContext.groupCallTimeout) {
          clearTimeout(this._appContext.groupCallTimeout);
        }

        let callMode = this._appContext.groupCallMode;
        this.closeGroupAllPages();

        this._logger.info("UI", "Marker InfoWindow Call Accept Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Audio", callType: "Single" });

        let parentVideo = this.createVideoParentElement(this.userData_['userName'] + " (you)", this.userData_['userUUID'], callMode);
        let videoElement = this.createVideoElement();
        videoElement.muted = true;
        parentVideo.append(videoElement);

        this.setup_local_media_group(videoElement, function () {
          console.log("local video set up ");
        }, "accept", callMode);

        if (callMode == 'audio') {
          this.getSelfUserIW().model.audio_team_call_list_section.append(parentVideo);
        } else {
          this.getSelfUserIW().model.video_team_call_list_section.append(parentVideo);
        }

      }.bind(this));

      let rejectGroupCall = call_accept_group_rejectPage.getElementsByClassName("call-reject")[0];
      rejectGroupCall.addEventListener('click', function () {
        if (this._appContext.groupCallTimeout) {
          clearTimeout(this._appContext.groupCallTimeout);
        }

        this._logger.info("UI", "Marker InfoWindow Call Reject Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Audio", callType: "Single" });
        this.rtcService.callAccept({ callStatus: "cancel", callMode: "audio" });
        profilePage.setAttribute('style', 'display:block;');
        chatPage.setAttribute('style', 'display:none');
        call_accept_group_rejectPage.setAttribute("style", "display:none;");
      }.bind(this));

      // GROUP ACCEPT REJECT[END]

      for (var i = 0; i < backBtn.length; i++) {
        backBtn[i].addEventListener('click', function () {
          profilePage.setAttribute('style', 'display:block;');
          chatPage.setAttribute('style', 'display:none');
          videoPage.setAttribute("style", "display:none;");
          audioPage.setAttribute('style', 'display: none;');
        });
      }

      // Audio
      let audioPage = content.getElementsByClassName("chat_box teambox user_audio")[0];
      let audioStop = audioPage.getElementsByClassName("audioStop")[0];
      let audioCallMute = audioPage.getElementsByClassName("audioCallMute")[0];
      let audioCallHold = audioPage.getElementsByClassName("audioCallHold")[0];
      let audioStatus = audioPage.getElementsByClassName("audioStatus")[0];
      let audioImg = audioPage.getElementsByClassName("audioImg")[0];

      audioStop.addEventListener('click', function () {
        this._logger.info("UI", "Marker InfoWindow Audio Call Disconnect Button Clicked", { component: "Markeriw", to: this.userData_['userUUID'], call: "Audio", callType: "Single" });

        this.rtcService.disconnectMedia(this.userData_['userUUID'], "Single");
        this.hangUp();
        this.model.audioStatus.innerHTML = "Calling";
        this.model.audioPage.setAttribute('style', 'display:none');
        this.model.profilePage.setAttribute('style', 'display:block');
        this.onAudioCall = false;
      }.bind(this));

      audioCallMute.addEventListener('click', function () {
        let iclass = audioCallMute.lastElementChild;
        let contains_slash = audioCallMute.lastElementChild.getAttribute('class').includes('slash');
        if (contains_slash) {
          this._logger.info("UI", "Marker InfoWindow Audio Call Audio Mute", { component: "Markeriw", to: this.userData_['userUUID'], call: "Audio", callType: "Single", mute: "false" });
          audioCallMute.lastElementChild.setAttribute('class', 'fas fa-microphone fa-2x blue');
        }
        else {
          this._logger.info("UI", "Marker InfoWindow Audio Call Audio Mute", { component: "Markeriw", to: this.userData_['userUUID'], call: "Audio", callType: "Single", mute: "true" });
          audioCallMute.lastElementChild.setAttribute('class', 'fas fa-microphone-slash fa-2x red');
        }
        this.toggleAudio();
      }.bind(this));

      audioCallHold.addEventListener('click', function () {
        let contains_slash = audioCallHold.lastElementChild.getAttribute('class').includes('grey');
        if (contains_slash) {
          this.rtcService.callUnHold(this.userData_['userUUID'], "audio");
          this.model.audioStatus.innerHTML = "CONNECTED";
          this.model.remoteTag.play();
          this.model.videoTag.play();
          audioCallHold.lastElementChild.setAttribute('class', 'fas fa-pause-circle fa-2x blue');
        }
        else {
          this.rtcService.callHold(this.userData_['userUUID'], "audio");
          this.model.audioStatus.innerHTML = "CALL ON HOLD";
          this.model.remoteTag.pause();
          this.model.videoTag.pause();
          audioCallHold.lastElementChild.setAttribute('class', 'fas fa-pause-circle fa-2x grey');
        }
      }.bind(this));

      for (var i = 0; i < backBtn.length; i++) {
        backBtn[i].addEventListener('click', function () {
          profilePage.setAttribute('style', 'display:block;');
          audioPage.setAttribute("style", "display:none;");
        });
      }

      let remoteTag = <HTMLVideoElement>videoPage.getElementsByClassName('video_ref1')[0];
      let audioTimer = audioPage.getElementsByClassName('time')[0];

      remoteTag.addEventListener('timeupdate', (event) => {
        let callTime = this.format(remoteTag.currentTime);
        audioTimer.innerHTML = callTime[0] + " : " + callTime[1];
      });


      this.model = {
        // key: variable or reference variable
        userName: userName,
        profilePic: profilePicRef,
        profilePage: profilePage,
        emailLabel: emailLabel,
        mobileLabel: mobileLabel,
        emailLabel_o: emailLabel_o,
        mobileLabel_o: mobileLabel_o,
        chatContainer: chatContainer,
        chatContainerGroup,
        senderMsg: senderMsg,
        senderMsgGrp,
        videoPage: videoPage,
        audioPage: audioPage,
        chatPage: chatPage,
        audioPageGroup: audioPageGroup,
        videoPageGroup: videoPageGroup,
        audio_team_call_list_section: audio_team_call_list_section,
        video_team_call_list_section: video_team_call_list_section,
        audioOngoingGroupPage,
        videoOngoingGroupPage,
        chatPageGroup: chatPageGroup,
        videoTag: videoPage.getElementsByClassName('video_ref')[0],
        remoteTag: remoteTag,
        audioStatus: audioStatus,
        audioStatusGroup: audioStatusGroup,
        videoStatusGroup: videoStatusGroup,
        audioImg: audioImg,
        profileInfo: content.getElementsByClassName('profile-info')[0],
        lastSeen: content.getElementsByClassName('last-seen')[0],
        call_accept_rejectPage: call_accept_rejectPage,
        call_accept_group_rejectPage: call_accept_group_rejectPage,
        ringTone: content.getElementsByClassName('receiver_ring')[0],
        dialTone: content.getElementsByClassName('dial_ring')[0],
        callImg: callImg,
        chatProfName: content.getElementsByClassName('profile_name_chat')[0],
        audioProfName: content.getElementsByClassName('profile_name_audio')[0],
        videoProfName: content.getElementsByClassName('profile_name_video')[0],
        audioCallHold: audioCallHold,
        content: content,
        audiopage_list_row: audiopage_list_row,
        videopage_list_row: videopage_list_row,
        joinGroupBtn: joinGroupBtn,
        audioPageMicGroupMute: audioPageMicGroupMute,
        videoPageMicGroupMute: videoPageMicGroupMute,
        videoPageVideoGroupMute: videoPageVideoGroupMute,
        videoPageDisconnectCall,
        audioPageDisconnectCall,
        acceptGroupCall,
        rejectGroupCall
      }

      this.updateInfoWindow();

      return content;
    } catch (error) {
      this._logger.error("UI", "Angular exception handler inside getTtexUserInfowindowContent() in merkeriw.component", error, this._appContext.currentUser);
    }
  }

  toggleAudio() {
    this.local_media_stream.getAudioTracks()[0].enabled =
      !(this.local_media_stream.getAudioTracks()[0].enabled);
  }

  toggleGroupAudio() {
    Object.keys(this._appContext.hmark).map(userID => {
      this._appContext.hmark[userID].infoWindow.local_media_stream.getAudioTracks()[0].enabled =
        !(this._appContext.hmark[userID].infoWindow.local_media_stream.getAudioTracks()[0].enabled)
    });
  }

  format(s) {
    let m = Math.floor(s / 60);
    let m1 = (m >= 10) ? m : "0" + m;
    s = Math.floor(s % 60);
    let s1 = (s >= 10) ? s : "0" + s;
    return [m1, s1];
  }

  setup_local_media(video: any, callback: any, status, callmode) {
    if (this.local_media_stream != null) {
      if (callback) callback();
      return;
    }
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      // Not adding `{ audio: true }` since we only want video now
      console.log("here 2");
      let audio_constraint =
      {
        sampleRate: 48000,
        channelCount: 2,
        volume: 1.0,
        echoCancellation: true,
        autoGainControl: true
      };
      let constraints;
      if (callmode == "audio") {
        constraints = { audio: audio_constraint };
      }
      else {
        constraints = { audio: audio_constraint, video: { frameRate: { ideal: 10, max: 15 } } };
      }
      navigator.mediaDevices.getUserMedia(constraints).then(function (stream) {
        this.local_media_stream = stream;
        // this.toggleAudio();
        stream.getTracks().forEach(track => this.peer_connection.addTrack(track, stream));
        video.srcObject = stream;
        if (status == "accept") {
          if (callmode == "audio") {
            this.rtcService.callAccept({ callStatus: "accept", callMode: "audio", call: this.callAcceptStatus });
          }
          else {
            this.rtcService.callAccept({ callStatus: "accept", callMode: "video", call: this.callAcceptStatus });
          }
        }
      }.bind(this));
    }
  }

  setup_local_media_group(video: any, callback: any, status, callmode) {

    let selfUserID = this.getSelfUserUUID();

    if (this.local_media_stream != null) {
      if (callback) callback();
      return;
    }

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      // Not adding `{ audio: true }` since we only want video now

      let constraints;

      let audio_constraint = {
        sampleRate: 48000,
        channelCount: 2,
        volume: 1.0,
        echoCancellation: true,
        autoGainControl: true
      };

      if (callmode == "audio") {
        constraints = { audio: audio_constraint };
      }
      else {
        constraints = { audio: audio_constraint, video: { frameRate: { ideal: 10, max: 15 } } };
      }

      navigator.mediaDevices.getUserMedia(constraints).then(function (stream) {
        video.srcObject = stream;
        // this.local_media_stream = stream.clone();
        Object.keys(this._appContext.hmark).map(userID => {
          var cloned = stream.clone();
          this._appContext.hmark[userID].infoWindow.local_media_stream = cloned;
          cloned.getTracks().forEach(track => this._appContext.hmark[userID].infoWindow.peer_connection.addTrack(track, cloned));
        });

        this.closeGroupAllPages();
        this.getSelfUserIW().model.content.setAttribute('style', 'display: block');

        if (status == "accept") {
          if (callmode == 'audio') {
            this.getSelfUserIW().model.audioOngoingGroupPage.setAttribute('style', 'display: block');
            this.rtcService.groupCallAccept({ roomname: this._appContext.eventObj['eventUUID'], callerId: this._appContext.userObj['userUUID'] });
          } else {
            this.rtcService.groupCallAccept({ roomname: this._appContext.eventObj['eventUUID'], callerId: this._appContext.userObj['userUUID'] });
            this.getSelfUserIW().model.videoOngoingGroupPage.setAttribute('style', 'display: block');
          }

          if (this.disableVideoNotification) {
            this.model.videoPageVideoGroupMute.click();
            this.disableVideoNotification = false;
          }
        }

        if (status == 'join') {
          if (callmode == 'audio') {
            this.getSelfUserIW().model.audioOngoingGroupPage.setAttribute('style', 'display: block');
          } else {
            this.getSelfUserIW().model.videoOngoingGroupPage.setAttribute('style', 'display: block');
          }
          this.rtcService.joinGroup({ channel: this._appContext.eventObj['eventUUID'] });
        }

        if (status == 'make') {
          if (callmode == 'audio') {
            this.getSelfUserIW().model.audioOngoingGroupPage.setAttribute('style', 'display: block');
            this.rtcService.makeCall(this.appContext.eventUUID, "audio", "Group");
          } else {
            this.getSelfUserIW().model.videoOngoingGroupPage.setAttribute('style', 'display: block');
            this.rtcService.makeCall(this.appContext.eventUUID, "video", "Group");
          }
        }

      }.bind(this)).catch(e => {
        console.log("++++ error", this)
        this.getSelfUserIW().model.audioStatusGroup.innerHTML = "There was an error. Please check your webcam/microphone";
        this.getSelfUserIW().model.audioStatusGroup.classList.remove('blink');
        this.getSelfUserIW().model.audioStatusGroup.classList.add('color-red');
        console.log("+++ error", e.message, e);
      });
    }
  }

  removePeer(config) {
    /* console.log(this.rtcService.peers);
    var peer_id = config.peer_id;
    if (this.peer_media_elements) {
      if (peer_id in this.peer_media_elements) {
        this.peer_media_elements[peer_id].remove();
      }
      delete this.peer_media_elements[config.peer_id];
    }
    if (this.rtcService.peers) {
      if (peer_id in this.rtcService.peers) {
        this.rtcService.peers[peer_id].close();
      }
      delete this.rtcService.peers[peer_id];
    } */
  }

  hangUp() {
    if (this.peer_connection) {
      this.peer_connection.ontrack = null;
      this.peer_connection.oniceconnectionstatechange = null;
      this.peer_connection.onsignalingstatechange = null;
      this.peer_connection.onicegatheringstatechange = null;
      this.peer_connection.onnegotiationneeded = null;
      this.peer_connection.close();
      this.peer_connection = null;
    }

    if (this.model.remoteTag.srcObject) {
      (<MediaStream>this.model.remoteTag.srcObject).getTracks().forEach(stream => stream.stop());

      //remoteVideo.srcObject.getTracks().forEach(track => track.stop());
    }

    if (this.model.videoTag.srcObject) {
      (<MediaStream>this.model.videoTag.srcObject).getTracks().forEach(stream => stream.stop());

      //localVideo.srcObject.getTracks().forEach(track => track.stop());
    }


    this.local_media_stream = null;

    this.model.videoTag.srcObject = null;
    this.model.remoteTag.srcObject = null;
    this.model.ringTone.pause();
    this.model.dialTone.pause();
  }

  receiveMessage(msgContent, msgTimestamp, history) {
    // alert("received message")

    if (msgContent.trim().length <= 0) {
      return;
    }

    let chatType = document.createElement('div');
    chatType.classList.add('chat_type');

    if (!history) {
      let chatNotifyTone = new Audio('assets/audio/dew_drops.mp3');
      chatNotifyTone.play();
    }

    let chatLeft = document.createElement('div');
    let chatLeftMsg = document.createElement('div');
    let chatLeftImg = document.createElement('div');
    chatLeft.className = "chat_left";
    chatLeftMsg.innerHTML = msgContent;
    chatLeftMsg.classList.add('chat_left_msg');
    chatLeftImg.innerHTML = this.userData_['userName'][0];
    chatLeftImg.classList.add('chat_left_img');
    chatLeft.appendChild(chatLeftImg);
    chatLeft.appendChild(chatLeftMsg);

    this.model.senderMsg.value = "";

    chatType.appendChild(chatLeft);
    this.model.chatContainer.appendChild(chatType);

    let timerSpan = document.createElement('span');
    timerSpan.classList.add('time');
    timerSpan.innerHTML = msgTimestamp;
    chatType.appendChild(timerSpan);
    this.model.chatContainer.scrollTop = this.model.chatContainer.scrollHeight;
  }

  receiveMessageGroup(msgContent, msgTimestamp, sendername, history) {
    // alert("received message")

    if (msgContent.trim().length <= 0) {
      return;
    }

    let chatType = document.createElement('div');
    chatType.classList.add('chat_type');

    if (!history) {
      let chatNotifyTone = new Audio('assets/audio/dew_drops.mp3');
      chatNotifyTone.play();
    }

    let chatLeftGroup = document.createElement('div');
    let chatLeftImgMsg = document.createElement('div');

    let chatLeftMsg = document.createElement('div');
    let chatLeftImg = document.createElement('div');

    chatLeftGroup.className = "chat_left_group";
    chatLeftMsg.innerHTML = msgContent;
    chatLeftMsg.classList.add('chat_left_msg');
    chatLeftImg.innerHTML = sendername ? sendername : this.userData_['userName'][0];
    chatLeftImg.classList.add('chat_left_img', 'chat_left_img_group');

    chatLeftImgMsg.appendChild(chatLeftImg);
    chatLeftImgMsg.appendChild(chatLeftMsg);

    let chatLeftNameTime = document.createElement('div');
    chatLeftNameTime.classList.add('chat_left_name_time');
    let chatLeftName = document.createElement('span');
    chatLeftName.classList.add('chat_left_name');
    let chatLeftTimestamp = document.createElement('span');
    chatLeftTimestamp.classList.add('chat_left_time');
    chatLeftTimestamp.style.marginLeft = '5px';

    chatLeftImgMsg.classList.add('chat_left_msg_img')

    chatLeftName.innerHTML = sendername ? sendername : this.userData_['userName'] + ", ";
    chatLeftTimestamp.innerHTML = msgTimestamp;

    chatLeftNameTime.appendChild(chatLeftName);
    chatLeftNameTime.appendChild(chatLeftTimestamp);
    chatLeftGroup.appendChild(chatLeftNameTime);

    chatLeftGroup.appendChild(chatLeftImgMsg);

    this.getSelfUserIW().model.senderMsg.value = "";

    chatType.appendChild(chatLeftGroup);
    this.getSelfUserIW().model.chatContainerGroup.appendChild(chatType);
    this.getSelfUserIW().model.chatContainerGroup.scrollTop = this.getSelfUserIW().model.chatContainerGroup.scrollHeight;
  }

  sendMessage(msgContent, msgTimestamp, ack_timestamp, read) {
    if (msgContent.trim().length <= 0) {
      return;
    }

    let chatType = document.createElement('div');

    chatType.classList.add('chat_type', 'ans');

    let chatRight = document.createElement('div');
    chatRight.classList.add('chat_right');
    chatRight.innerHTML = msgContent;
    this.model.senderMsg.value = "";

    chatType.appendChild(chatRight);
    this.model.chatContainer.appendChild(chatType);

    let timerSpan = document.createElement('span');
    let ticksSpan = document.createElement('span');
    ticksSpan.classList.add("sendTicks");
    ticksSpan.id = ack_timestamp;
    if (read) {
      $(ticksSpan).addClass('ack');
    }
    timerSpan.classList.add('time');
    timerSpan.innerHTML = msgTimestamp;
    ticksSpan.innerHTML = '<i class="fas fa-check-double"></i>'
    chatType.appendChild(timerSpan);
    chatType.appendChild(ticksSpan);
    this.model.chatContainer.scrollTop = this.model.chatContainer.scrollHeight;
  }

  sendMessageGroup(msgContent, msgTimestamp, ack_timestamp, read) {
    if (msgContent.trim().length <= 0) {
      return;
    }

    let chatType = document.createElement('div');

    chatType.classList.add('chat_type', 'ans');

    let chatRight = document.createElement('div');
    chatRight.classList.add('chat_right');
    chatRight.innerHTML = msgContent;
    this.getSelfUserIW().model.senderMsg.value = "";

    chatType.appendChild(chatRight);
    this.getSelfUserIW().model.chatContainerGroup.appendChild(chatType);

    let timerSpan = document.createElement('span');
    let ticksSpan = document.createElement('span');
    ticksSpan.classList.add("sendTicks");
    ticksSpan.id = ack_timestamp;
    if (read) {
      $(ticksSpan).addClass('ack');
    }
    timerSpan.classList.add('time');
    timerSpan.innerHTML = msgTimestamp;
    ticksSpan.innerHTML = '<i class="fas fa-check-double"></i>'
    chatType.appendChild(timerSpan);
    chatType.appendChild(ticksSpan);
    this.getSelfUserIW().model.senderMsgGrp.value = "";
    this.getSelfUserIW().model.chatContainerGroup.scrollTop = this.getSelfUserIW().model.chatContainerGroup.scrollHeight;
  }

  addPeer(peerData) {
    console.log(peerData);
    var peer_id = peerData.peer_id;
    // if (peer_id in this.peers) {
    //   console.log("Already connected to peer ", peer_id);
    //   return;
    // }

    this.peers[peer_id] = this.peer_connection;
    // this.rtcService.peers = this.peers;
    console.log(this.peers);

    this.peer_connection.onicecandidate = function (event) {
      if (event.candidate) {
        console.log(" relayICECandidate call");
        this.rtcService.relayICECandidate(peer_id, event);
      }
    }.bind(this)

    this.peer_connection.ontrack = function (event: any) {
      var remote_media = this.model.remoteTag;
      remote_media.srcObject = event.streams[0];
      this.model.dialTone.pause();
      this.model.audioStatus.innerHTML = "CONNECTED";
      if (peerData.callMode == "video") {
        this.onVideoCall = true;
      }
      else {
        this.onAudioCall = true;
      }
    }.bind(this)

    // this.peer_connection.addTrack(this.local_media_stream);

    if (peerData.should_create_offer) {
      console.log("Creating RTC offer to ", peer_id);
      console.log(peer_id);
      this.peer_connection.createOffer().then(function (local_description: any) {

        this.peer_connection.setLocalDescription(local_description,
          function () {
            this.rtcService.relaySessionDescription(peer_id, local_description)
            console.log("Offer setLocalDescription succeeded");
          }.bind(this), function () { alert("Offer setLocalDescription failed!"); }
        );

      }.bind(this), function (error) {
        console.log("Error sending offer: ", error);
      });
    }
  }

  sessionDescription(config) {
    console.log(config);
    console.log(this.peers);
    console.log('Remote description received: ', config);
    var peer_id = config.peer_id;
    console.log("sessionDescription peer_id : " + peer_id)
    // var peer = this.rtcService.peers[config.peer_id];
    // console.log(this.rtcService.peers);
    var remote_description = config.session_description;
    console.log("sessionDescription : " + config.session_description);
    console.log("++$$ ", config, this.peer_connection, this.peers)
    var desc = new RTCSessionDescription(remote_description);
    /*
    var stuff = peer.setRemoteDescription(desc,
      function () {
        console.log("setRemoteDescription succeeded");
        if (remote_description.type == "offer") {
          console.log("Creating answer");
          peer.createAnswer(
            function (local_description: any) {
              console.log("Answer description is: ", local_description);
              peer.setLocalDescription(local_description,
                function () {
                  this.rtcService.relaySessionDescription(peer_id, local_description);
                  console.log("Answer setLocalDescription succeeded");
                }.bind(this),
                function () { alert("Answer setLocalDescription failed!"); }
              );
            }.bind(this),
            function (error) {
              console.log("Error creating answer: ", error);
              console.log(peer);
            });
        }
      }.bind(this),
      function (error) {
        console.log("setRemoteDescription error: ", error);
      }
    ); */
    console.log("Description Object: ", desc);
  }

  makeAudioCall(useruuid) {
    this.model.audioProfName.innerText = this.userData_['userName'];
    if (this.onAudioCall) {
      this.model.profilePage.setAttribute('style', 'display:none;');
      this.model.chatPage.setAttribute('style', 'display:none;');
      this.model.videoPage.setAttribute('style', 'display:none;');
      this.model.audioPage.setAttribute('style', 'display:block;');
    }
    else {
      this.model.dialTone.currentTime = 0;
      this.model.dialTone.play();
      this.peer_connection = new RTCPeerConnection(this.servers);
      this.model.profilePage.setAttribute('style', 'display:none;');
      this.model.chatPage.setAttribute('style', 'display:none;');
      this.model.videoPage.setAttribute('style', 'display:none;');
      this.model.audioPage.setAttribute('style', 'display:block;');
      // this.rtcService.makeCall(useruuid, "audio", "single");
      this.setup_local_media(this.model.videoTag, function () {
        console.log("makeCall Emit2 ")
      }, "makecall", "audio");
    }
  }

  createVideoParentElement(name, userID, callMode) {
    var parent = document.createElement('div');
    parent.className = `parent_video_group ${callMode}-${userID.split('User:')[1]}`;

    var namebar = document.createElement('div');
    namebar.innerHTML = name;
    namebar.className = "namebar_group";

    var controls = document.createElement('div');
    controls.className = "controls_group";

    var microphoneMute = document.createElement('i');
    microphoneMute.title = 'Mute audio';
    microphoneMute.className = `fas fa-microphone-slash`;
    microphoneMute.addEventListener('click', e => {
      // this.rtcService.muteGroupMic({ userUUID: userID });
    });

    var videoMute = document.createElement('i');
    videoMute.title = 'Turn off video';
    videoMute.className = `fas fa-video-slash`;
    videoMute.addEventListener('click', e => {
      // this.rtcService.muteGroupVideo({ userUUID: userID });
      videoMute.className += ' group_muted_control';
    });

    var disconnect = document.createElement('i');
    disconnect.title = 'Disconnect this user';
    disconnect.className = `fas fa-unlink`;
    disconnect.addEventListener('click', e => {
      // this.rtcService.disconectUserFromGroup({ userUUID: userID, mode: callMode })
    });

    controls.append(microphoneMute);
    if (callMode == 'video')
      controls.append(videoMute);
    controls.append(disconnect);

    parent.append(namebar);
    parent.append(controls);

    return parent;
  }

  createVideoElement() {
    var videoTag = document.createElement("video");
    videoTag.id = "video";
    videoTag.setAttribute("width", "30%");
    videoTag.setAttribute("height", "30%");
    videoTag.autoplay = true;
    videoTag.loop = true;
    videoTag.setAttribute('playsinline', '');
    return videoTag;
  }

  makeGroupVideoCall() {
    this.closeGroupAllPages();

    this.getSelfUserIW().model.content.setAttribute('style', 'display:block;');
    this.getSelfUserIW().model.videoPageGroup.setAttribute('style', 'display:block;');
    this.getSelfUserIW().model.videoStatusGroup.innerHTML = "Initializing group video call...";
    this.getSelfUserIW().model.videoStatusGroup.classList.add('blink');

    let parentVideo = this.createVideoParentElement(this.userData_['userName'] + " (you)", this._appContext.currentUser.userUUID, 'video');
    let videoElement = this.createVideoElement();
    videoElement.muted = true;
    parentVideo.append(videoElement);

    this._appContext.groupCallMode = 'video';
    Object.keys(this._appContext.hmark).map(userID => {
      this._appContext.hmark[userID].infoWindow.peer_connection = new RTCPeerConnection(this.servers);
    });

    this.setup_local_media_group(videoElement, function () {
      console.log("local video set up ");
    }, 'make', 'video');

    this.getSelfUserIW().model.video_team_call_list_section.append(parentVideo);
  }

  makeGroupAudioCall() {
    this.closeGroupAllPages();

    this.getSelfUserIW().model.content.setAttribute('style', 'display:block;');
    this.getSelfUserIW().model.audioPageGroup.setAttribute('style', 'display:block;');
    this.getSelfUserIW().model.audioStatusGroup.innerHTML = "Initializing group audio call...";
    this.getSelfUserIW().model.audioStatusGroup.classList.add('blink');

    let parentVideo = this.createVideoParentElement(this.userData_['userName'] + " (you)", this._appContext.currentUser.userUUID, 'audio');
    let videoElement = this.createVideoElement();
    videoElement.muted = true;
    parentVideo.append(videoElement);

    this._appContext.groupCallMode = 'audio';
    Object.keys(this._appContext.hmark).map(userID => {
      this._appContext.hmark[userID].infoWindow.peer_connection = new RTCPeerConnection(this.servers);
    });

    this.setup_local_media_group(videoElement, function () {
      console.log("local video set up ");
    }, 'make', 'audio');

    this.getSelfUserIW().model.audio_team_call_list_section.append(parentVideo);
  }

  makeVideoCall(useruuid) {
    this.model.videoProfName.innerText = this.userData_['userName'];
    if (this.onVideoCall) {
      this.model.profilePage.setAttribute('style', 'display:none;');
      this.model.chatPage.setAttribute('style', 'display:none;');
      this.model.videoPage.setAttribute('style', 'display:block;');
      this.model.audioPage.setAttribute('style', 'display:none;');
    }
    else {
      this.model.dialTone.currentTime = 0;
      this.model.dialTone.play();
      this.peer_connection = new RTCPeerConnection(this.servers);
      // this.rtcService.makeCall(useruuid, "video", "single");
      this.setup_local_media(this.model.videoTag, function () {
        console.log("makeCall Emit2 ")
      }, "makecall", "video");
      this.model.profilePage.setAttribute('style', 'display:none;');
      this.model.chatPage.setAttribute("style", "display:none;");
      this.model.audioPage.setAttribute('style', 'display: none;');
      this.model.videoPage.setAttribute('style', 'display:block');
    }
  }

  makeChat() {
    this.model.chatProfName.innerText = this.userData_['userName'];
    this.model.content.getElementsByClassName('team_info_list team_info_edit_row')[0].setAttribute('style', 'display: none;');
    this.model.chatPage.setAttribute('style', 'display:block;');
    this.model.profilePage.setAttribute('style', 'display:none;');
    this.model.audioPage.setAttribute('style', 'display: none;');
    this.model.videoPage.setAttribute('style', 'display: none;');
    this.model.chatPage.setAttribute('style', 'display:block;');
  }

  makeGroupChat() {
    this.model.chatProfName.innerText = this.userData_['userName'];
    this.model.content.getElementsByClassName('team_info_list team_info_edit_row')[0].setAttribute('style', 'display: none;');
    // this.model.chatPage.setAttribute('style', 'display:block;');
    this.model.profilePage.setAttribute('style', 'display:none;');
    this.model.audioPage.setAttribute('style', 'display: none;');
    this.model.videoPage.setAttribute('style', 'display: none;');
    this.model.chatPageGroup.setAttribute('style', 'display:block;');
  }

  closeGroupAllPages() {
    this.getSelfUserIW().model.profilePage.setAttribute("style", "display: none;");
    this.getSelfUserIW().model.chatPageGroup.setAttribute('style', 'display:none;');
    this.getSelfUserIW().model.videoPageGroup.setAttribute('style', 'display:none;');
    this.getSelfUserIW().model.audioPageGroup.setAttribute('style', 'display:none;');
    this.getSelfUserIW().model.audioOngoingGroupPage.setAttribute('style', 'display:none;');
    this.getSelfUserIW().model.videoOngoingGroupPage.setAttribute('style', 'display:none;');
    this.getSelfUserIW().model.call_accept_group_rejectPage.setAttribute('style', 'display:none;');
    this.getSelfUserIW().model.content.setAttribute('style', 'display:none;');
  }

  getSelfUserUUID() {
    return Object.keys(this._appContext.hmark).filter(UUID => this._appContext.hmark[UUID].isSelf == true)[0];
  }

  getSelfUserIW() {
    return this._appContext.hmark[this.getSelfUserUUID()].infoWindow;
  }

}
