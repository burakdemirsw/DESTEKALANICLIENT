// İleri tarihli talep: günlük talep hakkı dolan müşteri talebini ileri bir güne girer; talep o ana kadar destek ekibine
// görünmez ve o günün hakkından sayılır. Kuralı API uygular (RequestSchedulePolicy); gün sınırı ve hata kodları orayla
// birlikte değişir.
import { DailyRequestQuotaResponse } from '@core/models/company-request-setting/company-request-setting.models';
import { t } from '@core/i18n/translate';
import { toDateKey, toTime } from '@/app/utils/support-request.utils';

export const REQUEST_SCHEDULE_MAX_DAYS = 60;
const DEFAULT_TIME = '09:00';
const DAY_MS = 24 * 60 * 60 * 1000;

// Bugünün ya da seçilen günün hakkı dolu
const QUOTA_ERROR_CODES = ['COMPANY_REQUEST_LIMIT_001', 'COMPANY_REQUEST_LIMIT_003'];

export interface RequestSchedule {
    // yyyy-MM-dd ve HH:mm (kullanıcının saatiyle)
    date: string;
    time: string;
}

export function isDailyQuotaFull(quota: DailyRequestQuotaResponse | null): boolean {
    return !!quota && quota.limit !== null && quota.remaining !== null && quota.remaining <= 0;
}

export function isQuotaError(err: unknown): boolean {
    const code = (err as { error?: { errorCode?: string | null } | null } | null)?.error?.errorCode;
    return !!code && QUOTA_ERROR_CODES.includes(code);
}

// API'nin önerdiği ilk gün; öneri yoksa yarın
export function suggestedSchedule(quota: DailyRequestQuotaResponse | null): RequestSchedule {
    const suggested = toTime(quota?.nextAvailableDate);
    if (!suggested) return { date: toDateKey(new Date(Date.now() + DAY_MS)), time: DEFAULT_TIME };
    const date = new Date(suggested);
    return { date: toDateKey(date), time: `${pad(date.getHours())}:${pad(date.getMinutes())}` };
}

export function scheduleDateRange(): { min: string; max: string } {
    return { min: toDateKey(new Date(Date.now() + DAY_MS)), max: toDateKey(new Date(Date.now() + REQUEST_SCHEDULE_MAX_DAYS * DAY_MS)) };
}

export function scheduleError(schedule: RequestSchedule): string {
    const date = toScheduleDate(schedule);
    if (!date) return t('Talebin iletileceği tarih ve saati seçin.');
    const { min, max } = scheduleDateRange();
    if (schedule.date < min) return t('Bugünkü hakkınız dolduğu için yarın ya da sonrası seçilebilir.');
    if (schedule.date > max || date.getTime() > Date.now() + REQUEST_SCHEDULE_MAX_DAYS * DAY_MS) {
        return t('En çok {count} gün sonrası seçilebilir.', { count: REQUEST_SCHEDULE_MAX_DAYS });
    }
    return '';
}

export function toScheduleDate(schedule: RequestSchedule): Date | null {
    if (!schedule.date || !schedule.time) return null;
    const date = new Date(`${schedule.date}T${schedule.time}`);
    return Number.isNaN(date.getTime()) ? null : date;
}

function pad(value: number): string {
    return String(value).padStart(2, '0');
}
