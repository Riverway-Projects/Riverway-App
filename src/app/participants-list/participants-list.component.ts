import { Component, Input, OnInit } from '@angular/core';

@Component({
  selector: 'app-participants-list',
  templateUrl: './participants-list.component.html',
  styleUrls: ['./participants-list.component.scss'],
})
export class ParticipantsListComponent implements OnInit {
  @Input('selfUserData') selfUserData: any;
  @Input('meetingFacade') meetingFacade: any;
  @Input('participantObject') participantObject: any;

  participantsType = [{ label: "Active", value: "Active" }, { label: "Inactive", value: "Inactive" }];
  showParticipantsWindow: Boolean = true;

  currentUser: any;
  Object = Object;

  constructor() { }

  ngOnInit() {
    // this.currentUser = this.meetingFacade.getSelfUser();
    // console.log(this.currentUser);

    this.meetingFacade.stateChange.subscribe((data) => {
      console.log("Stage Change Triggered ..", data);
    })
  }

}
