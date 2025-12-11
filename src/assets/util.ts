import { environment } from '../environments/environment';

export class Utility {

  apiURL: string;
  iotUrl: string;
  locationUrl: string;
  rtcSocketURL: string;
  eventSocketURL: string;
  trackerEventSocketUrl: string;
  lambdaUrl:string;

  constructor() {
    this.apiURL = environment.apiURL;
    this.rtcSocketURL = environment.rtcSocketURL;
    this.eventSocketURL = environment.eventSocketURL;
    this.locationUrl = environment.locationSocketURL;
    this.trackerEventSocketUrl = environment.trackerEventSocketURL;
    this.lambdaUrl = environment.lambdaURL;
  }

  getSocketUrl(socketNameSpace) {
    return this.trackerEventSocketUrl;
  }
  getTrackerApiSocketUrl(socketNameSpace){
    return this.apiURL + '/' + socketNameSpace;
  }
getApiUrlOnly(apiName){
  return this.apiURL + '/api/' + apiName;
}
  getApiUrl(apiName) {
    return this.apiURL + '/api/tracker/' + apiName;
  }
  getGroupUrl(apiName) {
    return this.apiURL + '/group/' + apiName;
  }
  getTaskUrl(apiName){
    return this.apiURL + '/api/task/' + apiName;
  }
  getCustomerUrl(apiName){
    return this.apiURL + '/customer/' + apiName;
  }
  getEventSocketURL(socketNameSpace) {
    return this.eventSocketURL + '/' + socketNameSpace;
  }

  getLocationUrl(socketNameSpace) {
    return this.locationUrl + '/' + socketNameSpace;
  }

  getAuthUrl(apiName) {
    return this.apiURL + '/api/auth/' + apiName;
  }

  getMeetingUrl(apiName) {
    return this.apiURL + '/meeting/' + apiName;
  }

  getRTCSocketURL(socketNameSpace) {
    return this.rtcSocketURL + '/' + socketNameSpace;
  }

  getLoggerURL() {
    return environment.loggerSocketURL;
  }

  getIotUrl(apiName) {
    return this.apiURL + '/iot/' + apiName;
  }
  getOTPUrl(apiName) {
    return this.apiURL + '/api/otp/' + apiName;
  }
  getGfUrl(apiName) {
    return this.apiURL + '/api/gf' + apiName;
  }
  getOauthGoogle(apiName) {
    return this.apiURL + '/api/oauth/' + apiName;
  }
  getLambdaUrl(apiName) {
    return this.lambdaUrl + '/' + apiName;
  }
  
}
