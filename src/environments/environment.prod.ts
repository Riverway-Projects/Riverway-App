import config from './../config/config';

export const environment = {
  app: "mutrack",
  production: true,
  environment: 'production',
  iotURL: "https://iot.riverway.in",
  // apiURL: 'https://rest.riverway.in',
  // eventSocketURL: 'https://event.riverway.in',
  // rtcSocketURL: 'https://rtcevent.riverway.in',
  // loggerSocketURL: 'https://log.riverway.in',
  conferenceServer:'https://mediat.riverway.in',
  trackerEventSocketURL: 'https://socket.riverway.in',

  apiURL: 'https://rest.unlimitedmeetings.com',
  rtcSocketURL: 'https://rtcevent.unlimitedmeetings.com',
  eventSocketURL: 'https://socket.unlimitedmeetings.com',
  loggerSocketURL: 'https://log.unlimitedmeetings.com',


  translatorCharLimit: 5000,  // ==>  chars/user/session
  translatorKey: 'NGMyMGJjYmQ1YzVjNGE5NWIxMWRmOTI0Y2QzZWJiMjU=', //Encoded key
  googleMapKey: 'QUl6YVN5Q3c4Qmd4MWdqYjU5bEFvNWhoY3owS2YzSG1UZHFNNG5R', //Encoded key
  translatorLangListURL: 'https://api.cognitive.microsofttranslator.com/languages?api-version=3.0&scope=translation',
  translatorApiURL: 'https://api.cognitive.microsofttranslator.com/translate',
  rollbarToken: 'd24e88f49cf040f8b4ad6a250442e221',
  version: config(),
  enableLocalLog: false,
  enableRegistrationCheck: false,
  // iceServers: [
  //   "turn:stun-asg-1-36e95822f7f73d94.elb.ap-south-1.amazonaws.com:3478",
  //   "turn:stun-asg-1-36e95822f7f73d94.elb.ap-south-1.amazonaws.com:5349",
  //   "stun:stun-asg-1-36e95822f7f73d94.elb.ap-south-1.amazonaws.com:3478",
  //   "stun:stun-asg-1-36e95822f7f73d94.elb.ap-south-1.amazonaws.com:5349",
  // ]
  serverUrl: "https://sfu.riverway.in",
  iceServers: [
    "turn:turn.riverway.in:3478",
    "turn:turn.riverway.in:5349",
    "stun:stun.riverway.in:3478",
    "stun:stun.riverway.in:5349",
  ],
  iceUser: "riverway",
  icePassword: "Apollo13",
  enableTour: false,
  janusAdminUrl: "https://sfu.riverway.in",
  janusAdminPath: "/admin",
  janusAdminPassword: "River$wayJanus##"
};