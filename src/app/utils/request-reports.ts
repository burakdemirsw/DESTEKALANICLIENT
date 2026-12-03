import { UserRequestResponse } from '@core/models/user-request/user-request.models';
import {
    isRequestCancelled,
    isRequestCompleted,
    parseDateKey,
    requestCompletedDate,
    requestOpenedDate,
    toDateKey,
    toTime,
} from './support-request.utils';
import { ReportDateRange, reportRangeDays } from './report-period';
import { workingMinutesBetween } from './working-hours';
import { WorkingHourDay } from '@core/models/working-hour/working-hour.models';
import { t } from '@core/i18n/translate';
import { appLocale } from '@core/i18n/language';

// Rapor ekranlarının (Şirket, Uygulama, Saat ve Gün, Temsilci) hesapları. Ekrandan bağımsız, saf fonksiyonlardır.
// Kapsam: seçilen dönemde AÇILAN talepler (API açılış tarihine göre süzer). Tamamlanan = durumu Tamamlandı (anasayfa ile
// aynı, bkz. isRequestCompleted); iptal = durumu İptal; açık = geri kalanlar. Çözüm süresi açılıştan tamamlanmaya kadar
// geçen süredir (bkz. requestCompletedDate); Mesai Saatleri tanımlıysa yalnız mesai içinde geçen süre sayılır
// (Anasayfa'daki API hesabıyla aynı). Hedef süre uyumu takvim saatiyle ölçülür (API'deki isOverdue ile aynı).

// Mesai Saatleri'nin günleri; tanımlı değilse ya da alınamadıysa null (süreler takvim süresi olur)
export type WorkingSchedule = readonly WorkingHourDay[] | null;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface RequestMetrics {
    opened: number;
    completed: number;
    cancelled: number;
    open: number;
    // Açık olup önceliğin hedef süresini aşmış talepler (API isOverdue)
    overdueOpen: number;
    avgResolutionMinutes: number | null;
    medianResolutionMinutes: number | null;
    // Çözüm süreleri yalnız mesai içinde geçen süre mi (Mesai Saatleri tanımlı)
    workingHoursBased: boolean;
    // Önceliğinde hedef süre tanımlı olan tamamlanan talepler ve bunların hedef süre içinde kapananları
    withTargetCount: number;
    withinTargetCount: number;
    avgSatisfaction: number | null;
    ratedCount: number;
}

export function computeMetrics(items: readonly UserRequestResponse[], schedule: WorkingSchedule = null): RequestMetrics {
    let completed = 0;
    let cancelled = 0;
    let overdueOpen = 0;
    let withTargetCount = 0;
    let withinTargetCount = 0;
    let ratingSum = 0;
    let ratedCount = 0;
    const durations: number[] = [];

    for (const item of items) {
        if (typeof item.satisfactionRating === 'number' && item.satisfactionRating > 0) {
            ratingSum += item.satisfactionRating;
            ratedCount++;
        }
        if (isRequestCompleted(item)) {
            completed++;
            const minutes = resolutionMinutes(item);
            if (minutes === null) continue;
            durations.push(schedule ? resolutionMinutes(item, schedule) ?? minutes : minutes);
            const targetHours = item.priorityTargetHours;
            if (targetHours && targetHours > 0) {
                withTargetCount++;
                if (minutes <= targetHours * 60) withinTargetCount++;
            }
            continue;
        }
        if (isRequestCancelled(item)) {
            cancelled++;
            continue;
        }
        if (item.isOverdue) overdueOpen++;
    }

    return {
        opened: items.length,
        completed,
        cancelled,
        open: items.length - completed - cancelled,
        overdueOpen,
        avgResolutionMinutes: durations.length ? durations.reduce((sum, value) => sum + value, 0) / durations.length : null,
        medianResolutionMinutes: median(durations),
        workingHoursBased: !!schedule,
        withTargetCount,
        withinTargetCount,
        avgSatisfaction: ratedCount ? ratingSum / ratedCount : null,
        ratedCount,
    };
}

