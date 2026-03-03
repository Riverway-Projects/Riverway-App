import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Utility } from 'src/assets/util';
import { tap } from 'rxjs/operators';
import { LoggerService } from './logger/logger.service';
import { BehaviorSubject, Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class TrackerApiService {

  APP_NAME: string;
  CHECK_END_POINT: string;
  CREATE_EVENT_END_POINT: string;
  CREATE_USER_END_POINT: string;
  GET_ALL_USERS_END_POINT: string;
  GET_ALL_USERS_EVENT_END_POINT: string;
  REMOVE_USER_END_POINT: string;
  GENERATE_OTU_END_POINT: string;
  JOIN_EVENT_END_POINT: string;
  JOIN_EVENT_ADMIN_END_POINT: string;
  EVENT_DETAIL_UPDATE_END_POINT: string;
  USER_DETAIL_UPDATE_END_POINT: string;
  CREATE_EVENT_WITH_USER_END_POINT: string;
  UPLOAD_IMAGE_END_POINT: string;
  GET_LOC_FROM_IP: string;
  CHAT_HISTORY_END_END_POINT: string;
  // geofence Endpoint type;
  CREATE_GEOFENCE_ENDPOINT: string;
  UPDATE_GEOFENCE_ENDPOINT: string;
  DELETE_GEOFENCE_ENDPOINT: string;
  BRANCH_IO_LINK: string;
  GET_GROUP_LIST_ENDPOINT: string;
  UPDATE_USERLIST_GEOFENCE_ENDPOINT: string;
  GET_GEOFENCE_USERLIST: string;
  CHECK_STATUS: string;
  GET_ALL_GF: string;
  CREATE_NEW_USER_EVENT: string;
  GET_NEW_USER_EVENT: string;
  CREATE_NEW_USER_OTU: string;
  GET_SOCKET_TOKEN: string;
  CREATE_USER_BY_ADMIN: string;
  LOGIN: string;
  LOGIN_STATUS: string;
  IOT_CREATE_USER_BY_ADMIN: string;
  IOT_GET_ALL_USER_BY_ADMIN: string;
  IOT_CREATE_GROUP_BY_ADMIN: string;
  IOT_GET_ALL_GROUP_BY_ADMIN: string;
  IOT_GET_ALL_DEVICE: string;
  IOT_MAP_DEVICE_TO_USER: string;
  IOT_MAP_DEVICE_TO_GROUP: string;
  IOT_UNMAP_DEVICE_TO_USER: string;
  IOT_MAP_USER_TO_GROUP: string;
  IOT_DELETE_USER: string;
  IOT_DELETE_USER_FROM_GROUP: string;
  GET_GFLIST_FOR_SUBSCRIBE: string;
  IOT_GET_USER_DETAILS: string;
  GROUP_CHAT_HISTORY_END_END_POINT: string;
  util: any;
  DeviceDetail: any;
  createTaskEndpoint:any;
  userControl:boolean = false;
  useraddedfitboundshow:boolean = false;
  userControlObs = new BehaviorSubject(false);
  headerDialogMin = new BehaviorSubject(false);
  private verifyEmailTrigger = new Subject<void>();
  verifyEmail$ = this.verifyEmailTrigger.asObservable();
  constructor(private _http: HttpClient, private _logger: LoggerService) {
    this.util = new Utility();
    var utility = this.util;
    this.BRANCH_IO_LINK = 'https://api2.branch.io/v1/url';

    this.CHECK_END_POINT = utility.getApiUrl('check');
    this.CREATE_EVENT_END_POINT = utility.getApiUrl('createEvent');
    this.CREATE_USER_END_POINT = utility.getApiUrl('createUser');
    this.GET_ALL_USERS_END_POINT = utility.getApiUrl('getAllUsers');
    this.GET_ALL_USERS_EVENT_END_POINT = utility.getApiUrl('getAllUsersForEvent');
    this.REMOVE_USER_END_POINT = utility.getApiUrl('leaveEvent');
    this.GENERATE_OTU_END_POINT = utility.getApiUrl('generateotu');
    this.JOIN_EVENT_END_POINT = utility.getApiUrl('joinEvent');
    this.EVENT_DETAIL_UPDATE_END_POINT = utility.getApiUrl('updateEventDetails');
    this.USER_DETAIL_UPDATE_END_POINT = utility.getApiUrl('updateUserDetails');
    this.CREATE_EVENT_WITH_USER_END_POINT = utility.getApiUrl('createEventWU');
    this.UPLOAD_IMAGE_END_POINT = utility.getApiUrl('uploaddp');
    this.GET_LOC_FROM_IP = utility.getApiUrl('getlocfromip');
    this.CHAT_HISTORY_END_END_POINT = utility.getApiUrl('getuserchat');
    this.GROUP_CHAT_HISTORY_END_END_POINT = utility.getApiUrl('getgroupchat');
    this.GET_GROUP_LIST_ENDPOINT = utility.getApiUrl('getAllEvents');
    this.CREATE_NEW_USER_EVENT = utility.getApiUrl('createeum');
    this.GET_NEW_USER_EVENT = utility.getApiUrl('geteudet');
    this.CREATE_NEW_USER_OTU = utility.getApiUrl('joinusev');
    this.CREATE_USER_BY_ADMIN = utility.getApiUrl('createUserByAdmin');

    this.GET_SOCKET_TOKEN = utility.getAuthUrl('authenticate');
    this.JOIN_EVENT_ADMIN_END_POINT = utility.getIotUrl('joineventbyadmin');

    this.GET_ALL_GF = utility.getGfUrl('');
    this.CREATE_GEOFENCE_ENDPOINT = utility.getGfUrl('');
    this.UPDATE_GEOFENCE_ENDPOINT = utility.getGfUrl('');
    this.DELETE_GEOFENCE_ENDPOINT = utility.getGfUrl('');
    this.GET_GFLIST_FOR_SUBSCRIBE = utility.getGfUrl('getGfList');
    this.GET_GEOFENCE_USERLIST = utility.getGfUrl('getgfusrlist');
    this.UPDATE_USERLIST_GEOFENCE_ENDPOINT = utility.getGfUrl('updateGfUsrList');
    this.createTaskEndpoint = utility.getTaskUrl('createTask');
  }

  triggerVerifyEmail(data) {
    this.verifyEmailTrigger.next(data);
  }
  log(dataname, data) {
    console.log('Api Events:' + dataname, data);
  }

  error(dataname, error) {
    console.log('Api Events Error:' + dataname, error);
    this._logger.error("UI","Tracker Api Events Error",{data:dataname,error:error})
  }

  check(otu?: string) {
    return this._http.post(this.CHECK_END_POINT, { appName: this.APP_NAME, otu: otu }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Check', data),
        error => this.error('Check', error)
      )
    );
  }

  getGFList_ForSocketServiceSubscribe() {
    return this._http.get(this.GET_GFLIST_FOR_SUBSCRIBE, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('getGFList_ForSocketServiceSubscribe', data),
        error => this.error('getGFList_ForSocketServiceSubscribe', error)
      )
    );
  }

  createUserByAdmin(userName) {
    return this._http.post(this.CREATE_USER_BY_ADMIN, { appName: this.APP_NAME, userName: userName }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Create USer By Admin', data),
        error => this.error('Create User By Admin', error)
      )
    );
  }


  getSocketToken() {
    // TODO: Create and return Event & Person Objects with UUID, Store in Redis & in local storage,
    return this._http.post(this.GET_SOCKET_TOKEN, { 'payload': { entityType: 'System', systemId: 'LoggerServer' } }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('SocketToken', data),
        error => this.error('SocketToken', error)
      )
    );
  }

  createUserAndEvent(userName, eventName) {
    // TODO: Create and return Event & Person Objects with UUID, Store in Redis & in local storage,
    return this._http.post(this.CREATE_NEW_USER_EVENT, { userName: userName, eventName: eventName }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('CreateUserAndEvent', data),
        error => this.error('CreateUserAndEvent', error)
      )
    );
  }



  createUserOtu(userName) {
    // TODO: Create and return Event & Person Objects with UUID, Store in Redis & in local storage,
    return this._http.post(this.CREATE_NEW_USER_OTU, { userName: userName }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('CreateUserOtu', data),
        error => this.error('CreateUserOtu', error)
      )
    );
  }

  getUserAndEvent() {
    // TODO: Create and return Event & Person Objects with UUID, Store in Redis & in local storage,
    return this._http.get(this.GET_NEW_USER_EVENT, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('GetUserAndEvent', data),
        error => this.error('GetUserAndEvent', error)
      )
    );
  }

  createEvent(eventName) {
    // TODO: Create and return Event & Person Objects with UUID, Store in Redis & in local storage,
    return this._http.post(this.CREATE_EVENT_WITH_USER_END_POINT, { eventName: eventName }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('createUserWE', data),
        error => this.error('createUserWE', error)
      )
    );
  }

  createUser(userName) {
    // TODO: Create and return Person Object with UUID and add it to the Event Object in Redis
    // Publish UserAdded Event including User Object to all Users in the Event ID
    return this._http.post(this.CREATE_USER_END_POINT, { userName: userName }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('createUser', data),
        error => this.error('createUser', error)
      )
    );
  }


  getAllUsers() {
    // console.log(eventId,"eventId")
    // TODO: Should return list of user objects from Redis by Event ID
    // if (eventId == '') {
      return this._http.get(this.GET_ALL_USERS_END_POINT, {
        withCredentials: true
      }).pipe(
        tap( // Log the result or error
          data => this.log('getAllUsers', data),
          error => this.error('getAllUsers', error)
        )
      );
      //we have discussed with maya, maya said to use getallusers route every time.
    // } else {
    //   return this._http.post(this.GET_ALL_USERS_EVENT_END_POINT, { eventId: eventId }, {
    //     withCredentials: true
    //   }).pipe(
    //     tap( // Log the result or error
    //       data => this.log('getAllUsersForEvent', data),
    //       error => this.error('getAllUsersForEvent`', error)
    //     )
    //   );
    // }
  }
  getAllUsersForEvent() {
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

  removeUserFromGroup() {
    console.log('called removeUSer');
    // TODO: Should return list of user objects from Redis by Event ID
    return this._http.get(this.REMOVE_USER_END_POINT, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('removeUser', data),
        error => this.error('removeUser', error)
      )
    );
  }

  generateOTU() {
    return this._http.get(this.GENERATE_OTU_END_POINT, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('generateOTU', data),
        error => this.error('generateOTU', error)
      )
    );
  }

  joinEvent(eventUUID) {
    return this._http.post(this.JOIN_EVENT_END_POINT, { eventId: eventUUID }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('joinEvent', data),
        error => this.error('joinEvent', error)
      )
    );
  }

  viewEvent(eventUUID) {
    var url = this.util.getApiUrl('viewEvent');
    return this._http.post(url, { eventId: eventUUID }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('viewEvent', data),
        error => this.error('viewEvent', error)
      )
    );
  }


  updateEventDetails(eventData) {
    // TODO: Create and return Event & Person Objects with UUID, Store in Redis & in local storage,
    console.log(this.EVENT_DETAIL_UPDATE_END_POINT);
    return this._http.post(this.EVENT_DETAIL_UPDATE_END_POINT,eventData, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('updateEventDetails', data),
        error => this.error('updateEventDetails', error)
      )
    );
  }

  updateUserDetails(userData) {
    return this._http.post(this.USER_DETAIL_UPDATE_END_POINT, { userData: userData }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('updateUserDetails', data),
        error => this.error('updateUserDetails', error)
      )
    );
  }



  createUserWE(eventName) {
    return this._http.post(this.CREATE_EVENT_WITH_USER_END_POINT, { eventName: eventName }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('createUserWE', data),
        error => this.error('createUserWE', error)
      )
    );
  }

  uploadDP(imageHash) {
    const testData: FormData = new FormData();
    testData.append('userDp', imageHash, imageHash.name);
    return this._http.post(this.UPLOAD_IMAGE_END_POINT, testData, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('uploadDP', data),
        error => this.error('uploadDP', error)
      )
    );
  }

  getIP() {
    return this._http.get('https://api.ipify.org?format=json').pipe(
      tap( // Log the result or error
        data => this.log('getIP', data),
        error => this.error('getIP', error)
      )
    );
  }

  getLocFromIP(clientIp) {
    return this._http.post(this.GET_LOC_FROM_IP, { ip: clientIp }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('getLocFromIP', data),
        error => this.error('getLocFromIP', error)
      )
    );
  }

  getChatHistory(userID) {
    return this._http.post(this.CHAT_HISTORY_END_END_POINT, { peerUser: userID }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('getChatHistory', data),
        error => this.error('getChatHistory', error)
      )
    );
  }

  getGroupChatHistory(eventUUID) {
    return this._http.post(this.GROUP_CHAT_HISTORY_END_END_POINT, { eventUUID: eventUUID }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('getGroupChatHistory', data),
        error => this.error('getGroupChatHistory', error)
      )
    );
  }

  // post req to server with gf details
  getGeofence(gfData) {
    console.log(gfData,"gfData checking")
    return this._http.post(this.CREATE_GEOFENCE_ENDPOINT, gfData, {
      withCredentials: true
    }).pipe(
      tap(
        data => this.log('getGeoFence', data),
        error => this.error('getGeoFence', error)
      )
    );
  }

  // updateGeofence(fenceId, fenceObj) {
  //   console.log(fenceId, fenceObj);
  //   return this._http.post(this.UPDATE_GEOFENCE_ENDPOINT, { fenceId: fenceId, fenceObj: fenceObj }, {
  //     withCredentials: true
  //   }).pipe(
  //     tap(
  //       data => this.log('updateGeoFence', data),
  //       error => this.error('updateGeoFence', error)
  //     )
  //   );
  // }
    updateGeofence(fenceObj) {
    console.log(fenceObj);
    return this._http.put(this.UPDATE_GEOFENCE_ENDPOINT, fenceObj , {
      withCredentials: true
    }).pipe(
      tap(
        data => this.log('updateGeoFence', data),
        error => this.error('updateGeoFence', error)
      )
    );
  }

  // deleteGeoFence(fenceId) {
  //   return this._http.post(this.DELETE_GEOFENCE_ENDPOINT, { gfId: fenceId }, {
  //     withCredentials: true
  //   }).pipe(
  //     tap(
  //       data => this.log('deleteGeoFence', data),
  //       error => this.error('deleteGeoFence', error)
  //     )
  //   );
  // }
