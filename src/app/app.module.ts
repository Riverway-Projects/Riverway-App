import {
  NgModule,
  ErrorHandler,
  Injectable,
  CUSTOM_ELEMENTS_SCHEMA,
} from "@angular/core";
import { BrowserModule } from "@angular/platform-browser";
import { HttpClientModule, HTTP_INTERCEPTORS } from "@angular/common/http";
import { FormsModule, ReactiveFormsModule } from "@angular/forms";
import { RouterModule } from "@angular/router";
import { BrowserAnimationsModule } from "@angular/platform-browser/animations";
import { CommonModule } from "@angular/common";
import { MatFormFieldModule } from "@angular/material/form-field";
import {
  SocialLoginModule,
  GoogleLoginProvider,
  SocialAuthServiceConfig,
  FacebookLoginProvider,
} from "angularx-social-login";
import { NzFormModule } from "ng-zorro-antd/form";

import { ApiService } from "./service/api.service";
import { RtcService } from "./service/rtc.service";
import { LoggerService } from "./service/logger/logger.service";
import { APIInterceptor } from "./service/http.interceptor";
import { ContextService } from "./service/context.service";
import { MessageService } from "primeng/api";
import { ToastModule } from "primeng/toast";
import { ImageCropperModule } from "ngx-image-cropper";
import { AutocompleteLibModule } from "angular-ng-autocomplete";

// Tracker specific services
import { TrackerApiService } from "./service/tracker-api.service";
import { TrackerEventService } from "./service/tracker-event.service";
import { LocationService } from "./service/location.service";
import { LocationemitService } from "./service/locationemit.service";
import { LocationingestService } from "./service/locationingest.service";

import { NumberDirective } from "./service/numbers-only.directive";

import { PickerModule } from "@ctrl/ngx-emoji-mart";
import { EmojiModule } from "@ctrl/ngx-emoji-mart/ngx-emoji";
import { environment } from "../environments/environment";
import { CanvasWhiteboardModule } from "ng2-canvas-whiteboard";
// import { rollbarFactory, RollbarErrorHandler, RollbarService } from './rollbar';
import { PinchZoomModule } from "ngx-pinch-zoom";

// material imports
import {
  ErrorStateMatcher,
  ShowOnDirtyErrorStateMatcher,
} from "@angular/material/core";
import { MatButtonModule } from "@angular/material/button";
import { MatSliderModule } from "@angular/material/slider";
import { MatCardModule } from "@angular/material/card";
import { MatInputModule } from "@angular/material/input";
import { MatToolbarModule } from "@angular/material/toolbar";
import { MatIconModule } from "@angular/material/icon";
import { TourNgxBootstrapModule } from 'ngx-ui-tour-ngx-bootstrap';
import {
  MatDialogModule,
  MatDialogRef,
  MAT_DIALOG_DATA,
} from "@angular/material/dialog";
import { MatMenuModule } from "@angular/material/menu";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatMomentDateModule } from "@angular/material-moment-adapter";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatSelectModule } from "@angular/material/select";
import { MatTabsModule } from "@angular/material/tabs";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { DragDropModule } from "@angular/cdk/drag-drop";
import { MatRadioModule } from "@angular/material/radio";
import { MatButtonToggleModule } from "@angular/material/button-toggle";
import { FullCalendarModule } from "@fullcalendar/angular"; // must go before plugins
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";

// antd imports
import { NzNotificationModule } from "ng-zorro-antd/notification";
import { NzToolTipModule } from "ng-zorro-antd/tooltip";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NzMessageModule } from "ng-zorro-antd/message";
import { NzModalModule } from "ng-zorro-antd/modal";
import { NzInputModule } from "ng-zorro-antd/input";
import { NzIconModule } from "ng-zorro-antd/icon";
import { NgxMaterialTimepickerModule } from "ngx-material-timepicker";
import { ModalModule } from "ng-modal-lib";

