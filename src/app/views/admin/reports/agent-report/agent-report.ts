import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReportFilters, ReportFilterValue } from '@app/components/report-filters/report-filters';
import {
    ReportDeltaLabel,
    ReportPager,
    ReportSortHeader,
    ReportStatus,
    ReportSummary,
} from '@app/components/report-parts/report-parts';
import { SupportPerformanceReportResponse } from '@core/models/support-report/support-report.models';
import { ReportTable } from '@/app/utils/report-table';
import { downloadCsv } from '@/app/utils/csv-export';
import { fullName } from '@/app/utils/support-request.utils';
import { previousReportRange } from '@/app/utils/report-period';
import {
    compareDuration,
    completionPercent,
    computeMetrics,
    groupRequests,
    METRICS_CSV_HEADERS,
    metricsCsvCells,
    percentOf,
    ReportDelta,
    RequestMetrics,
    withinTargetPercent,
} from '@/app/utils/request-reports';
import { RequestReportPage } from '../request-report-page';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

interface AgentRow {
    key: string;
    label: string;
    unassigned: boolean;
    metrics: RequestMetrics;
    share: number;
    // Önceki dönemde üstlendiği talep, değişim ve ortalama çözüm süresi farkı (karşılaştırma kapalıysa null)
    previousOpened: number | null;
    change: ReportDelta | null;
    resolutionChange: ReportDelta | null;
}

interface PriorityRow {
    key: string;
    label: string;
    targetHours: number | null;
    metrics: RequestMetrics;
}

interface RatingRow {
    stars: number;
    count: number;
    percent: number;
}

// Temsilci performansı: talepleri üstlenen (atanan) destek yöneticilerine göre sayı, çözüm süresi, hedef süre uyumu,
// memnuniyet ve önceki döneme göre değişim; önceliğe göre hedef süre uyumu ve memnuniyet dağılımı (yalnız yönetici).
// İlk yanıt süresi API'nin performans raporundan gelir; o rapor şirket / uygulama süzgeci almadığı için yalnız
// süzgeçsiz dönemde gösterilir.
@Component({
    selector: 'app-agent-report',
    imports: [FormsModule, ReportFilters, ReportSummary, ReportStatus, ReportPager, ReportSortHeader, ReportDeltaLabel, TranslatePipe],
    templateUrl: './agent-report.html',
})
export class AgentReportPage extends RequestReportPage {
    readonly table = new ReportTable<AgentRow>({
        searchText: row => row.label,
        defaultSort: 'opened',
        sorters: {
            label: row => row.label,
            opened: row => row.metrics.opened,
            change: row => (row.previousOpened === null ? null : row.metrics.opened - row.previousOpened),
            completed: row => row.metrics.completed,
            open: row => row.metrics.open,
            overdue: row => row.metrics.overdueOpen,
            resolution: row => row.metrics.avgResolutionMinutes,
            median: row => row.metrics.medianResolutionMinutes,
            target: row => withinTargetPercent(row.metrics),
            satisfaction: row => row.metrics.avgSatisfaction,
        },
    });

    priorityRows: PriorityRow[] = [];
    ratingRows: RatingRow[] = [];
    performance: SupportPerformanceReportResponse | null = null;
    // İlk yanıt süresinin önceki döneme göre farkı
    firstResponseChange: ReportDelta | null = null;
    firstResponseTitle = '';
    private performanceSeq = 0;

    override async onSearch(filter: ReportFilterValue): Promise<void> {
        this.loadPerformance(filter);
        await super.onSearch(filter);
    }

    protected recompute(): void {
        const agents = this.groupWithPrevious(
            item => item.assignedUserId,
            item => fullName(item.assignedUserName, item.assignedUserLastName),
            t('Atanmamış'),
        );
        this.table.setRows(
            agents.map(group => ({
                key: group.key,
                label: group.label,
                unassigned: !group.key,
                metrics: group.metrics,
                share: group.share,
                previousOpened: group.previousOpened,
                change: this.openedChange(group.metrics.opened, group.previousOpened),
                resolutionChange:
                    group.previousOpened === null
                        ? null
                        : compareDuration(group.metrics.avgResolutionMinutes, computeMetrics(group.previousItems, this.workingDays).avgResolutionMinutes),
            })),
        );

        this.priorityRows = groupRequests(this.items, item => item.priorityId, item => item.priorityName, undefined, this.workingDays).map(group => ({
            key: group.key,
            label: group.label,
            targetHours: group.items.find(item => item.priorityTargetHours)?.priorityTargetHours ?? null,
            metrics: group.metrics,
        }));

        const rated = this.items.filter(item => typeof item.satisfactionRating === 'number' && item.satisfactionRating > 0);
        this.ratingRows = [5, 4, 3, 2, 1].map(stars => {
            const count = rated.filter(item => Math.round(item.satisfactionRating ?? 0) === stars).length;
            return { stars, count, percent: percentOf(count, rated.length) ?? 0 };
        });
    }

    // Şirket ya da uygulama seçiliyse API raporu bu süzgeçle hesaplanamaz; ilk yanıt kartı gösterilmez.
    // Karşılaştırma açıksa önceki dönemin raporu da birlikte istenir.
    private async loadPerformance(filter: ReportFilterValue): Promise<void> {
        const seq = ++this.performanceSeq;
        this.performance = null;
        this.firstResponseChange = null;
        this.firstResponseTitle = '';
        if (filter.companyId || filter.applicationId) return;

        const previousRange = filter.compare ? previousReportRange(filter.period, filter) : null;
        try {
            const [current, previous] = await Promise.all([
                this.supportReportsService.getPerformance({ startDate: filter.startDate, endDate: filter.endDate }),
                previousRange ? this.supportReportsService.getPerformance(previousRange).catch(() => null) : Promise.resolve(null),
            ]);
            if (seq !== this.performanceSeq) return;
            this.performance = current?.data ?? null;
            const before = previous?.data;
            if (this.performance && before) {
                this.firstResponseChange = compareDuration(this.performance.averageFirstResponseMinutes, before.averageFirstResponseMinutes);
                this.firstResponseTitle = t('Önceki dönem: {value}', { value: this.formatDuration(before.averageFirstResponseMinutes) });
            }
        } catch {
            if (seq === this.performanceSeq) this.performance = null;
        }
    }

    get hasRatings(): boolean {
        return this.ratingRows.some(row => row.count > 0);
    }

    completion(metrics: RequestMetrics): string {
        return this.formatPercent(completionPercent(metrics));
    }

    formatTarget(hours: number | null): string {
        return hours ? this.formatDuration(hours * 60) : t('Tanımsız');
    }

    exportCsv(): void {
        const rows = this.table.filteredItems;
        if (!rows.length) return;
        downloadCsv(
            this.exportFileName('temsilci-performansi'),
            [t('Temsilci'), ...METRICS_CSV_HEADERS.map(header => t(header)), ...this.changeCsvHeaders],
            rows.map(row => [row.label, ...metricsCsvCells(row.metrics, row.share), ...this.changeCsvCells(row.previousOpened, row.change)]),
        );
    }
}
