import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ClaudeCloseModal } from '@app/components/claude-close-modal/claude-close-modal';
import { Subscription } from 'rxjs';
import { ClaudeSessionsService } from '@core/services/claude-sessions.service';
import { UserRequestSignalRService } from '@core/services/user-request-signalr.service';
import {
    ClaudeEventPayload,
    ClaudeOption,
    ClaudePermissionBehavior,
    ClaudeSessionEventResponse,
    ClaudeSessionMode,
    ClaudeSessionResponse,
    ClaudeSessionStatus,
    ClaudeSettingsRequest,
} from '@core/models/claude-session/claude-session.models';
import {
    CLAUDE_EFFORT_OPTIONS,
    CLAUDE_MODE_OPTIONS,
    CLAUDE_SOLVE_TEXT,
    CLAUDE_STATUS_TEXT,
    ClaudeTextSegment,
    ClaudeTodo,
    ClaudeToolSection,
    claudeTodos,
    claudeToolLabel,
    claudeToolSections,
    claudeToolTarget,
    formatClaudeDuration,
    formatClaudeTokens,
    splitClaudeText,
} from '@/app/utils/claude-session';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';
import { appLocale } from '@core/i18n/language';

// Canlı bağlantı kaçırırsa diye kayıtlı olaylar bu aralıkla da okunur; köprünün durumu daha seyrek
const EVENTS_POLL_MS = 5000;
const WORKER_POLL_MS = 15000;
// Akış bu kadar piksel yukarıdaysa yeni olay geldiğinde aşağı kaydırılmaz (kullanıcı eskiyi okuyordur)
const STICK_TO_BOTTOM_PX = 140;

type FeedItemType = 'user' | 'assistant' | 'tool' | 'permission' | 'note';

// Akıştaki bir satır; alanlar türüne göre dolar
interface FeedItem {
    type: FeedItemType;
    key: string;
    text?: string;
    segments?: ClaudeTextSegment[];
    sub?: boolean;
    error?: boolean;
    label?: string;
    target?: string;
    sections?: ClaudeToolSection[];
    todos?: ClaudeTodo[];
    result?: string;
    state?: 'pending' | 'done' | 'error' | 'interrupted';
    open?: boolean;
    requestId?: string;
    isPlan?: boolean;
    answer?: ClaudePermissionBehavior | 'expired' | null;
    busy?: boolean;
}

// Claude oturumu (sohbet): Claude'un yaptıkları canlı izlenir, mesaj yazılır, izin verilir, model / çaba / mod
// değiştirilir. Claude yöneticinin bilgisayarındaki köprüde çalışır; köprü kapalıyken yazılan mesaj sırada bekler.
// İşi biten oturum "Oturumu Kapat" ile kapatılır; kapatılmış oturuma yazılmaz (ayarlar da kilitlenir), "Yeniden Aç"
// ile kaldığı yerden sürer.
@Component({
    selector: 'app-claude-session-detail-page',
    imports: [FormsModule, RouterModule, ClaudeCloseModal, TranslatePipe],
    templateUrl: './claude-session-detail.html',
})
export class ClaudeSessionDetailPage implements OnInit, OnDestroy {
    readonly statusText = CLAUDE_STATUS_TEXT;
    readonly effortOptions = CLAUDE_EFFORT_OPTIONS;
    readonly modeOptions = CLAUDE_MODE_OPTIONS;

    @ViewChild('feed') private feedRef?: ElementRef<HTMLDivElement>;

    session: ClaudeSessionResponse | null = null;
    loading = true;
    loadError = '';
    workerOnline: boolean | null = null;
    models: ClaudeOption[] = [];
    projects: ClaudeOption[] = [];

    items: FeedItem[] = [];
    liveSegments: ClaudeTextSegment[] = [];
    messageText = '';
    sending = false;
    stopping = false;
    settingsSaving = false;
    reopening = false;
    showCloseModal = false;
    rateInfo = '';

