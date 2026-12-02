import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { RowActions } from '@app/components/row-actions/row-actions';
import { ConfirmModal } from '@app/components/confirm-modal';
import { RequestApplicationAreasService } from '@core/services/request-application-areas.service';
import { RequestApplicationsService } from '@core/services/request-applications.service';
import { UrlQueryStateService } from '@core/services/url-query-state.service';
import { AuthStateService } from '@core/services/auth-state.service';
import { RequestApplicationAreaResponse } from '@core/models/request-application-area/request-application-area.models';
import { RequestApplicationResponse } from '@core/models/request-application/request-application.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { nextAreaOrder, REQUEST_AREA_NAME_MAX_LENGTH } from '@/app/utils/request-application-area';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

interface AreaForm {
    applicationId: string;
    name: string;
    description: string;
    order: number | null;
    isBlocked: boolean;
}

const MAX_NAME_LENGTH = REQUEST_AREA_NAME_MAX_LENGTH;
const MAX_DESCRIPTION_LENGTH = 500;
const SEARCH_DEBOUNCE_MS = 400;

// Adres çubuğundaki parametreler (sayfa yenilenince / bağlantı paylaşılınca aynı liste açılır)
const LIST_QUERY = {
    search: 'q',
    application: 'uygulama',
    page: 'sayfa',
} as const;

/**
 * Hata Alanları: talep uygulamalarının alt başlıkları (örn. Raf Takip > Sipariş Toplama). Talep açan, uygulamayı
 * seçtikten sonra isteğe bağlı olarak alanı seçer; talep listeleri alana göre süzülür. Pasif alan yeni talepte
 * listelenmez, eski taleplerde görünmeye devam eder. Yalnız yönetici (yetkiyi API verir).
 */
@Component({
    selector: 'app-request-application-areas-page',
    imports: [CommonModule, FormsModule, RowActions, ConfirmModal, TranslatePipe],
    templateUrl: './request-application-areas.html',
    styleUrl: './request-application-areas.scss',
})
export class RequestApplicationAreasPage implements OnInit, OnDestroy {
    readonly maxNameLength = MAX_NAME_LENGTH;
    readonly maxDescriptionLength = MAX_DESCRIPTION_LENGTH;

    loading = false;
    loadError = '';
    applications: RequestApplicationResponse[] = [];

    // DataTable (tarayıcıda filtre + sayfalama)
    items: RequestApplicationAreaResponse[] = [];
    filterText = '';
    applicationFilter = '';
    filteredItems: RequestApplicationAreaResponse[] = [];
    pagedItems: RequestApplicationAreaResponse[] = [];
    currentPage = 1;
    pageSize = 10;
    totalPages = 1;
    totalPagesArray: number[] = [];
    private searchTimer: ReturnType<typeof setTimeout> | null = null;

    // Ekle / düzenle
    showModal = false;
    selectedItem: RequestApplicationAreaResponse | null = null;
    form: AreaForm = this.emptyForm('');
    saving = false;
    saveAttempted = false;
    modalError = '';

    // Silme onayı
    deleteTarget: RequestApplicationAreaResponse | null = null;
    deleting = false;

    constructor(
        private areasService: RequestApplicationAreasService,
        private applicationsService: RequestApplicationsService,
        private urlState: UrlQueryStateService,
        private authStateService: AuthStateService,
        private route: ActivatedRoute,
    ) {}

    async ngOnInit(): Promise<void> {
        await this.loadApplications();
        this.readStateFromUrl();
        await this.loadItems();
    }

    ngOnDestroy(): void {
        if (this.searchTimer) clearTimeout(this.searchTimer);
    }

    get isEdit(): boolean {
        return !!this.selectedItem;
    }

    // Yeni alan aktif uygulamaya eklenir; düzenlenen alanın uygulaması pasif olsa da listede kalır
    get selectableApplications(): RequestApplicationResponse[] {
        return this.applications.filter(a => !a.isBlocked || a.id === this.selectedItem?.applicationId);
    }

