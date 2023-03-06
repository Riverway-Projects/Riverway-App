// import config from './../config/config';

// export const environment = {
//   app: "mutrack",
//   production: false,
//   environment: 'testing',
//   apiURL: 'https://api.riverway.in',
//   iotURL: 'https://iot.riverway.in',
//   rtcSocketURL: 'https://rtc.riverway.in',
//   eventSocketURL: 'https://socket.riverway.in',
//   loggerSocketURL: 'https://logger.riverway.in',
//   conferenceServer:'https://mediat.riverway.in',
//   locationSocketURL: 'https://location.riverway.in',
//   trackerEventSocketURL: 'https://socket.riverway.in',

//   translatorCharLimit: 5000,
//   translatorKey: 'NGMyMGJjYmQ1YzVjNGE5NWIxMWRmOTI0Y2QzZWJiMjU=', //Encoded key
//   googleMapKey: 'QUl6YVN5Q3c4Qmd4MWdqYjU5bEFvNWhoY3owS2YzSG1UZHFNNG5R', //Encoded key
//   translatorLangListURL: 'https://api.cognitive.microsofttranslator.com/languages?api-version=3.0&scope=translation',
//   translatorApiURL: 'https://api.cognitive.microsofttranslator.com/translate',
//   rollbarToken: 'd24e88f49cf040f8b4ad6a250442e221',
//   version: config()
// };

import config from './../config/config';

export const environment = {
  app: "mutrack",
  production: true,
  environment: 'production',
  iotURL: "https://iot.riverway.in",
  apiURL: 'https://rest.unlimitedmeetings.com',
  eventSocketURL: 'https://socket.unlimitedmeetings.com',
  rtcSocketURL: 'https://rtcevent.unlimitedmeetings.com',
  loggerSocketURL: 'https://log.unlimitedmeetings.com',
  conferenceServer:'https://mediat.riverway.in',
  locationSocketURL: 'https://location.riverway.in',
  trackerEventSocketURL: 'https://socket.riverway.in',

  translatorCharLimit: 5000,  // ==>  chars/user/session
  translatorKey: 'NGMyMGJjYmQ1YzVjNGE5NWIxMWRmOTI0Y2QzZWJiMjU=', //Encoded key
  googleMapKey: 'QUl6YVN5Q3c4Qmd4MWdqYjU5bEFvNWhoY3owS2YzSG1UZHFNNG5R', //Encoded key
  translatorLangListURL: 'https://api.cognitive.microsofttranslator.com/languages?api-version=3.0&scope=translation',
  translatorApiURL: 'https://api.cognitive.microsofttranslator.com/translate',
  rollbarToken: 'd24e88f49cf040f8b4ad6a250442e221',
  version: config()
};