import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { RowActions } from '@app/components/row-actions/row-actions';
import { ConfirmModal } from '@app/components/confirm-modal';
import { UserLabelsService } from '@core/services/user-labels.service';
import { UrlQueryStateService } from '@core/services/url-query-state.service';
import { UserLabelResponse } from '@core/models/user-label/user-label.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

interface UserLabelForm {
    name: string;
    isBlocked: boolean;
}

// API'deki sınırla aynı (UserLabelService)
const MAX_NAME_LENGTH = 100;

/**
 * Kullanıcı Etiketleri: kullanıcılara verilen etiketler (Firma Sahibi, Depocu, Mağaza Çalışanı vb.). Etiket yalnız
 * bilgidir, yetkiyi etkilemez; kullanıcıya Şirketler > şirket detayı > Kullanıcılar'dan atanır. Yalnız yönetici.
 * Etiket sayısı az olduğu için liste bir kez alınır, arama ve sayfalama tarayıcıda yapılır.
 */
@Component({
    selector: 'app-user-labels-page',
    imports: [CommonModule, FormsModule, RowActions, ConfirmModal, TranslatePipe],
    templateUrl: './user-labels.html',
    styleUrl: './user-labels.scss',
})
export class UserLabelsPage implements OnInit {
    readonly maxNameLength = MAX_NAME_LENGTH;

    loading = false;
    loadError = '';
    items: UserLabelResponse[] = [];

    // DataTable
    filterText = '';
    filteredItems: UserLabelResponse[] = [];
    pagedItems: UserLabelResponse[] = [];
    currentPage = 1;
    pageSize = 10;
    totalPages = 1;
    totalPagesArray: number[] = [];

    // Ekle / düzenle
    showModal = false;
    selectedItem: UserLabelResponse | null = null;
    form: UserLabelForm = { name: '', isBlocked: false };
    saving = false;
    modalError = '';

    // Silme onayı
    deleteTarget: UserLabelResponse | null = null;
    deleting = false;

    constructor(
        private service: UserLabelsService,
        private urlState: UrlQueryStateService,
        private route: ActivatedRoute,
    ) {}

    async ngOnInit(): Promise<void> {
        this.filterText = this.urlState.read(this.route, 'q');
        const page = Number(this.urlState.read(this.route, 'page'));
        this.currentPage = Number.isInteger(page) && page > 0 ? page : 1;
        await this.load();
    }

    async load(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            const response = await this.service.getAll();
            this.items = Array.isArray(response?.data) ? response.data : [];
        } catch (err) {
            this.items = [];
            this.loadError = describeHttpError(err) || t('Kullanıcı etiketleri yüklenemedi.');
        } finally {
            this.loading = false;
            this.applyFilterAndPaging();
        }
    }

    applyFilterAndPaging(): void {
        const query = this.filterText.trim().toLocaleLowerCase('tr-TR');
        this.filteredItems = query
            ? this.items.filter(item => item.name.toLocaleLowerCase('tr-TR').includes(query))
            : [...this.items];
        this.totalPages = Math.max(1, Math.ceil(this.filteredItems.length / this.pageSize));
        // Adresteki sayfa artık yoksa ilk sayfa açılır
        if (this.currentPage > this.totalPages) this.currentPage = 1;
        this.totalPagesArray = Array.from({ length: this.totalPages }, (_, i) => i + 1);
        const start = (this.currentPage - 1) * this.pageSize;
        this.pagedItems = this.filteredItems.slice(start, start + this.pageSize);
        this.urlState.write(this.route, {
            q: this.filterText.trim(),
            page: this.currentPage > 1 ? this.currentPage : null,
        });
    }

    onFilterChange(): void {
        this.currentPage = 1;
        this.applyFilterAndPaging();
    }

    setPage(page: number): void {
        if (page < 1 || page > this.totalPages || page === this.currentPage) return;
        this.currentPage = page;
        this.applyFilterAndPaging();
    }

    get isEdit(): boolean {
        return !!this.selectedItem;
    }

    get nameError(): string {
        const length = this.form.name.trim().length;
        if (!length) return t('Etiket adı zorunludur.');
        if (length > MAX_NAME_LENGTH) return t('En çok {max} karakter olabilir.', { max: MAX_NAME_LENGTH });
        return '';
    }

    get canSave(): boolean {
        return !this.saving && !this.nameError;
    }

    openCreate(): void {
        this.selectedItem = null;
        this.form = { name: '', isBlocked: false };
        this.modalError = '';
        this.showModal = true;
    }

    openEdit(item: UserLabelResponse): void {
        this.selectedItem = item;
        this.form = { name: item.name, isBlocked: item.isBlocked };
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
        const request = { name: this.form.name.trim(), isBlocked: this.form.isBlocked };
        try {
            if (this.selectedItem) {
                await this.service.update(this.selectedItem.id, request);
            } else {
                await this.service.create({ ...request, isBlocked: false });
            }
            this.showModal = false;
            showToast('success', this.isEdit ? t('Etiket güncellendi.') : t('Etiket eklendi.'));
            await this.load();
        } catch (err) {
            this.modalError = describeHttpError(err) || t('Etiket kaydedilemedi.');
        } finally {
            this.saving = false;
        }
    }

    askDelete(item: UserLabelResponse): void {
        this.deleteTarget = item;
    }

    cancelDelete(): void {
        if (!this.deleting) this.deleteTarget = null;
    }

    get deleteMessage(): string {
        const target = this.deleteTarget;
        if (!target) return '';
        return target.userCount
            ? t('“{name}” etiketi silinecek. {count} kullanıcıdaki bu etiket de kaldırılacak. Bu işlem geri alınamaz.', {
                  name: target.name,
                  count: target.userCount,
              })
            : t('“{name}” etiketi silinecek. Bu işlem geri alınamaz.', { name: target.name });
    }

    async confirmDelete(): Promise<void> {
        const target = this.deleteTarget;
        if (!target || this.deleting) return;
        this.deleting = true;
        try {
            await this.service.delete(target.id);
            this.deleteTarget = null;
            showToast('success', t('Etiket silindi.'));
            await this.load();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Etiket silinemedi.'));
        } finally {
            this.deleting = false;
        }
    }

    // Silme onayı kendi Esc'ini dinler (ConfirmModal); burada yalnız ekle / düzenle penceresi kapanır
    @HostListener('document:keydown.escape')
    onEscape(): void {
        if (this.showModal && !this.deleteTarget) this.closeModal();
    }
}
