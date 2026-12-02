import { currentLanguage } from './language';

/**
 * Çeviri: anahtar ekrandaki Türkçe metnin kendisidir; İngilizce karşılığı `src/app/i18n/en/*.ts` sözlüklerindedir.
 * Sözlükte olmayan metin Türkçe kalır (eksik çeviri sayfayı bozmaz; `node tools/i18n/check.js` eksikleri listeler).
 * Değişken `{ad}` biçiminde yazılır: t('Talep {no} açıldı', { no: request.requestNo }).
 * Aynı Türkçe sözcük İngilizcede iki anlama geliyorsa anahtara `@@bağlam` eklenir: t('İptal@@durum') Türkçede
 * "İptal", İngilizcede sözlükteki 'İptal@@durum' karşılığı ("Cancelled") olur; düğmedeki t('İptal') "Cancel" kalır.
 */
export type TranslateParams = Record<string, string | number | null | undefined>;

export type Dictionary = Readonly<Record<string, string>>;

const CONTEXT_SEPARATOR = '@@';

let dictionary: Dictionary | null = null;

/** main.ts'te dilin sözlüğü yüklenince çağrılır (Türkçe için sözlük yoktur). */
export function setDictionary(value: Dictionary | null): void {
  dictionary = value;
}

export function t(text: string, params?: TranslateParams): string {
  const translated = (currentLanguage() !== 'tr' && dictionary?.[text]) || withoutContext(text);
  return params ? interpolate(translated, params) : translated;
}

// 'İptal@@durum' → 'İptal' (Türkçe ve sözlükte karşılığı olmayan anahtar)
function withoutContext(text: string): string {
  const index = text.indexOf(CONTEXT_SEPARATOR);
  return index < 0 ? text : text.slice(0, index);
}

function interpolate(text: string, params: TranslateParams): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = params[key];
    return value === null || value === undefined ? match : String(value);
  });
}
