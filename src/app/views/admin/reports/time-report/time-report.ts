import { Component, OnInit } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ReportFilters } from '@app/components/report-filters/report-filters';
import { MatrixAxisItem, ReportMatrix, ReportStatus } from '@app/components/report-parts/report-parts';
import { WorkingHoursService } from '@core/services/working-hours.service';
import { WorkingHourDay } from '@core/models/working-hour/working-hour.models';
import { UserRequestResponse } from '@core/models/user-request/user-request.models';
import { downloadCsv } from '@/app/utils/csv-export';
import { isWithinWorkingDays } from '@/app/utils/working-hours';
import { reportRangeDays } from '@/app/utils/report-period';
import { toTime } from '@/app/utils/support-request.utils';
import {
    buildTrendAxis,
    completedPerBucket,
    computeMetrics,
    hourRangeLabel,
    openedPerBucket,
    percentOf,
    REPORT_WEEKDAYS,
    RequestMetrics,
    TREND_GRANULARITY_LABELS,
    weekdayHourMatrix,
    withinTargetPercent,
} from '@/app/utils/request-reports';
import { RequestReportPage } from '../request-report-page';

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
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const pad = (value: number) => String(value).padStart(2, '0');

// Saat ve gün yoğunluğu: dönemde açılan talepler hangi gün / saatte geliyor, mesai dışında ne kadar talep açılıyor,
// dönem içinde açılan ve tamamlanan sayısı nasıl değişiyor (yalnız yönetici).
@Component({
    selector: 'app-time-report',
    imports: [NgTemplateOutlet, ReportFilters, ReportStatus, ReportMatrix],
    templateUrl: './time-report.html',
})
export class TimeReportPage extends RequestReportPage implements OnInit {
    readonly heatColumns: MatrixAxisItem[] = HOURS.map(hour => ({ key: String(hour), label: pad(hour), title: hourRangeLabel(hour) }));
    readonly heatRows: MatrixAxisItem[] = REPORT_WEEKDAYS.map(day => ({ key: String(day.day), label: day.label }));

    heatValues: number[][] = [];
    kpis: TimeKpi[] = [];
    hourBars: ColumnBar[] = [];
    hourMax = 1;
    weekdays: WeekdayRow[] = [];
    trendBars: ColumnBar[] = [];
    trendMax = 1;
    trendNote = '';
    hourRows: HourRow[] = [];

    // Mesai Saatleri tanımlıysa günleri; tanımlı değilse ya da alınamazsa null (mesai dışı kartı gösterilmez)
    private workingDays: WorkingHourDay[] | null = null;

    constructor(private readonly workingHoursService: WorkingHoursService) {
        super();
    }

    async ngOnInit(): Promise<void> {
        try {
            const response = await this.workingHoursService.get();
            this.workingDays = response?.data?.isDefined ? response.data.days : null;
        } catch {
            this.workingDays = null;
        }
        if (this.loaded) this.buildKpis();
    }

    protected recompute(): void {
        const matrix = weekdayHourMatrix(this.items);
        this.heatValues = matrix;
        this.buildHours();
        this.buildWeekdays(matrix);
        this.buildTrend();
        this.buildKpis();
    }

    private buildHours(): void {
        const byHour = HOURS.map(() => [] as UserRequestResponse[]);
        for (const item of this.items) {
            const time = toTime(item.createdDate);
            if (time) byHour[new Date(time).getHours()].push(item);
        }
        this.hourRows = HOURS.map(hour => ({
            hour,
            label: hourRangeLabel(hour),
            share: percentOf(byHour[hour].length, this.items.length) ?? 0,
            metrics: computeMetrics(byHour[hour]),
        }));
        this.hourBars = this.hourRows.map(row => ({
            key: String(row.hour),
            label: pad(row.hour),
            title: `${row.label} · ${row.metrics.opened} talep`,
            showLabel: row.hour % 3 === 0,
            values: [row.metrics.opened],
        }));
        this.hourMax = Math.max(1, ...this.hourRows.map(row => row.metrics.opened));
    }