deleteGeoFence(fenceId: string) {
  const body = { gfUUID: fenceId };

  return this._http.delete(this.DELETE_GEOFENCE_ENDPOINT, {
    body: body,
    withCredentials: true
  }).pipe(
    tap({
      next: data => this.log('Deleted geofence successfully!', data),
      error: error => this.error('Failed to delete geofence!', error)
    })
  );
}

  getBranchIOLink(linkData) {
    return this._http.post(this.BRANCH_IO_LINK, linkData).pipe(
      tap(
        data => this.log('getBranchIOLink', data),
        error => this.error('getBranchIOLink', error)
      )
    );
  }

  getAllGroups() {
    return this._http.get(this.GET_GROUP_LIST_ENDPOINT, {
      withCredentials: true
    }).pipe(
      tap(
        data => this.log('getAllGroups', data),
        error => this.error('getAllGroups', error)
      )
    );
  }

  updateGfUsrList(geoFenceUserListId, data) {
    return this._http.post(this.UPDATE_USERLIST_GEOFENCE_ENDPOINT, { 'userList': data, 'usrListId': geoFenceUserListId }, {
      withCredentials: true
    }).pipe(
      tap(
        data => this.log('updateGfUsrList', data),
        error => this.error('updateGfUsrList', error)
      )
    );
  }

  getGFUserList(userListGFId) {
    // alert("gf")
    return this._http.post(this.GET_GEOFENCE_USERLIST, { gfUsrListId: userListGFId }, {
      withCredentials: true
    }).pipe(
      tap(
        data => this.log('getGFUserList', data),
        error => this.error('getGFUserList', error)
      )
    );
  }

  getAllGFDetails() {
    console.log('API TRIG GEo')
    return this._http.get(this.GET_ALL_GF, {
      withCredentials: true
    }).pipe(
      tap(
        data => this.log('getAllGFDetails', data),
        error => this.error('getAllGFDetails', error)
      )
    );
  }


  Login(username, password) {
    var url = this.util.getIotUrl('loginuser');

    return this._http.post(url, { userName: username, password: password }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Check IOT Login', data),
        error => this.error('Check IOT Login', error)
      )
    );
  }

  LoginStatus() {
    var url = this.util.getIotUrl('loginstatus');

    return this._http.post(url, {}, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Check IOT Login STATUS', data),
        error => this.error('Check IOT Login STATUS', error)
      )
    );
  }

  joinEventByAdmin(eventUUID) {
    return this._http.post(this.JOIN_EVENT_ADMIN_END_POINT, { eventId: eventUUID }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('joinEvent by admin', data),
        error => this.error('joinEvent by admin', error)
      )
    );
  }

  joinEventDefault(eventUUID, userId) {
    var url = this.util.getIotUrl('joineventdefault');
    return this._http.post(url, { eventId: eventUUID, userId: userId }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('joinEvent by admin', data),
        error => this.error('joinEvent by admin', error)
      )
    );
  }


  IOTCreateUserbyAdmin(userData) {
    var url = this.util.getIotUrl('createuserbyadmin');

    return this._http.post(url, { userData: userData }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Create IOT Users', data),
        error => this.error('Create IOT Users', error)
      )
    );
  }

  IOTCreateDefaultUser(deviceId) {
    var url = this.util.getIotUrl('createdefaultuser');
    var userData = { deviceId: deviceId, userName: deviceId };
    return this._http.post(url, { userData: userData }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Create Default IOT User', data),
        error => this.error('Create Default User', error)
      )
    );
  }

  IOTAddDevice(deviceId) {
    var url = this.util.getIotUrl('adddevice');

    return this._http.post(url, { deviceId: deviceId }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Add Device', data),
        error => this.error('Add Device', error)
      )
    );
  }

  IOTGetallusersbyadmin() {
    var url = this.util.getIotUrl('getallusersbyadmin');
    return this._http.post(url, {}, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Get all users list', data),
        error => this.error('Get all users list', error)
      )
    );
  }

  IOTCreateGroupbyadmin(eventGroup) {
    //return this.createEvent(eventGroup);
    var url = this.util.getIotUrl('createeventbyadmin');


    return this._http.post(url, { eventName: eventGroup }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Create group by admin', data),
        error => this.error('Create group by admin', error)
      )
    );
  }


  IOTGetAllGroupbyadmin() {
    var url = this.util.getIotUrl('getallgroupsbyadmin');

    return this._http.post(url, {}, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Get1 all group list', data),
        error => this.error('Get all group list', error)
      )
    );
  }

  // Get Device list
  IOTGetAllDevice() {
    var url = this.util.getIotUrl('getalldevices');

    return this._http.post(url, {}, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Get all Device list', data),
        error => this.error('Get all Device list', error)
      )
    );
  }

  IOTMapDeviceToUser(deviceId, userId) {
    console.log(deviceId,userId,"service mapto user")
    var url = this.util.getIotUrl('mapdevicetouser');
    let data = { deviceId: deviceId, userId: userId };
    return this._http.post(url, data, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Map Device to Users', data),
        error => this.error('Map Device to Users', error)
      )
    );
  }

  IOTUnMapDeviceToUser(deviceId, userId) {
    console.log(deviceId,userId,"un map service");
    var url = this.util.getIotUrl('unmapdevicetouser');
    let data = { deviceId: deviceId, userId: userId };
    return this._http.post(url, data, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Map Device to Users', data),
        error => this.error('Map Device to Users', error)
      )
    );
  }

  IOTDeleteUser(userId) {

    var url = this.util.getIotUrl('deleteuserbyadmin');
    return this._http.post(url, { userId: userId }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Map Device to Users', data),
        error => this.error('Map Device to Users', error)
      )
    );
  }

  IOTDeleteUserFromGroup(userId, eventId) {
    var url = this.util.getIotUrl('deleteuserfromgroupbyadmin');
    return this._http.post(url, { eventId: eventId, userId: userId }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Map Device to Users', data),
        error => this.error('Map Device to Users', error)
      )
    );
  }

  // Map user to group
  IOTMapUsertoGroup(eventUUID, userUUID) {
    var url = this.util.getIotUrl('mapeventtouserbyadmin');

    return this._http.post(url, { eventUUID: eventUUID, userUUID: userUUID }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Map user to group', data),
        error => this.error('Map user to group', error)
      )
    );
  }

  IOTGetUserDetails(userUUID) {
    var url = this.util.getIotUrl('getuserdetails');
    return this._http.post(url, { userUUID: userUUID }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Get User Details', data),
        error => this.error('Get User Details', error)
      )
    );
  }

  IOTGetEventDetails(eventUUID) {
    var url = this.util.getIotUrl('geteventdetails');
    return this._http.post(url, { eventUUID: eventUUID }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Get Event Details', data),
        error => this.error('Get Event Details', error)
      )
    );
  }

  IOTGetDeviceDetails(deviceId) {
    var url = this.util.getIotUrl('getdevicedetails');
    return this._http.post(url, { deviceId: deviceId }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Get Device Details', data),
        error => this.error('Get Device Details', error)
      )
    );
  }

  IOTMapDevicetoGroup(eventUUID, deviceId) {
    var url = this.util.getIotUrl('mapDeviceToEvent');
    console.log(eventUUID, deviceId);
    return this._http.post(url, { eventId: eventUUID, deviceId: deviceId }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Map device to group', data),
        error => this.error('Map device to group', error)
      )
    );
  }

  IOTcreateUserNoAdmin(username) {
    var url = this.util.getIotUrl('createusernoadmin');
    return this._http.post(url, { userData: { userName: username } }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Map device to group', data),
        error => this.error('Map device to group', error)
      )
    );
  }

  IOTcreateAccount(username, email, password) {
    var url = this.util.getIotUrl('createaccount');
    console.log(username)
    return this._http.post(url, { userName: username, email: email, password: password }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('create Account', data),
        error => this.error('create Account', error)
      )
    );
  }

  IOTupdateUserDetails(userData) {
    var url = this.util.getIotUrl('updateuserdetails');
    return this._http.post(url, { userData: userData }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('updateUserDetails', data),
        error => this.error('updateUserDetails', error)
      )
    );
  }

  IOTLogout() {
    var url = this.util.getIotUrl('logout');
    return this._http.post(url, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('user log out', data),
        error => this.error('error in log out', error)
      )
    );
  }

  OtpSend(number) {
    var url = this.util.getIotUrl('otpsend');
    return this._http.post(url, { number: number }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('Opt Send', data),
        error => this.error('error in OTP Send', error)
      )
    );
  }

  mailSend(email) {
    console.log(email,"email")
    var url = this.util.getIotUrl('sendmail');
    return this._http.post(url, { email: email }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('send mail', data),
        error => this.error('error in send mail', error)
      )
    );
  }
  smsSend(phone) {
    console.log(phone,"phone")
    var url = this.util.getIotUrl('sendSms');
    return this._http.post(url, { phone: phone }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('send mail', data),
        error => this.error('error in send mail', error)
      )
    );
  }

  verifyEmail(otp, email) {
    console.log(otp, email,"otp, email")
    var url = this.util.getIotUrl('verifyemail');
    return this._http.post(url, { otp: otp, email: email }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('send mail', data),
        error => this.error('error in send mail', error)
      )
    );
  }
  verifySms(otp, phone) {
    console.log(otp, phone,"otp, phone")
    var url = this.util.getIotUrl('verifysmsotp');
    return this._http.post(url, { otp: otp, phone: phone }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('send sms', data),
        error => this.error('error in send sms', error)
      )
    );
  }
  verifyEmailAccount(otp, email) {
    var url = this.util.getIotUrl('verifyemailaccount');
    return this._http.post(url, { otp: otp, email: email }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('send mail', data),
        error => this.error('error in send mail', error)
      )
    );
  }
  registerMailWithUser(username) {
    console.log(username,"username")
    var url = this.util.getGroupUrl('createUser');
    return this._http.post(url, { userName: username }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('send mail', data),
        error => this.error('error in send mail', error)
      )
    );
  }
  // registerMailForOtp(email) {
  //   console.log(email,"email")
  //   var url = this.util.getOTPUrl('sendRegOTP');
  //   return this._http.post(url, { email: email }, {
  //     withCredentials: true
  //   }).pipe(
  //     tap( // Log the result or error
  //       data => this.log('send mail', data),
  //       error => this.error('error in send mail', error)
  //     )
  //   );
  // }
  registerMailForOtp(value: string) {

    const isMobile = /^\d{10}$/.test(value);
  
    let endpoint: string;
    let payload: any;
  
    if (isMobile) {
      endpoint = this.util.getOTPUrl('sendRegSMS');
      // Always attach +91
      const formattedMobile = `+91${value}`;
  
      payload = { phone: formattedMobile };
  
    } else {
      endpoint = this.util.getOTPUrl('sendRegOTP');
      payload = { email: value };
    }
  
    console.log("Endpoint:", endpoint);
    console.log("Payload:", payload);
  
    return this._http.post(endpoint, payload, {
      withCredentials: true
    }).pipe(
      tap(
        data => this.log('send OTP success', data),
        error => this.error('send OTP error', error)
      )
    );
  }

  registerMailWithOtp(value,otp) {
    const isMobile = /^\d{10}$/.test(value);

    let endpoint: string;
    let payload: any;
  
    if (isMobile) {
      endpoint = 'registerSMS';
  
      const formattedMobile = `+91${value}`;
  
      payload = {
        phone: formattedMobile,
        otp: otp
      };
  
    } else {
      endpoint = 'register';
  
      payload = {
        email: value,
        otp: otp
      };
    }
  
    const url = this.util.getOTPUrl(endpoint);
    return this._http.post(url,payload, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('send mail', data),
        error => this.error('error in send mail', error)
      )
    );
  }

  loginAsUser(email) {
    var url = this.util.getIotUrl('loginasuser');
    return this._http.post(url, { email: email }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('send mail', data),
        error => this.error('error in send mail', error)
      )
    );
  }
  registerOtp(value) {
    const isMobile = /^\d{10}$/.test(value);

  let url = '';
  let body: any = {};

 if (isMobile) {
    url = this.util.getOTPUrl('sendLoginSMS');
    body = { phone: `+91${value}` };
  } else {
    url = this.util.getOTPUrl('sendLoginOTP');
    body = { email: value };
  }

  return this._http.post(url, body, {
    withCredentials: true
  }).pipe(
    tap(
      data => this.log('OTP sent', data),
      error => this.error('Error sending OTP', error)
    )
  );
  }
  sendotpeditsms(data){
    let url = this.util.getOTPUrl('sendProfileSMS');
    return this._http.post(url, data, {
      withCredentials: true
    }).pipe(
      tap(
        data => this.log('OTP sent', data),
        error => this.error('Error sending OTP', error)
      )
    );
  }
 verifyotpeditsms(data){
    let url = this.util.getOTPUrl('verifyProfileSMS');
    return this._http.post(url, data, {
      withCredentials: true
    }).pipe(
      tap(
        data => this.log('OTP sent', data),
        error => this.error('Error sending OTP', error)
      )
    );
  }
  //login or sign up with google
  oauthGoogle (data) {

    let token = localStorage.getItem("trackertoken");
    let headers = new HttpHeaders();
    if(token){
     headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }
    var url = this.util.getOauthGoogle('google');
    return this._http.post(url, { idToken: data }, {
      headers,
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('send mail', data),
        error => this.error('error in send mail', error)
      )
    );
  }
  
  verifyLoginWithOTP(value,otp) {
    const isMobile = /^\d{10}$/.test(value); 
  
    let url = '';
    let body: any = {};
    if(isMobile) {
      url = this.util.getOTPUrl('loginSMS'); 
      body = { 
        phone: `+91${value}`,
        otp:otp
      };
    } 
    else {
      url = this.util.getOTPUrl('login');
      body = { 
        email: value,
        otp:otp
       };
    }
  
    return this._http.post(url, body, {
      withCredentials: true
    }).pipe(
      tap(
        data => this.log('verify OTP success', data),
        error => this.error('verify OTP error', error)
      )
    );
  }
  OtpCheck(request_id, otp) {
    var url = this.util.getIotUrl('otpcheck');
    return this._http.post(url, { request_id: request_id, otp: otp }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('user otp check', data),
        error => this.error('error in otpcheck', error)
      )
    );
  }

  getDeviceDetails(device_id: string) {
    var url = this.util.getIotUrl(`dashboard/getDevice?deviceId=${device_id}`);
    return this._http.get(url, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('get Device Details', data),
        error => this.error('error in get Device Details', error)
      )
    );
  }

  resetIotDevice(device_id: string) {
    let url = this.util.getApiIotUrl('resetDevice');
    return this._http.post(url, { deviceId: device_id }, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('reset Iot Device', data),
      error => this.error('error in reset Iot Device', error)
    ))
  }

  pingIotDevice(device_id: string) {
    let url = this.util.getApiIotUrl('pingDevice');
    return this._http.post(url, { deviceId: device_id }, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('ping Iot Device', data),
      error => this.error('error in ping Iot Device', error)
    ))
  }

  getIotDeviceDiagnostic(device_id: string) {
    let url = this.util.getApiIotUrl('deviceDiag');
    return this._http.post(url, { deviceId: device_id }, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('get Iot Device Diagnostic', data),
      error => this.error('error in get Iot Device Diagnostic', error)
    ))
  }

  getIotDeviceConfig(device_id: string) {
    let url = this.util.getApiIotUrl('deviceConfig');
    return this._http.post(url, { deviceId: device_id }, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('get Iot Device Config', data),
      error => this.error('error in get Iot Device Config', error)
    ))
  }

  getIotDeviceLocation(device_id: string) {
    let url = this.util.getApiIotUrl('deviceLoc');
    return this._http.post(url, { deviceId: device_id }, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('get Iot Device Location', data),
      error => this.error('error in get Iot Device Location', error)
    ))
  }

  getIotDeviceDiagnosticList(device_id: string, diagnosticDeviceListCount: number) {
    let url = this.util.getIotUrl(`dashboard/getDeviceDiagHist?deviceId=${device_id}&diagCount=${diagnosticDeviceListCount}`);
    return this._http.get(url, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('get Iot Device Diagnostic List', data),
      error => this.error('error in get Iot Device Diagnostic List', error)
    ))
  }

  updateIotLocationFetch(device_id: string, isLocationfetch: boolean) {
    let url = this.util.getApiIotUrl('locFetch');
    return this._http.post(url, { deviceId: device_id, lf: isLocationfetch }, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('update Iot Device Location Fetch', data),
      error => this.error('error in update Iot Device Location Fetch', error)
    ))
  }

  updateIotDeviceFetch(device_id: string, isDevicefetch: boolean) {
    let url = this.util.getApiIotUrl('diagFetch');
    return this._http.post(url, { deviceId: device_id, df: isDevicefetch }, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('update Iot Device Fetch', data)
    ))
  }

  updateIotDeviceLocationFetchInterval(device_id: string, locationFetchInterval: number) {
    let url = this.util.getApiIotUrl('devLocInt');
    return this._http.post(url, { deviceId: device_id, lfi: locationFetchInterval }, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('update Iot Device Location Fetch Interval', data),
      error => this.error('error in update Iot Device Location Fetch Interval', error)
    ))
  }

  updateIotDeviceDiagnosticFetchInterval(device_id: string, diagnosticFetchInterval: number) {
    let url = this.util.getApiIotUrl('devDiagInt');
    return this._http.post(url, { deviceId: device_id, dfi: diagnosticFetchInterval }, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('update Iot Device Diagnostic Fetch Interval', data),
      error => this.error('error in update Iot Device Diagnostic Fetch Interval', error)
    ))
  }

  unAssignDevice(device_id: string) {
    let url = this.util.getIotUrl('dashboard/unAssignDevice');
    return this._http.post(url, { deviceId: device_id }, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('update Iot Device Diagnostic Fetch Interval', data),
      error => this.error('error in update Iot Device Diagnostic Fetch Interval', error)
    ))
  }

  IOTupdateDevice(deviceId, deviceObj) {
    var url = this.util.getIotUrl('iotupdatedevice');
    return this._http.post(url, { deviceId: deviceId, deviceObj: deviceObj }, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('update Device', data),
        error => this.error('update Device', error)
      )
    );
  }

  getUserDetailsToken() {
    // TODO: Should return list of user objects from Redis by Event ID
    var url = this.util.getApiUrl('getuserdetailstoken');
    return this._http.get(url, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('get User Details Token data', data),
        error => this.error('get User Details Token', error)
      )
    );
  }

  deleteDP() {
    // TODO: Should return list of user objects from Redis by Event ID
    var url = this.util.getApiUrl('deletedp');
    return this._http.post(url, {}, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('delete DP', data),
        error => this.error('delete DP', error)
      )
    );
  }