//PrimeNG imports
import { DialogModule } from "primeng/dialog";
import { ScrollPanelModule } from "primeng/scrollpanel";
import { SelectButtonModule } from "primeng/selectbutton";
import { CalendarModule } from "primeng/calendar";

// ngx-bootstrap imports
import { PopoverModule } from "ngx-bootstrap/popover";
import { BsDropdownModule } from "ngx-bootstrap/dropdown";
import { CarouselModule } from "ngx-bootstrap/carousel";

import { AppRoutingModule } from "./app-routing.module";
import { AppComponent } from "./app.component";

import { HeaderNsidebarModule } from "./headerNsidebar.module";
import { RootPageComponent } from "./root-page/root-page.component";
import { CreateUserComponent } from "./create-user/create-user.component";

import { InviteComponent } from "./invite/invite.component";
import { JoinMeetingComponent } from "./join-meeting/join-meeting.component";
import { MeetingDialogComponent } from "./meeting-dialog/meeting-dialog.component";
import { MeetingControlsComponent } from "./meeting-controls/meeting-controls.component";
import { ParticipantCardComponent } from "./participant-card/participant-card.component";
import { ParticipantsListComponent } from "./participants-list/participants-list.component";

import { ChatComponent } from "./chat/chat.component";
import { WhiteboardComponent } from "./whiteboard/whiteboard.component";
import { ScreenshareComponent } from "./screenshare/screenshare.component";
import { ListDialogComponent } from "./list-dialog/list-dialog.component";
import { ScheduleConferenceComponent } from "./schedule-conference/schedule-conference.component";
import { CreatemeetingComponent } from "./root-page/createmeeting/createmeeting.component";
import { AwaitconfirmComponent } from "./root-page/awaitconfirm/awaitconfirm.component";
import { JoinoptionsComponent } from "./root-page/joinoptions/joinoptions.component";
import { HostApprovalComponent } from "./meeting-dialog/host-approval/host-approval.component";
import { UserCardComponent } from "./portal/user-card/user-card.component";
import { DebugWindowComponent } from "./portal/debug-window/debug-window.component";
import { ScreensharePortalComponent } from "./portal/screenshare/screenshare.component";
import { AboutComponent } from "./about/about.component";
import { ContactComponent } from "./contact/contact.component";
import { TermsComponent } from "./terms/terms.component";
import { PrivacyPolicyComponent } from "./privacy-policy/privacy-policy.component";
import { RegisterComponent } from "./auth/register/register.component";
import { LoginComponent } from "./auth/login/login.component";
import { FeedbackComponent } from "./feedback/feedback.component";
import { ForgotPwdComponent } from "./auth/forgot-pwd/forgot-pwd.component";
import { RecordingsComponent } from "./recordings/recordings.component";
import { NgxJsonViewerModule } from "ngx-json-viewer";

// Tracker specific components
import { MapComponent } from "./map/map.component";
import { TipComponent } from "./tip/tip.component";
import { TipGeofenceComponent } from "./tip-geofence/tip-geofence.component";
import { MyFilterPipe } from "./pipes/filter";
import { Ng2TelInputModule } from "ng2-tel-input";
import { OtuTransformPipe } from "./otu-transform.pipe";

@Injectable()
class MyErrorHandler implements ErrorHandler {
  constructor(
    public logger: LoggerService,
    public appContext: ContextService
  ) {}

  handleError(err) {
    if (
      err.message.indexOf("NG0100") > -1 ||
      err.message.indexOf("iewBlueprint") > -1
    ) {
      return;
    }

    console.error("Error: ", err, this.appContext);
    this.logger.error("UI", `Global error - ${err.message}`, {
      error: err.message,
      stack: err.stack,
      isGlobalError: true,
    });
  }
}

FullCalendarModule.registerPlugins([dayGridPlugin, interactionPlugin]);

