import config from './../config/config';

export const environment = {
  production: false,
  environment: 'local',
  apiURL: '//localhost:3000',
  eventSocketURL: '//localhost:9899',
  rtcSocketURL: '//localhost:3100',
  loggerSocketURL: 'https://logger.riverway.in',
  conferenceServer:'https://mediat.riverway.in',

  translatorCharLimit: 5000,  // ==>  chars/user/session
  translatorKey: '4c20bcbd5c5c4a95b11df924cd3ebb25',
  googleMapKey: 'AIzaSyCw8Bgx1gjb59lAo5hhcz0Kf3HmTdqM4nQ',
  translatorLangListURL: 'https://api.cognitive.microsofttranslator.com/languages?api-version=3.0&scope=translation',
  translatorApiURL: 'https://api.cognitive.microsofttranslator.com/translate',
  rollbarToken: 'd24e88f49cf040f8b4ad6a250442e221',
  version: config()
};
