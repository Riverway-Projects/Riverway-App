import { Component, EventEmitter, Input, OnInit, Output } from "@angular/core";
import { Router, ActivatedRoute } from "@angular/router";

import { ApiService } from "../service/api.service";
import { RtcService } from "../service/rtc.service";
import { EventService } from "../service/event.service";
import { ContextService } from "../service/context.service";
import { LoggerService } from "../service/logger/logger.service";

import { environment } from "src/environments/environment";

@Component({
  selector: "app-createuser",
  templateUrl: "./create-user.component.html",
  styleUrls: ["./create-user.component.scss"],
})
export class CreateUserComponent implements OnInit {
  @Output() hide = new EventEmitter<any>();
  @Output() nextDialog = new EventEmitter<any>();

  display = true;
  disableSubmit = false;
  createUserName: "";

  constructor(
    public appContext: ContextService,
    private api: ApiService,
    private rtc: RtcService,
    private event: EventService,
    private router: Router,
    private logger: LoggerService,
    private activatedRoute: ActivatedRoute
  ) {}

  ngOnInit() {
    this.appContext.checkAndEndTour("root");
  }

  create() {
    this.disableSubmit = true;
    this.api
      .createUser({ userName: this.createUserName })
      .subscribe((userData) => {
        const {
          userObj: { token },
        } = userData;

        if (token) {
          localStorage.setItem("token", token);
        }

        this.logger.info("UI", "Guest user created", {
          userName: this.createUserName,
        });
        location.reload();
      });
  }

  close() {
    this.hide.next(true);
  }
}
