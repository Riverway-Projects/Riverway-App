import { environment } from '../environments/environment';

export class Utility {

  apiURL: string;
  eventSocketURL: string;
  rtcSocketURL: string;

  constructor() {
    this.apiURL = environment.apiURL;
    this.eventSocketURL = environment.eventSocketURL;
    this.rtcSocketURL = environment.rtcSocketURL;
  }

  getApiUrl(apiName) {
    return this.apiURL+'/api/tracker/'+apiName;
  }

  getEventSocketURL(socketNameSpace){
    return this.eventSocketURL+'/'+socketNameSpace;
  }

  getAuthUrl(apiName) {
    return this.apiURL+'/api/auth/'+apiName;
  }
  
  getMeetingUrl(apiName) {
    return this.apiURL+'/meeting/'+apiName;
  }

  getRTCSocketURL(socketNameSpace){
    return this.rtcSocketURL+'/'+socketNameSpace;
  }

  getLoggerURL() {
    return environment.loggerSocketURL;
  }

  getIotUrl(apiName) {
    return this.apiURL+'/iot/'+apiName;
  }
}
