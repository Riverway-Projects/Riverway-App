import { Router } from '@angular/router';
import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";

import { tap } from 'rxjs/operators';
import { Utility } from "src/assets/util";
import { EventService } from "./event.service";
import { ContextService } from "./context.service";

@Injectable({
  providedIn: "root"
})
export class ApiService {
  util: any;

  constructor(private _http: HttpClient, public appContext: ContextService, private event: EventService, private router: Router) {
    this.util = new Utility();
  }

  check(otu?: string) {
    return this._http.post(
      `${this.util.getApiUrl('check')}`,
      { otu: otu },
      {
        withCredentials: true
      }
    );
  }

  meetingCheck(otum?: string) {
    if (otum) {
      return this._http.post(`${this.util.getMeetingUrl('meetingcheck')}`, { otum: otum }, {
        withCredentials: true
      }
      );
    } else {
      return this._http.post(`${this.util.getMeetingUrl('meetingcheck')}`, { "Dummy_key": "This is added as payload for POST is mandatory." }, {
        withCredentials: true
      }
      );
    }
  }

  approvalRequest(meetingUUID) {
    return this._http.post(`${this.util.getMeetingUrl('approvalRequest')}`, { meetingUUID: meetingUUID }, {
      withCredentials: true
    }
    );
  }

  approveRequest(meetingUUID, userUUID) {
    return this._http.post(`${this.util.getMeetingUrl('approveRequest')}`, { meetingUUID: meetingUUID, userUUID: userUUID }, {
      withCredentials: true
    }
    );
  }