    get hasActiveFilters(): boolean {
        return !!(this.filterText.trim() || this.applicationFilter);
    }

    // ── Doğrulama ──
    get applicationError(): string {
        return this.form.applicationId ? '' : t('Uygulama seçimi zorunludur.');
    }

    get nameError(): string {
        const length = this.form.name.trim().length;
        if (!length) return t('Hata alanı adı zorunludur.');
        if (length > MAX_NAME_LENGTH) return t('En çok {max} karakter olabilir.', { max: MAX_NAME_LENGTH });
        return '';
    }

    get descriptionError(): string {
        return this.form.description.trim().length > MAX_DESCRIPTION_LENGTH
            ? t('En çok {max} karakter olabilir.', { max: MAX_DESCRIPTION_LENGTH })
            : '';
    }

    get orderError(): string {
        return this.form.order === null || !Number.isInteger(this.form.order) || this.form.order < 0
            ? t('Sıra 0 ya da daha büyük bir tam sayı olmalıdır.')
            : '';
    }

    get isFormValid(): boolean {
        return !this.applicationError && !this.nameError && !this.descriptionError && !this.orderError;
    }

    // ── Liste ──
    private async loadApplications(): Promise<void> {
        try {
            const response = await this.applicationsService.getPaged({
                companyId: this.authStateService.profile?.companyId ?? '',
                pageNumber: 1,
                pageSize: 1000,
            });
            this.applications = (response?.data?.items ?? [])
                .sort((a, b) => (a.applicationName ?? '').localeCompare(b.applicationName ?? '', 'tr'));
        } catch {
            this.applications = [];
        }
    }

