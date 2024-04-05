import {
  Component,
  OnInit,
  Injector,
  ViewChild,
  ComponentFactoryResolver,
  ViewContainerRef,
} from "@angular/core";
import { Meeting } from "../controller/meeting";
import { Participant } from "../controller/participant";
import { ContextService } from "./../service/context.service";
import { RtcService } from "./../service/rtc.service";
import { ApiService } from "./../service/api.service";
import { JanusService } from "./../service/janus.service";
import { TestingUserComponent } from "./testing-user/testing-user.component";

@Component({
  selector: "app-testing",
  templateUrl: "./testing.component.html",
  styleUrls: ["./testing.component.scss"],
})
export class TestingComponent implements OnInit {
  @ViewChild("participantsContainer", { read: ViewContainerRef })
  participantsContainer: any;
  @ViewChild("participantCardsContainerRef")
  participantCardsContainerRef;
  meetingDetails;
  meetingFacade: Meeting;
  participantComponentFactory;
  selfJoined = false; // testing only
  otum = "";
  requestQueue = [];
  participantUIRefs = [];

  constructor(
    public appContext: ContextService,
    private rtc: RtcService,
    private api: ApiService,
    private janusApi: JanusService,
    public resolver: ComponentFactoryResolver,
    private inject: Injector
  ) {
    this.participantComponentFactory =
      this.resolver.resolveComponentFactory(TestingUserComponent);
  }

  ngOnInit() {
    this.api.meetingCheck(undefined).subscribe({
      next: (data: any) => {
        if (data.status == "failed") {
          // 4004 when the invalid code
          if (data.code == 4004) {
            this.appContext.showSnackBar(
              "error",
              "Invalid Conference Code",
              2000
            );
            return;
          }

          if (data.code == 404) {
            this.appContext.showSnackBar("error", "User not found", 2000);

            // initiate create user flow.
            this.createUser();
            return;
          }

          // this.checkDataAvailable = true;
          this.appContext.showSnackBar(
            "error",
            "Something went wrong. Please try again",
            2000
          );
          return;
        }

        this.appContext.meetingCheckData = data;

        if (data?.user?.userUUID) {
          this.appContext.currentUser = data["user"];
          this.appContext.userToken = data.usrToken;
        } else {
          console.error("User is not created.");
          // initiate create user flow

          this.createUser();
        }
      },
      error: (e) => {
        this.appContext.addGlobalMsg(
          "It looks like something went wrong",
          "Please try again in a few minutes or refresh the page now.",
          "error"
        );
      },
    });
  }

  createUser() {
    this.api.createUser({ userName: "testuser" }).subscribe((userData) => {
      const {
        userObj: { token },
      } = userData;

      if (token) {
        localStorage.setItem("token", token);
      }

      location.reload();
    });
  }

  createMeeting() {
    this.api
      .createMeeting({
        meetingName: "Test",
        isOnlyScreen: "true",
      })
      .subscribe(async (meetingData: any) => {
        if (meetingData.status == "failed") {
        } else {
          const { meetingOTUM, meetingName, meetingUUID } = meetingData;

          try {
            let { data: abRoom } = await this.janusApi.createRoom(
              "ab",
              Number(meetingOTUM),
              meetingName,
              meetingUUID
            );
            let { data: vrRoom } = await this.janusApi.createRoom(
              "vr",
              Number(meetingOTUM),
              meetingName,
              meetingUUID
            );

            if (
              abRoom.response.audiobridge == "created" &&
              vrRoom.response.videoroom == "created"
            ) {
              console.log("Janus rooms created.");
              this.meetingDetails = meetingData;
            }
          } catch (e) {
            this.appContext.showSnackBar(
              "error",
              "Error creating meeting. Please try again.",
              2000
            );
          }
        }
      });
  }

  meetingEvents() {
    this.meetingFacade
      .addMeetingPeerListener()
      .subscribe(async (participantFacade: Participant) => {
        await this.createUICard(participantFacade);
      });

    this.meetingFacade.requestQueueListObs.subscribe((data: any) => {
      this.requestQueue = data.requestQueueWithNames;
    });

    this.meetingFacade.approvalStatusObs.subscribe(async (data: any) => {
      console.log("aprova sta", data);

      if (data.cstatus == "approved") {
        // existing users list
        data.activeUsers.map((userObj) => {
          if (userObj.userUUID != this.appContext.currentUser.userUUID) {
            console.log("[debug] adding user", userObj);
            this.meetingFacade.addParticipant(userObj, null, true);
          }
        });
      }

      this.meetingFacade.sendPeerStatus();
    });

    // mandatory subscrption.
    this.meetingFacade.newJanusPublisherListener().subscribe((data) => {});

    this.meetingFacade.newUserJoinedListener().subscribe((data: any) => {
      const { userUUID, userObj } = data;
      if (userObj) {
        console.log("[debug] new user joiend", userObj);

        // this inturn will trigger addMeetingPeer, where UI can be created.
        this.meetingFacade.addParticipant(userObj);
      }
    });

    this.meetingFacade.removePartUI.subscribe((data: any) => {
      if (this.participantUIRefs[data]) {
        this.participantUIRefs[data].destroy();
      }
    });
  }

  joinOtum() {
    if (this.otum.trim().length == 0) return;

    this.api.meetingCheck(this.otum).subscribe(async (data: any) => {
      if (data.status == "failed") {
        this.appContext.showSnackBar("error", "Invalid Conference Code", 2000);
        return;
      }

      if (data.status == "success") {
        Object.assign(this.appContext.meetingCheckData, data);
        this.appContext.currentUser = data["user"];
        this.meetingDetails = data["ongoing"];
        this.appContext.userToken = data.meetingToken;
        this.meetingFacade = new Meeting(this.meetingDetails, this.inject);

        this.appContext.currentMeeting.isOnlyScreen = "false";

        this.appContext.avSelected.videoKind = "withVideo";

        // setup meeting prerequisites
        await this.meetingFacade.joinMeeting();

        // create self UI card.
        this.createUICard(this.meetingFacade.selfUser);
        this.meetingEvents();

        this.meetingFacade.makeJoinRequest(this.meetingDetails.meetingUUID);
      }
    });
  }

  createUICard(participantFacade) {
    let participantDyRef = this.participantsContainer.createComponent(
      this.participantComponentFactory
    );

    participantDyRef.instance.participantFacade = participantFacade;
    this.participantUIRefs[participantFacade.userUUID] = participantDyRef;
    console.log(
      `[debug] created UI for ${participantFacade.userUUID}`,
      participantDyRef,
      participantFacade
    );
  }

  toggleAV(type) {
    this.appContext.peermanager.toggleAV(type);
  }
}
