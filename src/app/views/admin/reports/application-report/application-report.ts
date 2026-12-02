import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ReportFilters } from '@app/components/report-filters/report-filters';
import {
    MatrixAxisItem,
    ReportDeltaLabel,
    ReportMatrix,
    ReportPager,
    ReportSortHeader,
    ReportStatus,
    ReportSummary,
} from '@app/components/report-parts/report-parts';
import { RowActions } from '@app/components/row-actions/row-actions';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';
import { ReportTable } from '@/app/utils/report-table';
import { downloadCsv } from '@/app/utils/csv-export';
import {
    buildTrendAxis,
    ComparedGroup,
    completionPercent,
    groupRequests,
    METRICS_CSV_HEADERS,
    metricsCsvCells,
    mostFrequentLabel,
    openedPerBucket,
    ReportDelta,
    ReportGroup,
    RequestMetrics,
    TREND_GRANULARITY_LABELS,
    withinTargetPercent,
} from '@/app/utils/request-reports';
import { RequestReportPage } from '../request-report-page';

interface AreaRow {
    key: string;
    areaId: string | null;
    label: string;
    metrics: RequestMetrics;
    // Uygulamanın talepleri içindeki payı (%)
    share: number;
}

interface ApplicationRow {
    key: string;
    applicationId: string | null;
    label: string;
    metrics: RequestMetrics;
    share: number;
    topCategory: string;
    // Hata alanı seçilmiş talebi olan uygulamada alanlara göre kırılım; yoksa boş
    areas: AreaRow[];
    // Önceki dönemde açılan talep ve değişim (karşılaştırma kapalıysa null)
    previousOpened: number | null;
    change: ReportDelta | null;
}

// Uygulama × kategori tablosunda gösterilen kategori ve dönem tablosunda gösterilen uygulama sayısı; gerisi "Diğer"
const MATRIX_TOP_CATEGORIES = 6;
const MATRIX_TOP_APPLICATIONS = 10;

// Uygulama bazlı rapor: dönemde açılan taleplerin uygulamalara (ve hata alanlarına) göre sayısı ve çözüm performansı,
// uygulama × kategori dağılımı ve uygulamaların dönem içindeki talep sayısı (yalnız yönetici).
@Component({
    selector: 'app-application-report',
    imports: [
        FormsModule,
        RouterLink,
        ReportFilters,
        ReportSummary,
        ReportStatus,
        ReportPager,
        ReportSortHeader,
        ReportMatrix,
        ReportDeltaLabel,
        RowActions,
        TranslatePipe,
    ],
    templateUrl: './application-report.html',
})
export class ApplicationReportPage extends RequestReportPage {
    readonly table = new ReportTable<ApplicationRow>({
        searchText: row => [row.label, ...row.areas.map(area => area.label)].join(' '),
        defaultSort: 'opened',
        sorters: {
            label: row => row.label,
            opened: row => row.metrics.opened,
            change: row => (row.previousOpened === null ? null : row.metrics.opened - row.previousOpened),
            completed: row => row.metrics.completed,
            open: row => row.metrics.open,
            overdue: row => row.metrics.overdueOpen,
            resolution: row => row.metrics.avgResolutionMinutes,
            target: row => withinTargetPercent(row.metrics),
            satisfaction: row => row.metrics.avgSatisfaction,
        },
    });

    // Hata alanları açılmış uygulamalar
    expandedKeys = new Set<string>();

    categoryRows: MatrixAxisItem[] = [];
    categoryColumns: MatrixAxisItem[] = [];
    categoryValues: number[][] = [];

    trendNote = '';
    trendRows: MatrixAxisItem[] = [];
    trendColumns: MatrixAxisItem[] = [];
    trendValues: number[][] = [];

    protected recompute(): void {
        const compared = this.groupWithPrevious(item => item.applicationId, item => item.applicationName, t('Uygulaması belirtilmemiş'));
        // Tablolar yalnız bu dönemde talebi olan uygulamaları gösterir; ana tabloda önceki dönemdekiler de vardır
        const groups = compared.filter(group => group.items.length);
        this.expandedKeys = new Set<string>();
        this.table.setRows(compared.map(group => this.toRow(group)));
        this.buildCategoryMatrix(groups);
        this.buildTrend(groups);
    }

