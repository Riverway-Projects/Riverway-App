import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
// import { Tab2Page } from './tab2.page';

import { HomePageComponent } from '../home-page/home-page.component';

const routes: Routes = [
  { path: '', component: HomePageComponent },
  // { path: '**', redirectTo: '', pathMatch: 'full' }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class Tab2PageRoutingModule {}
