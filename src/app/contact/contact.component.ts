import { Component, OnInit } from '@angular/core';
import { ContextService } from '../service/context.service';
// import { TrackerApiService } from '../service/tracker-api.service';

@Component({
  selector: 'app-contact',
  templateUrl: './contact.component.html',
  styleUrls: ['./contact.component.scss'],
})
export class ContactComponent implements OnInit {
  constructor(public _appContext?: ContextService) { }

  ngOnInit() {
    // console.log(this._appContext?.currentUser,"this.appContext?.currentUser")

  }

}
