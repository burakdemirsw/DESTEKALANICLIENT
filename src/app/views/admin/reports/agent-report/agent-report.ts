import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReportFilters, ReportFilterValue } from '@app/components/report-filters/report-filters';
import { ReportPager, ReportSortHeader, ReportStatus, ReportSummary } from '@app/components/report-parts/report-parts';
import { SupportPerformanceReportResponse } from '@core/models/support-report/support-report.models';
import { ReportTable } from '@/app/utils/report-table';
import { downloadCsv } from '@/app/utils/csv-export';
import { fullName } from '@/app/utils/support-request.utils';
import {
    completionPercent,
    groupRequests,
    METRICS_CSV_HEADERS,
    metricsCsvCells,
    percentOf,
    RequestMetrics,
    withinTargetPercent,
} from '@/app/utils/request-reports';
import { RequestReportPage } from '../request-report-page';

interface AgentRow {
    key: string;
    label: string;
    unassigned: boolean;
    metrics: RequestMetrics;
    share: number;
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

// Temsilci performansı: talepleri üstlenen (atanan) destek yöneticilerine göre sayı, çözüm süresi, hedef süre uyumu ve
// memnuniyet; önceliğe göre hedef süre uyumu ve memnuniyet dağılımı (yalnız yönetici). İlk yanıt süresi API'nin
// performans raporundan gelir; o rapor şirket / uygulama süzgeci almadığı için yalnız süzgeçsiz dönemde gösterilir.
@Component({
    selector: 'app-agent-report',
    imports: [FormsModule, ReportFilters, ReportSummary, ReportStatus, ReportPager, ReportSortHeader],
    templateUrl: './agent-report.html',
})
export class AgentReportPage extends RequestReportPage {
    readonly table = new ReportTable<AgentRow>({
        searchText: row => row.label,
        defaultSort: 'opened',
        sorters: {
            label: row => row.label,
            opened: row => row.metrics.opened,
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
    private performanceSeq = 0;

    override async onSearch(filter: ReportFilterValue): Promise<void> {
        this.loadPerformance(filter);
        await super.onSearch(filter);
    }

    protected recompute(): void {
        const agents = groupRequests(
            this.items,
            item => item.assignedUserId,
            item => fullName(item.assignedUserName, item.assignedUserLastName),
            'Atanmamış',
        );
        this.table.setRows(
            agents.map(group => ({ key: group.key, label: group.label, unassigned: !group.key, metrics: group.metrics, share: group.share })),
        );

        this.priorityRows = groupRequests(this.items, item => item.priorityId, item => item.priorityName).map(group => ({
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

    // Şirket ya da uygulama seçiliyse API raporu bu süzgeçle hesaplanamaz; ilk yanıt kartı gösterilmez
    private async loadPerformance(filter: ReportFilterValue): Promise<void> {
        const seq = ++this.performanceSeq;
        this.performance = null;
        if (filter.companyId || filter.applicationId) return;
        try {
            const response = await this.supportReportsService.getPerformance({ startDate: filter.startDate, endDate: filter.endDate });
            if (seq === this.performanceSeq) this.performance = response?.data ?? null;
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
        return hours ? this.formatDuration(hours * 60) : 'Tanımsız';
    }

    exportCsv(): void {
        const rows = this.table.filteredItems;
        if (!rows.length) return;
        downloadCsv(
            this.exportFileName('temsilci-performansi'),
            ['Temsilci', ...METRICS_CSV_HEADERS],
            rows.map(row => [row.label, ...metricsCsvCells(row.metrics, row.share)]),
        );
    }
}
