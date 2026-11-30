import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ReportFilters } from '@app/components/report-filters/report-filters';
import {
    MatrixAxisItem,
    ReportMatrix,
    ReportPager,
    ReportSortHeader,
    ReportStatus,
    ReportSummary,
} from '@app/components/report-parts/report-parts';
import { RowActions } from '@app/components/row-actions/row-actions';
import { ReportTable } from '@/app/utils/report-table';
import { downloadCsv } from '@/app/utils/csv-export';
import {
    buildTrendAxis,
    completionPercent,
    groupRequests,
    METRICS_CSV_HEADERS,
    metricsCsvCells,
    mostFrequentLabel,
    openedPerBucket,
    ReportGroup,
    RequestMetrics,
    TREND_GRANULARITY_LABELS,
    withinTargetPercent,
} from '@/app/utils/request-reports';
import { RequestReportPage } from '../request-report-page';

interface CompanyRow {
    key: string;
    // Şirket detayı ve talep listesi bağlantısı için; eski kayıtlarda boş olabilir
    companyId: string | null;
    label: string;
    metrics: RequestMetrics;
    share: number;
    topApplication: string;
}

// Dönem tablosunda gösterilen şirket sayısı; gerisi "Diğer" satırında toplanır
const TREND_TOP_COMPANIES = 10;

// Şirket bazlı rapor: dönemde açılan taleplerin şirketlere göre sayısı, çözüm süresi, hedef süre uyumu, memnuniyet ve
// şirketlerin dönem içindeki talep sayısı (yalnız yönetici).
@Component({
    selector: 'app-company-report',
    imports: [FormsModule, RouterLink, ReportFilters, ReportSummary, ReportStatus, ReportPager, ReportSortHeader, ReportMatrix, RowActions],
    templateUrl: './company-report.html',
})
export class CompanyReportPage extends RequestReportPage {
    readonly table = new ReportTable<CompanyRow>({
        searchText: row => `${row.label} ${row.topApplication}`,
        defaultSort: 'opened',
        sorters: {
            label: row => row.label,
            opened: row => row.metrics.opened,
            completed: row => row.metrics.completed,
            open: row => row.metrics.open,
            overdue: row => row.metrics.overdueOpen,
            resolution: row => row.metrics.avgResolutionMinutes,
            target: row => withinTargetPercent(row.metrics),
            satisfaction: row => row.metrics.avgSatisfaction,
        },
    });

    trendNote = '';
    trendRows: MatrixAxisItem[] = [];
    trendColumns: MatrixAxisItem[] = [];
    trendValues: number[][] = [];

    protected recompute(): void {
        const groups = groupRequests(
            this.items,
            item => item.companyId || item.companyDescription,
            item => item.companyDescription,
            'Şirketi belirtilmemiş',
        );
        this.table.setRows(
            groups.map(group => ({
                key: group.key,
                companyId: group.items.find(item => item.companyId)?.companyId ?? null,
                label: group.label,
                metrics: group.metrics,
                share: group.share,
                topApplication: mostFrequentLabel(group.items, item => item.applicationName),
            })),
        );
        this.buildTrend(groups);
    }

    // Satırlar en çok talep açan şirketler, kolonlar dönem dilimleri (günlük / haftalık / aylık)
    private buildTrend(groups: ReportGroup[]): void {
        if (!this.filter || !groups.length) {
            this.trendRows = [];
            this.trendColumns = [];
            this.trendValues = [];
            return;
        }
        const axis = buildTrendAxis(this.filter);
        const top = groups.slice(0, TREND_TOP_COMPANIES);
        const rest = groups.slice(TREND_TOP_COMPANIES);

        this.trendColumns = axis.buckets.map(bucket => ({ key: bucket.key, label: bucket.label, title: bucket.title }));
        this.trendRows = top.map(group => {
            const companyId = group.items.find(item => item.companyId)?.companyId;
            return { key: group.key, label: group.label, link: companyId ? ['/admin/companies', companyId] : null, muted: !group.key };
        });
        this.trendValues = top.map(group => openedPerBucket(group.items, axis));
        if (rest.length) {
            this.trendRows.push({ key: '__diger', label: `Diğer ${rest.length} şirket`, muted: true });
            this.trendValues.push(openedPerBucket(rest.flatMap(group => group.items), axis));
        }
        this.trendNote = `${TREND_GRANULARITY_LABELS[axis.granularity]} · en çok talep açan ${top.length} şirket`;
    }

    exportCsv(): void {
        const rows = this.table.filteredItems;
        if (!rows.length) return;
        downloadCsv(
            this.exportFileName('sirket-raporu'),
            ['Şirket', ...METRICS_CSV_HEADERS, 'En Çok Talep Açılan Uygulama'],
            rows.map(row => [row.label, ...metricsCsvCells(row.metrics, row.share), row.topApplication]),
        );
    }

    completion(row: CompanyRow): string {
        return this.formatPercent(completionPercent(row.metrics));
    }
}
