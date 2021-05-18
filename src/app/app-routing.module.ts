import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';

import { MeetingtestComponent } from './testing/meetingtest/meetingtest.component';
import { PeertestComponent } from './testing/peertest/peertest.component';
import { RtctestComponent } from './testing/rtctest/rtctest.component';
import { RootPageComponent } from './root-page/root-page.component';
import { ScreenshareComponent } from './testing/screenshare/screenshare.component';

const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./tabs/tabs.module').then(m => m.TabsPageModule)
  },
  // { path: "create", component: CreateeventComponent },
  { path: "", component: RootPageComponent },
  { path: 'testing', component: MeetingtestComponent },
  { path: 'joinconference', component: RootPageComponent },//JoinMeetingComponent
  { path: '**', redirectTo: '', pathMatch: 'full' }
];
@NgModule({
  imports: [
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })
  ],
  exports: [RouterModule]
})
export class AppRoutingModule { }
