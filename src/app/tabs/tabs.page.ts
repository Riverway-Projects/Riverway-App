import { Component } from '@angular/core';
import { ThemePalette } from '@angular/material/core';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss']
})
export class TabsPage {
  links = ['Meet', 'Chat', 'Track'];
  constructor() { }
  background: ThemePalette = undefined;
}
