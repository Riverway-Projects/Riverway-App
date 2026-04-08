import config from "../config/config";

export const environment = {
  app: "rw-tracker-prod",
  production: true,
  environment: "production",
  apiURL: "https://api.whereisdelivery.com",
  googleClientId: '463557704724-ttg4e16q0lqq57soi2b9e448pv9d680a.apps.googleusercontent.com',
  eventSocketURL: "https://event.whereisdelivery.com",
  loggerSocketURL: "https://logger.whereisdelivery.com",
  trackerEventSocketURL: "https://event.whereisdelivery.com",
  locationSocketURL: "https://location.whereisdelivery.com",
  lambdaURL:"https://kckx2g99if.execute-api.ap-south-1.amazonaws.com/prod",
  iotURL: "https://iot.riverway.in",
  rtcSocketURL: "https://rtctrk.riverway.in",
  conferenceServer: "https://mediat.riverway.in",

  translatorCharLimit: 5000,
  translatorKey: "NGMyMGJjYmQ1YzVjNGE5NWIxMWRmOTI0Y2QzZWJiMjU=", //Encoded key
  googleMapKey: "QUl6YVN5Q3c4Qmd4MWdqYjU5bEFvNWhoY3owS2YzSG1UZHFNNG5R", //Encoded key
  translatorLangListURL:
    "https://api.cognitive.microsofttranslator.com/languages?api-version=3.0&scope=translation",
  translatorApiURL: "https://api.cognitive.microsofttranslator.com/translate",
  rollbarToken: "d24e88f49cf040f8b4ad6a250442e221",
  version: config(),
  enableLocalLog: false,
  enableRegistrationCheck: false,
  serverUrl: "https://sfu.riverway.in",
  iceServers: [
    "turn:turn.riverway.in:3478",
    "turn:turn.riverway.in:5349",
    "stun:stun.riverway.in:3478",
    "stun:stun.riverway.in:5349",
  ],
  iceUser: "riverway",
  icePassword: "Apollo13",
  enableTour: true,
  janusAdminUrl: "https://sfu.riverway.in",
  janusAdminPath: "/admin",
  janusAdminPassword: "River$wayJanus##",
};
