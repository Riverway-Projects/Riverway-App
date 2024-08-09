import config from "../config/config";

export const environment = {
  app: process.env.FE_APP,
  production: process.env.IS_PROD,
  environment: process.env.ENVIRONMENT,
  apiURL: process.env.API_SERVER_URL,
  eventSocketURL: process.env.EVENT_SOCKET_URL,
  loggerSocketURL: process.env.LOGGER_URL,
  trackerEventSocketURL: process.env.EVENT_SOCKET_URL,
  locationSocketURL: process.env.LOCATION_SOCKET_URL,
  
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
