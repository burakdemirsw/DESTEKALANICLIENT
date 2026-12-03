import { appName, credits } from '@/app/constants';
import { appLocale, currentLanguage } from '@core/i18n/language';
import { t } from '@core/i18n/translate';
import { UpdatePlanRequest, UpdateSitePageRequest } from '@core/models/site-content/site-content.models';
import { AGENT_MAX_RECIPIENTS, parseAgentRecipients } from './support-agent-task';

/**
 * Tanıtım sitesi içeriklerinin kuralları (planlar, sayfa metinleri, site ayarları). Sınırlar API'deki
 * `SiteContentPolicy` ile birlikte değişir; burada yalnız ekranın erken uyarısı içindir, son karar API'nindir.
 */
export const SITE_CONTENT_LIMITS = {
  planNameMax: 50,
  planTaglineMax: 200,
  planFeatureMax: 150,
  planFeatureCountMax: 12,
  priceMax: 1_000_000,
  priceDecimals: 2,
  planLimitMax: 1_000_000,
  pageTitleMax: 150,
  pageDescriptionMax: 300,
  pageBodyMax: 100_000,
  contactRecipientsMax: AGENT_MAX_RECIPIENTS,
} as const;

/** Plan sınırında 0 = sınırsız; null = açıklanmadı */
export const SITE_PLAN_UNLIMITED = 0;

/** Satılmayan plan (yalnız ürün sahibinin firması için): sitede gösterilemez */
export const SITE_PLAN_NOT_FOR_SALE = 'sinirsiz';

/** Seçili dile göre metin: İngilizcede İngilizcesi boşsa Türkçesi gösterilir. */
export function pickLanguage(tr: string | null | undefined, en: string | null | undefined): string {
  const english = (en ?? '').trim();
  return currentLanguage() === 'en' && english ? english : (tr ?? '').trim();
}

/** Liste için aynı kural (plan maddeleri) */
export function pickLanguageList(tr: string[] | null | undefined, en: string[] | null | undefined): string[] {
  return currentLanguage() === 'en' && en?.length ? en : (tr ?? []);
}

/**
 * Metinlerde kullanılabilen yer tutucular: ürün adı değişince veritabanındaki metinler elle güncellenmesin diye.
 * Yönetim ekranı bu listeyi gösterir.
 */
export const SITE_TEXT_PLACEHOLDERS: ReadonlyArray<{ key: string; value: string; description: string }> = [
  { key: '{urun}', value: appName, description: 'Ürünün adı' },
  { key: '{firma}', value: credits.name, description: 'Ürünü geliştiren firma' },
];

export function fillSitePlaceholders(text: string): string {
  return SITE_TEXT_PLACEHOLDERS.reduce((result, item) => result.split(item.key).join(item.value), text);
}

/** Plan fiyatlarının para birimi (site ve Tanıtım Sitesi ekranı) */
export const PLAN_CURRENCY = 'USD';
export const PLAN_CURRENCY_SYMBOL = '$';

