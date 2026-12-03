import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UserRequestsService } from '@core/services/user-requests.service';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

const MAX_COMMENT_LENGTH = 1000;

// Talep sahibi tarafının değerlendirmesi: puan (1-5) ve isteğe bağlı yorum (talep detayı, Anasayfa, "Taleplerinizde Ne
// Değişti"). Talep henüz açıksa (completed false) gönderince kapanır: "Sorun Çözüldü" onayı.
@Component({
    selector: 'app-request-rating-modal',
    imports: [FormsModule, TranslatePipe],
    templateUrl: './request-rating-modal.html',
    styleUrl: './request-rating-modal.scss',
})
export class RequestRatingModal {
    @Input({ required: true }) requestId = '';
    // Pencerede yazan talep (no · konu); talep detayında zaten göründüğü için verilmez
    @Input() requestLabel = '';
    @Input() completed = true;
    // Listede tıklanan yıldız seçili açılır
    @Input() rating = 0;
    @Output() rated = new EventEmitter<number>();
    @Output() cancelled = new EventEmitter<void>();

    readonly options = [1, 2, 3, 4, 5];
    readonly maxCommentLength = MAX_COMMENT_LENGTH;
    comment = '';
    saving = false;

    constructor(private readonly requestsService: UserRequestsService) {}

    async submit(): Promise<void> {
        if (this.saving || this.rating < 1) return;
        this.saving = true;
        try {
            await this.requestsService.confirmResolution(this.requestId, {
                rating: this.rating,
                comment: this.comment.trim() || null,
            });
            showToast('success', t('Değerlendirmeniz için teşekkürler.'));
            this.rated.emit(this.rating);
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Değerlendirme gönderilemedi.'));
        } finally {
            this.saving = false;
        }
    }

    @HostListener('document:keydown.escape')
    cancel(): void {
        if (!this.saving) this.cancelled.emit();
    }
}
