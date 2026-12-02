import { Component, EventEmitter, HostListener, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RowActions } from '@app/components/row-actions/row-actions';
import { ConfirmModal } from '@app/components/confirm-modal';
import { CompanyRequestSettingsService } from '@core/services/company-request-settings.service';
import {
    COMPANY_PRIORITY_LEVEL_NAME_MAX_LENGTH,
    CompanyPriorityLevelResponse,
} from '@core/models/company-request-setting/company-request-setting.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

interface LevelForm {
    name: string;
    order: number | null;
    isBlocked: boolean;
}

/**
 * Şirket öncelik seviyeleri (Şirket Talep Ayarları > Öncelik Seviyeleri): ad + sıra; sırası küçük olan seviye daha
 * önceliklidir. Ekleme, düzenleme ve silmeden sonra `changed` ile sayfaya haber verir (şirket listesi ve seçim
 * listesi yenilensin). Yalnız yönetici (yetkiyi API verir).
 */
@Component({
    selector: 'app-company-priority-levels',
    imports: [FormsModule, RowActions, ConfirmModal, TranslatePipe],
    templateUrl: './company-priority-levels.html',
    styleUrl: './company-priority-levels.scss',
})
export class CompanyPriorityLevels implements OnInit {
    @Output() changed = new EventEmitter<void>();

    readonly maxNameLength = COMPANY_PRIORITY_LEVEL_NAME_MAX_LENGTH;

    loading = false;
    loadError = '';

    // DataTable (tarayıcıda filtre + sayfalama)
    items: CompanyPriorityLevelResponse[] = [];
    filterText = '';
    filteredItems: CompanyPriorityLevelResponse[] = [];
    pagedItems: CompanyPriorityLevelResponse[] = [];
    currentPage = 1;
    pageSize = 10;
    totalPages = 1;
    totalPagesArray: number[] = [];

    // Ekle / düzenle
    showModal = false;
    selectedItem: CompanyPriorityLevelResponse | null = null;
    form: LevelForm = { name: '', order: 1, isBlocked: false };
    nameTouched = false;
    saving = false;
    modalError = '';

    // Silme onayı
    deleteTarget: CompanyPriorityLevelResponse | null = null;
    deleting = false;

    constructor(private settingsService: CompanyRequestSettingsService) {}

    ngOnInit(): void {
        void this.loadItems();
    }

    get isEdit(): boolean {
        return !!this.selectedItem;
    }

    // ── Doğrulama ──
    get nameError(): string {
        const length = this.form.name.trim().length;
        if (!length) return t('Seviye adı zorunludur.');
        if (length > this.maxNameLength) return t('En çok {max} karakter olabilir.', { max: this.maxNameLength });
        return '';
    }

    get orderError(): string {
        return this.form.order === null || !Number.isInteger(this.form.order) || this.form.order < 0
            ? t('Sıra 0 ya da daha büyük bir tam sayı olmalıdır.')
            : '';
    }

    get isFormValid(): boolean {
        return !this.nameError && !this.orderError;
    }

