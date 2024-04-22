import config from "./../config/config";

export const environment = {
  app: "mutrack",
  production: false,
  environment: "local",
  apiURL: "//localhost:3000",
  rtcSocketURL: "//localhost:3100",
  iotURL: "https://iot.riverway.in",
  eventSocketURL: '//localhost:9899',
  // loggerSocketURL: 'https://logger.riverway.in',
  conferenceServer:'https://mediat.riverway.in',
  trackerEventSocketURL: 'https://socket.riverway.in',
  loggerSocketURL: 'https://logger.riverway.in',

  translatorCharLimit: 5000, // ==>  chars/user/session
  translatorKey: "NGMyMGJjYmQ1YzVjNGE5NWIxMWRmOTI0Y2QzZWJiMjU=", // Encoded key
  googleMapKey: "QUl6YVN5Q3c4Qmd4MWdqYjU5bEFvNWhoY3owS2YzSG1UZHFNNG5R", // Encoded key
  translatorLangListURL:
    "https://api.cognitive.microsofttranslator.com/languages?api-version=3.0&scope=translation",
  translatorApiURL: "https://api.cognitive.microsofttranslator.com/translate",
  rollbarToken: "d24e88f49cf040f8b4ad6a250442e221",
  version: config(),
  enableLocalLog: false,
  enableRegistrationCheck: false,
  serverUrl: "https://sfu.riverway.in",
  serverWsUrl: "ws://sfu.riverway.in:8188",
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