    private toRow(group: ComparedGroup): ApplicationRow {
        const hasAreas = group.items.some(item => item.applicationAreaId);
        const areas = hasAreas
            ? groupRequests(group.items, item => item.applicationAreaId, item => item.applicationAreaName, t('Hata alanı seçilmemiş'), this.workingDays).map(area => ({
                key: area.key,
                areaId: area.key || null,
                label: area.label,
                metrics: area.metrics,
                share: area.share,
            }))
            : [];
        return {
            key: group.key,
            applicationId: group.key || null,
            label: group.label,
            metrics: group.metrics,
            share: group.share,
            topCategory: mostFrequentLabel(group.items, item => item.categoryName),
            areas,
            previousOpened: group.previousOpened,
            change: this.openedChange(group.metrics.opened, group.previousOpened),
        };
    }

    // Satırlar uygulamalar, kolonlar en sık kategoriler (gerisi "Diğer")
    private buildCategoryMatrix(groups: ReportGroup[]): void {
        const categories = groupRequests(this.items, item => item.categoryId, item => item.categoryName, t('Kategorisi belirtilmemiş'), this.workingDays);
        const topCategories = categories.slice(0, MATRIX_TOP_CATEGORIES);
        const hasOther = categories.length > MATRIX_TOP_CATEGORIES;
        const columnOf = new Map(topCategories.map((category, index) => [category.key, index]));

        this.categoryColumns = topCategories.map(category => ({ key: category.key || '__yok', label: category.label }));
        if (hasOther) this.categoryColumns.push({ key: '__diger', label: t('Diğer') });

        this.categoryRows = groups.map(group => this.applicationAxisItem(group));
        this.categoryValues = groups.map(group => {
            const counts = new Array<number>(this.categoryColumns.length).fill(0);
            for (const item of group.items) {
                counts[columnOf.get(item.categoryId || '') ?? this.categoryColumns.length - 1]++;
            }
            return counts;
        });
    }

    // Satırlar en çok talebi olan uygulamalar, kolonlar dönem dilimleri
    private buildTrend(groups: ReportGroup[]): void {
        if (!this.filter || !groups.length) {
            this.trendRows = [];
            this.trendColumns = [];
            this.trendValues = [];
            return;
        }
        const axis = buildTrendAxis(this.filter);
        const top = groups.slice(0, MATRIX_TOP_APPLICATIONS);
        const rest = groups.slice(MATRIX_TOP_APPLICATIONS);

        this.trendColumns = axis.buckets.map(bucket => ({ key: bucket.key, label: bucket.label, title: bucket.title }));
        this.trendRows = top.map(group => this.applicationAxisItem(group));
        this.trendValues = top.map(group => openedPerBucket(group.items, axis));
        if (rest.length) {
            this.trendRows.push({ key: '__diger', label: t('Diğer {count} uygulama', { count: rest.length }), muted: true });
            this.trendValues.push(openedPerBucket(rest.flatMap(group => group.items), axis));
        }
        this.trendNote = `${t(TREND_GRANULARITY_LABELS[axis.granularity])} · ${t('en çok talep açılan {count} uygulama', { count: top.length })}`;
    }

    private applicationAxisItem(group: ReportGroup): MatrixAxisItem {
        return { key: group.key || '__yok', label: group.label, muted: !group.key };
    }

    isExpanded(row: ApplicationRow): boolean {
        return this.expandedKeys.has(row.key);
    }

    toggleAreas(row: ApplicationRow): void {
        if (this.expandedKeys.has(row.key)) this.expandedKeys.delete(row.key);
        else this.expandedKeys.add(row.key);
    }

    completion(metrics: RequestMetrics): string {
        return this.formatPercent(completionPercent(metrics));
    }

    // Uygulama satırının altında hata alanı satırları da yazılır
    exportCsv(): void {
        const rows = this.table.filteredItems;
        if (!rows.length) return;
        downloadCsv(
            this.exportFileName('uygulama-raporu'),
            [t('Uygulama'), t('Hata Alanı'), ...METRICS_CSV_HEADERS.map(header => t(header)), ...this.changeCsvHeaders, t('En Sık Kategori')],
            rows.flatMap(row => [
                [
                    row.label,
                    t('Tümü'),
                    ...metricsCsvCells(row.metrics, row.share),
                    ...this.changeCsvCells(row.previousOpened, row.change),
                    row.topCategory,
                ],
                ...row.areas.map(area => [
                    row.label,
                    area.label,
                    ...metricsCsvCells(area.metrics, area.share),
                    ...this.changeCsvCells(null, null),
                    '',
                ]),
            ]),
        );
    }
}
