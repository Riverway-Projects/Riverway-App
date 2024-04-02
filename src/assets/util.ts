import { environment } from '../environments/environment';

export class Utility {

  apiURL: string;
  iotUrl: string;
  locationUrl: string;
  rtcSocketURL: string;
  eventSocketURL: string;
  trackerEventSocketUrl: string;

  constructor() {
    this.apiURL = environment.apiURL;
    this.rtcSocketURL = environment.rtcSocketURL;
    this.eventSocketURL = environment.eventSocketURL;
    this.trackerEventSocketUrl = environment.trackerEventSocketURL;
  }

  getSocketUrl(socketNameSpace) {
    return this.trackerEventSocketUrl;
  }

  getApiUrl(apiName) {
    return this.apiURL + '/api/tracker/' + apiName;
  }

  getEventSocketURL(socketNameSpace) {
    return this.eventSocketURL + '/' + socketNameSpace;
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

  getGroupUrl(apiName) {
    return this.apiURL + '/group/' + apiName;
  }

  getJanusAdminUrl() {
    return `${environment.janusAdminUrl}${environment.janusAdminPath}`;
  }

  getJanusAdminSecret() {
    return environment.janusAdminPassword;
  }
}
