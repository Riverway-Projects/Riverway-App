import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';

import { MeetingtestComponent } from './testing/meetingtest/meetingtest.component';
import { RootPageComponent } from './root-page/root-page.component';
import { PortalComponent } from './portal/portal.component';
import { ContactComponent } from './contact/contact.component'
// import { AboutComponent } from './about/about.component'
import { RecordingsComponent } from './recordings/recordings.component'
import { TermsComponent } from './terms/terms.component'
import { PrivacyPolicyComponent } from './privacy-policy/privacy-policy.component';
import { FaqComponent } from './faq/faq.component';

const routes: Routes = [
  // {
  //   path: '',
  //   loadChildren: () => import('./tabs/tabs.module').then(m => m.TabsPageModule)
  // },
  // { path: "create", component: CreateeventComponent },
  { path: "", component: RootPageComponent },
  // { path: 'testing', component: MeetingtestComponent },
  { path: 'joinconference', component: RootPageComponent },//JoinMeetingComponent
  // { path: 'portal', component: PortalComponent }, // new portal component
  // { path: 'about', component: AboutComponent }, // new portal component
  { path: 'terms', component: TermsComponent }, // new portal component
  { path: 'privacy', component: PrivacyPolicyComponent }, // new portal component
  { path: 'contact', component: ContactComponent }, // new portal component
  { path: 'recordings/:recordID', component: RecordingsComponent }, // new portal component
  { path: 'faq', component: FaqComponent }, // new portal component
  { path: '**', redirectTo: '', pathMatch: 'full' }
];
@NgModule({
  imports: [
    RouterModule.forRoot(routes)
  ],
  exports: [RouterModule]
})
export class AppRoutingModule { }
