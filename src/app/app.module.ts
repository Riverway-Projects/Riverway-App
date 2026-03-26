import { NgModule, ErrorHandler, Injectable, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { BrowserModule } from "@angular/platform-browser";
import { HTTP_INTERCEPTORS, HttpClientModule } from "@angular/common/http";
import { FormsModule, ReactiveFormsModule } from "@angular/forms";
import { RouterModule, RouteReuseStrategy } from '@angular/router';
// import { ServiceWorkerModule } from '@angular/service-worker';
import { BrowserAnimationsModule } from "@angular/platform-browser/animations";
import { HighchartsChartModule } from 'highcharts-angular';
import { IonicModule, IonicRouteStrategy } from '@ionic/angular';
import { NgxLoadingModule, ngxLoadingAnimationTypes } from 'ngx-loading';
import { SplashScreen } from '@ionic-native/splash-screen/ngx';
import { StatusBar } from '@ionic-native/status-bar/ngx';

import { ApiService } from "./service/api.service";
import { RtcService } from "./service/rtc.service";
import { LoggerService } from "./service/logger/logger.service";
import { ContextService } from "./service/context.service";

// Tracker specific services
import { TrackerApiService } from "./service/tracker-api.service";
// import { TrackerEventService } from "./service/tracker-event.service";
import { LocationService } from "./service/location.service";
import { LocationEventService } from "./service/tracker-location.service";
import { LocationemitService } from "./service/locationemit.service";
import { LocationingestService } from "./service/locationingest.service";
import { globalNotification } from './service/globalnotification.service';

import { NumberDirective } from './service/numbers-only.directive';

import { PickerModule } from '@ctrl/ngx-emoji-mart';
import { environment } from '../environments/environment';
import { CanvasWhiteboardModule } from 'ng2-canvas-whiteboard';
// import { rollbarFactory, RollbarErrorHandler, RollbarService } from './rollbar';
import { PinchZoomModule } from 'ngx-pinch-zoom';

// material imports
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatButtonModule } from "@angular/material/button";
import { MatSliderModule } from '@angular/material/slider';
import { MatCardModule } from '@angular/material/card';
import { MatInputModule } from '@angular/material/input';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatMenuModule } from '@angular/material/menu';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatMomentDateModule } from "@angular/material-moment-adapter";
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { FullCalendarModule } from '@fullcalendar/angular'; // must go before plugins
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { NgxScannerQrcodeModule } from 'ngx-scanner-qrcode';
// antd imports
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzMessageModule } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzIconModule } from 'ng-zorro-antd/icon';
import {NgxMaterialTimepickerModule} from 'ngx-material-timepicker';
import { ImageCropperModule } from 'ngx-image-cropper';
import { ModalModule } from 'ng-modal-lib';
// import { ZXingScannerModule } from '@zxing/ngx-scanner';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
//PrimeNG imports
import { DialogModule } from "primeng/dialog";
import { ScrollPanelModule } from 'primeng/scrollpanel';
import { SelectButtonModule } from 'primeng/selectbutton';
// import { ToastModule } from 'primeng/toast';
import { CalendarModule } from 'primeng/calendar';
import { AgmCoreModule, GoogleMapsAPIWrapper } from '@agm/core';
import { AgmDirectionModule } from 'agm-direction';
import { AgmOverlays } from "agm-overlays"
import { GooglePlaceModule } from 'ngx-google-places-autocomplete';
// ngx-bootstrap imports
import { PopoverModule } from 'ngx-bootstrap/popover';
import { BsDropdownModule } from 'ngx-bootstrap/dropdown';
import { CarouselModule } from 'ngx-bootstrap/carousel';
// import { PerfectScrollbarModule, PERFECT_SCROLLBAR_CONFIG, PerfectScrollbarConfigInterface } from "ngx-perfect-scrollbar";


import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

