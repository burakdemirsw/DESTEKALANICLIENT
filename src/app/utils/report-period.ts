// Rapor ekranlarının dönemi: hazır dönemler (Son 30 Gün, Geçen Ay, Geçen Yıl ...) ve özel aralık. Tarihler yyyy-MM-dd,
// iki uç da dahildir (API'deki talep listesinin açılış tarihi süzgeciyle aynı).
import { parseDateKey, toDateKey } from './support-request.utils';
import { t } from '@core/i18n/translate';
import { appLocale } from '@core/i18n/language';

export type ReportPeriodKey = 'son-30-gun' | 'bu-ay' | 'gecen-ay' | 'son-3-ay' | 'son-12-ay' | 'bu-yil' | 'gecen-yil' | 'ozel';
export type ReportPresetKey = Exclude<ReportPeriodKey, 'ozel'>;

export interface ReportDateRange {
    startDate: string;
    endDate: string;
}

export const DEFAULT_REPORT_PERIOD: ReportPresetKey = 'son-30-gun';

// Rapor tek seferde en çok 3 yıllık aralığı kapsar (talepler tarayıcıda hesaplanır)
export const MAX_REPORT_RANGE_DAYS = 1096;

const DAY_MS = 24 * 60 * 60 * 1000;

// Hazır dönemin başlangıç ve bitişi; aylar ve yıllar takvim ayı / yılıdır
const PRESET_RANGES: Record<ReportPresetKey, (now: Date) => [Date, Date]> = {
    'son-30-gun': now => [new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29), now],
    'bu-ay': now => [new Date(now.getFullYear(), now.getMonth(), 1), now],
    'gecen-ay': now => [new Date(now.getFullYear(), now.getMonth() - 1, 1), new Date(now.getFullYear(), now.getMonth(), 0)],
    'son-3-ay': now => [new Date(now.getFullYear(), now.getMonth() - 2, 1), now],
    'son-12-ay': now => [new Date(now.getFullYear(), now.getMonth() - 11, 1), now],
    'bu-yil': now => [new Date(now.getFullYear(), 0, 1), now],
    'gecen-yil': now => [new Date(now.getFullYear() - 1, 0, 1), new Date(now.getFullYear() - 1, 11, 31)],
};

export const REPORT_PERIODS: { key: ReportPeriodKey; label: string }[] = [
    { key: 'son-30-gun', label: 'Son 30 Gün' },
    { key: 'bu-ay', label: 'Bu Ay' },
    { key: 'gecen-ay', label: 'Geçen Ay' },
    { key: 'son-3-ay', label: 'Son 3 Ay' },
    { key: 'son-12-ay', label: 'Son 12 Ay' },
    { key: 'bu-yil', label: 'Bu Yıl' },
    { key: 'gecen-yil', label: 'Geçen Yıl' },
    { key: 'ozel', label: 'Özel Aralık' },
];

export function isReportPeriodKey(value: string): value is ReportPeriodKey {
    return REPORT_PERIODS.some(period => period.key === value);
}

export function reportPeriodRange(key: ReportPresetKey, now = new Date()): ReportDateRange {
    const [start, end] = PRESET_RANGES[key](now);
    return { startDate: toDateKey(start), endDate: toDateKey(end) };
}

export function reportPeriodLabel(key: ReportPeriodKey): string {
    const label = REPORT_PERIODS.find(period => period.key === key)?.label;
    return label ? t(label) : '';
}

// Aralıktaki gün sayısı (iki uç dahil); geçersiz aralıkta 0
export function reportRangeDays(range: ReportDateRange): number {
    const start = parseDateKey(range.startDate);
    const end = parseDateKey(range.endDate);
    if (!start || !end || end < start) return 0;
    return Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1;
}

// Aralık geçersizse nedeni, geçerliyse boş metin
export function reportRangeError(range: ReportDateRange): string {
    const start = parseDateKey(range.startDate);
    const end = parseDateKey(range.endDate);
    if (!start || !end) return t('Başlangıç ve bitiş tarihini seçin.');
    if (end < start) return t('Bitiş tarihi başlangıçtan önce olamaz.');
    if (reportRangeDays(range) > MAX_REPORT_RANGE_DAYS) return t('Aralık en çok 3 yıl olabilir; daha eski dönemleri ayrı ayrı raporlayın.');
    return '';
}

// Karşılaştırılan önceki dönem. Ay / yıl bazlı dönemler takvimle kayar (Geçen Ay → bir önceki ay, Bu Ay 1-30 Kasım →
// 1-30 Ekim, Bu Yıl → geçen yılın aynı günlerine kadar); ay sonunda biten dönem önceki ayın sonunda biter. Son 30 Gün
// ve özel aralıkta hemen önceki aynı uzunlukta dönem alınır.
const PREVIOUS_MONTH_SHIFT: Partial<Record<ReportPeriodKey, number>> = {
    'bu-ay': 1,
    'gecen-ay': 1,
    'son-3-ay': 3,
    'son-12-ay': 12,
    'bu-yil': 12,
    'gecen-yil': 12,
};

export function previousReportRange(period: ReportPeriodKey, range: ReportDateRange): ReportDateRange | null {
    const start = parseDateKey(range.startDate);
    const end = parseDateKey(range.endDate);
    if (!start || !end || end < start) return null;

    const months = PREVIOUS_MONTH_SHIFT[period];
    if (months) {
        const endsAtMonthEnd = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1).getDate() === 1;
        return { startDate: toDateKey(shiftMonths(start, months, false)), endDate: toDateKey(shiftMonths(end, months, endsAtMonthEnd)) };
    }

    const days = reportRangeDays(range);
    return {
        startDate: toDateKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() - days)),
        endDate: toDateKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1)),
    };
}

// Tarihi verilen ay kadar geri alır; gün hedef ayda yoksa ayın son günü olur
function shiftMonths(date: Date, months: number, toMonthEnd: boolean): Date {
    const lastDay = new Date(date.getFullYear(), date.getMonth() - months + 1, 0).getDate();
    return new Date(date.getFullYear(), date.getMonth() - months, toMonthEnd ? lastDay : Math.min(date.getDate(), lastDay));
}

// 2026-11-30 → 30.11.2026
export function formatReportDate(key: string): string {
    const date = parseDateKey(key);
    return date ? date.toLocaleDateString(appLocale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
}
