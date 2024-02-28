import { Component, OnInit } from "@angular/core";
import { Participant } from "./../../controller/participant";

@Component({
  selector: "app-testing-user",
  templateUrl: "./testing-user.component.html",
  styleUrls: ["./testing-user.component.scss"],
})
export class TestingUserComponent implements OnInit {
  participantFacade: Participant;

  constructor() {
  }

  ngOnInit() {}
}
