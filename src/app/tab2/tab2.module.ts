import { IonicModule } from '@ionic/angular';
import { RouterModule } from '@angular/router';
import { NgModule, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { Tab2Page } from './tab2.page';
// import { AppModule } from '../app.module';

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

// import { HeaderComponent } from '../header/header.component';
// import { SidebarComponent } from '../sidebar/sidebar.component';
import { HomePageComponent } from '../home-page/home-page.component';


import { Tab2PageRoutingModule } from './tab2-routing.module';

@NgModule({
  imports: [
    // AppModule,
    FormsModule,
    CommonModule,
    IonicModule.forRoot(),

    // MatDialogRef,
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
    Tab2PageRoutingModule
  ],
  declarations: [
    // HeaderComponent,
    // SidebarComponent,
    Tab2Page,
    HomePageComponent
  ],
  providers: [
    ApiService,
    RtcService,
    LoggerService,
    ContextService
  ],
  // schemas: [ CUSTOM_ELEMENTS_SCHEMA ]
})
export class Tab2PageModule {}