    // Seçim kutuları; kaydedilemezse oturumdaki değere döner
    model = '';
    effort = '';
    mode: ClaudeSessionMode = 'plan';

    private sessionId = '';
    private lastSeq = 0;
    private liveText = '';
    private rateWarned = false;
    private stickToBottom = true;
    private toolItems = new Map<string, FeedItem>();
    private permissionItems = new Map<string, FeedItem>();
    private subscriptions = new Subscription();
    private eventsTimer: ReturnType<typeof setInterval> | null = null;
    private workerTimer: ReturnType<typeof setInterval> | null = null;
    private eventsLoading = false;
    private signalRStarted = false;

    constructor(
        private route: ActivatedRoute,
        private claudeSessionsService: ClaudeSessionsService,
        private signalR: UserRequestSignalRService,
    ) {}

    ngOnInit(): void {
        this.subscriptions.add(
            this.signalR.claudeEvent$.subscribe(event => {
                if (event.sessionId?.toLowerCase() === this.sessionId) this.applyEvent(event);
            }),
        );
        // Bağlantı kopup geri gelince aradaki olaylar API'den tamamlanır
        this.subscriptions.add(this.signalR.resync$.subscribe(() => this.loadEvents()));
        this.subscriptions.add(
            this.route.paramMap.subscribe(params => this.open((params.get('id') ?? '').toLowerCase())),
        );
        this.eventsTimer = setInterval(() => this.loadEvents(), EVENTS_POLL_MS);
        this.workerTimer = setInterval(() => this.loadWorker(), WORKER_POLL_MS);
    }

    ngOnDestroy(): void {
        this.subscriptions.unsubscribe();
        if (this.eventsTimer) clearInterval(this.eventsTimer);
        if (this.workerTimer) clearInterval(this.workerTimer);
        if (this.sessionId) this.signalR.leaveClaudeSession(this.sessionId);
        if (this.signalRStarted) this.signalR.stop();
    }

    // ── Görünüm ──

    get projectName(): string {
        const key = this.session?.projectKey ?? '';
        return this.projects.find(project => project.id === key)?.name ?? key;
    }

    // Köprü çevrimdışıyken model listesi boş gelir; oturumun modeli yine seçili görünür
    get modelOptions(): ClaudeOption[] {
        const current = this.session?.model;
        if (!current || this.models.some(item => item.id === current)) return this.models;
        return [...this.models, { id: current, name: current }];
    }

    get isIdle(): boolean {
        return this.session?.status === 'idle';
    }

    get isClosed(): boolean {
        return !!this.session?.closedDate;
    }

    get totals(): string {
        if (!this.session?.totalTokens) return '';
        return t('{tokens} token · {duration}', {
            tokens: formatClaudeTokens(this.session.totalTokens),
            duration: formatClaudeDuration(this.session.totalDurationMs),
        });
    }

    onFeedScroll(): void {
        const feed = this.feedRef?.nativeElement;
        if (feed) this.stickToBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < STICK_TO_BOTTOM_PX;
    }

    // ── Yükleme ──

    private async open(sessionId: string): Promise<void> {
        if (this.sessionId && this.sessionId !== sessionId) await this.signalR.leaveClaudeSession(this.sessionId);
        this.sessionId = sessionId;
        this.session = null;
        this.items = [];
        this.toolItems.clear();
        this.permissionItems.clear();
        this.lastSeq = 0;
        this.setLive('');
        this.stickToBottom = true;
        await this.load();
    }

