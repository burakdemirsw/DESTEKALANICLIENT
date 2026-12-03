import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { RowActions } from '@app/components/row-actions/row-actions';
import { ConfirmModal } from '@app/components/confirm-modal';
import { CannedReplySortModal } from '@app/components/canned-reply-sort-modal/canned-reply-sort-modal';
import { CannedRepliesService } from '@core/services/canned-replies.service';
import { RequestStatusesService } from '@core/services/request-statuses.service';
import { UrlQueryStateService } from '@core/services/url-query-state.service';
import { AuthStateService } from '@core/services/auth-state.service';
import { CannedReplyResponse } from '@core/models/canned-reply/canned-reply.models';
import { RequestStatusResponse } from '@core/models/request-status/request-status.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

interface CannedReplyForm {
    title: string;
    text: string;
    order: number | null;
    isBlocked: boolean;
    // '' : durum sorulmaz
    requestStatusId: string;
}

const MAX_TITLE_LENGTH = 100;
const SEARCH_DEBOUNCE_MS = 400;

function emptyForm(order: number): CannedReplyForm {
    return { title: '', text: '', order, isBlocked: false, requestStatusId: '' };
}

// Destek yöneticilerinin ortak hazır yanıtları: talep detayındaki yanıt kutusuna tek tıkla eklenen metinler.
// Yanıta isteğe bağlı bir talep durumu bağlanır: yanıt gönderilince talep detayı talebi o duruma çekmeyi sorar.
// Liste ucu sayfalı değil; arama ve sayfalama tarayıcıda yapılır. Yalnız yönetici.
@Component({
    selector: 'app-canned-replies-page',
    imports: [CommonModule, FormsModule, RowActions, ConfirmModal, CannedReplySortModal, TranslatePipe],
    templateUrl: './canned-replies.html',
    styleUrl: './canned-replies.scss',
})
export class CannedRepliesPage implements OnInit, OnDestroy {
    readonly maxTitleLength = MAX_TITLE_LENGTH;

    loading = false;
    loadError = '';

    // DataTable (tarayıcıda filtre + sayfalama)
    items: CannedReplyResponse[] = [];
    filterText = '';
    filteredItems: CannedReplyResponse[] = [];
    pagedItems: CannedReplyResponse[] = [];
    currentPage = 1;
    pageSize = 10;
    totalPages = 1;
    totalPagesArray: number[] = [];
    private searchTimer: ReturnType<typeof setTimeout> | null = null;

    // Ekle / düzenle
    showModal = false;
    selectedItem: CannedReplyResponse | null = null;
    form: CannedReplyForm = emptyForm(1);
    saving = false;
    modalError = '';

    // Sıralama penceresi
    showSortModal = false;

    // Silme onayı
    deleteTarget: CannedReplyResponse | null = null;
    deleting = false;

    // Yanıta bağlanabilecek talep durumları (alınamazsa seçim gösterilmez, yanıttaki durum korunur)
    statuses: RequestStatusResponse[] = [];

    constructor(
        private service: CannedRepliesService,
        private statusService: RequestStatusesService,
        private authStateService: AuthStateService,
        private urlState: UrlQueryStateService,
        private route: ActivatedRoute,
    ) {}

    ngOnInit(): void {
        this.readStateFromUrl();
        this.loadItems();
        this.loadStatuses();
    }

    ngOnDestroy(): void {
        if (this.searchTimer) clearTimeout(this.searchTimer);
    }

    get isEdit(): boolean {
        return !!this.selectedItem;
    }

    get titleError(): string {
        const length = this.form.title.trim().length;
        if (!length) return t('Başlık zorunludur.');
        if (length > MAX_TITLE_LENGTH) return t('En çok {max} karakter olabilir.', { max: MAX_TITLE_LENGTH });
        return '';
    }

    get textError(): string {
        return this.form.text.trim() ? '' : t('Yanıt metni zorunludur.');
    }

    get orderError(): string {
        return this.form.order === null || !Number.isInteger(this.form.order) || this.form.order < 0
            ? t('Sıra 0 ya da daha büyük bir tam sayı olmalıdır.')
            : '';
    }

    // Pasif durum yeni seçilmez; düzenlenen yanıtta seçili olan listede kalır
    get statusOptions(): RequestStatusResponse[] {
        return this.statuses.filter(status => !status.isBlocked || status.id === this.form.requestStatusId);
    }

    get canSave(): boolean {
        return !this.saving && !this.titleError && !this.textError && !this.orderError;
    }

