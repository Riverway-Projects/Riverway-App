import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-invite',
  templateUrl: './invite.component.html',
  styleUrls: ['./invite.component.scss'],
})
export class InviteComponent implements OnInit {

  constructor() { }

  ngOnInit() {}

  shareLink(kind: string) {
    console.log(kind);
  }
}