    // ── Liste ──
    async loadItems(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            const response = await this.settingsService.getPriorityLevels();
            this.items = this.extractArray<CompanyPriorityLevelResponse>(response?.data)
                .sort((a, b) => a.order - b.order || (a.name ?? '').localeCompare(b.name ?? '', 'tr'));
        } catch (err) {
            this.items = [];
            this.loadError = describeHttpError(err) || t('Öncelik seviyeleri yüklenemedi.');
        } finally {
            this.loading = false;
        }
        this.applyFilterAndPaging();
    }

    applyFilterAndPaging(): void {
        const term = this.filterText.trim().toLocaleLowerCase('tr');
        this.filteredItems = this.items.filter(item =>
            !term || (item.name ?? '').toLocaleLowerCase('tr').includes(term));

        this.totalPages = Math.max(1, Math.ceil(this.filteredItems.length / this.pageSize));
        // Silmeden sonra kalan sayfa artık yoksa ilk sayfa açılır
        if (this.currentPage > this.totalPages) this.currentPage = 1;
        this.totalPagesArray = Array.from({ length: this.totalPages }, (_, i) => i + 1);

        const start = (this.currentPage - 1) * this.pageSize;
        this.pagedItems = this.filteredItems.slice(start, start + this.pageSize);
    }

    onFilterChange(): void {
        this.currentPage = 1;
        this.applyFilterAndPaging();
    }

    clearFilter(): void {
        this.filterText = '';
        this.onFilterChange();
    }

    setPage(page: number): void {
        if (page < 1 || page > this.totalPages || page === this.currentPage) return;
        this.currentPage = page;
        this.applyFilterAndPaging();
    }

    // ── Ekle / düzenle ──
    // Yeni seviye listenin sonuna (en düşük öncelik) eklenir; sıra değiştirilebilir
    openCreate(): void {
        const lastOrder = this.items.reduce((max, item) => Math.max(max, item.order), 0);
        this.selectedItem = null;
        this.form = { name: '', order: lastOrder + 1, isBlocked: false };
        this.openModal();
    }

    openEdit(item: CompanyPriorityLevelResponse): void {
        this.selectedItem = item;
        this.form = { name: item.name ?? '', order: item.order, isBlocked: item.isBlocked };
        this.openModal();
    }

    private openModal(): void {
        this.nameTouched = false;
        this.modalError = '';
        this.showModal = true;
    }

    closeModal(): void {
        if (!this.saving) this.showModal = false;
    }

    async save(): Promise<void> {
        if (this.saving) return;
        this.nameTouched = true;
        if (!this.isFormValid) return;

        this.saving = true;
        this.modalError = '';
        const body = { name: this.form.name.trim(), order: this.form.order ?? 0 };
        try {
            if (this.selectedItem) {
                await this.settingsService.updatePriorityLevel(this.selectedItem.id, { ...body, isBlocked: this.form.isBlocked });
                showToast('success', t('Öncelik seviyesi güncellendi.'));
            } else {
                await this.settingsService.createPriorityLevel(body);
                showToast('success', t('Öncelik seviyesi eklendi.'));
            }
            this.showModal = false;
            this.changed.emit();
            await this.loadItems();
        } catch (err) {
            this.modalError = describeHttpError(err) || t('Öncelik seviyesi kaydedilemedi.');
        } finally {
            this.saving = false;
        }
    }

    // ── Silme ──
    askDelete(item: CompanyPriorityLevelResponse): void {
        this.deleteTarget = item;
    }

    cancelDelete(): void {
        if (!this.deleting) this.deleteTarget = null;
    }

    get deleteMessage(): string {
        const target = this.deleteTarget;
        if (!target) return '';
        return target.companyCount > 0
            ? t('“{name}” seviyesi silinecek. Bu seviyedeki {count} şirketin önceliği kaldırılır. Bu işlem geri alınamaz.',
                { name: target.name, count: target.companyCount })
            : t('“{name}” seviyesi silinecek. Bu seviyeye bağlı şirket yok. Bu işlem geri alınamaz.', { name: target.name });
    }

    async confirmDelete(): Promise<void> {
        const target = this.deleteTarget;
        if (!target || this.deleting) return;
        this.deleting = true;
        try {
            await this.settingsService.deletePriorityLevel(target.id);
            this.deleteTarget = null;
            showToast('success', t('Öncelik seviyesi silindi.'));
            this.changed.emit();
            await this.loadItems();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Öncelik seviyesi silinemedi.'));
        } finally {
            this.deleting = false;
        }
    }

    // Silme onayı kendi Esc'ini dinler (ConfirmModal); burada yalnız ekle / düzenle penceresi kapanır
    @HostListener('document:keydown.escape')
    onEscape(): void {
        if (this.showModal && !this.deleteTarget) this.closeModal();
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
