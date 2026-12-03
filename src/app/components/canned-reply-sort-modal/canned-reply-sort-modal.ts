import { Component, EventEmitter, HostListener, Input, OnInit, Output } from '@angular/core';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { CannedRepliesService } from '@core/services/canned-replies.service';
import { CannedReplyResponse } from '@core/models/canned-reply/canned-reply.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Hazır yanıtları sıralama penceresi: satır tutamağından sürüklenir ya da oklarla taşınır; sıra yalnız "Sıralamayı
// Kaydet" ile yazılır. Talep detayındaki yanıt kutusu da bu sırayla listeler.
@Component({
    selector: 'app-canned-reply-sort-modal',
    imports: [CdkDropList, CdkDrag, CdkDragHandle, TranslatePipe],
    templateUrl: './canned-reply-sort-modal.html',
    styleUrl: './canned-reply-sort-modal.scss',
})
export class CannedReplySortModal implements OnInit {
    // Yanıtların tamamı (pasifler dahil), şimdiki sırayla
    @Input({ required: true }) replies: CannedReplyResponse[] = [];
    @Output() saved = new EventEmitter<void>();
    @Output() closed = new EventEmitter<void>();

    items: CannedReplyResponse[] = [];
    saving = false;
    errorMessage = '';

    constructor(private service: CannedRepliesService) {}

    ngOnInit(): void {
        this.items = [...this.replies];
    }

    onDrop(event: CdkDragDrop<CannedReplyResponse[]>): void {
        this.move(event.previousIndex, event.currentIndex);
    }

    move(from: number, to: number): void {
        if (!this.saving) moveItemInArray(this.items, from, to);
    }

    async save(): Promise<void> {
        if (this.saving) return;
        this.saving = true;
        this.errorMessage = '';
        try {
            await this.service.reorder(this.items.map(item => item.id));
            showToast('success', t('Sıralama kaydedildi.'));
            this.saved.emit();
        } catch (err) {
            this.errorMessage = describeHttpError(err) || t('Sıralama kaydedilemedi.');
        } finally {
            this.saving = false;
        }
    }

    @HostListener('document:keydown.escape')
    close(): void {
        if (!this.saving) this.closed.emit();
    }
}
