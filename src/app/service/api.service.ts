import { Router } from '@angular/router';
import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";

import { tap } from 'rxjs/operators';
import { Utility } from "src/assets/util";
import { EventService } from "./event.service";
import { ContextService } from "./context.service";
import { LoggerService } from './logger/logger.service';

@Injectable({
  providedIn: "root"
})
export class ApiService {
  util: any;

  constructor(private _http: HttpClient, public appContext: ContextService, private event: EventService, private router: Router,
    private logger:LoggerService) {
    this.util = new Utility();
  }
  error(dataname, error) {
    console.log('Api Events Error:' + dataname, error);
    this.logger.error("UI","Tracker Api Events Error",{data:dataname,error:error})
  }
  bootstrap(otu?: string) {
    return this._http.post(
      `${this.util.getApiUrl('bootstrap')}`,
      { otu: otu },
      {
        withCredentials: true
      }
    ).pipe(
      tap( // Log the result or error
        (data: any) => {
          // if(data.data?.upgradedToFree) {
          //   window.location.reload();
          // }
          console.log(data)
        },
        error => {
          // this.appContext.showSnackBar("error", "check error: " + error.message, 5000);
          console.error(error)
          this.error("bootstrap api",error)
        }
      )
    );
  }

  meetingCheck(otum?: string) {
    if (otum) {
      return this._http.post(`${this.util.getMeetingUrl('meetingcheck')}`, { otum: otum }, {
        withCredentials: true
      }
      ).pipe(
        tap( // Log the result or error
          data => {
            console.log(data)
          },
          error => {
            // this.appContext.showSnackBar("error", "meetingCheck 1 error: " + error.message, 5000);
            this.error("meetingcheck api",error)
            console.error(error)
          }
        )
      );
    } else {
      return this._http.post(`${this.util.getMeetingUrl('meetingcheck')}`, { "Dummy_key": "This is added as payload for POST is mandatory." }, {
        withCredentials: true
      }
      ).pipe(
        tap( // Log the result or error
          data => {
            console.log(data)
          },
          error => {
            // this.appContext.showSnackBar("error", "meetingCheck 2 error: " + error.message, 5000);
            this.error("meetingcheck This is added as payload for POST is mandatory.",error)
            console.error(error)
          }
        )
      );
    }
  }

