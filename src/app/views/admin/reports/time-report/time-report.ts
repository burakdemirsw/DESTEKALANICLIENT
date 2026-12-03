import { Component } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ReportFilters } from '@app/components/report-filters/report-filters';
import { MatrixAxisItem, ReportDeltaLabel, ReportMatrix, ReportStatus } from '@app/components/report-parts/report-parts';
import { UserRequestResponse } from '@core/models/user-request/user-request.models';
import { downloadCsv } from '@/app/utils/csv-export';
import { isWithinWorkingDays } from '@/app/utils/working-hours';
import { ReportDateRange, reportRangeDays } from '@/app/utils/report-period';
import { requestOpenedDate, toTime } from '@/app/utils/support-request.utils';
import {
    buildTrendAxis,
    compareCount,
    compareDecimal,
    completedPerBucket,
    computeMetrics,
    hourRangeLabel,
    openedPerBucket,
    percentOf,
    REPORT_WEEKDAYS,
    ReportDelta,
    RequestMetrics,
    TREND_GRANULARITY_LABELS,
    weekdayHourMatrix,
    withinTargetPercent,
} from '@/app/utils/request-reports';
import { RequestReportPage } from '../request-report-page';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';
import { appLocale } from '@core/i18n/language';

interface ColumnBar {
    key: string;
    label: string;
    title: string;
    showLabel: boolean;
    values: number[];
}

interface HourRow {
    hour: number;
    label: string;
    share: number;
    metrics: RequestMetrics;
}

interface WeekdayRow {
    label: string;
    count: number;
    percent: number;
}

interface TimeKpi {
    label: string;
    value: string;
    note: string;
    // Önceki döneme göre değişim (sayılarda) ya da önceki dönemin değeri (en yoğun saat / gün)
    delta?: ReportDelta | null;
    deltaTitle?: string;
    previousNote?: string;
}

// Bir dönemin saat / gün özeti (KPI'lar ve önceki dönemle karşılaştırma)
interface TimeStats {
    total: number;
    days: number;
    busiestHour: number | null;
    busiestHourCount: number;
    busiestDay: string | null;
    busiestDayCount: number;
    weekend: number;
    // Mesai Saatleri tanımlı değilse null
    outside: number | null;
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const pad = (value: number) => String(value).padStart(2, '0');

// Saat ve gün yoğunluğu: dönemde açılan talepler hangi gün / saatte geliyor, mesai dışında ne kadar talep açılıyor,
// dönem içinde açılan ve tamamlanan sayısı nasıl değişiyor; karşılaştırma açıksa önceki dönemle farklar (yalnız yönetici).
@Component({
    selector: 'app-time-report',
    imports: [NgTemplateOutlet, ReportFilters, ReportStatus, ReportMatrix, ReportDeltaLabel, TranslatePipe],
    templateUrl: './time-report.html',
})
export class TimeReportPage extends RequestReportPage {
    readonly heatColumns: MatrixAxisItem[] = HOURS.map(hour => ({ key: String(hour), label: pad(hour), title: hourRangeLabel(hour) }));
    readonly heatRows: MatrixAxisItem[] = REPORT_WEEKDAYS.map(day => ({ key: String(day.day), label: t(day.label) }));

    heatValues: number[][] = [];
    kpis: TimeKpi[] = [];
    hourBars: ColumnBar[] = [];
    hourMax = 1;
    weekdays: WeekdayRow[] = [];
    trendBars: ColumnBar[] = [];
    trendMax = 1;
    trendNote = '';
    hourRows: HourRow[] = [];

    // Mesai Saatleri (workingDays) sayfa tabanında alınır: tanımlı değilse mesai dışı kartı gösterilmez, çözüm süreleri
    // takvim süresi olur

    protected recompute(): void {
        const matrix = weekdayHourMatrix(this.items);
        this.heatValues = matrix;
        this.buildHours();
        this.buildWeekdays(matrix);
        this.buildTrend();
        this.buildKpis();
    }

