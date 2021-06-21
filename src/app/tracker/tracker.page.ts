import { Component, OnInit } from '@angular/core';

// import { ApiService } from '../service/api.service';
// import { EventService } from '../service/event.service';
import { ContextService } from "../service/context.service";
import { LoggerService } from '../service/logger/logger.service';

@Component({
  selector: 'app-tracker',
  templateUrl: './tracker.page.html',
  styleUrls: ['./tracker.page.scss'],
})
export class TrackerPage implements OnInit {

  constructor(private logger: LoggerService, public appContext: ContextService) { }

  ngOnInit() {
    this.appContext.sidebarActive = false;
  }

}
