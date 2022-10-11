import { IonicModule } from '@ionic/angular';
import { RouterModule } from '@angular/router';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
import { Tab3Page } from './tab3.page';

import { TeamsRoutingModule } from './teams-routing.module'

// material imports
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatMenuModule } from '@angular/material/menu';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonModule } from "@angular/material/button";
import { MatSliderModule } from '@angular/material/slider';
import { MatSelectModule } from '@angular/material/select';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatMomentDateModule } from "@angular/material-moment-adapter";
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

import { NzModalModule } from 'ng-zorro-antd/modal';

import { ApiService } from "../service/api.service";
import { RtcService } from "../service/rtc.service";
import { LoggerService } from "../service/logger/logger.service";
import { ContextService } from "../service/context.service";

import { HeaderNsidebarModule } from '../headerNsidebar.module';

@NgModule({
  imports: [
    IonicModule,
    CommonModule,
    // FormsModule,
    TeamsRoutingModule,
    HeaderNsidebarModule,

    DragDropModule,
    MatSliderModule,
    MatButtonModule,
    MatCardModule,
    MatInputModule,
    MatToolbarModule,
    MatSidenavModule,
    MatIconModule,
    MatDialogModule,
    MatMenuModule,
    MatSlideToggleModule,
    MatDatepickerModule,
    MatMomentDateModule,
    MatSelectModule,
    MatTabsModule,
    MatCheckboxModule,
    MatRadioModule,

    NzModalModule,
  ],
  providers: [
    ApiService,
    RtcService,
    LoggerService,
    ContextService
  ],
  declarations: [Tab3Page]
})
export class TeamsModule {}
