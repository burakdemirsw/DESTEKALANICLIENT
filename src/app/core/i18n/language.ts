/**
 * Uygulamanın dili (A7, 02.12.2026): Türkçe ve İngilizce. Dil sayfa açılırken bir kez belirlenir (`initLanguage`,
 * main.ts) ve sayfa yeniden yüklenene kadar değişmez; dil değiştirmek sayfayı yeniden yükler (`LanguageSwitcher`).
 * Bu yüzden çeviri, tarih / sayı biçimi ve servis dışındaki yardımcı fonksiyonlar dili DI olmadan buradan okur.
 */
export type AppLanguage = 'tr' | 'en';

export interface AppLanguageOption {
  code: AppLanguage;
  /** Dilin kendi adıyla yazılışı (seçicide gösterilir) */
  name: string;
  /** Angular LOCALE_ID ve `toLocale*String` için */
  locale: string;
}

export const APP_LANGUAGES: readonly AppLanguageOption[] = [
  { code: 'tr', name: 'Türkçe', locale: 'tr-TR' },
  { code: 'en', name: 'English', locale: 'en-GB' },
];

export const DEFAULT_LANGUAGE: AppLanguage = 'tr';

/** Bu cihazda seçilen dil (kullanıcının hesabındaki dil ayrıca API'de tutulur: e-postalar o dilde gider) */
export const LANGUAGE_STORAGE_KEY = 'da_lang';

let current: AppLanguage = DEFAULT_LANGUAGE;

/** 'en', 'en-US', 'TR' … → desteklenen dil; desteklenmiyorsa null */
export function normalizeLanguage(value: string | null | undefined): AppLanguage | null {
  const code = (value ?? '').trim().toLowerCase().slice(0, 2);
  return APP_LANGUAGES.some(l => l.code === code) ? (code as AppLanguage) : null;
}

/** Cihazda seçilmiş dil; yoksa tarayıcının dili (Türkçe değilse İngilizce). */
export function resolveInitialLanguage(): AppLanguage {
  try {
    const saved = normalizeLanguage(localStorage.getItem(LANGUAGE_STORAGE_KEY));
    if (saved) return saved;
  } catch { /* localStorage kapalı olabilir */ }

  const browser = typeof navigator !== 'undefined' ? (navigator.languages?.[0] ?? navigator.language) : null;
  if (!browser) return DEFAULT_LANGUAGE;
  return normalizeLanguage(browser) === 'tr' ? 'tr' : 'en';
}

/** main.ts'te bootstrap'tan önce bir kez çağrılır. */
export function initLanguage(): AppLanguage {
  current = resolveInitialLanguage();
  if (typeof document !== 'undefined') document.documentElement.lang = current;
  return current;
}

export function currentLanguage(): AppLanguage {
  return current;
}

/** Cihazda dil seçilmiş mi (seçilmemişse girişte hesabın dili benimsenir) */
export function hasSavedLanguage(): boolean {
  try {
    return normalizeLanguage(localStorage.getItem(LANGUAGE_STORAGE_KEY)) !== null;
  } catch {
    return false;
  }
}

export function saveLanguage(language: AppLanguage): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch { /* localStorage kapalı olabilir */ }
}

/** Tarih / sayı biçimi için yerel ayar ('tr-TR', 'en-GB'); `toLocaleDateString` vb.'ne sabit 'tr-TR' yazılmaz. */
export function appLocale(): string {
  return APP_LANGUAGES.find(l => l.code === current)?.locale ?? 'tr-TR';
}

/**
 * Girişte hesabın dili: cihazda dil seçilmemişse hesabın dili benimsenir. Dil değiştiyse true döner; çağıran sayfayı
 * yeniden yükleyerek açar (dil sayfa açılırken belirlenir).
 */
export function adoptAccountLanguage(accountLanguage: string | null | undefined): boolean {
  const language = normalizeLanguage(accountLanguage);
  if (!language || hasSavedLanguage()) return false;
  saveLanguage(language);
  return language !== current;
}
