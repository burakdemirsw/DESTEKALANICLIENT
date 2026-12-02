import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { UrlQueryStateService } from '@core/services/url-query-state.service';
import { CompaniesService } from '@core/services/companies.service';
import { RequestApplicationsService } from '@core/services/request-applications.service';
import { AuthStateService } from '@core/services/auth-state.service';
import { Company } from '@core/models/customer/company.models';
import { PagedResult } from '@core/models/pagination.model';
import { RequestReportFilter } from '@core/models/support-report/support-report.models';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';
import { parseDateKey, toDateKey } from '@/app/utils/support-request.utils';
import {
    DEFAULT_REPORT_PERIOD,
    formatReportDate,
    isReportPeriodKey,
    previousReportRange,
    REPORT_PERIODS,
    ReportPeriodKey,
    reportPeriodLabel,
    reportPeriodRange,
    reportRangeError,
} from '@/app/utils/report-period';

export interface ReportFilterValue extends RequestReportFilter {
    period: ReportPeriodKey;
    // Önceki dönemle karşılaştır (bkz. previousReportRange)
    compare: boolean;
}

interface FilterOption {
    id: string;
    name: string;
}

// Adres çubuğundaki parametreler (Destek Taleplerim ile aynı adlar: sirket, uygulama, baslangic, bitis)
const QUERY = {
    period: 'donem',
    startDate: 'baslangic',
    endDate: 'bitis',
    company: 'sirket',
    application: 'uygulama',
    // Karşılaştırma varsayılan açıktır; yalnız kapalıyken adrese "0" yazılır
    compare: 'karsilastir',
} as const;

/**
 * Rapor ekranlarının ortak süzgeci: dönem (hazır ya da özel aralık), şirket ve uygulama. Seçim adres çubuğunda tutulur;
 * sayfa açılınca adresteki (yoksa varsayılan) süzgeçle bir kez `search` yayar. Seçenekler alınamazsa o alan gizlenir.
 * `expanded` ile sayfa, veri gelince filtre alanını kapatır (bkz. CLAUDE.md "Filtre Formları").
 */
@Component({
    selector: 'app-report-filters',
    imports: [FormsModule, TranslatePipe],
    templateUrl: './report-filters.html',
    styleUrl: './report-filters.scss',
})
export class ReportFilters implements OnInit {
    @Input() showCompany = true;
    @Input() showApplication = true;
    @Input() loading = false;
    @Input() expanded = true;
    @Output() expandedChange = new EventEmitter<boolean>();
    @Output() search = new EventEmitter<ReportFilterValue>();

    readonly periods = REPORT_PERIODS;
    readonly todayKey = toDateKey(new Date());

    companies: FilterOption[] = [];
    applications: FilterOption[] = [];
    form: ReportFilterValue = this.defaultValue();
    applied: ReportFilterValue | null = null;

    constructor(
        private readonly route: ActivatedRoute,
        private readonly urlQueryState: UrlQueryStateService,
        private readonly companiesService: CompaniesService,
        private readonly applicationsService: RequestApplicationsService,
        private readonly authStateService: AuthStateService,
    ) {}

    async ngOnInit(): Promise<void> {
        await Promise.all([this.loadCompanies(), this.loadApplications()]);
        this.readQuery();
        this.submit();
    }

    get rangeError(): string {
        return reportRangeError(this.form);
    }

    // Hazır dönem seçilince tarihler doldurulur; tarih elle değişince dönem "Özel Aralık" olur
    onPeriodChange(): void {
        if (this.form.period !== 'ozel') Object.assign(this.form, reportPeriodRange(this.form.period));
    }

    onDateChange(): void {
        this.form.period = 'ozel';
    }

    submit(): void {
        if (this.rangeError || this.loading) return;
        // Hazır dönem her aramada bugüne göre yeniden hesaplanır (sayfa ertesi güne açık kalsa da)
        if (this.form.period !== 'ozel') Object.assign(this.form, reportPeriodRange(this.form.period));
        this.applied = { ...this.form };
        this.writeQuery();
        this.search.emit({ ...this.form });
    }

    reset(): void {
        this.form = this.defaultValue();
        this.submit();
    }

    toggle(): void {
        this.expanded = !this.expanded;
        this.expandedChange.emit(this.expanded);
    }

