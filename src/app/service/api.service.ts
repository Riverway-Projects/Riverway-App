import { Router } from "@angular/router";
import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { tap } from "rxjs/operators";
import { Utility } from "src/assets/util";
import { EventService } from "./event.service";
import { ContextService } from "./context.service";
import axios from "axios";

@Injectable({
  providedIn: "root",
})
export class ApiService {
  util: any;
  cWindow: any = window;

  constructor(private _http: HttpClient, public appContext: ContextService) {
    this.util = new Utility();
  }

  check(otu?: string) {
    return this._http
      .post(
        `${this.util.getApiUrl("check")}`,
        { otu: otu },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "check error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  meetingCheck(otum?: string) {
    if (otum) {
      return this._http
        .post(
          `${this.util.getMeetingUrl("meetingcheck")}`,
          { otum: otum },
          {
            withCredentials: true,
          }
        )
        .pipe(
          tap(
            // Log the result or error
            (data) => {},
            (error) => {
              // this.appContext.showSnackBar("error", "meetingCheck 1 error: " + error.message, 5000);
              console.error(error);
            }
          )
        );
    } else {
      return this._http
        .post(
          `${this.util.getMeetingUrl("meetingcheck")}`,
          { Dummy_key: "This is added as payload for POST is mandatory." },
          {
            withCredentials: true,
          }
        )
        .pipe(
          tap(
            // Log the result or error
            (data) => {},
            (error) => {
              // this.appContext.showSnackBar("error", "meetingCheck 2 error: " + error.message, 5000);
              console.error(error);
            }
          )
        );
    }
  }

  approvalRequest(meetingUUID) {
    return this._http
      .post(
        `${this.util.getMeetingUrl("approvalRequest")}`,
        { meetingUUID: meetingUUID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "approvalRequest error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  approveRequest(meetingUUID, userUUID) {
    return this._http
      .post(
        `${this.util.getMeetingUrl("approveRequest")}`,
        { meetingUUID: meetingUUID, userUUID: userUUID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "approveRequest error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  checkIfApproved(meetingUUID) {
    return this._http
      .post(
        `${this.util.getMeetingUrl("checkIfApproved")}`,
        { meetingUUID: meetingUUID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "checkIfApproved error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getApprovalRequests(meetingUUID) {
    return this._http.post(
      `${this.util.getMeetingUrl("getApprovalRequests")}`,
      { meetingUUID: meetingUUID },
      {
        withCredentials: true,
      }
    );
  }

  authenticate() {
    return this._http
      .post(
        `${this.util.getAuthUrl("authenticate")}`,
        { payload: { entityType: "System", systemId: "LoggerServer" } },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "authenticate error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }
  getMeetingToken(meetingUUID) {
    return this._http
      .post(
        `${this.util.getMeetingUrl("getMeetingToken")}`,
        { meetingUUID: meetingUUID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getMeetingToken error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  createEvent(list) {
    let obj: any = this.appContext.newEvent;
    return this._http
      .post(
        // `${this.util.getApiUrl(list > 0 ? 'createEventWU' : 'createeum')}`,
        `${this.util.getApiUrl("createeum")}`,
        {
          userName: obj.username,
          eventName: obj.roomname,
        },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data: any) => {
            if (data.status == "success") {
              this.cWindow.localStorage.setItem("isRegistering", "2");
              location.reload();
            }
          },
          (error) => {
            console.log(error);
          }
        )
      );
  }

  updateEventDetails(eventData) {
    // TODO: Create and return Event & Person Objects with UUID, Store in Redis & in local storage,
    return this._http.post(
      `${this.util.getApiUrl("updateEventDetails")}`,
      { eventData: eventData },
      {
        withCredentials: true,
      }
    );
  }

  getEvent() {
    return this._http
      .get(`${this.util.getApiUrl("geteudet")}`, {
        withCredentials: true,
      })
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getEvent error: " + error.message, 5000);
            // console.error(error)
          }
        )
      );
  }

  createUser(data) {
    return this._http
      .post(`${this.util.getGroupUrl("createUser")}`, data, {
        withCredentials: true,
      })
      .pipe(
        tap(
          // Log the result or error
          (data: any) => {
            if (data.status == "success") {
              this.cWindow.localStorage.setItem("isRegistering", "2");
            }
          },
          (error) => {
            // this.appContext.showSnackBar("error", "createUser error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  createUserEmailUpdate(data) {
    return this._http
      .post(`${this.util.getApiUrl("createUserEmailUpdate")}`, data, {
        withCredentials: true,
      })
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "createUser error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }
  createUserPasswordUpdate(data) {
    return this._http
      .post(`${this.util.getApiUrl("createUserPasswordUpdate")}`, data, {
        withCredentials: true,
      })
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "createUser error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getUser(userUUID) {
    return this._http
      .post(
        `${this.util.getIotUrl("getuserdetails")}`,
        { userUUID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getUser error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getUserDetails() {
    return this._http
      .post(
        `${this.util.getMeetingUrl("getuserdetails")}`,
        { Dummy_key: "This is added, as payload for POST is mandatory." },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getUserDetails error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getUserDetailsOf(userUUID, meetingUUID) {
    return this._http
      .post(
        `${this.util.getMeetingUrl("getuserdetailsof")}`,
        { userUUID, meetingUUID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getUserDetails error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getUserMeetingState(userUUID, meetingUUID) {
    return this._http
      .post(
        `${this.util.getMeetingUrl("getUserMeetingState")}`,
        { userUUID, meetingUUID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getUserMeetingState error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  updateUserMeetingState(meetingUUID, userData) {
    if (userData.profile) {
      delete userData.profile;
    }

    // self user update for meeting state
    return this._http
      .post(
        `${this.util.getMeetingUrl("updateUserMeetingState")}`,
        { meetingUUID, userData },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "updateUserMeetingState error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  uploadImage(base64) {
    // self user update for meeting state
    return this._http
      .post(
        `${this.util.getMeetingUrl("uploadImage")}`,
        { base64 },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "updateUserMeetingState error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getImage(data) {
    // self user update for meeting state
    return this._http
      .get(
        `${this.util.getMeetingUrl("getImage")}?t=${data.imageType}&i=${
          data.imageID
        }`,
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "updateUserMeetingState error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  updateUserMeetingStateByOther(meetingUUID, userUUID, userData) {
    // used for host updating others state.
    return this._http
      .post(
        `${this.util.getMeetingUrl("updateUserMeetingState")}`,
        { meetingUUID, userUUID, userData },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "updateUserMeetingStateByOther error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  generateOneTimeURL() {
    return this._http
      .get(`${this.util.getApiUrl("generateotu")}`, {
        withCredentials: true,
      })
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "generateOneTimeURL error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  joinNewUserByLink(username) {
    return this._http
      .post(
        `${this.util.getApiUrl("joinusev")}`,
        { userName: username },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            console.log(error);
          }
        )
      );
  }

  getAllUsers(eventUUID) {
    return this._http
      .post(
        `${this.util.getApiUrl("getAllUsersForEvent")}`,
        { eventId: eventUUID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getAllUsers error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  updateTranslatedMsg(messageData) {
    return this._http
      .post(
        this.util.getMeetingUrl("settransmsg"),
        {
          meetingUUID: messageData.meetingUUID,
          data: messageData,
        },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "updateTranslatedMsg error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getTranslatedMsg(meetingUUID) {
    return this._http
      .post(
        this.util.getMeetingUrl("gettransmsg "),
        { meetingUUID: meetingUUID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getTranslatedMsg error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  updateUserDetails(userData) {
    if (userData.profile) {
      delete userData.profile;
    }

    if(userData.userUUID) {
      delete userData.userUUID;
    }

    return this._http
      .post(
        `${this.util.getApiUrl("updateUserDetails")}`,
        { userData },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "updateUserDetails error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getMultiGroupMessageHistory(multiGroupChatHistoryReqList: string[]) {
    return this._http
      .post(
        `${this.util.getApiUrl("getMultiGroupChat")}`,
        { multiGroupChatHistoryReqList: multiGroupChatHistoryReqList },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getMultiGroupMessageHistory error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getGroupChatHistory(eventUUID) {
    return this._http
      .post(
        `${this.util.getApiUrl("getgroupchat")}`,
        { eventUUID: eventUUID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getGroupChatHistory error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getChatHistory(userID) {
    return this._http
      .post(
        `${this.util.getApiUrl("getuserchat")}`,
        { peerUser: userID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getChatHistory error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  deleteChatMessage(data) {
    return this._http
      .post(
        `${this.util.getApiUrl("deletechat")}`,
        { data: data },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "deleteChatMessage error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  leaveEvent() {
    return this._http.get(`${this.util.getApiUrl("leaveEvent")}`, {
      withCredentials: true,
    });
  }

  joinEvent(eventUUID) {
    return this._http.post(
      `${this.util.getApiUrl("joinEvent")}`,
      { eventId: eventUUID },
      {
        withCredentials: true,
      }
    );
  }

  getAllEvents() {
    return this._http
      .get(`${this.util.getApiUrl("getAllEvents")}`, {
        withCredentials: true,
      })
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            console.log(error);
          }
        )
      );
  }

  createMeeting(meetingObject) {
    return this._http
      .post(`${this.util.getMeetingUrl("createMeeting")}`, meetingObject, {
        withCredentials: true,
      })
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            if (error.error) {
              // this.appContext.showSnackBar("error", "createMeeting error: " + error?.error?.error, 5000);
              if (error.error.code == 40410) {
                location.reload();
              }
            } else {
              // this.appContext.showSnackBar("error", "createMeeting error: " + error?.message, 5000);
            }
            console.error(error);
          }
        )
      );
  }

  createUserAndGroup(meetingObject) {
    return this._http
      .post(`${this.util.getMeetingUrl("createMeeting")}`, meetingObject, {
        withCredentials: true,
      })
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            if (error.error) {
              // this.appContext.showSnackBar("error", "createMeeting error: " + error?.error?.error, 5000);
              if (error.error.code == 40410) {
                location.reload();
              }
            } else {
              // this.appContext.showSnackBar("error", "createMeeting error: " + error?.message, 5000);
            }
            console.error(error);
          }
        )
      );
  }

  getAllMeetings() {
    return this._http
      .get(`${this.util.getMeetingUrl("getAllMeetings")}`, {
        withCredentials: true,
      })
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getAllMeetings error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getUtcTime() {
    return this._http.get(`${this.util.getApiUrl("getTime")}`, {
      withCredentials: true,
    });
  }

  getMyMeetings() {
    return this._http
      .post(
        `${this.util.getMeetingUrl("getMyMeetings")}`,
        {},
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getMyMeetings error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getAllUsersForMeeting(meetingUUID) {
    return this._http
      .post(
        `${this.util.getMeetingUrl("getAllUsersForMeeting")}`,
        { meetingUUID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getAllUsersForMeeting error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getMeetingDetailsWithToken(meetingUUID) {
    return this._http
      .post(
        `${this.util.getMeetingUrl("getMeetingDetailsWithToken")}`,
        { meetingUUID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getMeetingDetailsWithToken error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getMeetingDetails(meetingUUID) {
    return this._http
      .post(
        `${this.util.getMeetingUrl("getMeetingDetails")}`,
        { meetingUUID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getMeetingDetailsWithToken error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  updateMeetingDetails(data) {
    return this._http
      .post(
        `${this.util.getMeetingUrl("updateMeetingDetails")}`,
        {
          meetingUUID: data.meetingUUID,
          meetingData: { ...data, timestamp: Date.now() },
        },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "updateMeetingDetails error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getMeetingOTMU(data) {
    return this._http
      .post(
        `${this.util.getMeetingUrl("generateOTU")}`,
        {
          ...data,
        },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getMeetingOTMU error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  joinMeeting(meetingUUID) {
    return this._http
      .post(
        `${this.util.getMeetingUrl("joinMeeting")}`,
        { meetingUUID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "joinMeeting error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  getMeetingUUIDByOTMU(otum) {
    return this._http
      .post(
        `${this.util.getMeetingUrl("getMeetingIDOTU")}`,
        { otum },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "getMeetingUUIDByOTMU error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  sendMail(email, isForgot = false) {
    return this._http.post(
      `${this.util.getIotUrl("sendmail")}`,
      { email, isForgot },
      {
        withCredentials: true,
      }
    );
  }

  sendSms(phone, isForgot = false) {
    return this._http.post(
      `${this.util.getIotUrl("sendSms")}`,
      { phone, isForgot },
      {
        withCredentials: true,
      }
    );
  }

  verifyOTP(email, otp) {
    return this._http.post(
      `${this.util.getIotUrl("verifyemail")}`,
      { email, otp },
      {
        withCredentials: true,
      }
    );
  }

  verifyEmailOTP(email, otp) {
    return this._http.post(
      `${this.util.getIotUrl("verifyemailaccount")}`,
      { email, otp },
      {
        withCredentials: true,
      }
    );
  }

  verifySmsOTP(phone, otp) {
    return this._http.post(
      `${this.util.getIotUrl("verifysmsotp")}`,
      { phone, otp },
      {
        withCredentials: true,
      }
    );
  }

  loginAsUser(email) {
    return this._http.post(
      `${this.util.getIotUrl("loginasuser")}`,
      { email },
      {
        withCredentials: true,
      }
    );
  }

  login(data) {
    return this._http.post(`${this.util.getIotUrl("login")}`, data, {
      withCredentials: true,
    });
  }

  loginSmsSend(data) {
    return this._http.post(`${this.util.getIotUrl("loginsmssend")}`, data, {
      withCredentials: true,
    });
  }

  loginSmsVerify(data) {
    return this._http.post(`${this.util.getIotUrl("loginsmsverify")}`, data, {
      withCredentials: true,
    });
  }

  userFeedback(data) {
    return this._http.post(`${this.util.getMeetingUrl("userFeedback")}`, data, {
      withCredentials: true,
    });
  }

  generateImage(prompt) {
    return axios.post(
      `${this.util.getMeetingUrl("generateImage")}`,
      { prompt },
      {
        withCredentials: true,
      }
    );
  }

  generateImageStable(prompt) {
    return this._http.post(
      `${this.util.getMeetingUrl("generateImage")}`,
      { prompt },
      {
        withCredentials: true,
      }
    );
  }

  deleteGeneratedImage(id) {
    return this._http.post(
      `${this.util.getMeetingUrl("deleteGeneratedImage")}`,
      { id },
      {
        withCredentials: true,
      }
    );
  }

  getAIGeneratedImages() {
    return this._http.get(`${this.util.getMeetingUrl("getaigenimage")}`, {
      withCredentials: true,
    });
  }

  deleteAccount() {
    return this._http.post(
      `${this.util.getMeetingUrl("deleteAccount")}`,
      {},
      {
        withCredentials: true,
      }
    );
  }

  logout() {
    return this._http.post(
      `${this.util.getIotUrl("logout")}`,
      {},
      {
        withCredentials: true,
      }
    );
  }

  leaveMeeting(meetingUUID) {
    return this._http
      .post(
        `${this.util.getMeetingUrl("leaveMeeting")}`,
        { meetingUUID },
        {
          withCredentials: true,
        }
      )
      .pipe(
        tap(
          // Log the result or error
          (data) => {},
          (error) => {
            // this.appContext.showSnackBar("error", "leaveMeeting error: " + error.message, 5000);
            console.error(error);
          }
        )
      );
  }

  createDummyUser() {
    return
    let randomKey = Math.floor(Math.random() * 1000 + 1);
    let userName = "user" + randomKey;
    let email = `user${randomKey}@test.com`;
    this.sendMail(email).subscribe((data) => {
      this.verifyEmailOTP(email, "111111").subscribe((e: any) => {
        this.createUser({
          userName: userName,
          email: email,
          password: "111111",
        }).subscribe((data) => {
          this.appContext.showSnackBar(
            "info",
            `dummy user ${userName} created`,
            2000
          );
          // setTimeout(() => {
          location.reload();
          // }, 2000);
        });
      });
    });
  }
}
