import { Dictionary } from '@/app/core/i18n/translate';
import { EN_COMMON } from './common';
import { EN_ERRORS } from './errors';

/**
 * İngilizce sözlük: anahtar Türkçe metin, değer İngilizcesi. Alanlara göre ayrı dosyalardadır; yeni dosya buraya eklenir.
 * Aynı anahtar iki dosyada olmaz (`node tools/i18n/check.js` uyarır).
 */
export const EN: Dictionary = {
  ...EN_COMMON,
  ...EN_ERRORS,
};
