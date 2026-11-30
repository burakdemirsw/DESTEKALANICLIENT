import { Directive, inject } from '@angular/core';
import { Params } from '@angular/router';
import { SupportReportsService } from '@core/services/support-reports.service';
import { UserRequestResponse } from '@core/models/user-request/user-request.models';
import { ReportFilterValue } from '@app/components/report-filters/report-filters';
import { REQUEST_LIST_ALL_STATUSES } from '@/app/utils/support-request.utils';
import { formatReportDate } from '@/app/utils/report-period';
import {
    completionPercent,
    computeMetrics,
    formatDuration,
    formatPercent,
    formatRating,
    RequestMetrics,
    withinTargetPercent,
} from '@/app/utils/request-reports';

/**
 * Rapor sayfalarının ortak işleyişi: süzgeç gelince dönemde açılan talepler alınır, özet hesaplanır ve sayfanın
 * kendi hesabı (recompute) çalışır. Veri geldiyse filtre alanı kapanır; sonuç boşsa ya da hata olursa açık kalır.
 * Raporlar yalnız yöneticiye açıktır (menü yalnız "Destek Alanı Yönetici" rolünde); talepleri API kapsamıyla verir.
 */
@Directive()
export abstract class RequestReportPage {
    protected readonly supportReportsService = inject(SupportReportsService);

    readonly listUrl = ['/admin/user-requests'];
    readonly formatDuration = formatDuration;
    readonly formatPercent = formatPercent;
    readonly formatRating = formatRating;
    readonly completionPercent = completionPercent;
    readonly withinTargetPercent = withinTargetPercent;

    filter: ReportFilterValue | null = null;
    items: UserRequestResponse[] = [];
    totalCount = 0;
    metrics: RequestMetrics = computeMetrics([]);
    loading = false;
    loaded = false;
    loadError = false;
    filtersExpanded = true;

    private loadSeq = 0;

    // Sayfanın tabloları / grafikleri items'tan yeniden hesaplanır (boş listede de çağrılır)
    protected abstract recompute(): void;

    async onSearch(filter: ReportFilterValue): Promise<void> {
        const seq = ++this.loadSeq;
        this.filter = filter;
        this.loading = true;
        this.loadError = false;
        try {
            const data = await this.supportReportsService.getRequestsForReport(filter);
            if (seq !== this.loadSeq) return;
            this.items = data.items;
            this.totalCount = data.totalCount;
            this.loaded = true;
            this.filtersExpanded = this.items.length === 0;
        } catch {
            if (seq !== this.loadSeq) return;
            this.items = [];
            this.totalCount = 0;
            this.loaded = false;
            this.loadError = true;
            this.filtersExpanded = true;
        } finally {
            if (seq === this.loadSeq) {
                this.metrics = computeMetrics(this.items);
                this.recompute();
                this.loading = false;
            }
        }
    }

    retry(): void {
        if (this.filter) this.onSearch(this.filter);
    }

    get hasData(): boolean {
        return this.loaded && this.items.length > 0;
    }

    get periodText(): string {
        return this.filter ? `${formatReportDate(this.filter.startDate)} - ${formatReportDate(this.filter.endDate)}` : '';
    }

    // Destek Taleplerim'i bu raporun dönemi ve süzgeciyle (tüm durumlar) açan parametreler; boş değerler adrese girmez
    listQuery(extra: Params = {}): Params {
        const filter = this.filter;
        return {
            durum: REQUEST_LIST_ALL_STATUSES,
            baslangic: filter?.startDate || null,
            bitis: filter?.endDate || null,
            sirket: filter?.companyId || null,
            uygulama: filter?.applicationId || null,
            ...extra,
        };
    }

    // Excel dosyasının adı: sirket-raporu-2026-11-01_2026-11-30
    protected exportFileName(prefix: string): string {
        return this.filter ? `${prefix}-${this.filter.startDate}_${this.filter.endDate}` : prefix;
    }
}
