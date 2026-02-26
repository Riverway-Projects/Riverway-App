import config from './../config/config';

export const environment = {
  app: "mutrack",
  production: false,
  environment: 'local',
  
  googleClientId: '463557704724-ttg4e16q0lqq57soi2b9e448pv9d680a.apps.googleusercontent.com',
  rtcSocketURL: 'http://localhost:3100',
  // rtcSocketURL: 'https://rtc.riverway.in',
  conferenceServer:'https://mediat.riverway.in',

  // Server URLs
  apiURL: 'https://tracker-dev-api.riverway.in',
  iotURL: 'https://iot.riverway.in', 
  eventSocketURL: 'https://tracker-dev-event.riverway.in', //'//localhost:9899',
  trackerEventSocketURL: 'https://tracker-dev-event.riverway.in',
  loggerSocketURL: 'https://tracker-dev-log.riverway.in',
  locationSocketURL:  'https://tracker-dev-loc.riverway.in',
  lambdaURL:"https://ecy4gtxps1.execute-api.ap-south-1.amazonaws.com/dev",
  

  // Local URLs
  // apiURL: 'http://localhost:3000',
  // eventSocketURL: 'http://localhost:9899',
  // locationSocketURL:  'http://localhost:11000',//  '//localhost:11000',
  // lambdaURL:"http://localhost:4000/dev",
  // trackerEventSocketURL: 'http://localhost:9899',
  // loggerSocketURL: 'http://localhost:10000',

  translatorCharLimit: 5000,  // ==>  chars/user/session
  translatorKey: 'NGMyMGJjYmQ1YzVjNGE5NWIxMWRmOTI0Y2QzZWJiMjU=', //Encoded key
  googleMapKey: 'QUl6YVN5Q3c4Qmd4MWdqYjU5bEFvNWhoY3owS2YzSG1UZHFNNG5R', //Encoded key
  translatorLangListURL: 'https://api.cognitive.microsofttranslator.com/languages?api-version=3.0&scope=translation',
  translatorApiURL: 'https://api.cognitive.microsofttranslator.com/translate',
  rollbarToken: 'd24e88f49cf040f8b4ad6a250442e221',
  version: config()
};
