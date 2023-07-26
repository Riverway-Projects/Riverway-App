import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RootPageComponent } from '../root-page/root-page.component';

import { TabsPage } from './tabs.page';
import { TaskManagementComponent } from '../task-management/task-management.component';


const routes: Routes = [
  {
    path: '',
    component: TabsPage, 
    children: [
      {
        path: 'tracker',
        component: RootPageComponent
      },
      {
        path: 'taskManagement',
        component: TaskManagementComponent
      },
      {
        path: 'chats',
        loadChildren: () => import('../chat-tab/chat.module').then(m => m.ChatModule)
      },
      {
        path: 'teams',
        loadChildren: () => import('../teams-tab/teams-tab.module').then(m => m.TeamsModule)
      },
    
      // {
      //   path: 'tracker',
      //   loadChildren: () => import('../tracker/tracker.module').then(m => m.TrackerPageModule)
      // },
      {
        path: '',
        redirectTo: '/tracker',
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
