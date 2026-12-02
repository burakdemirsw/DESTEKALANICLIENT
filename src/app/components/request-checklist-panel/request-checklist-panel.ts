import { Component, ElementRef, Input, OnChanges, SimpleChanges, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UserRequestsService } from '@core/services/user-requests.service';
import { UserRequestChecklistItemResponse } from '@core/models/user-request/user-request-checklist.models';
import { ConfirmModal } from '@app/components/confirm-modal';
import { RowActions } from '@app/components/row-actions/row-actions';
import { LinkedText } from '@app/components/linked-text/linked-text';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { formatDateTime } from '@/app/utils/support-request.utils';
import { CHECKLIST_MAX_ITEMS, CHECKLIST_MAX_TEXT_LENGTH, checklistProgress } from '@/app/utils/request-checklist';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Talebin kontrol listesi paneli (talep detayının ana kolonu, yanıtların üstü): talepteki birden çok iş / sorun ayrı
// madde olarak yazılır, destek yöneticisi yaptıkça işaretler. Yetkiyi API verir; panel yalnız izin verilen düğmeleri
// gösterir (madde ekleme [canAdd], işaretleme [canComplete], düzenleme / silme maddenin canEdit'i).
@Component({
    selector: 'app-request-checklist-panel',
    imports: [FormsModule, ConfirmModal, RowActions, LinkedText, TranslatePipe],
    templateUrl: './request-checklist-panel.html',
    styleUrl: './request-checklist-panel.scss',
})
export class RequestChecklistPanel implements OnChanges {
    @Input({ required: true }) requestId = '';
    // Madde ekleyebilir mi (yönetici her zaman; talep sahibi tarafı yalnız açık talepte)
    @Input() canAdd = false;
    // Tamamlandı işaretleyebilir mi (yalnız destek yöneticisi)
    @Input() canComplete = false;
    // Değişince liste yeniden okunur (talep başka yerden güncellenince)
    @Input() refreshKey = '';

    readonly maxTextLength = CHECKLIST_MAX_TEXT_LENGTH;
    readonly maxItems = CHECKLIST_MAX_ITEMS;

    items: UserRequestChecklistItemResponse[] = [];
    loaded = false;
    loading = false;
    loadError = '';

    adding = false;
    newText = '';
    addSaving = false;

    editingId: string | null = null;
    editText = '';
    editSaving = false;

    togglingIds = new Set<string>();

    itemToDelete: UserRequestChecklistItemResponse | null = null;
    deleting = false;

    @ViewChild('addInput') private addInput?: ElementRef<HTMLTextAreaElement>;
    @ViewChild('editInput') private editInput?: ElementRef<HTMLTextAreaElement>;

    // Aynı anda iki yükleme sürerse yalnız sonuncunun sonucu yazılır
    private loadVersion = 0;