@NgModule({
  declarations: [
    AppComponent,
    RootPageComponent,
    CreateUserComponent,
    AboutComponent,
    ContactComponent,
    TermsComponent,
    InviteComponent,
    JoinMeetingComponent,
    MeetingDialogComponent,
    MeetingControlsComponent,
    ParticipantCardComponent,
    ParticipantsListComponent,
    PrivacyPolicyComponent,
    NumberDirective,
    ChatComponent,
    WhiteboardComponent,
    ListDialogComponent,
    ScreenshareComponent,
    ScheduleConferenceComponent,
    AwaitconfirmComponent,
    CreatemeetingComponent,
    JoinoptionsComponent,
    HostApprovalComponent,
    UserCardComponent,
    DebugWindowComponent,
    ScreensharePortalComponent,

    MapComponent,
    TipComponent,
    TipGeofenceComponent,
    MyFilterPipe,
    RegisterComponent,
    LoginComponent,
    FeedbackComponent,
    ForgotPwdComponent,
    RecordingsComponent,
    OtuTransformPipe,
  ],
  entryComponents: [],
  imports: [
    CommonModule,
    RouterModule,
    MatFormFieldModule,
    FormsModule,
    BrowserModule,
    AppRoutingModule,
    HttpClientModule,
    ReactiveFormsModule,
    NzFormModule,
    HeaderNsidebarModule,
    BrowserAnimationsModule,
    FullCalendarModule,
    NgxMaterialTimepickerModule,
    // IonicModule.forRoot(),
    TourNgxBootstrapModule.forRoot(),
    AutocompleteLibModule,
    DragDropModule,
    MatSliderModule,
    MatButtonModule,
    ImageCropperModule,
    MatCardModule,
    MatInputModule,
    MatToolbarModule,
    MatIconModule,
    MatDialogModule,
    ToastModule,
    MatMenuModule,
    MatSlideToggleModule,
    MatDatepickerModule,
    MatButtonToggleModule,
    MatMomentDateModule,
    MatSelectModule,
    MatTabsModule,
    MatCheckboxModule,
    MatRadioModule,
    SocialLoginModule,

    NzNotificationModule,
    NzMessageModule,
    NzToolTipModule,
    NzButtonModule,
    NzIconModule,
    NzModalModule,
    NzInputModule,
    ModalModule,
    NgxJsonViewerModule,

    PopoverModule.forRoot(),
    CarouselModule.forRoot(),
    BsDropdownModule.forRoot(),

    PickerModule,
    // ZXingScannerModule,
    CanvasWhiteboardModule,
    DialogModule,
    CalendarModule,
    ScrollPanelModule,
    SelectButtonModule,
    PinchZoomModule,
    Ng2TelInputModule,
    EmojiModule,
    // ServiceWorkerModule.register('ngsw-worker.js', { enabled: environment.production })
  ],
  providers: [
    {
      provide: "SocialAuthServiceConfig",
      useValue: {
        autoLogin: false, //keeps the user signed in
        providers: [
          {
            id: GoogleLoginProvider.PROVIDER_ID,
            provider: new GoogleLoginProvider(
              "481995387863-8hrgb6460p2rd4gh3vq6ahq88aqs1u03.apps.googleusercontent.com"
            ),
          },
          {
            id: FacebookLoginProvider.PROVIDER_ID,
            provider: new FacebookLoginProvider("1385559621916850"),
          },
        ],
      } as SocialAuthServiceConfig,
    },
    ApiService,
    RtcService,
    LoggerService,
    ContextService,

    TrackerApiService,
    TrackerEventService,
    LocationService,
    LocationemitService,
    LocationingestService,
    MessageService,

    // StatusBar,
    // SplashScreen,
    { provide: ErrorHandler, useClass: MyErrorHandler },
    { provide: MAT_DIALOG_DATA, useValue: [] },
    { provide: MatDialogRef, useValue: [] },
    // { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    { provide: ErrorStateMatcher, useClass: ShowOnDirtyErrorStateMatcher },
    { provide: HTTP_INTERCEPTORS, useClass: APIInterceptor, multi: true },
  ],
  bootstrap: [AppComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class AppModule {}
