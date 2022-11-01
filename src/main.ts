import { enableProdMode } from '@angular/core';
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';

import { AppModule } from './app/app.module';
import { environment } from './environments/environment';
import "webrtc-adapter";
import 'zone.js/dist/webapis-rtc-peer-connection';
import 'zone.js/dist/zone-patch-user-media';

if (environment.production) {
  enableProdMode();
}

var mapSrc = `https://maps.googleapis.com/maps/api/js?key=${atob(environment.googleMapKey)}&libraries=places,geometry`;
const script = document.createElement('script');
script.src = mapSrc;
document.body.append(script);

import { defineCustomElements } from '@ionic/pwa-elements/loader';

// Call the element loader after the platform has been bootstrapped
defineCustomElements(window);

platformBrowserDynamic().bootstrapModule(AppModule)
  .catch(err => console.log(err));