  checkIfApproved(meetingUUID) {
    return this._http.post(`${this.util.getMeetingUrl('checkIfApproved')}`, { meetingUUID: meetingUUID }, {
      withCredentials: true
    }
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
          this.appContext.showSnackBar("error", "Getmeetingtoken error: " + error.message, 2000);
          console.error(error)
        }
      )
    );
  }

  createEvent(list) {
    let obj: any = this.appContext.newEvent;
    return this._http.post(
      `${this.util.getApiUrl(list > 0 ? 'createEventWU' : 'createeum')}`,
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
          console.log(error)
        }
      )
    );
  }

  updateEventDetails(eventData) {
    // TODO: Create and return Event & Person Objects with UUID, Store in Redis & in local storage,
    return this._http.post(`${this.util.getApiUrl('updateEventDetails')}`, { eventData: eventData }, {
      withCredentials: true
    })
  }

  getEvent() {
    return this._http.get(`${this.util.getApiUrl('geteudet')}`, {
      withCredentials: true
    });
  }

  createUser(userName) {
    return this._http.post(`${this.util.getApiUrl('createUser')}`, { userName }, {
      withCredentials: true
    })
  }

  getUser(userUUID) {
    return this._http.post(`${this.util.getIotUrl('getuserdetails')}`, { userUUID }, {
      withCredentials: true
    })
  }

  getUserDetails() {
    return this._http.post(`${this.util.getMeetingUrl('getuserdetails')}`, { "Dummy_key": "This is added, as payload for POST is mandatory." }, {
      withCredentials: true
    })
  }

  getUserMeetingState(userUUID, meetingUUID) {
    return this._http.post(`${this.util.getMeetingUrl('getUserMeetingState')}`, { userUUID, meetingUUID }, {
      withCredentials: true
    })
  }

  updateUserMeetingState(meetingUUID, userData) { // self user update for meeting state
    return this._http.post(`${this.util.getMeetingUrl('updateUserMeetingState')}`, { meetingUUID, userData }, {
      withCredentials: true
    })
  }

  updateUserMeetingStateByOther(meetingUUID, userUUID, userData) {  // used for host updating others state.
    return this._http.post(`${this.util.getMeetingUrl('updateUserMeetingState')}`, { meetingUUID, userUUID, userData }, {
      withCredentials: true
    })
  }

  generateOneTimeURL() {
    return this._http.get(`${this.util.getApiUrl('generateotu')}`, {
      withCredentials: true
    });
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
          console.log(error)
        }
      )
    );
  }

  getAllUsers(eventUUID) {
    return this._http
      .post(
        `${this.util.getApiUrl('getAllUsersForEvent')}`,
        { eventId: eventUUID },
        {
          withCredentials: true
        }
      )
  }

  updateTranslatedMsg(messageData) {
    return this._http.post(this.util.getMeetingUrl('settransmsg'), {
      "meetingUUID": messageData.meetingUUID,
      "data": messageData
    },
      {
        withCredentials: true
      });
  }

  getTranslatedMsg(meetingUUID) {
    return this._http.post(this.util.getMeetingUrl('gettransmsg '), { "meetingUUID": meetingUUID }, {
      withCredentials: true
    });
  }

  updateUserDetails(userData) {
    return this._http.post(`${this.util.getApiUrl('updateUserDetails')}`, { userData }, {
      withCredentials: true
    })
  }

  getMultiGroupMessageHistory(multiGroupChatHistoryReqList: string[]) {
    return this._http.post(`${this.util.getApiUrl('getMultiGroupChat')}`, { multiGroupChatHistoryReqList: multiGroupChatHistoryReqList }, {
      withCredentials: true
    })
  }

  getGroupChatHistory(eventUUID) {
    return this._http.post(`${this.util.getApiUrl('getgroupchat')}`, { eventUUID: eventUUID }, {
      withCredentials: true
    })
  }

  getChatHistory(userID) {
    return this._http.post(`${this.util.getApiUrl('getuserchat')}`, { peerUser: userID }, {
      withCredentials: true
    })
  }

  deleteChatMessage(data) {
    return this._http.post(`${this.util.getApiUrl('deletechat')}`, { data: data }, {
      withCredentials: true
    })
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
          console.log(error)
        }
      )
    );
  }

  createMeeting(meetingTopic) {
    return this._http.post(
      `${this.util.getMeetingUrl('createMeeting')}`, { meetingName: meetingTopic }, { withCredentials: true }
    )
  }

  getAllMeetings() {
    return this._http.get(
      `${this.util.getMeetingUrl('getAllMeetings')}`, {
      withCredentials: true
    }
    )
  }

  getUtcTime() {
    return this._http.get(`${this.util.getApiUrl('getTime')}`, { withCredentials: true });
  }

  getMyMeetings() {
    return this._http.post(
      `${this.util.getMeetingUrl('getMyMeetings')}`, {}, {
      withCredentials: true
    }
    )
  }

  getAllUsersForMeeting(meetingUUID) {
    return this._http.post(
      `${this.util.getMeetingUrl('getAllUsersForMeeting')}`, { meetingUUID }, {
      withCredentials: true
    }
    )
  }

  getMeetingDetails(meetingUUID) {
    return this._http.post(
      `${this.util.getMeetingUrl('getMeetingDetails')}`, { meetingUUID }, {
      withCredentials: true
    }
    )
  }

  updateMeetingDetails(data) {
    console.log("++++ ada", data)
    return this._http.post(
      `${this.util.getMeetingUrl('updateMeetingDetails')}`, { meetingUUID: data.meetingUUID, meetingData: { ...data, timestamp: Date.now() } }, {
      withCredentials: true
    }
    )
  }

  getMeetingOTMU(data) {
    return this._http.post(
      `${this.util.getMeetingUrl('generateOTU')}`, {
      ...data,
    }, {
      withCredentials: true
    }
    )
  }

  joinMeeting(meetingUUID) {
    return this._http.post(
      `${this.util.getMeetingUrl('joinMeeting')}`, { meetingUUID }, {
      withCredentials: true
    }
    )
  }

  getMeetingUUIDByOTMU(otum) {
    return this._http.post(
      `${this.util.getMeetingUrl('getMeetingIDOTU')}`, { otum }, {
      withCredentials: true
    }
    )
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
    })
  }
}