//close Task
closeTaskFromAdmin(data:any){
  let url = this.util.getApiUrlOnly('admin/closeTask');
    return this._http.post(url, data, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('close task  sucessfully!', data),
      error => this.error('close task  unsucessfully!', error)
    ))
}

  //create assign api start here
createTaskAssign(data:any){
  let url = this.util.getTaskUrl('createTask');
    return this._http.post(url, data, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('created task assign sucessfully!', data),
      error => this.error('created task assign unsucessfully!', error)
    ))
}
assignTask(data:any){
  let url = this.util.getTaskUrl('assignTask');
    return this._http.post(url, data, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('created task assign sucessfully!', data),
      error => this.error('created task assign unsucessfully!', error)
    ))
}
unAssignTask(data){
  let url = this.util.getApiUrlOnly('admin/unassignTask');
  return this._http.post(url, data, {
    withCredentials: true
  }).pipe(tap( // Log the result or error
    data => this.log('created task assign sucessfully!', data),
    error => this.error('created task assign unsucessfully!', error)
  ))
}
getTaskAssignData(id,status) {
  let url = this.util.getTaskUrl(`getTasksOf?userId=${id}&taskStatus=${status}`);
  return this._http.get(url, {
    withCredentials: true
  }).pipe(
    tap( // Log the result or error
      data => this.log('get task assign data', data),
      error => this.error('get task assign data', error)
    )
  );
}

