import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { TrackerPageRoutingModule } from './tracker-routing.module';

import { TrackerPage } from './tracker.page';
import { HeaderNsidebarModule } from '../headerNsidebar.module';
// import { MapComponent } from '../map/map.component';

@NgModule({
  imports: [
    CommonModule,
    // FormsModule,
    IonicModule,

    HeaderNsidebarModule,
    TrackerPageRoutingModule
  ],
  declarations: [TrackerPage, ]// MapComponent
})
export class TrackerPageModule {}