    private buildWeekdays(matrix: number[][]): void {
        const total = this.items.length;
        this.weekdays = REPORT_WEEKDAYS.map((day, index) => {
            const count = matrix[index].reduce((sum, value) => sum + value, 0);
            return { label: day.label, count, percent: percentOf(count, total) ?? 0 };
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
            title: `${bucket.title} · Açılan: ${opened[index]} · Tamamlanan: ${completed[index]}`,
            showLabel: index % labelEvery === 0 || index === axis.buckets.length - 1,
            values: [opened[index], completed[index]],
        }));
        this.trendMax = Math.max(1, ...opened, ...completed);
        this.trendNote = TREND_GRANULARITY_LABELS[axis.granularity];
    }

    private buildKpis(): void {
        const total = this.items.length;
        const days = this.filter ? Math.max(1, reportRangeDays(this.filter)) : 1;
        const busiestHour = this.hourRows.reduce((best, row) => (row.metrics.opened > best.metrics.opened ? row : best), this.hourRows[0]);
        const busiestDay = this.weekdays.reduce((best, row) => (row.count > best.count ? row : best), this.weekdays[0]);
        const weekend = this.weekdays.slice(5).reduce((sum, row) => sum + row.count, 0);

        this.kpis = [
            { label: 'Açılan Talep', value: String(total), note: this.periodText },
            {
                label: 'Günlük Ortalama',
                value: (total / days).toLocaleString('tr-TR', { maximumFractionDigits: 1 }),
                note: `${days} gün`,
            },
            {
                label: 'En Yoğun Saat',
                value: busiestHour?.metrics.opened ? `${pad(busiestHour.hour)}:00` : '-',
                note: busiestHour?.metrics.opened ? `${busiestHour.label} · ${busiestHour.metrics.opened} talep` : '',
            },
            {
                label: 'En Yoğun Gün',
                value: busiestDay?.count ? busiestDay.label : '-',
                note: busiestDay?.count ? `${busiestDay.count} talep · %${busiestDay.percent}` : '',
            },
            { label: 'Hafta Sonu Açılan', value: String(weekend), note: `%${percentOf(weekend, total) ?? 0}` },
        ];

        const workingDays = this.workingDays;
        if (workingDays) {
            const outside = this.items.filter(item => {
                const time = toTime(item.createdDate);
                return time && !isWithinWorkingDays(new Date(time), workingDays);
            }).length;
            this.kpis.push({ label: 'Mesai Dışında Açılan', value: String(outside), note: `%${percentOf(outside, total) ?? 0} · Mesai Saatleri'ne göre` });
        }
    }

    barHeight(value: number, max: number): number {
        if (value <= 0) return 0;
        return Math.max(3, Math.round((value / max) * 100));
    }

    withinTarget(metrics: RequestMetrics): string {
        return this.formatPercent(withinTargetPercent(metrics));
    }

    // Gün × saat tablosu: her gün bir satır, saatler kolon; altında saat başına ayrıntı
    exportCsv(): void {
        if (!this.items.length) return;
        const heatRows = REPORT_WEEKDAYS.map((day, index) => [
            day.label,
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
                : (row.metrics.avgResolutionMinutes / 60).toLocaleString('tr-TR', { maximumFractionDigits: 1, useGrouping: false }),
            withinTargetPercent(row.metrics) ?? '',
        ]);
        downloadCsv(this.exportFileName('saat-gun-raporu'), ['Gün', ...HOURS.map(hour => `${pad(hour)}:00`), 'Toplam'], [
            ...heatRows,
            [],
            ['Saat', 'Açılan', 'Pay (%)', 'Tamamlanan', 'Ort. Çözüm (saat)', 'Hedef Sürede Kapanan (%)'],
            ...hourRows,
        ]);
    }
}
