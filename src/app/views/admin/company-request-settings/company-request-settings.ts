import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RowActions } from '@app/components/row-actions/row-actions';
import { CompanyPriorityLevels } from '@app/components/company-priority-levels/company-priority-levels';
import { CompanyRequestSettingsService } from '@core/services/company-request-settings.service';
import { RequestApplicationsService } from '@core/services/request-applications.service';
import { UrlQueryStateService } from '@core/services/url-query-state.service';
import { AuthStateService } from '@core/services/auth-state.service';
import {
    CompanyPriorityLevelResponse,
    CompanyRequestSettingResponse,
} from '@core/models/company-request-setting/company-request-setting.models';
import { RequestApplicationResponse } from '@core/models/request-application/request-application.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { DAILY_REQUEST_LIMIT_MAX, DAILY_REQUEST_LIMIT_MIN, isValidDailyRequestLimit } from '@/app/utils/daily-request-limit';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

type SettingsTab = 'companies' | 'levels';

const SEARCH_DEBOUNCE_MS = 400;

// Adres çubuğundaki parametreler (sayfa yenilenince / bağlantı paylaşılınca aynı sekme ve liste açılır)
const LIST_QUERY = {
    tab: 'sekme',
    search: 'q',
    page: 'sayfa',
} as const;

const LEVELS_TAB_VALUE = 'seviyeler';

/**
 * Şirket Talep Ayarları: her şirketin hangi talep uygulamalarına talep açabileceği, günlük talep sınırı ve şirketin
 * öncelik seviyesi (öncelikli şirketlerin açık talepleri yöneticinin talep listesinde üstte gelir). Öncelik seviyeleri ikinci sekmede
 * tanımlanır (`CompanyPriorityLevels`). Yalnız yönetici (yetkiyi API verir).
 */
@Component({
    selector: 'app-company-request-settings-page',
    imports: [FormsModule, RouterLink, RowActions, CompanyPriorityLevels, TranslatePipe],
    templateUrl: './company-request-settings.html',
    styleUrl: './company-request-settings.scss',
})
export class CompanyRequestSettingsPage implements OnInit, OnDestroy {
    activeTab: SettingsTab = 'companies';

    loading = false;
    loadError = '';
    applications: RequestApplicationResponse[] = [];
    levels: CompanyPriorityLevelResponse[] = [];
    // Şirketin uygulama adları (virgülle); tabloda ve aramada kullanılır
    private applicationNamesByCompany = new Map<string, string>();

    // DataTable (tarayıcıda filtre + sayfalama)
    items: CompanyRequestSettingResponse[] = [];
    filterText = '';
    filteredItems: CompanyRequestSettingResponse[] = [];
    pagedItems: CompanyRequestSettingResponse[] = [];
    currentPage = 1;
    pageSize = 10;
    totalPages = 1;
    totalPagesArray: number[] = [];
    private searchTimer: ReturnType<typeof setTimeout> | null = null;

    // Düzenle
    showModal = false;
    selectedItem: CompanyRequestSettingResponse | null = null;
    formPriorityLevelId = '';
    // Boş = sınırsız
    formDailyLimit: number | null = null;
    readonly dailyLimitMin = DAILY_REQUEST_LIMIT_MIN;
    readonly dailyLimitMax = DAILY_REQUEST_LIMIT_MAX;
    selectedApplicationIds = new Set<string>();
    // Pencere açılırken belirlenir: işareti kaldırılan pasif uygulama pencere kapanana dek listede kalır
    modalApplications: RequestApplicationResponse[] = [];
    modalLevels: CompanyPriorityLevelResponse[] = [];
    saving = false;

    constructor(
        private settingsService: CompanyRequestSettingsService,
        private applicationsService: RequestApplicationsService,
        private urlState: UrlQueryStateService,
        private authStateService: AuthStateService,
        private route: ActivatedRoute,
    ) {}

    async ngOnInit(): Promise<void> {
        this.readStateFromUrl();
        await this.loadAll();
    }

