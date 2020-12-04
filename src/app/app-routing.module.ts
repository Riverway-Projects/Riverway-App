import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';

import { CreateeventComponent } from "./create-event/createevent.component";
import { MeetingtestComponent } from './testing/meetingtest/meetingtest.component';

const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./tabs/tabs.module').then(m => m.TabsPageModule)
  },
  { path: "create", component: CreateeventComponent },
  { path: 'testing', component: MeetingtestComponent },
  { path: '**', loadChildren: () => import('./tabs/tabs.module').then(m => m.TabsPageModule) },
];
@NgModule({
  imports: [
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })
  ],
  exports: [RouterModule]
})
export class AppRoutingModule { }