import { HeaderNsidebarModule } from './headerNsidebar.module';
import { RootPageComponent } from './root-page/root-page.component';
import { CreateeventComponent } from "./create-event/createevent.component";

import { InviteComponent } from './invite/invite.component';
// import { JoinEventComponent } from './join-event/join-event.component';
import { JoinMeetingComponent } from './join-meeting/join-meeting.component';
import { MeetingtestComponent } from './testing/meetingtest/meetingtest.component';
import { MeetingDialogComponent } from './meeting-dialog/meeting-dialog.component';
import { MeetingControlsComponent } from './meeting-controls/meeting-controls.component';
import { ParticipantCardComponent } from './participant-card/participant-card.component';
import { ParticipantsListComponent } from './participants-list/participants-list.component';

import { ChatComponent } from './chat/chat.component';
import { GlobalChatComponent } from './global-chat/global-chat.component';
import { WhiteboardComponent } from './whiteboard/whiteboard.component';
import { ScreenshareComponent } from './screenshare/screenshare.component';
import { ListDialogComponent } from './list-dialog/list-dialog.component';
import { AutoPopupChatComponent } from './auto-popup-chat/auto-popup-chat.component';
import { ScheduleConferenceComponent } from "./schedule-conference/schedule-conference.component";
import { CreatemeetingComponent } from "./root-page/createmeeting/createmeeting.component";
import { AwaitconfirmComponent } from "./root-page/awaitconfirm/awaitconfirm.component";
import { JoinoptionsComponent } from "./root-page/joinoptions/joinoptions.component";
import { HostApprovalComponent } from "./meeting-dialog/host-approval/host-approval.component";
import { PortalComponent } from "./portal/portal.component";
import { UserCardComponent } from "./portal/user-card/user-card.component";
import { DebugWindowComponent } from "./portal/debug-window/debug-window.component";
import { ScreensharePortalComponent } from "./portal/screenshare/screenshare.component";

// Tracker specific components
import { CameraImagePopup, MapComponent,MapUnmapDevicePopup, UnmapDevicePopup,OtpPopup } from './map/map.component';
import { MapUserviewComponent } from './map-userview/map-userview.component';
import { MarkerComponent } from './marker/marker.component';
import { CompanyAddressPopup, CompanySettingsPopup,CustomerSettingsPopup, MapNavbarComponent } from './map-navbar/map-navbar.component';
import { MarkeriwComponent } from './markeriw/markeriw.component';
import { createGroupService } from './map/map.component';

import { TipComponent } from './tip/tip.component';
import { TipGeofenceComponent } from './tip-geofence/tip-geofence.component';
import { MyFilterPipe } from './pipes/filter';
import { EditGeofencePopup, GeofenceComponent } from './geofence/geofence.component';
import { GeofencemarkerComponent } from './geofence/geofencemarker/geofencemarker.component';
import { GeofenceinfowindowComponent } from './geofence/geofenceinfowindow/geofenceinfowindow.component';
import { GeofenceshapeComponent } from './geofence/geofenceshape/geofenceshape.component';
// import { FilterPipe } from './filter.pipe';
import { ToastrModule } from 'ngx-toastr';
import { Ng2SearchPipeModule } from 'ng2-search-filter';
import {MatExpansionModule} from '@angular/material/expansion';
import { FeedbackModalComponent } from './feedback-modal/feedback-modal.component';
import { ReportIssueComponent } from './report-issue/report-issue.component';
import { FeatureComingSoonComponent } from './feature-coming-soon/feature-coming-soon.component';
import { DeliveryCustomerViewComponent, CustomerReviewPopup } from './delivery-customer-view/delivery-customer-view.component';
import { TaskManagementComponent } from './task-management/task-management.component';
import {MatAutocompleteModule} from '@angular/material/autocomplete';
import { FilterPipeModule } from 'ngx-filter-pipe';
import { ReportsComponent } from './reports/reports.component';
import { MatNativeDateModule } from '@angular/material/core';
import { LineChartComponent } from './line-chart/line-chart.component';
import { DonutChartComponent } from './donut-chart/donut-chart.component';
import { PaginationComponent } from './pagination/pagination.component';
import { NgxPaginationModule } from 'ngx-pagination';
import { NgxStarRatingModule } from 'ngx-star-rating';
import {MatDividerModule} from '@angular/material/divider';
import { APIInterceptor } from './service/http.interceptor';
import { AfterDeliverdOrderComponent } from './after-deliverd-order/after-deliverd-order.component';
import { ContactComponent } from './contact/contact.component';
import { TermsAndconditionsComponent } from './terms-andconditions/terms-andconditions.component';
import { PrivacyComponent } from './privacy/privacy.component';
import { FaqComponent } from './faq/faq.component';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatBadgeModule } from '@angular/material/badge';
import { SuReportComponent } from './su-report/su-report.component';
import {
  SocialLoginModule,
  SocialAuthServiceConfig,
  GoogleLoginProvider,
  FacebookLoginProvider
} from '@abacritt/angularx-social-login';
import { CancelSubscriptionPopup, SubscriptionComponent, UserDetailsPopup } from './subscription/subscription.component';
import { ContentPopupComponent } from './content-popup/content-popup.component';
@Injectable()
class MyErrorHandler implements ErrorHandler {
  constructor(public logger: LoggerService) { }

