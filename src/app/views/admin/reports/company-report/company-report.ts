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
    completionPercent,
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

interface CompanyRow {
    key: string;
    // Şirket detayı ve talep listesi bağlantısı için; eski kayıtlarda boş olabilir
    companyId: string | null;
    label: string;
    metrics: RequestMetrics;
    share: number;
    topApplication: string;
    // Önceki dönemde açılan talep ve değişim (karşılaştırma kapalıysa null)
    previousOpened: number | null;
    change: ReportDelta | null;
}

// Dönem tablosunda gösterilen şirket sayısı; gerisi "Diğer" satırında toplanır
const TREND_TOP_COMPANIES = 10;

// Şirket bazlı rapor: dönemde açılan taleplerin şirketlere göre sayısı, çözüm süresi, hedef süre uyumu, memnuniyet,
// önceki döneme göre değişim ve şirketlerin dönem içindeki talep sayısı (yalnız yönetici). Yalnız önceki dönemde talep
// açmış şirketler de (bu dönemde 0) listede yer alır.
@Component({
    selector: 'app-company-report',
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
    templateUrl: './company-report.html',
})
export class CompanyReportPage extends RequestReportPage {
    readonly table = new ReportTable<CompanyRow>({
        searchText: row => `${row.label} ${row.topApplication}`,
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

    trendNote = '';
    trendRows: MatrixAxisItem[] = [];
    trendColumns: MatrixAxisItem[] = [];
    trendValues: number[][] = [];

    protected recompute(): void {
        const groups = this.groupWithPrevious(
            item => item.companyId || item.companyDescription,
            item => item.companyDescription,
            t('Şirketi belirtilmemiş'),
        );
        this.table.setRows(
            groups.map(group => ({
                key: group.key,
                companyId: [...group.items, ...group.previousItems].find(item => item.companyId)?.companyId ?? null,
                label: group.label,
                metrics: group.metrics,
                share: group.share,
                topApplication: mostFrequentLabel(group.items, item => item.applicationName),
                previousOpened: group.previousOpened,
                change: this.openedChange(group.metrics.opened, group.previousOpened),
            })),
        );
        // Dönem tablosu yalnız bu dönemde talebi olan şirketleri gösterir
        this.buildTrend(groups.filter(group => group.items.length));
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
            this.trendRows.push({ key: '__diger', label: t('Diğer {count} şirket', { count: rest.length }), muted: true });
            this.trendValues.push(openedPerBucket(rest.flatMap(group => group.items), axis));
        }
        this.trendNote = `${t(TREND_GRANULARITY_LABELS[axis.granularity])} · ${t('en çok talep açan {count} şirket', { count: top.length })}`;
    }

    exportCsv(): void {
        const rows = this.table.filteredItems;
        if (!rows.length) return;
        downloadCsv(
            this.exportFileName('sirket-raporu'),
            [t('Şirket'), ...METRICS_CSV_HEADERS.map(header => t(header)), ...this.changeCsvHeaders, t('En Çok Talep Açılan Uygulama')],
            rows.map(row => [
                row.label,
                ...metricsCsvCells(row.metrics, row.share),
                ...this.changeCsvCells(row.previousOpened, row.change),
                row.topApplication,
            ]),
        );
    }

    completion(row: CompanyRow): string {
        return this.formatPercent(completionPercent(row.metrics));
    }
}
