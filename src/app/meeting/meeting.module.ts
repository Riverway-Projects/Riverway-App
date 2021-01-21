import { IonicModule } from '@ionic/angular';
import { RouterModule } from '@angular/router';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
// import { MeetingPage } from './meeting.page';

import { MeetingPageRoutingModule } from './meeting-routing.module';

@NgModule({
  imports: [
    IonicModule,
    CommonModule,
    FormsModule,
    MeetingPageRoutingModule
  ],
  // declarations: [InviteComponent]
})
export class MeetingPageModule {}