  approvalRequest(meetingUUID) {
    return this._http.post(`${this.util.getMeetingUrl('approvalRequest')}`, { meetingUUID: meetingUUID }, {
      withCredentials: true
    }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          // this.appContext.showSnackBar("error", "approvalRequest error: " + error.message, 5000);
          this.error("approvalRequest api",error);
          console.error(error)
        }
      )
    );
  }

  approveRequest(meetingUUID, userUUID) {
    return this._http.post(`${this.util.getMeetingUrl('approveRequest')}`, { meetingUUID: meetingUUID, userUUID: userUUID }, {
      withCredentials: true
    }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          // this.appContext.showSnackBar("error", "approveRequest error: " + error.message, 5000);
          this.error("approveRequest",error)
          console.error(error)
        }
      )
    );
  }



  checkIfApproved(meetingUUID) {
    return this._http.post(`${this.util.getMeetingUrl('checkIfApproved')}`, { meetingUUID: meetingUUID }, {
      withCredentials: true
    }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          // this.appContext.showSnackBar("error", "checkIfApproved error: " + error.message, 5000);
          this.error("checkIfApproved",error)
          console.error(error)
        }
      )
    );
  }

  getApprovalRequests(meetingUUID) {
    return this._http.post(`${this.util.getMeetingUrl('getApprovalRequests')}`, { meetingUUID: meetingUUID }, {
      withCredentials: true
    }
    );
  }

  authenticate() {
    return this._http.post(
      `${this.util.getAuthUrl('authenticate')}`,
      { payload: { entityType: "System", systemId: "LoggerServer" } },
      {
        withCredentials: true
      }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          // this.appContext.showSnackBar("error", "authenticate error: " + error.message, 5000);
          this.error("authenticate",error)
          console.error(error)
        }
      )
    );
  }
  getMeetingToken(meetingUUID) {
    return this._http.post(`${this.util.getMeetingUrl('getMeetingToken')}`, { meetingUUID: meetingUUID }, {
      withCredentials: true
    }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          // this.appContext.showSnackBar("error", "getMeetingToken error: " + error.message, 5000);
          this.error("getMeetingToken",error)
          console.error(error)
        }
      )
    );
  }

  createEvent(list) {
    let obj: any = this.appContext.newEvent;
    return this._http.post(
      // `${this.util.getApiUrl(list > 0 ? 'createEventWU' : 'createeum')}`,
      `${this.util.getApiUrl('createEventWithUser')}`,
      {
        userName: obj.username,
        eventName: obj.roomname
      },
      {
        withCredentials: true
      }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("createEventWithUser",error)
          console.log(error)
        }
      )
    );
  }

  getSubscription(){
    let url = this.util.getTrackerApiSocketUrl(`payment/subscription`);
    return this._http.get(url, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => console.log('getSubscription', data),
        error => this.error('getSubscription', error)
      )
    );
  }
  
  createMultipleEvents() {
    let obj: any = this.appContext.newEvent;
    return this._http.post(
      // `${this.util.getApiUrl(list > 0 ? 'createEventWU' : 'createeum')}`,
      `${this.util.getApiUrl('createEvent')}`,
      {
        eventName: obj.roomname
      },
      {
        withCredentials: true
      }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("createEvent",error)
          console.log(error)
        }
      )
    );
  }

  updateEventDetails(eventData) {
    // TODO: Create and return Event & Person Objects with UUID, Store in Redis & in local storage,
    return this._http.post(`${this.util.getApiUrl('updateEventDetails')}`,eventData, {
      withCredentials: true
    })
  }

  getEvent() {
    return this._http.get(`${this.util.getApiUrl('geteudet')}`, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          // this.appContext.showSnackBar("error", "getEvent error: " + error.message, 5000);
          // console.error(error)
          this.error("geteudet",error)
        }
      )
    );
  }

  createUser(userName) {
    return this._http.post(`${this.util.getApiUrl('createUser')}`, { userName }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("createUser",error)
          // this.appContext.showSnackBar("error", "createUser error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  getUser(userUUID) {
    return this._http.post(`${this.util.getIotUrl('getuserdetails')}`, { userUUID }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("getuserdetails",error)
          // this.appContext.showSnackBar("error", "getUser error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  getUserDetails() {
    return this._http.post(`${this.util.getMeetingUrl('getuserdetails')}`, { "Dummy_key": "This is added, as payload for POST is mandatory." }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("getuserdetails",error)
          // this.appContext.showSnackBar("error", "getUserDetails error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  getUserMeetingState(userUUID, meetingUUID) {
    return this._http.post(`${this.util.getMeetingUrl('getUserMeetingState')}`, { userUUID, meetingUUID }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("getUserMeetingState",error)
          // this.appContext.showSnackBar("error", "getUserMeetingState error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  updateUserMeetingState(meetingUUID, userData) { // self user update for meeting state
    return this._http.post(`${this.util.getMeetingUrl('updateUserMeetingState')}`, { meetingUUID, userData }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("updateUserMeetingState",error)
          // this.appContext.showSnackBar("error", "updateUserMeetingState error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  updateUserMeetingStateByOther(meetingUUID, userUUID, userData) {  // used for host updating others state.
    return this._http.post(`${this.util.getMeetingUrl('updateUserMeetingState')}`, { meetingUUID, userUUID, userData }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("updateUserMeetingState",error)
          // this.appContext.showSnackBar("error", "updateUserMeetingStateByOther error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  removeUser() {
    // TODO: Should return list of user objects from Redis by Event ID
    return this._http.get(this.util.getApiUrl('leaveEvent'), {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => console.log('removeUser', data),
        error => this.error('removeUser', error)
      )
    );
  }

  generateOneTimeURL() {
    return this._http.get(`${this.util.getApiUrl('generateotu')}`, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("generateotu",error)
          // this.appContext.showSnackBar("error", "generateOneTimeURL error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  joinNewUserByLink(username) {
    return this._http.post(
      `${this.util.getApiUrl('joinusev')}`,
      { userName: username },
      {
        withCredentials: true
      }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
       
        },
        error => {
          this.error("joinusev",error)
          console.log(error)
        }
      )
    );
  }

  getAllUsers() {
    return this._http
      .get(
        `${this.util.getApiUrl('getAllUsers')}`,
        // { eventId: eventUUID },
        {
          withCredentials: true
        }
      ).pipe(
        tap( // Log the result or error
          data => {
            console.log(data)
          },
          error => {
            this.error("getAllUsers",error)
            // this.appContext.showSnackBar("error", "getAllUsers error: " + error.message, 5000);
            console.error(error)
          }
        )
      );
  }

  updateTranslatedMsg(messageData) {
    return this._http.post(this.util.getMeetingUrl('settransmsg'), {
      "meetingUUID": messageData.meetingUUID,
      "data": messageData
    },
      {
        withCredentials: true
      }).pipe(
        tap( // Log the result or error
          data => {
            console.log(data)
          },
          error => {
            this.error("settransmsg",error)
            // this.appContext.showSnackBar("error", "updateTranslatedMsg error: " + error.message, 5000);
            console.error(error)
          }
        )
      );
  }

  getTranslatedMsg(meetingUUID) {
    return this._http.post(this.util.getMeetingUrl('gettransmsg '), { "meetingUUID": meetingUUID }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("gettransmsg",error)
          // this.appContext.showSnackBar("error", "getTranslatedMsg error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  updateUserDetails(userData) {
    console.log(userData,"userData")
    return this._http.post(`${this.util.getApiUrl('updateUserDetails')}`,userData ,{
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("updateUserDetails",error)
          // this.appContext.showSnackBar("error", "updateUserDetails error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  getMultiGroupMessageHistory(multiGroupChatHistoryReqList: string[]) {
    return this._http.post(`${this.util.getApiUrl('getMultiGroupChat')}`, { multiGroupChatHistoryReqList: multiGroupChatHistoryReqList }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("getMultiGroupChat",error)
          // this.appContext.showSnackBar("error", "getMultiGroupMessageHistory error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  getGroupChatHistory(eventUUID) {
    return this._http.post(`${this.util.getApiUrl('getgroupchat')}`, { eventUUID: eventUUID }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("getgroupchat",error)
          // this.appContext.showSnackBar("error", "getGroupChatHistory error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  getChatHistory(userID) {
    return this._http.post(`${this.util.getApiUrl('getuserchat')}`, { peerUser: userID }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("getuserchat",error)
          // this.appContext.showSnackBar("error", "getChatHistory error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  deleteChatMessage(data) {
    return this._http.post(`${this.util.getApiUrl('deletechat')}`, { data: data }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("deletechat",error)
          // this.appContext.showSnackBar("error", "deleteChatMessage error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  leaveEvent() {
    return this._http.get(`${this.util.getApiUrl('leaveEvent')}`, {
      withCredentials: true
    })
  }

  joinEvent(eventUUID) {
    return this._http.post(`${this.util.getApiUrl('joinEvent')}`, { eventId: eventUUID }, {
      withCredentials: true
    })
  }

  createEventNew(name, event) {
    let obj: any = this.appContext.newEvent;
    return this._http.post(
      `${this.util.getApiUrl('createEventWU')}`,
      {
        userName: name,
        eventName: event
      },
      {
        withCredentials: true
      }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("createEventWU",error)
          console.log(error)
        }
      )
    );
  }

  groupCreateuser(name) {
    let obj: any = this.appContext.newEvent;
    return this._http.post(
      `${this.util.getGroupUrl('createUser')}`,
      {
        userName: name
      },
      {
        withCredentials: true
      }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("createEventWU",error)
          console.log(error)
        }
      )
    );
  }

  getAllEvents() {
    return this._http.get(
      `${this.util.getApiUrl('getAllEvents')}`,
      {
        withCredentials: true
      }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("getAllEvents",error)
          console.log(error)
        }
      )
    );
  }

  createMeeting(meetingTopic) {
    return this._http.post(
      `${this.util.getMeetingUrl('createMeeting')}`, { meetingName: meetingTopic }, { withCredentials: true }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          if(error.error) {
            // this.appContext.showSnackBar("error", "createMeeting error: " + error?.error?.error, 5000);
            if(error.error.code == 40410) {
              location.reload()
            }
          } else {
            // this.appContext.showSnackBar("error", "createMeeting error: " + error?.message, 5000);
          }
          console.error(error)
          this.error("createMeeting",error)
        }
      )
    );
  }

  getAllMeetings() {
    return this._http.get(
      `${this.util.getMeetingUrl('getAllMeetings')}`, {
      withCredentials: true
    }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("getAllMeetings",error)
          // this.appContext.showSnackBar("error", "getAllMeetings error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  getUtcTime() {
    return this._http.get(`${this.util.getApiUrl('getTime')}`, { withCredentials: true });
  }

  getMyMeetings() {
    return this._http.post(
      `${this.util.getMeetingUrl('getMyMeetings')}`, {}, {
      withCredentials: true
    }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("getMyMeetings",error)
          // this.appContext.showSnackBar("error", "getMyMeetings error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  getAllUsersForMeeting(meetingUUID) {
    return this._http.post(
      `${this.util.getMeetingUrl('getAllUsersForMeeting')}`, { meetingUUID }, {
      withCredentials: true
    }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("getAllUsersForMeeting",error)
          // this.appContext.showSnackBar("error", "getAllUsersForMeeting error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  getMeetingDetails(meetingUUID) {
    return this._http.post(
      `${this.util.getMeetingUrl('getMeetingDetails')}`, { meetingUUID }, {
      withCredentials: true
    }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("getMeetingDetails",error)
          // this.appContext.showSnackBar("error", "getMeetingDetails error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  updateMeetingDetails(data) {
    return this._http.post(
      `${this.util.getMeetingUrl('updateMeetingDetails')}`, { meetingUUID: data.meetingUUID, meetingData: { ...data, timestamp: Date.now() } }, {
      withCredentials: true
    }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("updateMeetingDetails",error)
          // this.appContext.showSnackBar("error", "updateMeetingDetails error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  getMeetingOTMU(data) {
    return this._http.post(
      `${this.util.getMeetingUrl('generateOTU')}`, {
      ...data,
    }, {
      withCredentials: true
    }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("generateOTU",error)
          // this.appContext.showSnackBar("error", "getMeetingOTMU error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  joinMeeting(meetingUUID) {
    return this._http.post(
      `${this.util.getMeetingUrl('joinMeeting')}`, { meetingUUID }, {
      withCredentials: true
    }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("joinMeeting",error)
          // this.appContext.showSnackBar("error", "joinMeeting error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  getMeetingUUIDByOTMU(otum) {
    return this._http.post(
      `${this.util.getMeetingUrl('getMeetingIDOTU')}`, { otum }, {
      withCredentials: true
    }
    ).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("getMeetingIDOTU",error)
          // this.appContext.showSnackBar("error", "getMeetingUUIDByOTMU error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  sendMail(email) {
    return this._http.post(`${this.util.getIotUrl('sendmail')}`, { email }, {
      withCredentials: true
    })
  }

  verifyOTP(email, otp) {
    return this._http.post(`${this.util.getIotUrl('verifyemail')}`, { email, otp }, {
      withCredentials: true
    })
  }

  verifyEmailOTP(email, otp) {
    return this._http.post(`${this.util.getIotUrl('verifyemailaccount')}`, { email, otp }, {
      withCredentials: true
    })
  }

  loginAsUser(email) {
    return this._http.post(`${this.util.getIotUrl('loginasuser')}`, { email }, {
      withCredentials: true
    })
  }

  leaveMeeting(meetingUUID) {
    return this._http.post(`${this.util.getMeetingUrl('leaveMeeting')}`, { meetingUUID }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log(data)
        },
        error => {
          this.error("leaveMeeting",error)
          // this.appContext.showSnackBar("error", "leaveMeeting error: " + error.message, 5000);
          console.error(error)
        }
      )
    );
  }

  // Customer Notification Preferences Endpoints
  setNotificationPreferences(notificationData) {
    return this._http.post(`${this.util.getApiUrl('customer/setPreferences')}`, {
      distance: notificationData.distanceMeters, // in meters
      time: notificationData.timeSeconds // in seconds
    }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log('Set notification preferences:', data)
        },
        error => {
          this.error("setNotificationPreferences", error)
          console.error(error)
        }
      )
    );
  }

  updateNotificationPreferences(notificationData) {
    return this._http.put(`${this.util.getApiUrl('customer/updatePreferences')}`, {
      distance: notificationData.distanceMeters, // in meters
      time: notificationData.timeSeconds // in seconds
    }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log('Update notification preferences:', data)
        },
        error => {
          this.error("updateNotificationPreferences", error)
          console.error(error)
        }
      )
    );
  }

  getNotificationPreferences() {
    return this._http.get(`${this.util.getApiUrl('customer/getPreferences')}`, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => {
          console.log('Get notification preferences:', data)
        },
        error => {
          this.error("getNotificationPreferences", error)
          console.error(error)
        }
      )
    );
  }
}
