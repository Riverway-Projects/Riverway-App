import { Component, OnInit } from '@angular/core';
import { ContextService } from "./../service/context.service";

@Component({
  selector: 'app-home-page',
  templateUrl: './home-page.component.html',
  styleUrls: ['./home-page.component.scss'],
})
export class HomePageComponent implements OnInit {

  constructor(public appContext: ContextService) { }

  ngOnInit() {
    console.log(this.appContext);
  }
  show() {
    console.log(this.appContext.currentUser);
  }
}