    ngOnDestroy(): void {
        if (this.searchTimer) clearTimeout(this.searchTimer);
    }

    setTab(tab: SettingsTab): void {
        if (this.activeTab === tab) return;
        this.activeTab = tab;
        this.writeStateToUrl();
    }

    // ── Liste ──
    // Şirketler, seviyeler ve uygulamalar birlikte yüklenir; biri gelmezse eksik seçim listesiyle düzenleme açılmaz.
    // Sessiz yenilemede (seviye sekmesindeki değişiklikten sonra) yükleniyor göstergesi çıkmaz.
    async loadAll(silent = false): Promise<void> {
        if (!silent) this.loading = true;
        this.loadError = '';
        try {
            const [settings, levels, applications] = await Promise.all([
                this.settingsService.getAll(),
                this.settingsService.getPriorityLevels(),
                this.applicationsService.getPaged({
                    companyId: this.authStateService.profile?.companyId ?? '',
                    pageNumber: 1,
                    pageSize: 1000,
                }),
            ]);
            this.applications = this.extractArray<RequestApplicationResponse>(applications?.data)
                .sort((a, b) => (a.applicationName ?? '').localeCompare(b.applicationName ?? '', 'tr'));
            this.levels = this.extractArray<CompanyPriorityLevelResponse>(levels?.data)
                .sort((a, b) => a.order - b.order || (a.name ?? '').localeCompare(b.name ?? '', 'tr'));
            this.items = this.extractArray<CompanyRequestSettingResponse>(settings?.data)
                .sort((a, b) => (a.companyName ?? '').localeCompare(b.companyName ?? '', 'tr'));
        } catch (err) {
            this.items = [];
            this.loadError = describeHttpError(err) || t('Şirket talep ayarları yüklenemedi.');
        } finally {
            this.loading = false;
        }
        this.buildApplicationNames();
        this.applyFilterAndPaging();
        this.writeStateToUrl();
    }

    private buildApplicationNames(): void {
        const nameById = new Map(this.applications.map(a => [a.id, a.applicationName ?? '']));
        this.applicationNamesByCompany = new Map(this.items.map(item => [
            item.companyId,
            (item.applicationIds ?? [])
                .map(id => nameById.get(id) ?? '')
                .filter(name => !!name)
                .sort((a, b) => a.localeCompare(b, 'tr'))
                .join(', '),
        ]));
    }

    applicationNames(item: CompanyRequestSettingResponse): string {
        return this.applicationNamesByCompany.get(item.companyId) ?? '';
    }

    applyFilterAndPaging(): void {
        const term = this.filterText.trim().toLocaleLowerCase('tr');
        this.filteredItems = this.items.filter(item =>
            !term || [item.companyName, item.priorityLevelName, this.applicationNames(item)]
                .some(value => (value ?? '').toLocaleLowerCase('tr').includes(term)));

        this.totalPages = Math.max(1, Math.ceil(this.filteredItems.length / this.pageSize));
        // Adresteki sayfa artık yoksa ilk sayfa açılır
        if (this.currentPage > this.totalPages) this.currentPage = 1;
        this.totalPagesArray = Array.from({ length: this.totalPages }, (_, i) => i + 1);

        const start = (this.currentPage - 1) * this.pageSize;
        this.pagedItems = this.filteredItems.slice(start, start + this.pageSize);
    }

