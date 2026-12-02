import { appLocale } from '@core/i18n/language';
import { t } from '@core/i18n/translate';

/** Sekmedeki listenin adrese yazılan durumu (arama + sayfa); adresi sayfa (SiteContentPage) yazar. */
export interface SiteListState {
  query: string;
  page: number;
}

/** Yönetim çağrısının hatası (`httpErrorInterceptor`: { status, message, error }): önce API'nin mesajı. */
export function apiErrorMessage(err: unknown, fallback: string): string {
  const error = err as { message?: string; error?: { message?: string } | null } | null;
  return error?.error?.message || error?.message || fallback;
}

/** Plan fiyatı (TL, KDV hariç); null: "Açıklanmadı" */
export function formatPlanPrice(value: number | null | undefined): string {
  if (value === null || value === undefined) return t('Açıklanmadı');
  return new Intl.NumberFormat(appLocale(), {
    style: 'currency',
    currency: 'TRY',
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}
