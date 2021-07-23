import { Component, OnInit } from '@angular/core';
import { AppcontextService } from '../service/appcontext.service';
import { LoggerService } from '../service/logger/logger.service';

@Component({
  selector: 'app-tip',
  templateUrl: './tip.component.html',
  styleUrls: ['./tip.component.css']
})
export class TipComponent implements OnInit {

  constructor(private _app: AppcontextService, private _logger: LoggerService) {
    this._logger.debug(3000, "Tip Screen Constructor", {component: "Tip"})
  }

  ngOnInit() {
    this._logger.debug(3001, "Tip Screen Shown", {component: "Tip"});
    $(".header_sub").css("pointer-events","none");
  }

  closemodal(){
    this._logger.debug(3002, "Tip Screen Closed", {component: "Tip"})
    $(".tips_popup").addClass("show_hide");
    this._app.tipScreenTrigger.next("hide");
    $(".header_sub").css("pointer-events","visible");

  //   setTimeout(function() {
  //     $('#get_app').toggleClass('show in');
  // }, 5000);
  }
}
