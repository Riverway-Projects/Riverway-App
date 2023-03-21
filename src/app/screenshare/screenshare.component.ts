import {
  Component,
  OnInit,
  ViewChild,
  ElementRef,
  Input,
  ChangeDetectorRef,
} from "@angular/core";
import { BehaviorSubject } from "rxjs";
import { ContextService } from "../service/context.service";
import { CommonService } from "../service/common.service";
import { Participant } from "../controller/participant";
@Component({
  selector: "app-screenshare",
  templateUrl: "./screenshare.component.html",
  styleUrls: ["./screenshare.component.scss"],
})
export class ScreenshareComponent implements OnInit {
  @ViewChild("mic") mic: ElementRef;
  @ViewChild("micSlash") micSlash: ElementRef;
  @ViewChild("tooltip") tooltip: any;

  @ViewChild("video") video: ElementRef;
  @ViewChild("videoSlash") videoSlash: ElementRef;

  @ViewChild("screenShare") screenShareElement: ElementRef;
  @ViewChild("screenSharePinch") screenSharePinch: ElementRef;
  @ViewChild("screenShareDialog") screenShareDialog: ElementRef;

  listenForView = new BehaviorSubject("");
  screenShareMaxMin = new BehaviorSubject("");

  names = [];
  display = true;
  isShowVideos = false;
  screenSharedBy = "";

  dialogHandler: any;
  meetingHandler: any;
  chatHandler: any;
  whiteboardHandler: any;
  isRotate = false;
  selfUser: any = {};
  requestList: any = [];
  isMute = false;
  resize = false;

  constructor(
    public appContext: ContextService,
    public common: CommonService,
    public cd: ChangeDetectorRef
  ) {
    this.selfUser = this.appContext.selfUserRef;
  }

  ngOnInit(): void {}

  ngAfterViewInit() {
    this.screenShareElement.nativeElement.srcObject =
      this.appContext.screenshareStream.stream;
    this.screenSharedBy = this.appContext.screenshareStream.user.userName;

    if (
      document.querySelector(".screenshare-dialog .p-dialog-header-maximize")
    ) {
      var maxIcon: HTMLElement = document.querySelector(
        ".screenshare-dialog .p-dialog-header-maximize"
      );
      maxIcon.click();
    }

    document.addEventListener("mouseover", (event: any) => {
      if (event.target.classList.contains("p-dialog-header-maximize-icon")) {
        this.resize = true;
      }
    });

    document.addEventListener("mouseout", (event: any) => {
      if (event.target.classList.contains("p-dialog-header-maximize-icon")) {
        this.resize = false;
      }
    });

    this.common.requestListObs.subscribe((data) => {
      if (data !== "request") {
        this.requestList = data;
        setTimeout(() => {
          if (this.tooltip) this.tooltip.show();
        }, 0);
      }
    });

    this.common.screenShareStream.subscribe((data: any) => {
      if (this.screenShareElement?.nativeElement) {
        this.appContext.isShowScreenShare = true;
        this.screenShareElement.nativeElement.srcObject =
          this.appContext.screenshareStream.stream;
      }
    });

    this.common.requestListObs.next("request");
    this.cd.detectChanges();
  }

  reset() {
    this.isRotate = !this.isRotate;
  }

  toggleAV(type) {
    // this.common.toggleAVSubs.next(type)
    this.selfUser.toggleAV("audio");
  }

  minimizeScreen() {
    this.appContext.isShowScreenShare = false;
  }

  approveUser(userUUID, type) {
    this.common.approveRequestObs.next({ userUUID, status: type });
  }

  showTooltip(value) {
    this.isMute = value;
  }
}
