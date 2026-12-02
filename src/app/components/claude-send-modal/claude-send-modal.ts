import { Component, EventEmitter, HostListener, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ClaudeSessionsService } from '@core/services/claude-sessions.service';
import {
    ClaudeOption,
    ClaudeSessionResponse,
} from '@core/models/claude-session/claude-session.models';
import { CLAUDE_EFFORT_OPTIONS } from '@/app/utils/claude-session';
import { describeHttpError } from '@/app/utils/feedback';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// "Claude'a Gönder" penceresi: proje, model ve çaba seçilir, Claude'a gidecek metin gözden geçirilir. Talep
// detayından açılınca metin talepten dolu gelir ([userRequestId], [text]) ve proje uygulamanın eşleştirmesidir
// ([fixedProjectKey]); Claude Oturumları'ndan boş açılır.
// Oturum Plan modunda (yalnız okur) başlar. Köprü çevrimdışıysa gönderilemez.
@Component({
    selector: 'app-claude-send-modal',
    imports: [FormsModule, TranslatePipe],
    templateUrl: './claude-send-modal.html',
})
export class ClaudeSendModal implements OnInit {
    @Input() userRequestId: string | null = null;
    // Talepten açılınca proje uygulamanın eşleştirmesinden gelir ve değiştirilemez
    @Input() fixedProjectKey: string | null = null;
    @Input() title = '';
    @Input() text = '';
    @Output() created = new EventEmitter<ClaudeSessionResponse>();
    @Output() closed = new EventEmitter<void>();

    readonly effortOptions = CLAUDE_EFFORT_OPTIONS;
    readonly titleMaxLength = 150;

    loading = true;
    saving = false;
    online = false;
    error = '';
    models: ClaudeOption[] = [];
    projects: ClaudeOption[] = [];
    projectKey = '';
    model = '';
    effort = '';

    constructor(private claudeSessionsService: ClaudeSessionsService) {}

    ngOnInit(): void {
        this.loadWorker();
    }

    get canSubmit(): boolean {
        return this.online && !this.saving && !!this.projectKey && !!this.model && !!this.text.trim();
    }

    async loadWorker(): Promise<void> {
        this.loading = true;
        this.error = '';
        try {
            const worker = (await this.claudeSessionsService.getWorker()).data;
            this.online = !!worker?.online;
            this.models = worker?.models ?? [];
            this.projects = worker?.projects ?? [];
            this.model = this.models.some(item => item.id === worker?.defaultModel) ? worker!.defaultModel! : this.models[0]?.id ?? '';
            if (this.fixedProjectKey) this.projectKey = this.fixedProjectKey;
            else if (this.projects.length === 1) this.projectKey = this.projects[0].id;
        } catch (err) {
            this.error = describeHttpError(err) || t('Claude bilgisayarının durumu okunamadı.');
        } finally {
            this.loading = false;
        }
    }

    async submit(): Promise<void> {
        if (!this.canSubmit) return;
        this.saving = true;
        this.error = '';
        try {
            const response = await this.claudeSessionsService.create({
                userRequestId: this.userRequestId,
                title: this.title.trim() || null,
                projectKey: this.projectKey,
                model: this.model,
                effort: this.effort || null,
                text: this.text.trim(),
            });
            if (response.data) this.created.emit(response.data);
        } catch (err) {
            this.error = describeHttpError(err) || t('Oturum açılamadı.');
        } finally {
            this.saving = false;
        }
    }

    @HostListener('document:keydown.escape')
    close(): void {
        if (!this.saving) this.closed.emit();
    }
}
