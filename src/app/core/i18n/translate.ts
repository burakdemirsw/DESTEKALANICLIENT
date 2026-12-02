import { currentLanguage } from './language';

/**
 * Çeviri: anahtar ekrandaki Türkçe metnin kendisidir; İngilizce karşılığı `src/app/i18n/en/*.ts` sözlüklerindedir.
 * Sözlükte olmayan metin Türkçe kalır (eksik çeviri sayfayı bozmaz; `node tools/i18n/check.js` eksikleri listeler).
 * Değişken `{ad}` biçiminde yazılır: t('Talep {no} açıldı', { no: request.requestNo }).
 */
export type TranslateParams = Record<string, string | number | null | undefined>;

export type Dictionary = Readonly<Record<string, string>>;

let dictionary: Dictionary | null = null;

/** main.ts'te dilin sözlüğü yüklenince çağrılır (Türkçe için sözlük yoktur). */
export function setDictionary(value: Dictionary | null): void {
  dictionary = value;
}

export function t(text: string, params?: TranslateParams): string {
  const translated = (currentLanguage() !== 'tr' && dictionary?.[text]) || text;
  return params ? interpolate(translated, params) : translated;
}

function interpolate(text: string, params: TranslateParams): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = params[key];
    return value === null || value === undefined ? match : String(value);
  });
}
