import { Component, OnInit } from '@angular/core';
import { ContextService } from "./../service/context.service";
import { LoggerService } from '../service/logger/logger.service';

@Component({
  selector: 'app-tip',
  templateUrl: './tip.component.html',
  styleUrls: ['./tip.component.css']
})
export class TipComponent implements OnInit {

  constructor(private _app: ContextService, private _logger: LoggerService) { }

  ngOnInit() {
    this._logger.info("UI", "Tip Screen Shown", { component: "Tip" });
    $(".header_sub").css("pointer-events", "none");
  }

  closemodal() {
    this._logger.info("UI", "Tip Screen Closed", { component: "Tip" })
    $(".tips_popup").addClass("show_hide");
    this._app.tipScreenTrigger.next("hide");
    $(".header_sub").css("pointer-events", "visible");

    //   setTimeout(function() {
    //     $('#get_app').toggleClass('show in');
    // }, 5000);
  }
}
