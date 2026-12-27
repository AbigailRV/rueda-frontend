import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeEsPe from '@angular/common/locales/es-PE';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { demoInterceptor } from './demo/api-demo';
import { tokenInterceptor } from './servicios/sesion.service';

registerLocaleData(localeEsPe);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding(), withHashLocation()),
    provideHttpClient(withInterceptors([tokenInterceptor, (req,next) =>
      environment.demo || req.url.startsWith('/api/') || req.headers.get('Authorization')?.startsWith('Bearer demo-')
        ? demoInterceptor(req,next) : next(req)])),
    { provide: LOCALE_ID, useValue: 'es-PE' },
  ],
};
