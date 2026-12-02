import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { ClaudeSessionsService } from '@core/services/claude-sessions.service';
import { ClaudeSessionResponse } from '@core/models/claude-session/claude-session.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// "Oturumu Kapat" onayı (Claude Oturumları listesi ve sohbet sayfası). Onaylanınca oturum kapatılır: Claude
// çalışıyorsa durdurulur, bilgisayardaki süreci kapanır; kapalı oturum "Yeniden Aç" ile kaldığı yerden sürer.
@Component({
    selector: 'app-claude-close-modal',
    imports: [TranslatePipe],
    templateUrl: './claude-close-modal.html',
})
export class ClaudeCloseModal {
    @Input({ required: true }) session!: ClaudeSessionResponse;
    // Kapatılan oturumun güncel hâli; yanıt boş geldiyse null (çağıran yeniden okur)
    @Output() sessionClosed = new EventEmitter<ClaudeSessionResponse | null>();
    @Output() cancelled = new EventEmitter<void>();

    closing = false;

    constructor(private claudeSessionsService: ClaudeSessionsService) {}

    async confirm(): Promise<void> {
        if (this.closing) return;
        this.closing = true;
        try {
            const session = (await this.claudeSessionsService.close(this.session.id)).data ?? null;
            showToast('success', t('Oturum kapatıldı.'));
            this.sessionClosed.emit(session);
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Oturum kapatılamadı.'));
        } finally {
            this.closing = false;
        }
    }

    @HostListener('document:keydown.escape')
    cancel(): void {
        if (!this.closing) this.cancelled.emit();
    }
}