getAuditLogsByTaskId(id) {
  let url = this.util.getTaskUrl(`auditLogs?taskId=${id}`);
  return this._http.get(url, {
    withCredentials: true
  }).pipe(
    tap( // Log the result or error
      data => this.log('get task assign data', data),
      error => this.error('get task assign data', error)
    )
  );
}

updateTaskDetailsFromAdmin(data){
  let url = this.util.getTaskUrl('updateDetails');
  return this._http.put(url,data, {
    withCredentials: true
  }).pipe(
    tap( // Log the result or error
      data => this.log('update task desc', data),
      error => this.error('update task desc', error)
    )
  );
}
updateTaskPickupAddrDetailsFromAdmin(data){
  let url = this.util.getTaskUrl('address/pickup');
  return this._http.put(url,data, {
    withCredentials: true
  }).pipe(
    tap( // Log the result or error
      data => this.log('update task desc', data),
      error => this.error('update task desc', error)
    )
  );
}

updateTaskDesc(data){
  let url = this.util.getTaskUrl('updateTaskDesc');
  return this._http.put(url,data, {
    withCredentials: true
  }).pipe(
    tap( // Log the result or error
      data => this.log('update task desc', data),
      error => this.error('update task desc', error)
    )
  );
}

updateTaskCustAddress(data){
  let url = this.util.getTaskUrl('updateCustAddr');
  return this._http.put(url,data, {
    withCredentials: true
  }).pipe(
    tap( // Log the result or error
      data => this.log('update task desc', data),
      error => this.error('update task desc', error)
    )
  );
}
updateTaskCustSideUpdateDetails(data,token){
  const headers = new HttpHeaders({
    'Authorization': `Bearer ${token}`
  });
  let url = this.util.getCustomerUrl('updateDetails');
  return this._http.put(url,data, {
    headers,
    withCredentials: true
  }).pipe(
    tap( // Log the result or error
      data => this.log('update task desc', data),
      error => this.error('update task desc', error)
    )
  );
}
updateTaskCustMobile(data){
  let url = this.util.getTaskUrl('updateCustMob');
  return this._http.put(url,data, {
    withCredentials: true
  }).pipe(
    tap( // Log the result or error
      data => this.log('update task desc', data),
      error => this.error('update task desc', error)
    )
  );
}
updateTaskStatus(data){
  let url = this.util.getTaskUrl('updateTaskStatus');
  return this._http.put(url,data, {
    withCredentials: true
  }).pipe(
    tap( // Log the result or error
      data => this.log('update task desc', data),
      error => this.error('update task desc', error)
    )
  );
}