/** Plan fiyatının yazılışı (ör. $50) */
export function formatPlanAmount(value: number): string {
  return new Intl.NumberFormat(appLocale(), {
    style: 'currency',
    currency: PLAN_CURRENCY,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

/** Plan sınırının sitedeki yazılışı: açıklanmadıysa "-", 0 ise "Sınırsız" */
export function formatPlanLimit(value: number | null | undefined, unit = ''): string {
  if (value === null || value === undefined) return '-';
  if (value === SITE_PLAN_UNLIMITED) return t('Sınırsız');
  const number = value.toLocaleString(appLocale());
  return unit ? `${number} ${unit}` : number;
}

/** Textarea'daki satırlar → plan maddeleri (boş satırlar atılır) */
export function splitLines(text: string | null | undefined): string[] {
  return (text ?? '').split(/\r?\n/).map(line => line.trim()).filter(line => line.length > 0);
}

function isValidPrice(value: number | null): boolean {
  return value === null || (Number.isFinite(value) && value >= 0 && value <= SITE_CONTENT_LIMITS.priceMax);
}

/** Kuruş hassasiyeti: virgülden sonra en çok 2 basamak (API'deki `PriceDecimals`) */
function hasValidDecimals(value: number | null): boolean {
  if (value === null) return true;
  const scaled = value * 10 ** SITE_CONTENT_LIMITS.priceDecimals;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
}

function isValidLimit(value: number | null): boolean {
  return value === null || (Number.isInteger(value) && value >= 0 && value <= SITE_CONTENT_LIMITS.planLimitMax);
}

/** Plan formundaki ilk sorun; form geçerliyse null. Mesajlar çevrilmiş döner. */
export function describePlanError(request: UpdatePlanRequest, key: string): string | null {
  const max = SITE_CONTENT_LIMITS;
  if (!request.name.trim()) return t('Plan adı boş olamaz.');
  if (request.name.length > max.planNameMax || (request.nameEn ?? '').length > max.planNameMax) {
    return t('Plan adı en çok {max} karakter olabilir.', { max: max.planNameMax });
  }
  if ((request.tagline ?? '').length > max.planTaglineMax || (request.taglineEn ?? '').length > max.planTaglineMax) {
    return t('Kısa açıklama en çok {max} karakter olabilir.', { max: max.planTaglineMax });
  }
  if (!isValidPrice(request.monthlyPrice) || !isValidPrice(request.yearlyMonthlyPrice)) {
    return t('Fiyat 0 ile {max} arasında olmalıdır.', { max: max.priceMax.toLocaleString(appLocale()) });
  }
  if (!hasValidDecimals(request.monthlyPrice) || !hasValidDecimals(request.yearlyMonthlyPrice)) {
    return t('Fiyatta virgülden sonra en çok {max} basamak olabilir.', { max: max.priceDecimals });
  }
  if (request.monthlyPrice !== null && request.yearlyMonthlyPrice !== null && request.yearlyMonthlyPrice > request.monthlyPrice) {
    return t('Yıllık ödemedeki aylık fiyat, aylık fiyattan yüksek olamaz.');
  }
  if (!isValidLimit(request.agentLimit) || !isValidLimit(request.companyLimit) || !isValidLimit(request.storageLimitGb)) {
    return t('Sınırlar 0 (sınırsız) ile {max} arasında tam sayı olmalıdır.', { max: max.planLimitMax.toLocaleString(appLocale()) });
  }
  for (const list of [request.features, request.featuresEn]) {
    if (list.length > max.planFeatureCountMax) {
      return t('En çok {max} madde yazılabilir.', { max: max.planFeatureCountMax });
    }
    if (list.some(item => item.length > max.planFeatureMax)) {
      return t('Bir madde en çok {max} karakter olabilir.', { max: max.planFeatureMax });
    }
  }
  if (key === SITE_PLAN_NOT_FOR_SALE && request.isPublic) {
    return t('Sınırsız plan satılmaz; sitede gösterilemez.');
  }
  return null;
}

/** Sayfa formundaki ilk sorun; form geçerliyse null. */
export function describePageError(request: UpdateSitePageRequest): string | null {
  const max = SITE_CONTENT_LIMITS;
  if (!request.title.trim()) return t('Başlık boş olamaz.');
  if (request.title.length > max.pageTitleMax || (request.titleEn ?? '').length > max.pageTitleMax) {
    return t('Başlık en çok {max} karakter olabilir.', { max: max.pageTitleMax });
  }
  if ((request.description ?? '').length > max.pageDescriptionMax || (request.descriptionEn ?? '').length > max.pageDescriptionMax) {
    return t('Açıklama en çok {max} karakter olabilir.', { max: max.pageDescriptionMax });
  }
  if ((request.body ?? '').length > max.pageBodyMax || (request.bodyEn ?? '').length > max.pageBodyMax) {
    return t('Metin en çok {max} karakter olabilir.', { max: max.pageBodyMax.toLocaleString(appLocale()) });
  }
  if (request.isPublished && !(request.body ?? '').trim()) {
    return t('Yayınlamak için Türkçe metni yazın.');
  }
  return null;
}

/** İletişim formu alıcıları: geçersiz adres ya da sınır aşımı varsa açıklaması, yoksa null. Boş liste geçerlidir. */
export function describeRecipientsError(value: string | null | undefined): string | null {
  const { addresses, invalid } = parseAgentRecipients(value);
  if (invalid) return t('Geçersiz e-posta adresi: {address}', { address: invalid });
  if (addresses.length > SITE_CONTENT_LIMITS.contactRecipientsMax) {
    return t('En çok {max} adres yazılabilir.', { max: SITE_CONTENT_LIMITS.contactRecipientsMax });
  }
  return null;
}
