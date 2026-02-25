import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';

// import { JoinEventComponent } from './join-event/join-event.component';
import { RootPageComponent } from './root-page/root-page.component';
import { PortalComponent } from './portal/portal.component';
import { DeliveryCustomerViewComponent } from './delivery-customer-view/delivery-customer-view.component';
import { TaskManagementComponent } from './task-management/task-management.component';
import { ReportsComponent } from './reports/reports.component';
import { AfterDeliverdOrderComponent } from './after-deliverd-order/after-deliverd-order.component';
import { ContactComponent } from './contact/contact.component';
import { TermsAndconditionsComponent } from './terms-andconditions/terms-andconditions.component';
import { PrivacyComponent } from './privacy/privacy.component';
import { FaqComponent } from './faq/faq.component';
import { SubscriptionComponent } from './subscription/subscription.component';
import { FeedbackComponent } from './feedback/feedback.component';
import { SuReportComponent } from './su-report/su-report.component';


const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./tabs/tabs.module').then(m => m.TabsPageModule)
  },
  // { path: "create", component: CreateeventComponent },
  { path: "", component: RootPageComponent },
  // { path: 'join-group', component: JoinEventComponent },
  { path: 'joinconference', component: RootPageComponent },//JoinMeetingComponent
  { path: 'app', component: RootPageComponent },
  {path:'task',component:DeliveryCustomerViewComponent},
  {path:'feedback',component:FeedbackComponent},
  {path: 'taskManagement', component:TaskManagementComponent},
  {path: 'reports', component:ReportsComponent},
  { path: 'surep', component: SuReportComponent },
  {path: 'subscription', component:SubscriptionComponent},
  {path: 'contact', component:ContactComponent},
  {path: 'terms', component:TermsAndconditionsComponent},
  {path: 'privacy', component:PrivacyComponent},
  {path: 'faq', component:FaqComponent},
  // {path: 'orderDeliverd', component:AfterDeliverdOrderComponent},
  { path: 'portal', component: PortalComponent }, // new portal component
 { path: '**', redirectTo: '', pathMatch: 'full' },

];
@NgModule({
  imports: [
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })
  ],
  exports: [RouterModule]
})
export class AppRoutingModule { }
