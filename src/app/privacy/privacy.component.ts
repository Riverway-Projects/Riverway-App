import { Component, OnInit } from '@angular/core';
import { ContextService } from '../service/context.service';

@Component({
  selector: 'app-privacy',
  templateUrl: './privacy.component.html',
  styleUrls: ['./privacy.component.scss'],
})
export class PrivacyComponent implements OnInit {

  constructor(public _appContext?: ContextService) { }

  ngOnInit() {}

}
