import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RootPageComponent } from '../root-page/root-page.component';
import { MeetingPage } from './meeting.page';

const routes: Routes = [
  {
    path: '',
    // component: MeetingPage,
    component: RootPageComponent,
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MeetingPageRoutingModule {}
