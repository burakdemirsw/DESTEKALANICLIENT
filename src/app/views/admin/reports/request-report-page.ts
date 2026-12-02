import { Directive, inject } from '@angular/core';
import { Params } from '@angular/router';
import { SupportReportsService } from '@core/services/support-reports.service';
import { WorkingHoursService } from '@core/services/working-hours.service';
import { WorkingHourDay } from '@core/models/working-hour/working-hour.models';
import { RequestReportData } from '@core/models/support-report/support-report.models';
import { UserRequestResponse } from '@core/models/user-request/user-request.models';
import { ReportFilterValue } from '@app/components/report-filters/report-filters';
import { REQUEST_LIST_ALL_STATUSES } from '@/app/utils/support-request.utils';
import { t } from '@core/i18n/translate';
import { formatReportDate, previousReportRange, ReportDateRange } from '@/app/utils/report-period';
import {
    ComparedGroup,
    compareCount,
    completionPercent,
    computeMetrics,
    formatDuration,
    formatPercent,
    formatRating,
    groupRequests,
    ReportDelta,
    RequestMetrics,
    withinTargetPercent,
    withPreviousGroups,
} from '@/app/utils/request-reports';

/**
 * Rapor sayfalarının ortak işleyişi: süzgeç gelince dönemde açılan talepler (karşılaştırma açıksa önceki dönemin
 * talepleri de, aynı süzgeçle ve birlikte) alınır, özet hesaplanır ve sayfanın kendi hesabı (recompute) çalışır. Veri
 * geldiyse filtre alanı kapanır; sonuç boşsa ya da hata olursa açık kalır. Önceki dönem alınamazsa rapor yine
 * gösterilir, yalnız karşılaştırma düşer.
 * Raporlar yalnız yöneticiye açıktır (menü yalnız "Destek Alanı Yönetici" rolünde); talepleri API kapsamıyla verir.
 */
@Directive()
export abstract class RequestReportPage {
    protected readonly supportReportsService = inject(SupportReportsService);
    private readonly workingHoursService = inject(WorkingHoursService);

    // Mesai Saatleri tanımlıysa günleri; tanımlı değilse ya da alınamazsa null. Çözüm süreleri buna göre mesai içi
    // süre olur (Anasayfa ile aynı); null ise takvim süresi. Bir kez alınır.
    protected workingDays: WorkingHourDay[] | null = null;
    private workingDaysLoad: Promise<void> | null = null;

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

    // Önceki dönem: karşılaştırma kapalıysa ya da alınamadıysa previousItems null
    previousRange: ReportDateRange | null = null;
    previousItems: UserRequestResponse[] | null = null;
    previousMetrics: RequestMetrics | null = null;
    previousTotalCount = 0;
    previousError = false;

    private loadSeq = 0;

    // Sayfanın tabloları / grafikleri items'tan (ve varsa previousItems'tan) yeniden hesaplanır; boş listede de çağrılır
    protected abstract recompute(): void;

    async onSearch(filter: ReportFilterValue): Promise<void> {
        const seq = ++this.loadSeq;
        const previousRange = filter.compare ? previousReportRange(filter.period, filter) : null;
        this.filter = filter;
        this.loading = true;
        this.loadError = false;
        try {
            const [data, previous] = await Promise.all([
                this.loadWorkingDays().then(() => this.supportReportsService.getRequestsForReport(filter)),
                previousRange
                    ? this.supportReportsService.getRequestsForReport({ ...filter, ...previousRange }).catch(() => null)
                    : Promise.resolve<RequestReportData<UserRequestResponse> | null>(null),
            ]);
            if (seq !== this.loadSeq) return;
            this.items = data.items;
            this.totalCount = data.totalCount;
            this.setPrevious(previousRange, previous);
            this.loaded = true;
            this.filtersExpanded = this.items.length === 0;
        } catch {
            if (seq !== this.loadSeq) return;
            this.items = [];
            this.totalCount = 0;
            this.setPrevious(null, null);
            this.loaded = false;
            this.loadError = true;
            this.filtersExpanded = true;
        } finally {
            if (seq === this.loadSeq) {
                this.metrics = computeMetrics(this.items, this.workingDays);
                this.previousMetrics = this.previousItems ? computeMetrics(this.previousItems, this.workingDays) : null;
                this.recompute();
                this.loading = false;
            }
        }
    }

    // Alınamazsa (yetki, ağ) süreler takvim süresiyle hesaplanır; rapor yine açılır
    private loadWorkingDays(): Promise<void> {
        this.workingDaysLoad ??= this.workingHoursService.get()
            .then(response => {
                this.workingDays = response?.data?.isDefined ? response.data.days : null;
            })
            .catch(() => {
                this.workingDays = null;
            });
        return this.workingDaysLoad;
    }

    private setPrevious(range: ReportDateRange | null, data: RequestReportData<UserRequestResponse> | null): void {
        this.previousRange = range;
        this.previousItems = data?.items ?? null;
        this.previousTotalCount = data?.totalCount ?? 0;
        this.previousError = !!range && !data;
    }

    retry(): void {
        if (this.filter) this.onSearch(this.filter);
    }

    get hasData(): boolean {
        return this.loaded && this.items.length > 0;
    }

    get comparing(): boolean {
        return this.previousItems !== null;
    }

    get periodText(): string {
        return this.filter ? `${formatReportDate(this.filter.startDate)} - ${formatReportDate(this.filter.endDate)}` : '';
    }

    get previousText(): string {
        const range = this.previousRange;
        return range ? `${formatReportDate(range.startDate)} - ${formatReportDate(range.endDate)}` : '';
    }

    // Bu dönemin grupları, önceki dönemin aynı anahtarlı gruplarıyla eşlenmiş olarak (karşılaştırma kapalıysa eşleşmesiz)
    protected groupWithPrevious(
        keyOf: (item: UserRequestResponse) => string | null | undefined,
        labelOf: (item: UserRequestResponse) => string | null | undefined,
        emptyLabel?: string,
    ): ComparedGroup[] {
        const previous = this.previousItems ? groupRequests(this.previousItems, keyOf, labelOf, emptyLabel, this.workingDays) : null;
        return withPreviousGroups(groupRequests(this.items, keyOf, labelOf, emptyLabel, this.workingDays), previous);
    }

    // Tablo satırının açılan talep değişimi ve ipucu
    protected openedChange(opened: number, previousOpened: number | null): ReportDelta | null {
        return compareCount(opened, previousOpened);
    }

    changeTitle(previousOpened: number | null): string {
        return previousOpened === null
            ? ''
            : t('Önceki dönem ({range}): {value}', { range: this.previousText, value: t('{count} talep', { count: previousOpened }) });
    }

    // Excel'de karşılaştırma kolonları (karşılaştırma kapalıysa boş)
    protected get changeCsvHeaders(): string[] {
        return this.comparing ? [t('Önceki Dönem Açılan'), t('Değişim')] : [];
    }

    protected changeCsvCells(previousOpened: number | null, change: ReportDelta | null): (string | number)[] {
        return this.comparing ? [previousOpened ?? '', change?.label ?? ''] : [];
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
