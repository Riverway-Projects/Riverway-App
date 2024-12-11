import { Component, OnInit } from '@angular/core';
import { ContextService } from '../service/context.service';

@Component({
  selector: 'app-terms-andconditions',
  templateUrl: './terms-andconditions.component.html',
  styleUrls: ['./terms-andconditions.component.scss'],
})
export class TermsAndconditionsComponent implements OnInit {

  constructor(public _appContext?: ContextService) { }

  ngOnInit() {}

}