    // Liste anında süzülür; adres 400 ms duraksamadan sonra yazılır
    onFilterChange(): void {
        this.currentPage = 1;
        this.applyFilterAndPaging();
        if (this.searchTimer) clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => this.writeStateToUrl(), SEARCH_DEBOUNCE_MS);
    }

    clearFilter(): void {
        this.filterText = '';
        this.currentPage = 1;
        this.applyFilterAndPaging();
        this.writeStateToUrl();
    }

    setPage(page: number): void {
        if (page < 1 || page > this.totalPages || page === this.currentPage) return;
        this.currentPage = page;
        this.applyFilterAndPaging();
        this.writeStateToUrl();
    }

    // Seviye eklendi / değişti / silindi: şirket listesi ve seçim listesi yenilenir
    onLevelsChanged(): void {
        void this.loadAll(true);
    }

    // ── Düzenle ──
    // Pasif seviye / uygulama yalnız şirkette zaten seçiliyse listede kalır
    openEdit(item: CompanyRequestSettingResponse): void {
        this.selectedItem = item;
        this.formPriorityLevelId = item.priorityLevelId ?? '';
        this.formDailyLimit = item.dailyRequestLimit ?? null;
        this.selectedApplicationIds = new Set(item.applicationIds ?? []);
        this.modalLevels = this.levels.filter(l => !l.isBlocked || l.id === item.priorityLevelId);
        this.modalApplications = this.applications.filter(a => !a.isBlocked || this.selectedApplicationIds.has(a.id));
        this.showModal = true;
    }

    closeModal(): void {
        if (!this.saving) this.showModal = false;
    }

    isApplicationSelected(application: RequestApplicationResponse): boolean {
        return this.selectedApplicationIds.has(application.id);
    }

    toggleApplication(application: RequestApplicationResponse, checked: boolean): void {
        if (checked) this.selectedApplicationIds.add(application.id);
        else this.selectedApplicationIds.delete(application.id);
    }

    // Pasif uygulama toplu seçime girmez (yeni talepte zaten listelenmez)
    selectAllApplications(): void {
        this.modalApplications.filter(a => !a.isBlocked).forEach(a => this.selectedApplicationIds.add(a.id));
    }

    clearApplications(): void {
        this.modalApplications.forEach(a => this.selectedApplicationIds.delete(a.id));
    }

    get selectedApplicationCount(): number {
        return this.modalApplications.filter(a => this.selectedApplicationIds.has(a.id)).length;
    }

    get dailyLimitValid(): boolean {
        return isValidDailyRequestLimit(this.formDailyLimit);
    }

    async save(): Promise<void> {
        const target = this.selectedItem;
        if (!target || this.saving || !this.dailyLimitValid) return;

        this.saving = true;
        try {
            await this.settingsService.update(target.companyId, {
                priorityLevelId: this.formPriorityLevelId || null,
                applicationIds: Array.from(this.selectedApplicationIds),
                dailyRequestLimit: this.formDailyLimit ?? null,
            });
            this.showModal = false;
            showToast('success', t('Şirket talep ayarları kaydedildi.'));
            await this.loadAll();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Şirket talep ayarları kaydedilemedi.'));
        } finally {
            this.saving = false;
        }
    }

    @HostListener('document:keydown.escape')
    onEscape(): void {
        if (this.showModal) this.closeModal();
    }

    // ── Adres çubuğu ──
    // Adresten gelen sekme tanınmıyorsa, sayfa sayı değilse yok sayılır
    private readStateFromUrl(): void {
        const read = (key: string) => this.urlState.read(this.route, key);
        this.activeTab = read(LIST_QUERY.tab) === LEVELS_TAB_VALUE ? 'levels' : 'companies';
        this.filterText = read(LIST_QUERY.search);
        const page = Number(read(LIST_QUERY.page));
        this.currentPage = Number.isInteger(page) && page > 0 ? page : 1;
    }

    private writeStateToUrl(): void {
        this.urlState.write(this.route, {
            [LIST_QUERY.tab]: this.activeTab === 'levels' ? LEVELS_TAB_VALUE : null,
            [LIST_QUERY.search]: this.filterText,
            [LIST_QUERY.page]: this.currentPage > 1 ? this.currentPage : null,
        });
    }

    private extractArray<T>(response: unknown): T[] {
        if (Array.isArray(response)) return response as T[];

        if (response && typeof response === 'object') {
            const r = response as { $values?: unknown; data?: unknown; items?: unknown; result?: unknown };
            if (Array.isArray(r.$values)) return r.$values as T[];
            if (Array.isArray(r.data)) return r.data as T[];
            if (Array.isArray(r.items)) return r.items as T[];
            if (Array.isArray(r.result)) return r.result as T[];
        }

        return [];
    }
}