// Açılıştan tamamlanmaya geçen süre (dakika); schedule verilirse yalnız mesai içinde geçen süre. Tamamlanmamış ya da
// tarihi bozuk talepte null.
export function resolutionMinutes(item: UserRequestResponse, schedule: WorkingSchedule = null): number | null {
    const start = toTime(requestOpenedDate(item));
    const end = toTime(requestCompletedDate(item));
    if (!start || !end || end < start) return null;
    return schedule ? workingMinutesBetween(new Date(start), new Date(end), schedule) : (end - start) / 60000;
}

function median(values: number[]): number | null {
    if (!values.length) return null;
    const sorted = [...values].sort((left, right) => left - right);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

// Yüzde (tam sayı); payda 0 ise null
export function percentOf(part: number, whole: number): number | null {
    return whole > 0 ? Math.round((part / whole) * 100) : null;
}

export function completionPercent(metrics: RequestMetrics): number | null {
    return percentOf(metrics.completed, metrics.opened);
}

export function withinTargetPercent(metrics: RequestMetrics): number | null {
    return percentOf(metrics.withinTargetCount, metrics.withTargetCount);
}

// ── Gruplama ──
export interface ReportGroup {
    key: string;
    label: string;
    items: UserRequestResponse[];
    metrics: RequestMetrics;
    // Toplam açılan talep içindeki payı (%)
    share: number;
}

// Talepleri anahtarına göre gruplar; en çok talebi olan grup başta. Anahtarı boş olanlar emptyLabel adıyla tek grup olur.
export function groupRequests(
    items: readonly UserRequestResponse[],
    keyOf: (item: UserRequestResponse) => string | null | undefined,
    labelOf: (item: UserRequestResponse) => string | null | undefined,
    emptyLabel = t('Belirtilmemiş'),
    schedule: WorkingSchedule = null,
): ReportGroup[] {
    const groups = new Map<string, { label: string; items: UserRequestResponse[] }>();
    for (const item of items) {
        const key = keyOf(item) || '';
        let group = groups.get(key);
        if (!group) {
            group = { label: (key && (labelOf(item) || '').trim()) || emptyLabel, items: [] };
            groups.set(key, group);
        }
        group.items.push(item);
    }

    const total = items.length;
    return [...groups.entries()]
        .map(([key, group]) => ({
            key,
            label: group.label,
            items: group.items,
            metrics: computeMetrics(group.items, schedule),
            share: percentOf(group.items.length, total) ?? 0,
        }))
        .sort((left, right) => right.items.length - left.items.length || left.label.localeCompare(right.label, 'tr'));
}

// Önceki dönemle eşlenmiş grup. Yalnız önceki dönemde talebi olan grup da (bu dönemde 0 talep) listeye girer.
// previousOpened: karşılaştırma kapalıysa null.
export interface ComparedGroup extends ReportGroup {
    previousItems: UserRequestResponse[];
    previousOpened: number | null;
}

export function withPreviousGroups(current: ReportGroup[], previous: ReportGroup[] | null): ComparedGroup[] {
    if (!previous) return current.map(group => ({ ...group, previousItems: [], previousOpened: null }));

    const previousByKey = new Map(previous.map(group => [group.key, group]));
    const compared: ComparedGroup[] = current.map(group => {
        const before = previousByKey.get(group.key);
        return { ...group, previousItems: before?.items ?? [], previousOpened: before?.items.length ?? 0 };
    });
    const currentKeys = new Set(current.map(group => group.key));
    for (const group of previous) {
        if (currentKeys.has(group.key)) continue;
        compared.push({
            key: group.key,
            label: group.label,
            items: [],
            metrics: computeMetrics([]),
            share: 0,
            previousItems: group.items,
            previousOpened: group.items.length,
        });
    }
    return compared;
}

// En sık görülen değerin adı (ör. şirketin en çok talep açtığı uygulama); yoksa boş
export function mostFrequentLabel(
    items: readonly UserRequestResponse[],
    labelOf: (item: UserRequestResponse) => string | null | undefined,
): string {
    const counts = new Map<string, number>();
    for (const item of items) {
        const label = (labelOf(item) || '').trim();
        if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    let best = '';
    let bestCount = 0;
    counts.forEach((count, label) => {
        if (count > bestCount) {
            best = label;
            bestCount = count;
        }
    });
    return best;
}

// ── Biçim ──
// Dakika cinsinden süreyi okunur yazar: "45 dk", "3,5 saat", "2,1 gün"
export function formatDuration(minutes?: number | null): string {
    if (minutes === null || minutes === undefined) return '-';
    if (minutes < 60) return t('{count} dk', { count: Math.max(1, Math.round(minutes)) });
    const hours = minutes / 60;
    if (hours < 24) return t('{count} saat', { count: hours.toLocaleString(appLocale(), { maximumFractionDigits: 1 }) });
    return t('{count} gün', { count: (hours / 24).toLocaleString(appLocale(), { maximumFractionDigits: 1 }) });
}

export function formatPercent(value: number | null | undefined): string {
    return value === null || value === undefined ? '-' : t('%{value}', { value });
}

export function formatRating(value?: number | null): string {
    return value === null || value === undefined ? '-' : value.toLocaleString(appLocale(), { maximumFractionDigits: 1 });
}

// ── Önceki dönemle karşılaştırma ──
// higher: artması iyi (tamamlanma oranı, memnuniyet); lower: azalması iyi (çözüm süresi); neutral: iyi / kötü değil
// (talep sayısı). Kötüleşme kırmızı gösterilir; artış ya da iyileşme gri kalır (tek vurgu rengi kuralı).
export type DeltaPolarity = 'higher' | 'lower' | 'neutral';

export interface ReportDelta {
    label: string;
    direction: 'up' | 'down' | 'same';
    worse: boolean;
}

function toDelta(diff: number, label: string, polarity: DeltaPolarity): ReportDelta {
    const direction = diff > 0 ? 'up' : diff < 0 ? 'down' : 'same';
    const worse = (polarity === 'higher' && diff < 0) || (polarity === 'lower' && diff > 0);
    return { label, direction, worse };
}

const signed = (value: string, diff: number) => (diff > 0 ? `+${value}` : diff < 0 ? `-${value}` : '±0');

// Adet: "+12 (%27)"; önceki dönem 0 ise yüzde yazılmaz
export function compareCount(current: number, previous: number | null | undefined, polarity: DeltaPolarity = 'neutral'): ReportDelta | null {
    if (previous === null || previous === undefined) return null;
    const diff = current - previous;
    const change = signed(String(Math.abs(diff)), diff);
    const label = previous > 0 && diff !== 0
        ? t('{change} (%{percent})', { change, percent: Math.abs(Math.round((diff / previous) * 100)) })
        : change;
    return toDelta(diff, label, polarity);
}

// Oran farkı yüzde puanı olarak: "+5 puan"
export function comparePercent(current: number | null, previous: number | null | undefined, polarity: DeltaPolarity): ReportDelta | null {
    if (current === null || previous === null || previous === undefined) return null;
    const diff = current - previous;
    return toDelta(diff, t('{change} puan', { change: signed(String(Math.abs(diff)), diff) }), polarity);
}

// Süre farkı: "-2,5 saat"
export function compareDuration(current: number | null | undefined, previous: number | null | undefined): ReportDelta | null {
    if (current === null || current === undefined || previous === null || previous === undefined) return null;
    const diff = current - previous;
    // Bir dakikadan küçük fark değişmedi sayılır
    if (Math.abs(diff) < 1) return toDelta(0, '±0', 'lower');
    return toDelta(diff, signed(formatDuration(Math.abs(diff)), diff), 'lower');
}

// Ondalıklı değer farkı (bir basamak): "+0,3"
export function compareDecimal(
    current: number | null | undefined,
    previous: number | null | undefined,
    polarity: DeltaPolarity,
): ReportDelta | null {
    if (current === null || current === undefined || previous === null || previous === undefined) return null;
    const diff = Math.round((current - previous) * 10) / 10;
    return toDelta(diff, signed(Math.abs(diff).toLocaleString(appLocale(), { maximumFractionDigits: 1 }), diff), polarity);
}

// Memnuniyet puanı farkı (artması iyi)
export function compareRating(current: number | null | undefined, previous: number | null | undefined): ReportDelta | null {
    return compareDecimal(current, previous, 'higher');
}

// ── Excel (CSV) ──
// Metrik kolonları; süreler Excel'de hesaplanabilsin diye saat cinsinden sayıdır. Başlıklar Türkçe tutulur, dosya
// yazılırken çevrilir (t(header))
export const METRICS_CSV_HEADERS = [
    'Açılan',
    'Pay (%)',
    'Tamamlanan',
    'Tamamlanma (%)',
    'Açık',
    'Hedef Süresi Aşan Açık',
    'İptal@@durum',
    'Ort. Çözüm (saat)',
    'Ortanca Çözüm (saat)',
    'Hedef Sürede Kapanan (%)',
    'Memnuniyet (5 üzerinden)',
    'Değerlendirme Sayısı',
];

export function metricsCsvCells(metrics: RequestMetrics, share: number | null): (string | number)[] {
    const hours = (minutes: number | null) =>
        minutes === null ? '' : (minutes / 60).toLocaleString(appLocale(), { maximumFractionDigits: 1, useGrouping: false });
    const rating = metrics.avgSatisfaction === null ? '' : metrics.avgSatisfaction.toLocaleString(appLocale(), { maximumFractionDigits: 2 });
    return [
        metrics.opened,
        share ?? '',
        metrics.completed,
        completionPercent(metrics) ?? '',
        metrics.open,
        metrics.overdueOpen,
        metrics.cancelled,
        hours(metrics.avgResolutionMinutes),
        hours(metrics.medianResolutionMinutes),
        withinTargetPercent(metrics) ?? '',
        rating,
        metrics.ratedCount,
    ];
}

// ── Gün ve saat ──
// Haftanın günleri Pazartesi'den başlar; day: Date.getDay() değeri (0 = Pazar). Adlar Türkçe tutulur, gösterilirken
// çevrilir (t(day.label))
export const REPORT_WEEKDAYS: { day: number; label: string; short: string }[] = [
    { day: 1, label: 'Pazartesi', short: 'Pzt' },
    { day: 2, label: 'Salı', short: 'Sal' },
    { day: 3, label: 'Çarşamba', short: 'Çar' },
    { day: 4, label: 'Perşembe', short: 'Per' },
    { day: 5, label: 'Cuma', short: 'Cum' },
    { day: 6, label: 'Cumartesi', short: 'Cmt' },
    { day: 0, label: 'Pazar', short: 'Paz' },
];

// Açılış zamanına göre [gün (REPORT_WEEKDAYS sırası)][saat 0-23] talep sayısı
export function weekdayHourMatrix(items: readonly UserRequestResponse[]): number[][] {
    const matrix = REPORT_WEEKDAYS.map(() => new Array<number>(24).fill(0));
    for (const item of items) {
        const time = toTime(requestOpenedDate(item));
        if (!time) continue;
        const date = new Date(time);
        matrix[(date.getDay() + 6) % 7][date.getHours()]++;
    }
    return matrix;
}

// "09:00 - 10:00"
export function hourRangeLabel(hour: number): string {
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${pad(hour)}:00 - ${pad((hour + 1) % 24)}:00`;
}

// ── Dönem dilimleri (trend) ──
// Kısa dönem günlük, 3 aya kadar haftalık (Pazartesi başlar), daha uzun dönem aylık dilimlenir. Etiketler gösterilirken
// çevrilir (t(TREND_GRANULARITY_LABELS[...]))
export type TrendGranularity = 'day' | 'week' | 'month';

export const TREND_GRANULARITY_LABELS: Record<TrendGranularity, string> = {
    day: 'Günlük',
    week: 'Haftalık',
    month: 'Aylık',
};

export function trendGranularity(range: ReportDateRange): TrendGranularity {
    const days = reportRangeDays(range);
    if (days <= 14) return 'day';
    return days <= 92 ? 'week' : 'month';
}

export interface TrendBucket {
    key: string;
    label: string;
    title: string;
}

export interface TrendAxis {
    granularity: TrendGranularity;
    buckets: TrendBucket[];
    // Tarihin düştüğü dilimin sırası; dönem dışındaysa -1
    indexOf(value?: string | null): number;
}

const NEXT_BOUNDARY: Record<TrendGranularity, (date: Date) => Date> = {
    day: date => new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1),
    week: date => new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7 - ((date.getDay() + 6) % 7)),
    month: date => new Date(date.getFullYear(), date.getMonth() + 1, 1),
};

export function buildTrendAxis(range: ReportDateRange, granularity = trendGranularity(range)): TrendAxis {
    const start = parseDateKey(range.startDate);
    const end = parseDateKey(range.endDate);
    const buckets: TrendBucket[] = [];
    const starts: number[] = [];
    if (!start || !end || end < start) return { granularity, buckets, indexOf: () => -1 };

    const dayLabel = (date: Date) => date.toLocaleDateString(appLocale(), { day: '2-digit', month: '2-digit' });
    for (let cursor = start; cursor <= end; cursor = NEXT_BOUNDARY[granularity](cursor)) {
        const next = NEXT_BOUNDARY[granularity](cursor);
        const last = new Date(Math.min(end.getTime(), new Date(next.getFullYear(), next.getMonth(), next.getDate() - 1).getTime()));
        starts.push(cursor.getTime());
        buckets.push(
            granularity === 'month'
                ? {
                    key: toDateKey(cursor),
                    label: cursor.toLocaleDateString(appLocale(), { month: 'short', year: '2-digit' }),
                    title: cursor.toLocaleDateString(appLocale(), { month: 'long', year: 'numeric' }),
                }
                : {
                    key: toDateKey(cursor),
                    label: dayLabel(cursor),
                    title: granularity === 'day' ? cursor.toLocaleDateString(appLocale()) : `${dayLabel(cursor)} - ${dayLabel(last)}`,
                },
        );
    }

    const endTime = end.getTime() + DAY_MS;
    const indexOf = (value?: string | null): number => {
        const time = toTime(value);
        if (!time || time < starts[0] || time >= endTime) return -1;
        let low = 0;
        let high = starts.length - 1;
        while (low < high) {
            const middle = Math.ceil((low + high) / 2);
            if (starts[middle] <= time) low = middle;
            else high = middle - 1;
        }
        return low;
    };
    return { granularity, buckets, indexOf };
}

// Dilim başına açılan talep sayısı
export function openedPerBucket(items: readonly UserRequestResponse[], axis: TrendAxis): number[] {
    const counts = new Array<number>(axis.buckets.length).fill(0);
    for (const item of items) {
        const index = axis.indexOf(requestOpenedDate(item));
        if (index >= 0) counts[index]++;
    }
    return counts;
}

// Dilim başına tamamlanan talep sayısı (dönemde açılıp dönem içinde tamamlananlar)
export function completedPerBucket(items: readonly UserRequestResponse[], axis: TrendAxis): number[] {
    const counts = new Array<number>(axis.buckets.length).fill(0);
    for (const item of items) {
        const index = axis.indexOf(requestCompletedDate(item));
        if (index >= 0) counts[index]++;
    }
    return counts;
}
