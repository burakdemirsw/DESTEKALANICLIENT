import { Dictionary } from '@/app/core/i18n/translate';
import { EN_COMMON } from './common';
import { EN_ERRORS } from './errors';
import { EN_MENU } from './menu';
import { EN_LAYOUT } from './layout';
import { EN_REQUESTS } from './requests';
import { EN_DEFINITIONS } from './definitions';
import { EN_SYSTEM } from './system';
import { EN_REPORTS } from './reports';
import { EN_AUTH } from './auth';
import { EN_SITE } from './site';
import { EN_SITE_CONTENT } from './site-content';
import { EN_SITE_ADMIN } from './site-admin';
import { EN_INVITATIONS } from './invitations';
import { EN_PLANS } from './plans';
import { EN_DEVELOPER } from './developer';

/**
 * İngilizce sözlük: anahtar Türkçe metin, değer İngilizcesi. Alanlara göre ayrı dosyalardadır; yeni dosya buraya eklenir.
 * Aynı anahtar iki dosyada olmaz (`node tools/i18n/check.js` uyarır).
 */
export const EN: Dictionary = {
  ...EN_COMMON,
  ...EN_ERRORS,
  ...EN_MENU,
  ...EN_LAYOUT,
  ...EN_REQUESTS,
  ...EN_DEFINITIONS,
  ...EN_SYSTEM,
  ...EN_REPORTS,
  ...EN_AUTH,
  ...EN_SITE,
  ...EN_SITE_CONTENT,
  ...EN_SITE_ADMIN,
  ...EN_INVITATIONS,
  ...EN_PLANS,
  ...EN_DEVELOPER,
};