    // Filtre kapalıyken gösterilen özet: "Son 30 Gün · 01.11.2026 - 30.11.2026 · Şirket: X"
    get summaryParts(): string[] {
        const value = this.applied;
        if (!value) return [];
        const parts = [
            value.period === 'ozel' ? t('Özel aralık') : reportPeriodLabel(value.period),
            `${formatReportDate(value.startDate)} - ${formatReportDate(value.endDate)}`,
        ];
        const company = this.companies.find(item => item.id === value.companyId);
        const application = this.applications.find(item => item.id === value.applicationId);
        if (company) parts.push(t('Şirket: {name}', { name: company.name }));
        if (application) parts.push(t('Uygulama: {name}', { name: application.name }));
        const previous = value.compare ? this.previousText(value) : '';
        if (previous) parts.push(t('Önceki dönem: {value}', { value: previous }));
        return parts;
    }

    // Formdaki dönemin karşılaştırılacağı önceki dönem: "01.10.2026 - 31.10.2026"; aralık geçersizse boş
    get formPreviousText(): string {
        return this.rangeError ? '' : this.previousText(this.form);
    }

    private previousText(value: ReportFilterValue): string {
        const range = previousReportRange(value.period, value);
        return range ? `${formatReportDate(range.startDate)} - ${formatReportDate(range.endDate)}` : '';
    }

    get activeFilterCount(): number {
        const value = this.applied;
        return value ? [value.companyId, value.applicationId].filter(Boolean).length : 0;
    }

    private defaultValue(): ReportFilterValue {
        return {
            period: DEFAULT_REPORT_PERIOD,
            ...reportPeriodRange(DEFAULT_REPORT_PERIOD),
            companyId: '',
            applicationId: '',
            compare: true,
        };
    }

    // Adresten gelen değer doğrulanır: bilinmeyen dönem, geçersiz tarih ya da listede olmayan şirket / uygulama yok sayılır
    private readQuery(): void {
        const read = (key: string) => this.urlQueryState.read(this.route, key);
        const pick = (value: string, list: FilterOption[]) => (list.some(item => item.id === value) ? value : '');

        const period = read(QUERY.period);
        const value = this.defaultValue();
        if (period === 'ozel') {
            const range = { startDate: read(QUERY.startDate), endDate: read(QUERY.endDate) };
            if (parseDateKey(range.startDate) && parseDateKey(range.endDate) && !reportRangeError(range)) {
                Object.assign(value, { period: 'ozel', ...range });
            }
        } else if (isReportPeriodKey(period) && period !== 'ozel') {
            Object.assign(value, { period, ...reportPeriodRange(period) });
        }

        value.companyId = this.showCompany ? pick(read(QUERY.company), this.companies) : '';
        value.applicationId = this.showApplication ? pick(read(QUERY.application), this.applications) : '';
        value.compare = read(QUERY.compare) !== '0';
        this.form = value;
    }

    // Varsayılan dönem ve boş seçimler adrese yazılmaz
    private writeQuery(): void {
        const value = this.form;
        const isCustom = value.period === 'ozel';
        this.urlQueryState.write(this.route, {
            [QUERY.period]: value.period === DEFAULT_REPORT_PERIOD ? null : value.period,
            [QUERY.startDate]: isCustom ? value.startDate : null,
            [QUERY.endDate]: isCustom ? value.endDate : null,
            [QUERY.company]: value.companyId,
            [QUERY.application]: value.applicationId,
            [QUERY.compare]: value.compare ? null : '0',
        });
    }

    private get companyId(): string {
        return this.authStateService.profile?.companyId ?? '';
    }

    private async loadCompanies(): Promise<void> {
        if (!this.showCompany) return;
        try {
            const response = await this.companiesService.getPaged({ companyId: this.companyId, pageNumber: 1, pageSize: 1000, sortBy: 'name' });
            this.companies = PagedResult.from<Company>(response).items.map(company => ({ id: company.id, name: company.name }));
        } catch {
            this.companies = [];
        }
    }

    // Pasif uygulamalar da listelenir: eski dönemlerin talepleri onlara bağlı olabilir
    private async loadApplications(): Promise<void> {
        if (!this.showApplication) return;
        try {
            const response = await this.applicationsService.getPaged({ companyId: this.companyId, pageNumber: 1, pageSize: 1000 });
            this.applications = (response?.data?.items ?? [])
                .map(application => {
                    const name = application.applicationName ?? '';
                    return { id: application.id, name: (application.isBlocked ? t('{name} (pasif)', { name }) : name).trim() };
                })
                .sort((left, right) => left.name.localeCompare(right.name, 'tr'));
        } catch {
            this.applications = [];
        }
    }
}
