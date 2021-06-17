import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { TabsPage } from './tabs.page';

const routes: Routes = [
  {
    path: '',
    component: TabsPage, 
    children: [
      {
        path: 'meetings',
        loadChildren: () => import('../meeting/meeting.module').then(m => m.MeetingPageModule)
      },
      {
        path: 'chats',
        loadChildren: () => import('../chat-tab/chat.module').then(m => m.ChatModule)
      },
      {
        path: 'teams',
        loadChildren: () => import('../teams-tab/teams-tab.module').then(m => m.TeamsModule)
      },
      {
        path: 'tracker',
        loadChildren: () => import('../tracker/tracker.module').then(m => m.TrackerPageModule)
      },
      {
        path: '',
        redirectTo: '/meetings',
        pathMatch: 'full'
      }
    ]
  }
];

@NgModule({
  imports: [
    RouterModule.forChild(routes)
  ],
  exports: [RouterModule]
})
export class TabsPageRoutingModule { }