    // Saate göre sütunlar; karşılaştırma açıksa her saatte önceki dönemin sütunu da (gri) yer alır
    private buildHours(): void {
        const byHour = this.splitByHour(this.items);
        const previousByHour = this.previousItems ? this.splitByHour(this.previousItems).map(items => items.length) : null;

        this.hourRows = HOURS.map(hour => ({
            hour,
            label: hourRangeLabel(hour),
            share: percentOf(byHour[hour].length, this.items.length) ?? 0,
            metrics: computeMetrics(byHour[hour], this.workingDays),
        }));
        this.hourBars = this.hourRows.map(row => {
            const previous = previousByHour?.[row.hour];
            return {
                key: String(row.hour),
                label: pad(row.hour),
                title: `${row.label} · ${t('Bu dönem: {value}', { value: row.metrics.opened })}${previous === undefined ? '' : ` · ${t('Önceki dönem: {value}', { value: previous })}`}`,
                showLabel: row.hour % 3 === 0,
                values: previous === undefined ? [row.metrics.opened] : [row.metrics.opened, previous],
            };
        });
        this.hourMax = Math.max(1, ...this.hourBars.flatMap(bar => bar.values));
    }

    private splitByHour(items: UserRequestResponse[]): UserRequestResponse[][] {
        const byHour = HOURS.map(() => [] as UserRequestResponse[]);
        for (const item of items) {
            const time = toTime(requestOpenedDate(item));
            if (time) byHour[new Date(time).getHours()].push(item);
        }
        return byHour;
    }

    private buildWeekdays(matrix: number[][]): void {
        const total = this.items.length;
        this.weekdays = REPORT_WEEKDAYS.map((day, index) => {
            const count = matrix[index].reduce((sum, value) => sum + value, 0);
            return { label: t(day.label), count, percent: percentOf(count, total) ?? 0 };
        });
    }

    private buildTrend(): void {
        if (!this.filter) {
            this.trendBars = [];
            return;
        }
        const axis = buildTrendAxis(this.filter);
        const opened = openedPerBucket(this.items, axis);
        const completed = completedPerBucket(this.items, axis);
        const labelEvery = Math.max(1, Math.ceil(axis.buckets.length / 12));
        this.trendBars = axis.buckets.map((bucket, index) => ({
            key: bucket.key,
            label: bucket.label,
            title: `${bucket.title} · ${t('Açılan: {count}', { count: opened[index] })} · ${t('Tamamlanan: {count}', { count: completed[index] })}`,
            showLabel: index % labelEvery === 0 || index === axis.buckets.length - 1,
            values: [opened[index], completed[index]],
        }));
        this.trendMax = Math.max(1, ...opened, ...completed);
        this.trendNote = t(TREND_GRANULARITY_LABELS[axis.granularity]);
    }

    private statsOf(items: UserRequestResponse[], range: ReportDateRange): TimeStats {
        const matrix = weekdayHourMatrix(items);
        const hourTotals = HOURS.map(hour => matrix.reduce((sum, row) => sum + row[hour], 0));
        const dayTotals = matrix.map(row => row.reduce((sum, value) => sum + value, 0));
        const busiestHour = hourTotals.indexOf(Math.max(...hourTotals));
        const busiestDay = dayTotals.indexOf(Math.max(...dayTotals));
        const workingDays = this.workingDays;

        return {
            total: items.length,
            days: Math.max(1, reportRangeDays(range)),
            busiestHour: items.length ? busiestHour : null,
            busiestHourCount: items.length ? hourTotals[busiestHour] : 0,
            busiestDay: items.length ? t(REPORT_WEEKDAYS[busiestDay].label) : null,
            busiestDayCount: items.length ? dayTotals[busiestDay] : 0,
            // Cumartesi ve Pazar (REPORT_WEEKDAYS'in son iki günü)
            weekend: dayTotals[5] + dayTotals[6],
            outside: workingDays
                ? items.filter(item => {
                    const time = toTime(requestOpenedDate(item));
                    return time && !isWithinWorkingDays(new Date(time), workingDays);
                }).length
                : null,
        };
    }

