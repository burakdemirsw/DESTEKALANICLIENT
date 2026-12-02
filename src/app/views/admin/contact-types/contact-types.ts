import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { RowActions } from '@app/components/row-actions/row-actions';
import { ConfirmModal } from '@app/components/confirm-modal';
import { ContactTypesService } from '@core/services/contact-types.service';
import { UrlQueryStateService } from '@core/services/url-query-state.service';
import { ContactTypeResponse, RequestContactMethod } from '@core/models/contact-type/contact-type.models';
import { PagedResult } from '@core/models/pagination.model';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { findContactMethod, REQUEST_CONTACT_METHODS } from '@/app/utils/request-contact-method';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

interface ContactTypeForm {
    name: string;
    description: string;
    order: number | null;
    isBlocked: boolean;
    // Yeni talepteki iletişim yöntemi; null: tip talep formunda gösterilmez
    contactMethod: RequestContactMethod | null;
}

// API'deki sınırlarla aynı (ContactTypeService)
const MAX_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 500;
const SEARCH_DEBOUNCE_MS = 400;

function emptyForm(order: number): ContactTypeForm {
    return { name: '', description: '', order, isBlocked: false, contactMethod: null };
}

// İletişim tipleri (AnyDesk No, Telefon No vb.): şirketlerden istenen iletişim bilgisinin türleri. Yalnız yönetici.
@Component({
    selector: 'app-contact-types-page',
    imports: [CommonModule, FormsModule, RowActions, ConfirmModal, TranslatePipe],
    templateUrl: './contact-types.html',
    styleUrl: './contact-types.scss',
})
export class ContactTypesPage implements OnInit, OnDestroy {
    readonly maxNameLength = MAX_NAME_LENGTH;
    readonly maxDescriptionLength = MAX_DESCRIPTION_LENGTH;
    readonly contactMethods = REQUEST_CONTACT_METHODS;

    loading = false;
    loadError = '';

    // DataTable (sunucu taraflı sayfalama)
    filterText = '';
    filteredItems: ContactTypeResponse[] = [];
    pagedItems: ContactTypeResponse[] = [];
    currentPage = 1;
    pageSize = 10;
    totalPages = 1;
    totalCount = 0;
    totalPagesArray: number[] = [];
    private searchTimer: ReturnType<typeof setTimeout> | null = null;

    // Ekle / düzenle
    showModal = false;
    selectedItem: ContactTypeResponse | null = null;
    form: ContactTypeForm = emptyForm(1);
    saving = false;
    modalError = '';

    // Silme onayı
    deleteTarget: ContactTypeResponse | null = null;
    deleting = false;

    constructor(
        private service: ContactTypesService,
        private urlState: UrlQueryStateService,
        private route: ActivatedRoute,
    ) {}

    ngOnInit(): void {
        this.readStateFromUrl();
        this.applyFilterAndPaging();
    }

    ngOnDestroy(): void {
        if (this.searchTimer) clearTimeout(this.searchTimer);
    }

    get isEdit(): boolean {
        return !!this.selectedItem;
    }

    get nameError(): string {
        const length = this.form.name.trim().length;
        if (!length) return t('Tip adı zorunludur.');
        if (length > MAX_NAME_LENGTH) return t('En çok {max} karakter olabilir.', { max: MAX_NAME_LENGTH });
        return '';
    }

    get descriptionError(): string {
        return this.form.description.trim().length > MAX_DESCRIPTION_LENGTH ? t('En çok {max} karakter olabilir.', { max: MAX_DESCRIPTION_LENGTH }) : '';
    }

    get orderError(): string {
        return this.form.order === null || !Number.isInteger(this.form.order) || this.form.order < 0
            ? t('Sıra 0 ya da daha büyük bir tam sayı olmalıdır.')
            : '';
    }

    get canSave(): boolean {
        return !this.saving && !this.nameError && !this.descriptionError && !this.orderError;
    }

    /** Sunucudan geçerli arama ve sayfayı ister. */
    async applyFilterAndPaging(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        this.writeStateToUrl();
        try {
            const response = await this.service.getPaged({
                pageNumber: this.currentPage,
                pageSize: this.pageSize,
                searchTerm: this.filterText.trim() || undefined,
            });
            const paged = PagedResult.from<ContactTypeResponse>(response);
            this.filteredItems = paged.items;
            this.pagedItems = paged.items;
            this.totalCount = paged.totalCount;
            this.totalPages = Math.max(1, paged.totalPages || Math.ceil(this.totalCount / this.pageSize));

            // Adresteki sayfa artık yoksa ilk sayfa açılır
            if (this.currentPage > this.totalPages && this.totalCount > 0) {
                this.currentPage = 1;
                return this.applyFilterAndPaging();
            }
            this.totalPagesArray = Array.from({ length: this.totalPages }, (_, i) => i + 1);
        } catch (err) {
            this.filteredItems = [];
            this.pagedItems = [];
            this.totalCount = 0;
            this.totalPages = 1;
            this.totalPagesArray = [];
            this.loadError = describeHttpError(err) || t('İletişim tipleri yüklenemedi.');
        } finally {
            this.loading = false;
        }
    }

    /** Arama yazılırken 400 ms duraksamadan sonra arar. */
    onFilterChange(): void {
        if (this.searchTimer) clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => {
            this.currentPage = 1;
            this.applyFilterAndPaging();
        }, SEARCH_DEBOUNCE_MS);
    }

    setPage(page: number): void {
        if (page < 1 || page > this.totalPages || page === this.currentPage) return;
        this.currentPage = page;
        this.applyFilterAndPaging();
    }

    // Yeni tip listenin sonuna eklenir (sıra değiştirilebilir)
    openCreate(): void {
        const lastOrder = this.pagedItems.reduce((max, item) => Math.max(max, item.order), 0);
        this.selectedItem = null;
        this.form = emptyForm(lastOrder + 1);
        this.modalError = '';
        this.showModal = true;
    }

    openEdit(item: ContactTypeResponse): void {
        this.selectedItem = item;
        this.form = {
            name: item.name,
            description: item.description ?? '',
            order: item.order,
            isBlocked: item.isBlocked,
            contactMethod: item.contactMethod ?? null,
        };
        this.modalError = '';
        this.showModal = true;
    }

    contactMethodLabel(item: ContactTypeResponse): string {
        const label = findContactMethod(item.contactMethod)?.label;
        return label ? t(label) : '';
    }

    closeModal(): void {
        if (!this.saving) this.showModal = false;
    }

    async save(): Promise<void> {
        if (!this.canSave) return;
        this.saving = true;
        this.modalError = '';
        const name = this.form.name.trim();
        const description = this.form.description.trim() || null;
        const order = this.form.order ?? 0;
        const contactMethod = this.form.contactMethod;
        try {
            if (this.selectedItem) {
                await this.service.update(this.selectedItem.id, { name, description, order, isBlocked: this.form.isBlocked, contactMethod });
            } else {
                await this.service.create({ name, description, order, contactMethod });
            }
            this.showModal = false;
            showToast('success', this.isEdit ? t('İletişim tipi güncellendi.') : t('İletişim tipi eklendi.'));
            await this.applyFilterAndPaging();
        } catch (err) {
            this.modalError = describeHttpError(err) || t('İletişim tipi kaydedilemedi.');
        } finally {
            this.saving = false;
        }
    }

    askDelete(item: ContactTypeResponse): void {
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
            showToast('success', t('İletişim tipi silindi.'));
            await this.applyFilterAndPaging();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('İletişim tipi silinemedi.'));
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
}