    constructor(private requestsService: UserRequestsService) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['requestId']) {
            this.loaded = false;
            this.cancelAdd();
            this.cancelEdit();
        }
        if ((changes['requestId'] || changes['refreshKey']) && this.requestId) this.load();
    }

    // Madde yoksa ve eklenemiyorsa (kapanmış talepte şirket kullanıcısı) panel gösterilmez
    get visible(): boolean {
        if (this.loadError) return true;
        return this.loaded && (this.items.length > 0 || this.canAdd);
    }

    get completedCount(): number {
        return this.items.filter(item => item.isCompleted).length;
    }

    get progress(): number {
        return checklistProgress(this.completedCount, this.items.length);
    }

    get canAddMore(): boolean {
        return this.canAdd && this.items.length < this.maxItems;
    }

    get deleteMessage(): string {
        return this.itemToDelete ? t('"{text}" maddesi silinecek.', { text: this.itemToDelete.text }) : '';
    }

    completedNote(item: UserRequestChecklistItemResponse): string {
        return [item.completedByName, formatDateTime(item.completedDate)].filter(Boolean).join(' · ');
    }

    createdNote(item: UserRequestChecklistItemResponse): string {
        const by = item.createdByName ? t('Ekleyen: {name}', { name: item.createdByName }) : '';
        return [by, formatDateTime(item.createdDate)].filter(Boolean).join(' · ');
    }

    async load(): Promise<void> {
        const version = ++this.loadVersion;
        this.loading = true;
        this.loadError = '';
        try {
            const response = await this.requestsService.getChecklist(this.requestId);
            if (version !== this.loadVersion) return;
            this.items = response?.data ?? [];
            this.loaded = true;
        } catch (err) {
            if (version !== this.loadVersion) return;
            this.items = [];
            // Uç henüz yayınlanmamışsa (eski API) panel sessizce gizlenir
            const status = (err as { status?: number } | null)?.status;
            this.loaded = status === 404;
            this.loadError = status === 404 ? '' : describeHttpError(err) || t('Kontrol listesi yüklenemedi.');
        } finally {
            if (version === this.loadVersion) this.loading = false;
        }
    }

    // ── Ekleme ──
    openAdd(): void {
        this.cancelEdit();
        this.adding = true;
        this.focus(() => this.addInput);
    }

    cancelAdd(): void {
        if (this.addSaving) return;
        this.adding = false;
        this.newText = '';
    }

    async submitAdd(): Promise<void> {
        const text = this.newText.trim();
        if (!text || this.addSaving || !this.canAddMore) return;
        this.addSaving = true;
        try {
            const response = await this.requestsService.addChecklistItem(this.requestId, text);
            if (response?.data) this.items = [...this.items, response.data];
            // Sıradaki madde hemen yazılabilsin diye alan açık kalır
            this.newText = '';
            if (!this.canAddMore) this.adding = false;
            else this.focus(() => this.addInput);
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Madde eklenemedi.'));
        } finally {
            this.addSaving = false;
        }
    }

    onAddKeydown(event: KeyboardEvent): void {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            this.submitAdd();
        } else if (event.key === 'Escape') {
            this.cancelAdd();
        }
    }

    // ── İşaretleme (yalnız yönetici) ──
    async toggle(item: UserRequestChecklistItemResponse): Promise<void> {
        if (!this.canComplete || this.togglingIds.has(item.id)) return;
        const isCompleted = !item.isCompleted;
        this.togglingIds.add(item.id);
        this.replaceItem({ ...item, isCompleted });
        try {
            const response = await this.requestsService.setChecklistItemCompleted(item.id, isCompleted);
            if (response?.data) this.replaceItem(response.data);
        } catch (err) {
            this.replaceItem(item);
            showToast('error', describeHttpError(err) || t('Madde işaretlenemedi.'));
        } finally {
            this.togglingIds.delete(item.id);
        }
    }

    // ── Düzenleme ──
    startEdit(item: UserRequestChecklistItemResponse): void {
        this.cancelAdd();
        this.editingId = item.id;
        this.editText = item.text;
        this.focus(() => this.editInput);
    }

    cancelEdit(): void {
        if (this.editSaving) return;
        this.editingId = null;
        this.editText = '';
    }

    async saveEdit(): Promise<void> {
        const text = this.editText.trim();
        const itemId = this.editingId;
        if (!text || !itemId || this.editSaving) return;
        this.editSaving = true;
        try {
            const response = await this.requestsService.updateChecklistItem(itemId, text);
            if (response?.data) this.replaceItem(response.data);
            this.editSaving = false;
            this.cancelEdit();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Madde kaydedilemedi.'));
        } finally {
            this.editSaving = false;
        }
    }

    onEditKeydown(event: KeyboardEvent): void {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            this.saveEdit();
        } else if (event.key === 'Escape') {
            this.cancelEdit();
        }
    }

    // ── Silme (onaylı) ──
    askDelete(item: UserRequestChecklistItemResponse): void {
        this.itemToDelete = item;
    }

    async confirmDelete(): Promise<void> {
        const item = this.itemToDelete;
        if (!item || this.deleting) return;
        this.deleting = true;
        try {
            await this.requestsService.deleteChecklistItem(item.id);
            this.items = this.items.filter(existing => existing.id !== item.id);
            if (this.editingId === item.id) this.cancelEdit();
            this.itemToDelete = null;
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Madde silinemedi.'));
        } finally {
            this.deleting = false;
        }
    }

    private replaceItem(updated: UserRequestChecklistItemResponse): void {
        this.items = this.items.map(item => (item.id === updated.id ? updated : item));
    }

    // Alan @if ile yeni çizildiği için odak bir sonraki turda verilir
    private focus(target: () => ElementRef<HTMLTextAreaElement> | undefined): void {
        setTimeout(() => target()?.nativeElement.focus());
    }
}
