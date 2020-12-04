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
        loadChildren: () => import('../tab2/tab2.module').then(m => m.Tab2PageModule)
      },
      {
        path: 'teams',
        loadChildren: () => import('../tab3/tab3.module').then(m => m.Tab3PageModule)
      },
      {
        path: 'tracker',
        loadChildren: () => import('../tracker/tracker.module').then( m => m.TrackerPageModule)
      },
      {
        path: '',
        redirectTo: '/meetings',
        pathMatch: 'full'
      },
      {
        path: '**',
        redirectTo: '/meetings',
        pathMatch: 'full'
      }
    ]
  }
];

@NgModule({
  imports: [
    // MatDialogRef,
    // MatDialogModule,
    RouterModule.forChild(routes)
  ],
  // providers: [
  //   { provide: MAT_DIALOG_DATA, useValue: [] },
  // ],
  exports: [RouterModule]
})
export class TabsPageRoutingModule {}
