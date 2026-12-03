import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ReportFilters, ReportFilterValue } from '@app/components/report-filters/report-filters';
import { ReportDeltaLabel, ReportPager, ReportSortHeader } from '@app/components/report-parts/report-parts';
import { ApiKeysService } from '@core/services/api-keys.service';
import { ApiUsageResponse } from '@core/models/api-key/api-key.models';
import { downloadCsv } from '@/app/utils/csv-export';
import { describeHttpError } from '@/app/utils/feedback';
import { formatReportDate, previousReportRange } from '@/app/utils/report-period';
import { ReportTable } from '@/app/utils/report-table';
import { buildTrendAxis, compareCount, ReportDelta, TREND_GRANULARITY_LABELS } from '@/app/utils/request-reports';
import { t } from '@core/i18n/translate';
import { appLocale } from '@core/i18n/language';
import { TranslatePipe } from '@core/i18n/translate.pipe';

interface UsageTotals {
    requests: number;
    errors: number;
    rejected: number;
}

interface KeyRow extends UsageTotals {
    key: string;
    name: string;
    // Boşsa anahtar tüm şirketlerin taleplerini görür
    companyId: string | null;
    companyName: string;
}

interface UsageKpi {
    label: string;
    value: string;
    note: string;
    delta: ReportDelta | null;
    deltaTitle: string;
}

interface UsageBar {
    key: string;
    label: string;
    title: string;
    height: number;
}

/** API Kullanımı: geliştirici API'sine gelen istekler, anahtarlara ve günlere göre (yalnız yönetici). */
@Component({
    selector: 'app-api-usage-report',
    imports: [FormsModule, RouterLink, ReportFilters, ReportPager, ReportSortHeader, ReportDeltaLabel, TranslatePipe],
    templateUrl: './api-usage-report.html',
})
export class ApiUsageReportPage {
    readonly table = new ReportTable<KeyRow>({
        searchText: row => `${row.name} ${row.companyName}`,
        defaultSort: 'requests',
        sorters: {
            name: row => row.name,
            company: row => row.companyName,
            requests: row => row.requests,
            errors: row => row.errors,
            rejected: row => row.rejected,
        },
    });

    filter: ReportFilterValue | null = null;
    items: ApiUsageResponse[] = [];
    loading = false;
    loaded = false;
    loadError = '';
    filtersExpanded = true;

    kpis: UsageKpi[] = [];
    bars: UsageBar[] = [];
    trendNote = '';

    private loadSeq = 0;

    constructor(private readonly service: ApiKeysService) {}

    get periodText(): string {
        return this.filter ? `${formatReportDate(this.filter.startDate)} - ${formatReportDate(this.filter.endDate)}` : '';
    }

    async onSearch(filter: ReportFilterValue): Promise<void> {
        const seq = ++this.loadSeq;
        const previousRange = filter.compare ? previousReportRange(filter.period, filter) : null;
        this.filter = filter;
        this.loading = true;
        this.loadError = '';
        try {
            // Önceki dönem alınamazsa rapor yine açılır, yalnız karşılaştırma düşer
            const [items, previous] = await Promise.all([
                this.service.getUsage(filter),
                previousRange ? this.service.getUsage(previousRange).catch(() => null) : Promise.resolve(null),
            ]);
            if (seq !== this.loadSeq) return;
            this.items = items;
            this.loaded = true;
            this.filtersExpanded = !items.length;
            this.buildKpis(sumUsage(items), previous && sumUsage(previous));
            this.buildTrend(filter);
            this.buildTable();
        } catch (err) {
            if (seq !== this.loadSeq) return;
            this.items = [];
            this.loaded = false;
            this.loadError = describeHttpError(err) || t('API kullanımı alınamadı.');
            this.filtersExpanded = true;
        } finally {
            if (seq === this.loadSeq) this.loading = false;
        }
    }

    retry(): void {
        if (this.filter) this.onSearch(this.filter);
    }

    exportCsv(): void {
        if (!this.filter) return;
        downloadCsv(
            `api-kullanimi_${this.filter.startDate}_${this.filter.endDate}`,
            [t('Anahtar'), t('Kapsam'), t('İstek Sayısı'), t('Hata Dönen'), t('Sınıra Takılan')],
            this.table.filteredItems.map(row => [row.name, row.companyName, row.requests, row.errors, row.rejected]),
        );
    }

    private buildKpis(current: UsageTotals, previous: UsageTotals | null): void {
        const kpi = (label: string, note: string, key: keyof UsageTotals, polarity: 'neutral' | 'lower'): UsageKpi => ({
            label,
            note,
            value: current[key].toLocaleString(appLocale()),
            delta: previous && compareCount(current[key], previous[key], polarity),
            deltaTitle: previous ? t('Önceki dönem: {value}', { value: previous[key].toLocaleString(appLocale()) }) : '',
        });
        this.kpis = [
            kpi(t('İstek Sayısı'), this.periodText, 'requests', 'neutral'),
            kpi(t('Hata Dönen'), t('İşlenen isteklerden'), 'errors', 'lower'),
            kpi(t('Sınıra Takılan'), t('İşlenmedi, istek sayısına girmez'), 'rejected', 'lower'),
        ];
    }

    private buildTrend(filter: ReportFilterValue): void {
        const axis = buildTrendAxis(filter);
        const counts = new Array<number>(axis.buckets.length).fill(0);
        for (const item of this.items) {
            // Saat yazılmazsa gün UTC okunur ve UTC'nin gerisindeki saat dilimlerinde bir gün kayar
            const index = axis.indexOf(`${item.day}T00:00:00`);
            if (index >= 0) counts[index] += item.requestCount;
        }
        const max = Math.max(1, ...counts);
        const labelEvery = Math.max(1, Math.ceil(axis.buckets.length / 12));
        this.bars = axis.buckets.map((bucket, index) => ({
            key: bucket.key,
            label: index % labelEvery === 0 ? bucket.label : '',
            title: `${bucket.title}: ${t('{count} istek', { count: counts[index] })}`,
            height: counts[index] ? Math.max(3, Math.round((counts[index] / max) * 100)) : 0,
        }));
        this.trendNote = t(TREND_GRANULARITY_LABELS[axis.granularity]);
    }

    private buildTable(): void {
        const byKey = new Map<string, ApiUsageResponse[]>();
        for (const item of this.items) byKey.set(item.apiKeyId, [...(byKey.get(item.apiKeyId) ?? []), item]);
        this.table.setRows(
            [...byKey].map(([key, usages]) => ({
                key,
                name: usages[0].keyName,
                companyId: usages[0].companyId ?? null,
                companyName: usages[0].companyName || t('Tüm şirketler'),
                ...sumUsage(usages),
            })),
        );
    }
}

function sumUsage(items: readonly ApiUsageResponse[]): UsageTotals {
    return items.reduce(
        (total, item) => ({
            requests: total.requests + item.requestCount,
            errors: total.errors + item.errorCount,
            rejected: total.rejected + item.rejectedCount,
        }),
        { requests: 0, errors: 0, rejected: 0 },
    );
}
