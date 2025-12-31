import config from './../config/config';

export const environment = {
  app: "mutrack",
  production: false,
  environment: 'local',
  // apiURL: 'https://api.riverway.in',
    // apiURL: 'http://localhost:3000',
    apiURL: 'https://tracker-dev-api.riverway.in',
    googleClientId: '463557704724-ttg4e16q0lqq57soi2b9e448pv9d680a.apps.googleusercontent.com',
  iotURL: 'https://iot.riverway.in', 
  // rtcSocketURL: 'https://rtc.riverway.in',
   rtcSocketURL: 'http://localhost:3100',
  eventSocketURL: 'https://tracker-dev-event.riverway.in', //'//localhost:9899',
  // eventSocketURL: 'http://localhost:9899',
  loggerSocketURL: 'https://tracker-dev-log.riverway.in',
  conferenceServer:'https://mediat.riverway.in',
  // locationSocketURL:  'http://localhost:11000',//  '//localhost:11000',
  locationSocketURL:  'https://tracker-dev-loc.riverway.in',
  trackerEventSocketURL: 'https://tracker-dev-event.riverway.in',
  lambdaURL:"https://g3ar1d466l.execute-api.ap-south-1.amazonaws.com/dev",
  

  translatorCharLimit: 5000,  // ==>  chars/user/session
  translatorKey: 'NGMyMGJjYmQ1YzVjNGE5NWIxMWRmOTI0Y2QzZWJiMjU=', //Encoded key
  googleMapKey: 'QUl6YVN5Q3c4Qmd4MWdqYjU5bEFvNWhoY3owS2YzSG1UZHFNNG5R', //Encoded key
  translatorLangListURL: 'https://api.cognitive.microsofttranslator.com/languages?api-version=3.0&scope=translation',
  translatorApiURL: 'https://api.cognitive.microsofttranslator.com/translate',
  rollbarToken: 'd24e88f49cf040f8b4ad6a250442e221',
  version: config()
};
