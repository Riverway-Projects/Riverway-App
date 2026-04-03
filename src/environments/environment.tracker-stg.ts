import config from "../config/config";

export const environment = {
  app: "rw-tracker-stg",
  production: false,
  environment: "tracker-stg",
  apiURL: "https://tracker-stg-api.riverway.in",
  googleClientId: '463557704724-ttg4e16q0lqq57soi2b9e448pv9d680a.apps.googleusercontent.com',
  eventSocketURL: "https://tracker-stg-event.riverway.in",
  loggerSocketURL: "https://tracker-stg-log.riverway.in",
  trackerEventSocketURL: "https://tracker-stg-event.riverway.in",
  locationSocketURL: "https://tracker-stg-loc.riverway.in",
  lambdaURL:"https://elpi0i63rg.execute-api.ap-south-1.amazonaws.com/sanity",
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
