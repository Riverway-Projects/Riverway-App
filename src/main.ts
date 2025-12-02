import { enableProdMode } from '@angular/core';
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';

import { AppModule } from './app/app.module';
import { environment } from './environments/environment';

if (environment.production) {
  enableProdMode();
}

// var mapSrc = `https://maps.googleapis.com/maps/api/js?key=${atob(environment.googleMapKey)}&libraries=places,geometry`;
// const script = document.createElement('script');
// script.src = mapSrc;
// document.body.append(script);

import { defineCustomElements } from '@ionic/pwa-elements/loader';
window.addEventListener("unhandledrejection", (event) => {
  const msg = event.reason?.toString() || "";

  if (msg.includes("FedCM") || msg.includes("Error retrieving a token")) {
    console.warn("FedCM error suppressed:", msg);
    event.preventDefault();
  }
});
// Call the element loader after the platform has been bootstrapped
defineCustomElements(window);

platformBrowserDynamic().bootstrapModule(AppModule)
  .catch(err => console.log(err));