    // Pasifler de listelenir (yanıt kutusunda yalnız aktifler görünür)
    async loadItems(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            const response = await this.service.getAllRaw(true);
            this.items = this.extractArray<CannedReplyResponse>(response?.data)
                .sort((a, b) => a.order - b.order || (a.title ?? '').localeCompare(b.title ?? '', 'tr'));
        } catch (err) {
            this.items = [];
            this.loadError = describeHttpError(err) || t('Hazır yanıtlar yüklenemedi.');
        } finally {
            this.loading = false;
        }
        this.applyFilterAndPaging();
        this.writeStateToUrl();
    }

    private async loadStatuses(): Promise<void> {
        try {
            const response = await this.statusService.getPaged({
                companyId: this.authStateService.profile?.companyId ?? '',
                pageNumber: 1,
                pageSize: 1000,
            });
            this.statuses = [...(response?.data?.items ?? [])].sort((a, b) => a.order - b.order);
        } catch {
            this.statuses = [];
        }
    }

    applyFilterAndPaging(): void {
        const term = this.filterText.trim().toLocaleLowerCase('tr');
        this.filteredItems = term
            ? this.items.filter(item =>
                [item.title, item.text, item.createdByUserName, item.requestStatusName]
                    .some(value => (value ?? '').toLocaleLowerCase('tr').includes(term)))
            : [...this.items];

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

    setPage(page: number): void {
        if (page < 1 || page > this.totalPages || page === this.currentPage) return;
        this.currentPage = page;
        this.applyFilterAndPaging();
        this.writeStateToUrl();
    }

    // Hiç güncellenmemiş kayıtta güncelleme tarihi boş ya da varsayılan gelebilir; o zaman eklenme tarihi gösterilir
    lastChanged(item: CannedReplyResponse): string {
        const updated = Date.parse(item.updatedDate);
        const created = Date.parse(item.createdDate);
        if (Number.isNaN(updated) || (!Number.isNaN(created) && updated < created)) return item.createdDate;
        return item.updatedDate;
    }

    // Yeni yanıt listenin sonuna eklenir (sıra değiştirilebilir)
    openCreate(): void {
        const lastOrder = this.items.reduce((max, item) => Math.max(max, item.order), 0);
        this.selectedItem = null;
        this.form = emptyForm(lastOrder + 1);
        this.modalError = '';
        this.showModal = true;
    }

    openEdit(item: CannedReplyResponse): void {
        this.selectedItem = item;
        this.form = {
            title: item.title ?? '',
            text: item.text ?? '',
            order: item.order,
            isBlocked: item.isBlocked,
            requestStatusId: item.requestStatusId ?? '',
        };
        this.modalError = '';
        this.showModal = true;
    }

    closeModal(): void {
        if (!this.saving) this.showModal = false;
    }

    async save(): Promise<void> {
        if (!this.canSave) return;
        this.saving = true;
        this.modalError = '';
        const wasEdit = this.isEdit;
        const title = this.form.title.trim();
        const text = this.form.text.trim();
        const order = this.form.order ?? 0;
        const requestStatusId = this.form.requestStatusId || null;
        try {
            if (this.selectedItem) {
                await this.service.update(this.selectedItem.id, { title, text, order, isBlocked: this.form.isBlocked, requestStatusId });
            } else {
                await this.service.create({ title, text, order, requestStatusId });
            }
            this.showModal = false;
            showToast('success', wasEdit ? t('Hazır yanıt güncellendi.') : t('Hazır yanıt eklendi.'));
            await this.loadItems();
        } catch (err) {
            this.modalError = describeHttpError(err) || t('Hazır yanıt kaydedilemedi.');
        } finally {
            this.saving = false;
        }
    }

    onSorted(): void {
        this.showSortModal = false;
        this.loadItems();
    }

    askDelete(item: CannedReplyResponse): void {
        this.deleteTarget = item;
    }

    cancelDelete(): void {
        if (!this.deleting) this.deleteTarget = null;
    }

    async confirmDelete(): Promise<void> {
        const target = this.deleteTarget;
        if (!target || this.deleting) return;
        this.deleting = true;
        try {
            await this.service.delete(target.id);
            this.deleteTarget = null;
            showToast('success', t('Hazır yanıt silindi.'));
            await this.loadItems();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Hazır yanıt silinemedi.'));
        } finally {
            this.deleting = false;
        }
    }

    // Silme onayı kendi Esc'ini dinler (ConfirmModal); burada yalnız ekle / düzenle penceresi kapanır
    @HostListener('document:keydown.escape')
    onEscape(): void {
        if (this.showModal && !this.deleteTarget) this.closeModal();
    }

    private readStateFromUrl(): void {
        this.filterText = this.urlState.read(this.route, 'q');
        const page = Number(this.urlState.read(this.route, 'page'));
        this.currentPage = Number.isInteger(page) && page > 0 ? page : 1;
    }

    private writeStateToUrl(): void {
        this.urlState.write(this.route, {
            q: this.filterText,
            page: this.currentPage > 1 ? this.currentPage : null,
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
