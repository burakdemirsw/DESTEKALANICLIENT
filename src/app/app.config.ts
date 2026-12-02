import { ApplicationConfig, provideZoneChangeDetection, importProvidersFrom, LOCALE_ID } from '@angular/core';
import { provideRouter, withPreloading, PreloadAllModules } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { DecimalPipe } from '@angular/common'
import {provideDaterangepickerLocale} from 'ngx-daterangepicker-bootstrap';
import { JwtHelperService, JWT_OPTIONS } from '@auth0/angular-jwt';
import { NgxSpinnerModule } from 'ngx-spinner';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { httpErrorInterceptor } from './core/interceptors/http-error.interceptor';
import { spinnerInterceptor } from './core/interceptors/spinner.interceptor';
import { languageInterceptor } from './core/interceptors/language.interceptor';
import { currentLanguage } from './core/i18n/language';

export const appConfig: ApplicationConfig = {
  providers: [
      DecimalPipe,
      provideZoneChangeDetection({ eventCoalescing: true }),
      provideRouter(routes, withPreloading(PreloadAllModules)),
      provideAnimations(),
      importProvidersFrom(NgxSpinnerModule.forRoot({ type: 'line-scale-pulse-out' })),
      provideHttpClient(withInterceptors([spinnerInterceptor, languageInterceptor, authInterceptor, httpErrorInterceptor])),
      // Tarih / sayı pipe'ları seçili dile göre biçimlenir (main.ts'te registerLocaleData ile yüklenen 'tr' / 'en-GB')
      { provide: LOCALE_ID, useFactory: () => (currentLanguage() === 'tr' ? 'tr' : 'en-GB') },
      provideDaterangepickerLocale({
          separator: ' - ',
          cancelLabel: 'Cancel',
      }),
      { provide: JWT_OPTIONS, useValue: { tokenGetter: () => localStorage.getItem('accessToken') } },
      JwtHelperService,
  ],
};