    private buildKpis(): void {
        if (!this.filter) {
            this.kpis = [];
            return;
        }
        const current = this.statsOf(this.items, this.filter);
        const previous = this.previousItems && this.previousRange ? this.statsOf(this.previousItems, this.previousRange) : null;
        const previousTitle = (value: string) => t('Önceki dönem ({range}): {value}', { range: this.previousText, value });
        const hourText = (hour: number | null) => (hour === null ? '-' : `${pad(hour)}:00`);
        const average = (stats: TimeStats) => stats.total / stats.days;
        const formatAverage = (value: number) => value.toLocaleString(appLocale(), { maximumFractionDigits: 1 });

        this.kpis = [
            {
                label: t('Açılan Talep'),
                value: String(current.total),
                note: this.periodText,
                delta: previous && compareCount(current.total, previous.total),
                deltaTitle: previous ? previousTitle(t('{count} talep', { count: previous.total })) : '',
            },
            {
                label: t('Günlük Ortalama'),
                value: formatAverage(average(current)),
                note: t('{count} gün', { count: current.days }),
                delta: previous && compareDecimal(average(current), average(previous), 'neutral'),
                deltaTitle: previous ? previousTitle(t('{count} talep / gün', { count: formatAverage(average(previous)) })) : '',
            },
            {
                label: t('En Yoğun Saat'),
                value: hourText(current.busiestHour),
                note: current.busiestHour === null ? '' : `${hourRangeLabel(current.busiestHour)} · ${t('{count} talep', { count: current.busiestHourCount })}`,
                previousNote: previous ? t('Önceki dönem: {value}', { value: hourText(previous.busiestHour) }) : '',
            },
            {
                label: t('En Yoğun Gün'),
                value: current.busiestDay ?? '-',
                note: current.busiestDay
                    ? `${t('{count} talep', { count: current.busiestDayCount })} · ${this.formatPercent(percentOf(current.busiestDayCount, current.total) ?? 0)}`
                    : '',
                previousNote: previous ? t('Önceki dönem: {value}', { value: previous.busiestDay ?? '-' }) : '',
            },
            {
                label: t('Hafta Sonu Açılan'),
                value: String(current.weekend),
                note: this.formatPercent(percentOf(current.weekend, current.total) ?? 0),
                delta: previous && compareCount(current.weekend, previous.weekend),
                deltaTitle: previous ? previousTitle(t('{count} talep', { count: previous.weekend })) : '',
            },
        ];

        if (current.outside !== null) {
            this.kpis.push({
                label: t('Mesai Dışında Açılan'),
                value: String(current.outside),
                note: `${this.formatPercent(percentOf(current.outside, current.total) ?? 0)} · ${t('Mesai Saatleri\'ne göre')}`,
                delta: previous && compareCount(current.outside, previous.outside),
                deltaTitle: previous ? previousTitle(t('{count} talep', { count: previous.outside })) : '',
            });
        }
    }

    barHeight(value: number, max: number): number {
        if (value <= 0) return 0;
        return Math.max(3, Math.round((value / max) * 100));
    }

    withinTarget(metrics: RequestMetrics): string {
        return this.formatPercent(withinTargetPercent(metrics));
    }

    // Gün × saat tablosu: her gün bir satır, saatler kolon; altında saat başına ayrıntı (karşılaştırmada önceki dönemle)
    exportCsv(): void {
        if (!this.items.length) return;
        const previousByHour = this.previousItems ? this.splitByHour(this.previousItems).map(items => items.length) : null;
        const heatRows = REPORT_WEEKDAYS.map((day, index) => [
            t(day.label),
            ...this.heatValues[index],
            this.heatValues[index].reduce((sum, value) => sum + value, 0),
        ]);
        const hourRows = this.hourRows.map(row => [
            row.label,
            row.metrics.opened,
            row.share,
            row.metrics.completed,
            row.metrics.avgResolutionMinutes === null
                ? ''
                : (row.metrics.avgResolutionMinutes / 60).toLocaleString(appLocale(), { maximumFractionDigits: 1, useGrouping: false }),
            withinTargetPercent(row.metrics) ?? '',
            ...(previousByHour ? [previousByHour[row.hour]] : []),
        ]);
        downloadCsv(this.exportFileName('saat-gun-raporu'), [t('Gün'), ...HOURS.map(hour => `${pad(hour)}:00`), t('Toplam')], [
            ...heatRows,
            [],
            [
                t('Saat'),
                t('Açılan'),
                t('Pay (%)'),
                t('Tamamlanan'),
                t('Ort. Çözüm (saat)'),
                t('Hedef Sürede Kapanan (%)'),
                ...(previousByHour ? [t('Önceki Dönem Açılan')] : []),
            ],
            ...hourRows,
        ]);
    }
}
