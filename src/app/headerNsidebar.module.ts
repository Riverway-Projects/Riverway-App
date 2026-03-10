import { IonicModule } from '@ionic/angular';
// import { RouterModule } from '@angular/router';
import { NgModule, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

// material imports
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatMenuModule } from '@angular/material/menu';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonModule } from "@angular/material/button";
import { MatSliderModule } from '@angular/material/slider';
import { MatSelectModule } from '@angular/material/select';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatMomentDateModule } from "@angular/material-moment-adapter";
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';



import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule } from 'ng-zorro-antd/modal';

import { SidebarComponent } from './sidebar/sidebar.component';
import {
  SocialLoginModule,
  SocialAuthServiceConfig,
  GoogleLoginProvider,
  FacebookLoginProvider
} from '@abacritt/angularx-social-login';
import { environment } from 'src/environments/environment';
import { HeaderComponent,CompanyDetailsPopup, DeliveryNotificationModal } from './header/header.component';
const params = new URLSearchParams(window.location.search);
const ots = params.get('ots');
const disableGoogleLogin = !!ots;
@NgModule({
  imports: [
    FormsModule,
    CommonModule,
    IonicModule.forRoot(),
    ReactiveFormsModule,
    // MatDialogRef,
    DragDropModule,
    MatSliderModule,
    MatButtonModule,
    MatCardModule,
    MatInputModule,
    MatToolbarModule,
    MatSidenavModule,
    MatIconModule,
    MatDialogModule,
    MatMenuModule,
    MatSlideToggleModule,
    MatDatepickerModule,
    MatMomentDateModule,
    MatSelectModule,
    MatTabsModule,
    MatCheckboxModule,
    MatRadioModule,

    NzButtonModule,
    NzModalModule,
    SocialLoginModule
  ],
  declarations: [HeaderComponent, SidebarComponent,CompanyDetailsPopup,DeliveryNotificationModal],
  providers:[
    {
      provide: 'SocialAuthServiceConfig',
      useValue: {
        autoLogin: !disableGoogleLogin,
        providers: disableGoogleLogin
          ? [] // 🔴 remove google provider completely
          : [
              {
                id: GoogleLoginProvider.PROVIDER_ID,
                provider: new GoogleLoginProvider(
                  environment.googleClientId,
                  {
                    use_fedcm_for_prompt: false
                  } as any
                )
              }
            ],
        onError: (err) => {
          console.error('Google Auth Error:', err);
        }
      } as SocialAuthServiceConfig,
    }
  ],
  exports: [HeaderComponent, SidebarComponent,CompanyDetailsPopup],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class HeaderNsidebarModule {
}
