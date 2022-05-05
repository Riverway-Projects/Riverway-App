import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RootPageComponent } from '../root-page/root-page.component';
import { ContactComponent } from '../contact/contact.component'

import { TabsPage } from './tabs.page';

const routes: Routes = [
  {
    path: '',
    component: TabsPage, 
    children: [
      {
        path: 'meetings',
        component: RootPageComponent
      },
      { path: 'contact', component: ContactComponent }, // new portal component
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
    ],
  }
];

@NgModule({
  imports: [
    RouterModule.forChild(routes)
  ],
  exports: [RouterModule]
})
export class TabsPageRoutingModule { }