getTaskOtsDetailsForCustomer(data:any){
  // let url = this.util.getTaskUrl(`track?ots=${data}`);
  let url = this.util.getCustomerUrl(`taskInfo?ots=${data}`);
    return this._http.get(url).pipe(tap( // Log the result or error
      data => this.log('created task assign sucessfully!', data),
      error => this.error('created task assign unsucessfully!', error)
    ))
}

getTaskInfoDetailsForCustomer(data:any){
  let url = this.util.getTaskUrl(`taskInfo?taskId=${data}`);
    return this._http.get(url, {
      // withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('created task assign sucessfully!', data),
      error => this.error('created task assign unsucessfully!', error)
    ))
}
exitGroup(data){
  let url = this.util.getApiUrl('exit');
  return this._http.post(url, data, {
    withCredentials: true
  }).pipe(tap( // Log the result or error
    data => this.log('exit group sucessfully', data),
    error => this.error('exit group unsucessfully!', error)
  ))
}
  //create assign api end here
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

  getAllTaskData(eventId,status) {
    // eventUUID=${eventId}&
    let url = this.util.getTaskUrl(`getEventTasks?taskStatus=${status}`);
    return this._http.get(url, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('get task assign data', data),
        error => this.error('get task assign data', error)
      )
    );
  }
  sendCustomerFeedBack(data,token){
    let url = this.util.getCustomerUrl('feedback');
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    return this._http.post(url, data, {
      headers,
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('created task assign sucessfully!', data),
      error => this.error('created task assign unsucessfully!', error)
    ))
  }

  sendCompanyDetails(data){
    let url = this.util.getApiUrl('updateCompany');
    return this._http.post(url, data, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('created task assign sucessfully!', data),
      error => this.error('created task assign unsucessfully!', error)
    ))
  }
  addconfigaddress(data){
    let url = this.util.getApiUrl('address');
    return this._http.post(url, data, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('created task assign sucessfully!', data),
      error => this.error('created task assign unsucessfully!', error)
    ))
  }
  updateconfigaddress(data){
    let url = this.util.getApiUrl('address');
    return this._http.put(url, data, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('created task assign sucessfully!', data),
      error => this.error('created task assign unsucessfully!', error)
    ))
  }
  deleteconfigaddress(data){
    let url = this.util.getApiUrl('address');
    return this._http.delete(url, {
      withCredentials: true,
      body:data
    }
    
    ).pipe(tap( // Log the result or error
      data => this.log('created task assign sucessfully!', data),
      error => this.error('created task assign unsucessfully!', error)
    ))
  }
  getaddressDetails() {
    let url = this.util.getApiUrl(`address`);
    return this._http.get(url, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('get task assign data', data),
        error => this.error('get task assign data', error)
      )
    );
  }
  getCompanyDetails() {
    let url = this.util.getApiUrl(`getEventDetails`);
    return this._http.get(url, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('get task assign data', data),
        error => this.error('get task assign data', error)
      )
    );
  }
  sendRiderInfoMore(data){
    let url = this.util.getApiUrl('updateRider');
    return this._http.post(url, data, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('rider info added sucessfully!', data),
      error => this.error('rider info added unsucessfully!', error)
    ))
  }
   //get the plans list
   getSubscriptionlist() {
    let url = this.util.getTrackerApiSocketUrl(`payment/plans`);
    return this._http.get(url, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('get task assign data', data),
        error => this.error('get task assign data', error)
      )
    );
  }
  createOrderByLambda(data){
    let url = this.util.getLambdaUrl('order');
    return this._http.post(url, data, {
      withCredentials: false
    }).pipe(tap( // Log the result or error
      data => this.log('rider info added sucessfully!', data),
      error => this.error('rider info added unsucessfully!', error)
    ))
  }
  cancelSubscriptionByLambda(data){
    let url = this.util.getLambdaUrl('cancel-subscription');
    return this._http.post(url, data, {
      withCredentials: false
    }).pipe(tap( // Log the result or error
      data => this.log('rider info added sucessfully!', data),
      error => this.error('rider info added unsucessfully!', error)
    ))
  }
  getSubscription(userUUID){
    let url = this.util.getTrackerApiSocketUrl(`payment/subscription?userUUID=${userUUID}`);
    return this._http.get(url, {
      withCredentials: true
    }).pipe(
      tap( // Log the result or error
        data => this.log('get task assign data', data),
        error => this.error('get task assign data', error)
      )
    );
  }

  getSuReport(includeSim = false) {
    const url = `${this.util.apiURL}/su/report`;
    return this._http.post(url, { includeSim }, {
      withCredentials: true
    }).pipe(
      tap(
        data => this.log('get su report', data),
        error => this.error('get su report', error)
      )
    );
  }


  // Customer Notification Preference Methods
  setCustomerNotificationPreferences(data: any, token: string) {
    let url = this.util.getCustomerUrl('setPreferences');
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    
    return this._http.post(url, data, {
      headers,
      withCredentials: true
    }).pipe(tap(
      data => this.log('set customer notification preferences successfully!', data),
      error => this.error('set customer notification preferences unsuccessfully!', error)
    ));
  }

  updateCustomerNotificationPreferences(data: any, token: string) {
    let url = this.util.getCustomerUrl('updatePreferences');
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    
    return this._http.put(url, data, {
      headers,
      withCredentials: true
    }).pipe(tap(
      data => this.log('update customer notification preferences successfully!', data),
      error => this.error('update customer notification preferences unsuccessfully!', error)
    ));
  }

  getCustomerNotificationPreferences(token: string) {
    let url = this.util.getCustomerUrl('getPreferences');
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    
    return this._http.get(url, {
      headers,
      withCredentials: true
    }).pipe(tap(
      data => this.log('get customer notification preferences successfully!', data),
      error => this.error('get customer notification preferences unsuccessfully!', error)
    ));
  }

  // sendFeedBack(data,type){
  //   let url:any;
  //   if(type[0] == "admin"){
  //    url = this.util.getApiUrl('feedback');
  //   }else{
  //     url = this.util.getCustomerUrl('feedback');
  //     const headers = new HttpHeaders({
  //       'Authorization': `Bearer ${type[1]?.token}`
  //     });
  //   }
  //   return this._http.post(url, data, {
  //     withCredentials: true
  //   }).pipe(tap( // Log the result or error
  //     data => this.log('rider info added sucessfully!', data),
  //     error => this.error('rider info added unsucessfully!', error)
  //   ))
  // }
  sendFeedBack(data: any, type: any) {

    let url: any;
    let options: any = {
      withCredentials: true
    };
  
    if (type?.type == "admin") {
      url = this.util.getApiUrl('feedback');
    } else {
      url = this.util.getCustomerUrl('feedback');
      const headers = new HttpHeaders({
        'Authorization': `Bearer ${type?.token}`
      });
  
      options.headers = headers;   
    }
  
    return this._http.post(url, data, options).pipe(
      tap(
        res => this.log('Feedback added successfully!', res),
        error => this.error('Feedback failed!', error)
      )
    );
  }
  
  reportissue(data,type){
    let url: any;
    let options: any = {
      withCredentials: true
    };
  
    if (type?.type == "admin") {
      url = this.util.getApiUrl('report');
    } else {
      url = this.util.getCustomerUrl('report');
      const headers = new HttpHeaders({
        'Authorization': `Bearer ${type?.token}`
      });
  
      options.headers = headers;   
    }
  
    return this._http.post(url, data, options).pipe(
      tap(
        res => this.log('Feedback added successfully!', res),
        error => this.error('Feedback failed!', error)
      )
    );
  }

  getReport(data){
    let url = this.util.getApiUrlOnly('report/getReport');
    return this._http.post(url, data, {
      withCredentials: true
    }).pipe(tap( // Log the result or error
      data => this.log('get Report sucessfully!', data),
      error => this.error('report unsucessfully!', error)
    ))
  }
 
}
