export const tour = {
  root: [
    {
      anchorId: "start.meeting.tour",
      content: "Click here to create your first meeting",
      title: "Create meeting",
      page: 'root'
    },
    {
      anchorId: "schedule.meeting.tour",
      content: "Click here to schedule a meeting for the date and time you prefer.",
      title: "Schedule meeting",
      page: 'root'
    },
    {
      anchorId: "join.meeting.tour",
      content: "Click here to access any meeting by using the received meeting link and ID.",
      title: "Join meeting",
      page: 'root'
    },
  ],
  createMeet: [
    {
      anchorId: "createmeet.ssonly.tour",
      content: "Choosing ScreenShare only enables you to share either your screen or browser tabs exclusively.",
      title: "Screenshare only",
      page: 'createMeet'
    },
    {
      anchorId: "createmeet.videoonly.tour",
      content: "Choosing Video only enables you to both display and receive video feeds",
      title: "Video meeting only",
      page: 'createMeet'
    },
  ],
  meetingDialog: [
    {
      anchorId: "meetingDialog.muteUnmute.tour",
      content: "Click here to change your audio input or output, you can select external mic/earphone/speakers or bluetooth devices",
      title: "change Audio IO",
      page: 'meetingDialog'
    },
    {
      anchorId: "meetingDialog.invite.tour",
      content: "You can invite others to meeting by sharing meeting link through options displayed OR by copying meeting link or meeting ID to clipboard",
      title: "Invite",
      page: 'meetingDialog'
    },
    {
      anchorId: "meetingDialog.share.tour",
      content: "Start Screenshare enables you to share either your screen or browser tabs exclusively OR  Choosing Whiteboard enables you to create diagram and flowcharts. You can save and share your content in real-time",
      title: "Start Screenshare",
      page: 'meetingDialog'
    },
    {
      anchorId: "meetingDialog.participants.tour",
      content: "Displays list of participants that are currently active in the meeting",
      title: "Participants",
      page: 'meetingDialog'
    },
    {
      anchorId: "meetingDialog.handWave.tour",
      content: "By clicking on the hand wave feature, you can grab the attention of others in the meeting, signalling that you have something to share or a concern to address.",
      title: "Hand Wave",
      page: 'meetingDialog',
      placement: "bottom"
    },
    {
      anchorId: "meetingDialog.moreOptions.tour",
      content: "Click here to edit your Profile picture and Name",
      title: "change Pic or Name",
      page: 'meetingDialog',
      placement: "bottom",
    },
  ],
};
