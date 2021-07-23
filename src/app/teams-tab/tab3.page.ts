import { Component, OnInit } from '@angular/core';
import { ContextService } from "./../service/context.service";

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss']
})
export class Tab3Page implements OnInit {

  constructor(public appContext: ContextService) { }

  ngOnInit() {
    this.appContext.sidebarActive = false;
  }
}
