// Şirketin günlük talep sınırı (Şirket Talep Ayarları). Sınırlar API'deki DailyRequestLimitPolicy ile birlikte değişir;
// sınırı API uygular (dolunca 429, COMPANY_REQUEST_LIMIT_001).
import { DailyRequestQuotaResponse } from '@core/models/company-request-setting/company-request-setting.models';

export const DAILY_REQUEST_LIMIT_MIN = 1;
export const DAILY_REQUEST_LIMIT_MAX = 1000;

// Formdaki değer: boş = sınırsız; dolu değer tam sayı ve aralıkta olmalı
export function isValidDailyRequestLimit(value: number | null | undefined): boolean {
    if (value === null || value === undefined) return true;
    return Number.isInteger(value) && value >= DAILY_REQUEST_LIMIT_MIN && value <= DAILY_REQUEST_LIMIT_MAX;
}

// Talep açıldıktan sonraki bilgi; sınır yoksa boş
export function remainingQuotaNotice(quota: DailyRequestQuotaResponse | null): string {
    if (!quota || quota.limit === null || quota.remaining === null) return '';
    return quota.remaining > 0
        ? `Bugün kalan talep hakkınız: ${quota.remaining} (günlük sınır ${quota.limit}).`
        : `Bugünkü talep hakkınız doldu (${quota.limit} talep). Yeni talebi yarın açabilirsiniz.`;
}