    async load(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            const session = (await this.claudeSessionsService.getSession(this.sessionId)).data;
            if (!session) throw new Error('Oturum bulunamadı.');
            this.applySession(session);
            await Promise.all([this.loadWorker(), this.loadEvents()]);
            if (!this.signalRStarted) {
                this.signalRStarted = true;
                await this.signalR.start();
            }
            await this.signalR.joinClaudeSession(this.sessionId);
        } catch (err) {
            this.loadError = describeHttpError(err) || t('Oturum yüklenemedi.');
        } finally {
            this.loading = false;
            this.scrollToBottom();
        }
    }

    private async loadWorker(): Promise<void> {
        try {
            const worker = (await this.claudeSessionsService.getWorker()).data;
            this.workerOnline = !!worker?.online;
            if (worker?.models?.length) this.models = worker.models;
            if (worker?.projects?.length) this.projects = worker.projects;
        } catch {
            // Durum okunamadıysa son bilinen değer kalır
        }
    }

    private async loadEvents(): Promise<void> {
        if (!this.session || this.eventsLoading) return;
        this.eventsLoading = true;
        const sessionId = this.sessionId;
        try {
            const events = (await this.claudeSessionsService.getEvents(sessionId, this.lastSeq)).data ?? [];
            if (sessionId !== this.sessionId) return;
            for (const event of events) this.applyEvent(event);
            // Canlı durum olayı kaçtıysa oturumun kendisinden tamamlanır
            if (events.length || !this.isIdle) {
                const session = (await this.claudeSessionsService.getSession(sessionId)).data;
                if (session && sessionId === this.sessionId) this.applySession(session);
            }
        } catch {
            // Bir sonraki denemede yeniden okunur
        } finally {
            this.eventsLoading = false;
        }
    }

    private applySession(session: ClaudeSessionResponse): void {
        this.session = session;
        if (!this.settingsSaving) {
            this.model = session.model;
            this.effort = session.effort ?? '';
            this.mode = session.mode;
        }
        if (session.status === 'idle') this.setLive('');
        // Kapalı oturumda yanıtı gelmemiş adım ve izin kartları geçersizdir
        if (session.closedDate) this.closeDangling();
    }

    // ── Olaylar ──

    private applyEvent(event: ClaudeSessionEventResponse): void {
        if (event.seq > 0) {
            if (event.seq <= this.lastSeq) return; // canlı gelen olay listeden de okunmuş olabilir
            this.lastSeq = event.seq;
        }
        const payload: ClaudeEventPayload = event.payload ?? {};
        const key = event.seq > 0 ? `e${event.seq}` : '';

        switch (event.kind) {
            case 'user':
                this.items.push({ type: 'user', key, text: payload.text ?? '' });
                this.stickToBottom = true;
                break;
            case 'delta':
                this.setLive(this.liveText + (payload.text ?? ''));
                break;
            case 'assistant':
                this.setLive('');
                this.addAssistant(key, payload);
                break;
            case 'tool_result':
                this.addToolResult(payload);
                break;
            case 'permission':
                this.addPermission(key, payload);
                break;
            case 'permission_answer': {
                const item = this.permissionItems.get(payload.requestId ?? '');
                if (item) {
                    item.answer = payload.behavior ?? 'deny';
                    item.busy = false;
                }
                break;
            }
            case 'result':
                this.setLive('');
                this.closeDangling();
                this.items.push(payload.isError
                    ? { type: 'note', key, text: t('Claude hata verdi: {text}', { text: payload.text ?? '' }), error: true }
                    : { type: 'note', key, text: t('{duration} · {tokens} token', { duration: formatClaudeDuration(payload.durationMs ?? 0), tokens: formatClaudeTokens(payload.tokens ?? 0) }) });
                break;
            case 'info':
                // Köprünün ve API'nin bilgi satırları Türkçe gelir; sözlükte olanı çevrilir
                this.items.push({ type: 'note', key, text: t(payload.text ?? '') });
                break;
            case 'error':
                this.setLive('');
                this.closeDangling();
                this.items.push({ type: 'note', key, text: payload.text ?? t('Bilinmeyen hata.'), error: true });
                break;
            case 'status':
                this.applyStatus(payload);
                break;
            case 'rate':
                this.applyRate(payload);
                break;
        }
        this.scrollToBottom();
    }

    private addAssistant(key: string, payload: ClaudeEventPayload): void {
        (payload.blocks ?? []).forEach((block, index) => {
            const itemKey = `${key}-${index}`;
            if (block.type === 'text') {
                const segments = splitClaudeText(block.text ?? '');
                if (segments.length) this.items.push({ type: 'assistant', key: itemKey, segments, sub: !!payload.sub });
                return;
            }
            const todos = claudeTodos(block.name, block.input);
            const item: FeedItem = {
                type: 'tool',
                key: itemKey,
                label: claudeToolLabel(block.name),
                target: claudeToolTarget(block.input),
                sections: claudeToolSections(block.name, block.input),
                todos,
                state: 'pending',
                open: todos.length > 0,
            };
            this.toolItems.set(block.id, item);
            this.items.push(item);
        });
    }

    private addToolResult(payload: ClaudeEventPayload): void {
        const item = this.toolItems.get(payload.toolUseId ?? '');
        if (!item) return;
        item.state = payload.isError ? 'error' : 'done';
        item.result = payload.text?.trim() ?? '';
    }

    private addPermission(key: string, payload: ClaudeEventPayload): void {
        const toolName = payload.toolName ?? '';
        const item: FeedItem = {
            type: 'permission',
            key,
            requestId: payload.requestId ?? '',
            isPlan: toolName === 'ExitPlanMode',
            label: claudeToolLabel(toolName),
            target: claudeToolTarget(payload.input),
            sections: claudeToolSections(toolName, payload.input),
            todos: claudeTodos(toolName, payload.input),
            answer: null,
        };
        this.permissionItems.set(item.requestId!, item);
        this.items.push(item);
        this.stickToBottom = true;
    }

    // Tur bitti ya da Claude kapandı: sonucu gelmemiş araç adımı ve yanıtlanmamış izin isteği artık geçersizdir
    // (ör. köprü yeniden başladı). Kartlar yanıtlanabilir görünmesin.
    private closeDangling(): void {
        for (const item of this.toolItems.values()) {
            if (item.state === 'pending') item.state = 'interrupted';
        }
        for (const item of this.permissionItems.values()) {
            if (!item.answer) item.answer = 'expired';
            item.busy = false;
        }
    }

    private applyStatus(payload: ClaudeEventPayload): void {
        if (!this.session || !payload.status) return;
        const status: ClaudeSessionStatus = payload.status;
        this.session = {
            ...this.session,
            status,
            totalTokens: payload.totalTokens ?? this.session.totalTokens,
            totalDurationMs: payload.totalDurationMs ?? this.session.totalDurationMs,
            closedDate: payload.closedDate !== undefined ? payload.closedDate : this.session.closedDate,
        };
        // Oturum kapandı: yanıtı gelmemiş adım ve izin kartları geçersizdir
        if (this.session.closedDate) this.closeDangling();
        if (status === 'idle') {
            this.setLive('');
            this.stopping = false;
        }
    }

    private applyRate(payload: ClaudeEventPayload): void {
        const window = payload.info?.unifiedWindows?.five_hour;
        if (!window) return;
        const reset = new Date(window.resetsAt * 1000).toLocaleTimeString(appLocale(), { hour: '2-digit', minute: '2-digit' });
        this.rateInfo = t('Abonelik kullanımı (5 saat): %{percent} · {time}\'de sıfırlanır', { percent: Math.round(window.utilization * 100), time: reset });
        const blocked = !!payload.info?.status && payload.info.status !== 'allowed';
        if (blocked && !this.rateWarned) {
            this.items.push({ type: 'note', key: '', text: t('Abonelik kullanım sınırı doldu; {time}\'de açılır.', { time: reset }), error: true });
        }
        this.rateWarned = blocked;
    }

    private setLive(text: string): void {
        this.liveText = text;
        this.liveSegments = text ? splitClaudeText(text) : [];
    }

    private scrollToBottom(): void {
        if (!this.stickToBottom) return;
        setTimeout(() => {
            const feed = this.feedRef?.nativeElement;
            if (feed) feed.scrollTop = feed.scrollHeight;
        });
    }

    // ── İşlemler ──

    onComposerKeydown(event: KeyboardEvent): void {
        if (event.key !== 'Enter' || event.shiftKey) return;
        event.preventDefault();
        this.send();
    }

    async send(text = this.messageText): Promise<boolean> {
        const trimmed = text.trim();
        if (!this.session || this.isClosed || !trimmed || this.sending) return false;
        this.sending = true;
        try {
            await this.claudeSessionsService.sendMessage(this.sessionId, trimmed);
            if (text === this.messageText) this.messageText = '';
            if (this.workerOnline === false) showToast('info', t('Claude bilgisayarı çevrimdışı; mesaj sırada bekliyor.'));
            // Canlı bağlantı yoksa mesaj listeden okunur
            this.loadEvents();
            return true;
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Mesaj gönderilemedi.'));
            return false;
        } finally {
            this.sending = false;
        }
    }

    // Öneriyi uygulatır. Plan modundaysa onaylı düzenlemeye geçer (her dosya değişikliği ve komut onaya düşer);
    // otomatik moddaysa öyle kalır
    async solve(): Promise<void> {
        if (!this.session || this.isClosed || !this.isIdle || this.sending) return;
        if (this.session.mode === 'plan' && !(await this.saveSettings({ mode: 'manual' }))) return;
        await this.send(CLAUDE_SOLVE_TEXT);
    }

    async answer(item: FeedItem, behavior: ClaudePermissionBehavior): Promise<void> {
        if (!item.requestId || item.busy || item.answer) return;
        item.busy = true;
        try {
            await this.claudeSessionsService.answerPermission(this.sessionId, item.requestId, behavior);
        } catch (err) {
            item.busy = false;
            showToast('error', describeHttpError(err) || t('Cevap gönderilemedi.'));
        }
    }

    async stop(): Promise<void> {
        if (!this.session || this.isIdle || this.stopping) return;
        this.stopping = true;
        try {
            await this.claudeSessionsService.interrupt(this.sessionId);
        } catch (err) {
            this.stopping = false;
            showToast('error', describeHttpError(err) || t('Durdurulamadı.'));
        }
    }

    onSessionClosed(session: ClaudeSessionResponse | null): void {
        this.showCloseModal = false;
        this.stopping = false;
        if (session) this.applySession(session);
        else this.load();
        // "Oturum kapatıldı." satırı canlı bağlantı yoksa listeden okunur
        this.loadEvents();
    }

    // Kapatılmış oturumu açar; Claude sonraki mesajla kaldığı yerden sürer
    async reopen(): Promise<void> {
        if (!this.session || !this.isClosed || this.reopening) return;
        this.reopening = true;
        try {
            const session = (await this.claudeSessionsService.reopen(this.sessionId)).data;
            if (session) this.applySession(session);
            this.loadEvents();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Oturum yeniden açılamadı.'));
        } finally {
            this.reopening = false;
        }
    }

    changeModel(): Promise<boolean> {
        return this.saveSettings({ model: this.model });
    }

    changeEffort(): Promise<boolean> {
        return this.saveSettings({ effort: this.effort });
    }

    changeMode(): Promise<boolean> {
        return this.saveSettings({ mode: this.mode });
    }

    private async saveSettings(request: ClaudeSettingsRequest): Promise<boolean> {
        if (!this.session) return false;
        this.settingsSaving = true;
        try {
            const session = (await this.claudeSessionsService.changeSettings(this.sessionId, request)).data;
            this.settingsSaving = false;
            if (session) this.applySession({ ...session, status: this.session.status });
            return true;
        } catch (err) {
            this.settingsSaving = false;
            this.applySession(this.session);
            showToast('error', describeHttpError(err) || t('Ayar değiştirilemedi.'));
            return false;
        }
    }
}