    // Pasifler de listelenir (yeni talep formunda yalnız aktifler görünür)
    async loadItems(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            const response = await this.areasService.getPaged({ pageNumber: 1, pageSize: 1000 });
            this.items = response?.data?.items ?? [];
        } catch (err) {
            this.items = [];
            this.loadError = describeHttpError(err) || t('Hata alanları yüklenemedi.');
        } finally {
            this.loading = false;
        }
        this.applyFilterAndPaging();
        this.writeStateToUrl();
    }

    applyFilterAndPaging(): void {
        const term = this.filterText.trim().toLocaleLowerCase('tr');
        this.filteredItems = this.items.filter(item =>
            (!this.applicationFilter || item.applicationId === this.applicationFilter) &&
            (!term || [item.name, item.description, this.applicationName(item)]
                .some(value => (value ?? '').toLocaleLowerCase('tr').includes(term))));

        this.totalPages = Math.max(1, Math.ceil(this.filteredItems.length / this.pageSize));
        // Adresteki ya da silmeden sonra kalan sayfa artık yoksa ilk sayfa açılır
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

    onApplicationFilterChange(): void {
        this.currentPage = 1;
        this.applyFilterAndPaging();
        this.writeStateToUrl();
    }

    clearFilters(): void {
        this.filterText = '';
        this.applicationFilter = '';
        this.onApplicationFilterChange();
    }

    setPage(page: number): void {
        if (page < 1 || page > this.totalPages || page === this.currentPage) return;
        this.currentPage = page;
        this.applyFilterAndPaging();
        this.writeStateToUrl();
    }

    // API adı göndermezse yüklenen uygulamalardan bulunur
    applicationName(item: RequestApplicationAreaResponse): string {
        return item.applicationName
            || this.applications.find(a => a.id === item.applicationId)?.applicationName
            || '-';
    }

    // ── Ekle / düzenle ──
    private emptyForm(applicationId: string): AreaForm {
        return { applicationId, name: '', description: '', order: this.nextOrder(applicationId), isBlocked: false };
    }

    // Yeni alan, uygulamanın alanlarının sonuna eklenir (sıra değiştirilebilir)
    private nextOrder(applicationId: string): number {
        return nextAreaOrder(this.items, applicationId);
    }

    // Listede bir uygulama süzülmüşse yeni alan o uygulamayla açılır
    openCreate(): void {
        const filtered = this.applications.find(a => a.id === this.applicationFilter && !a.isBlocked);
        this.selectedItem = null;
        this.form = this.emptyForm(filtered?.id ?? '');
        this.saveAttempted = false;
        this.modalError = '';
        this.showModal = true;
    }

    openEdit(item: RequestApplicationAreaResponse): void {
        this.selectedItem = item;
        this.form = {
            applicationId: item.applicationId,
            name: item.name ?? '',
            description: item.description ?? '',
            order: item.order,
            isBlocked: item.isBlocked,
        };
        this.saveAttempted = false;
        this.modalError = '';
        this.showModal = true;
    }

    // Yeni alanda uygulama değişince sıra o uygulamanın sonuna alınır
    onFormApplicationChange(): void {
        if (!this.isEdit) this.form.order = this.nextOrder(this.form.applicationId);
    }

    closeModal(): void {
        if (!this.saving) this.showModal = false;
    }

    async save(): Promise<void> {
        if (this.saving) return;
        this.saveAttempted = true;
        if (!this.isFormValid) return;

        this.saving = true;
        this.modalError = '';
        const wasEdit = this.isEdit;
        const body = {
            applicationId: this.form.applicationId,
            name: this.form.name.trim(),
            description: this.form.description.trim() || null,
            order: this.form.order ?? 0,
        };
        try {
            if (this.selectedItem) {
                await this.areasService.update(this.selectedItem.id, { ...body, isBlocked: this.form.isBlocked });
            } else {
                await this.areasService.create(body);
            }
            this.showModal = false;
            showToast('success', wasEdit ? t('Hata alanı güncellendi.') : t('Hata alanı eklendi.'));
            await this.loadItems();
        } catch (err) {
            this.modalError = describeHttpError(err) || t('Hata alanı kaydedilemedi.');
        } finally {
            this.saving = false;
        }
    }

    // ── Silme ──
    askDelete(item: RequestApplicationAreaResponse): void {
        this.deleteTarget = item;
    }

    cancelDelete(): void {
        if (!this.deleting) this.deleteTarget = null;
    }

    get deleteMessage(): string {
        const target = this.deleteTarget;
        if (!target) return '';
        return t('“{application} › {name}” hata alanı silinecek; bu alanı seçmiş taleplerde alan boş kalır. Bu işlem geri alınamaz; yalnız yeni taleplerde gizlemek için pasif yapabilirsiniz.',
            { application: this.applicationName(target), name: target.name });
    }

    async confirmDelete(): Promise<void> {
        const target = this.deleteTarget;
        if (!target || this.deleting) return;
        this.deleting = true;
        try {
            await this.areasService.delete(target.id);
            this.deleteTarget = null;
            showToast('success', t('Hata alanı silindi.'));
            await this.loadItems();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Hata alanı silinemedi.'));
        } finally {
            this.deleting = false;
        }
    }

    // Silme onayı kendi Esc'ini dinler (ConfirmModal); burada yalnız ekle / düzenle penceresi kapanır
    @HostListener('document:keydown.escape')
    onEscape(): void {
        if (this.showModal && !this.deleteTarget) this.closeModal();
    }

    // ── Adres çubuğu ──
    // Adresten gelen uygulama listede yoksa, sayfa sayı değilse yok sayılır
    private readStateFromUrl(): void {
        const read = (key: string) => this.urlState.read(this.route, key);
        this.filterText = read(LIST_QUERY.search);
        const applicationId = read(LIST_QUERY.application);
        this.applicationFilter = this.applications.some(a => a.id === applicationId) ? applicationId : '';
        const page = Number(read(LIST_QUERY.page));
        this.currentPage = Number.isInteger(page) && page > 0 ? page : 1;
    }

    private writeStateToUrl(): void {
        this.urlState.write(this.route, {
            [LIST_QUERY.search]: this.filterText,
            [LIST_QUERY.application]: this.applicationFilter,
            [LIST_QUERY.page]: this.currentPage > 1 ? this.currentPage : null,
        });
    }
}