  handleError(err) {
    console.error(err);
    this.logger.error("UI", 'Angular Global Unhandled errors', { error: err['message'] });
  }
}

FullCalendarModule.registerPlugins([dayGridPlugin, interactionPlugin]);
const params = new URLSearchParams(window.location.search);
const ots = params.get('ots');
const disableGoogleLogin = !!ots;
@NgModule({
  declarations: [
    AppComponent,
    RootPageComponent,
    CreateeventComponent,
    // FilterPipe,
    InviteComponent,
    // JoinEventComponent,
    JoinMeetingComponent,
    MeetingtestComponent,
    MeetingDialogComponent,
    MeetingControlsComponent,
    ParticipantCardComponent,
    ParticipantsListComponent,

    NumberDirective,

    ChatComponent,
    GlobalChatComponent,
    WhiteboardComponent,
    ListDialogComponent,
    ScreenshareComponent,
    AutoPopupChatComponent,
    ScheduleConferenceComponent,
    AwaitconfirmComponent,
    CreatemeetingComponent,
    JoinoptionsComponent,
    HostApprovalComponent,
    PortalComponent,
    UserCardComponent,
    DebugWindowComponent,
    ScreensharePortalComponent,

    MapComponent,
    DeliveryCustomerViewComponent,
    AfterDeliverdOrderComponent,
    TaskManagementComponent,
    ReportsComponent,
    SuReportComponent,
    DonutChartComponent,
    LineChartComponent,
    MarkerComponent,
    MapNavbarComponent,
    MapUserviewComponent,
    MarkeriwComponent,
    TipComponent,
    TipGeofenceComponent,
    MyFilterPipe,
    GeofenceComponent,
    GeofencemarkerComponent,
    GeofenceinfowindowComponent,
    GeofenceshapeComponent,
    FeedbackModalComponent,
    ReportIssueComponent,
    CameraImagePopup,
    MapUnmapDevicePopup,
    FeatureComingSoonComponent,
    PaginationComponent,
    UnmapDevicePopup,
    CustomerReviewPopup,
    CustomerSettingsPopup,
    CompanySettingsPopup,
    OtpPopup,
    ContactComponent,
    TermsAndconditionsComponent,
    PrivacyComponent,
    FaqComponent,
    CompanyAddressPopup,
    EditGeofencePopup,
    SubscriptionComponent,
    UserDetailsPopup,
    CancelSubscriptionPopup,
    ContentPopupComponent
  ],
  entryComponents: [GeofenceinfowindowComponent,CameraImagePopup,MapUnmapDevicePopup,
  UnmapDevicePopup,FeatureComingSoonComponent,CustomerReviewPopup,CustomerSettingsPopup,
  CompanySettingsPopup,OtpPopup,CompanyAddressPopup, EditGeofencePopup,UserDetailsPopup,
  CancelSubscriptionPopup,ContentPopupComponent],
  imports: [
    MatDividerModule,
    FormsModule,
    BrowserModule,
    AppRoutingModule,
    HttpClientModule,
    HighchartsChartModule,
    // AIzaSyCw8Bgx1gjb59lAo5hhcz0Kf3HmTdqM4nQ
    AgmCoreModule.forRoot({
      apiKey: 'AIzaSyB-WYhP_iPtB07YJCk5k18DwOC6uQJxHlw', 
      libraries: ['places','drawing','geometry']
    }),
    GooglePlaceModule,
    AgmDirectionModule,
    AgmOverlays,
    ReactiveFormsModule,
    HeaderNsidebarModule,
    BrowserAnimationsModule,
    FullCalendarModule,
    NgxMaterialTimepickerModule,
    ImageCropperModule,
    MatAutocompleteModule,
    FilterPipeModule,
    IonicModule.forRoot(),
    NgxLoadingModule.forRoot({
      animationType: ngxLoadingAnimationTypes.threeBounce,
      backdropBackgroundColour: 'rgba(0,0,0,0.1)', 
      backdropBorderRadius: '4px',
      primaryColour: '#006db5',
      secondaryColour: '#006db5',
      tertiaryColour: '#006db5'
    }),
    ToastrModule.forRoot(

      {

        timeOut: 1500,

        positionClass: 'toast-top-center',

        preventDuplicates: true,

        closeButton: true

      }

    ),
    DragDropModule,
    MatSliderModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatToolbarModule,
    MatSidenavModule,
    MatIconModule,
    MatDialogModule,
    // MatDialogRef,
    MatMenuModule,
    MatSlideToggleModule,
    MatDatepickerModule,
    MatButtonToggleModule,
    MatMomentDateModule,
    MatSelectModule,
    MatTabsModule,
    MatCheckboxModule,
    MatRadioModule,
    MatNativeDateModule,

    NzNotificationModule,
    NzMessageModule,
    NzToolTipModule,
    NzButtonModule,
    NzIconModule,
    NzModalModule,
    NzInputModule,
    ModalModule,
    NgxScannerQrcodeModule,
    NgxStarRatingModule,
    PopoverModule.forRoot(),
    CarouselModule.forRoot(),
    BsDropdownModule.forRoot(),

    PickerModule,
    // ZXingScannerModule,
    CanvasWhiteboardModule,

    // ToastModule,
    DialogModule,
    CalendarModule,
    ScrollPanelModule,
    SelectButtonModule,
    PinchZoomModule,
    MatTooltipModule,
    Ng2SearchPipeModule,
    MatExpansionModule,
    NgxPaginationModule,
    MatBadgeModule,
    SocialLoginModule
    // ServiceWorkerModule.register('ngsw-worker.js', { enabled: environment.production })
  ],
  providers: [
    BsModalService, BsModalRef,
    ApiService,
    RtcService,
    LoggerService,
    ContextService,

    TrackerApiService,
    // TrackerEventService,
    LocationService,
    LocationEventService,
    LocationemitService,
    LocationingestService,
    createGroupService,
    globalNotification,

    StatusBar,
    SplashScreen,
    { provide: ErrorHandler, useClass: MyErrorHandler },
    { provide: MAT_DIALOG_DATA, useValue: [] },
    { provide: MatDialogRef, useValue: [] },
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    { provide: HTTP_INTERCEPTORS, useClass: APIInterceptor, multi: true },
    GoogleMapsAPIWrapper,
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
  bootstrap: [AppComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})

export class AppModule { }
