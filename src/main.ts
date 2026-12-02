import { bootstrapApplication } from '@angular/platform-browser';
import { registerLocaleData } from '@angular/common';
import localeTr from '@angular/common/locales/tr';
import localeEnGb from '@angular/common/locales/en-GB';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { initLanguage } from './app/core/i18n/language';
import { loadDictionary } from './app/core/i18n/load-dictionary';

// Dil bootstrap'tan önce belirlenir ve sözlüğü yüklenir (bkz. core/i18n/language.ts)
registerLocaleData(localeTr);
registerLocaleData(localeEnGb);
const language = initLanguage();

loadDictionary(language)
  .then(() => bootstrapApplication(App, appConfig))
  .catch((err) => console.error(err));
