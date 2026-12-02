import { Injectable, OnDestroy, inject } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { environment } from '@/environments/environment';
import { AuthSessionService } from '@/app/core/services/auth-session.service';
import {
    RequestMessagesReadEvent,
    RequestTypingEvent,
    UserRequestMessageResponse,
} from '@/app/core/models/user-request/user-request.models';
import { UserRequestActivityEvent } from '@/app/core/models/user-request/user-request-activity.models';
import { ClaudeSessionEventResponse } from '@/app/core/models/claude-session/claude-session.models';

const HUB_URL = environment.apiBaseUrl.replace('/api', '') + '/hubs/user-request';
const SEEN_EVENT_LIMIT = 200;
// Kopan ya da kurulamayan bağlantı vazgeçmeden denenir: önce sık, sonra 30 saniyede bir (API yayını vb. sonrası
// sayfa yenilemeden geri gelir)
const RETRY_DELAYS_MS = [0, 2000, 5000, 10000, 30000];
const MAX_RETRY_DELAY_MS = 30000;
const MIN_RESTART_DELAY_MS = 2000;

// Talep hub'ı bağlantısı. Bağlantı ortaktır: uygulama geneli bildirim (RequestActivityNotifierService) ve talep
// detayı aynı bağlantıyı kullanır; start / stop sayaçlıdır, son kullanıcı bırakınca kapanır. Token her bağlantı
// ve yeniden bağlanma denemesinde AuthSessionService'ten alınır (süresi dolduysa önce yenilenir).
@Injectable({ providedIn: 'root' })
export class UserRequestSignalRService implements OnDestroy {
    private readonly authSession = inject(AuthSessionService);
    private connection: signalR.HubConnection | null = null;
    private startPromise: Promise<void> | null = null;
    private consumers = 0;
    private currentRequestId: string | null = null;
    private currentClaudeSessionId: string | null = null;
    private seenEventIds: string[] = [];
    private restartTimer: ReturnType<typeof setTimeout> | null = null;
    private restartAttempts = 0;
    private hasConnected = false;

    private newMessageSubject = new Subject<UserRequestMessageResponse>();
    private activitySubject = new Subject<UserRequestActivityEvent>();
    private resyncSubject = new Subject<void>();
    private inboxChangedSubject = new Subject<void>();
    private messageUpdatedSubject = new Subject<UserRequestMessageResponse>();
    private messagesReadSubject = new Subject<RequestMessagesReadEvent>();
    private typingSubject = new Subject<RequestTypingEvent>();
    private claudeEventSubject = new Subject<ClaudeSessionEventResponse>();
    private connectionStateSubject = new BehaviorSubject<'connected' | 'disconnected' | 'reconnecting'>('disconnected');

    newMessage$: Observable<UserRequestMessageResponse> = this.newMessageSubject.asObservable();
    // Uygulamanın her yerinde gösterilen talep olayları (yeni mesaj, iç not, yeni talep, yeniden açma, çözüm onayı)
    activity$: Observable<UserRequestActivityEvent> = this.activitySubject.asObservable();
    // Kopan bağlantı yeniden kurulunca: aradaki olaylar kaçmış olabilir, listeler ve sayaçlar yeniden okunmalı
    resync$: Observable<void> = this.resyncSubject.asObservable();
    // Kullanıcının zil bildirimleri değişti (yeni bildirim ya da başka sekmede okundu); içerik API'den okunur
    inboxChanged$: Observable<void> = this.inboxChangedSubject.asObservable();
    // Bir mesaj düzenlendi (yönetici); açık talep detayında mesaj yerinde güncellenir
    messageUpdated$: Observable<UserRequestMessageResponse> = this.messageUpdatedSubject.asObservable();
    // Talepteki mesajlar karşı tarafça görüldü
    messagesRead$: Observable<RequestMessagesReadEvent> = this.messagesReadSubject.asObservable();
    // Talebi açık tutan başka biri yanıt yazıyor / yazmayı bıraktı
    typing$: Observable<RequestTypingEvent> = this.typingSubject.asObservable();
    // Katılınan Claude oturumunun olayları (yazı parçaları, araç adımları, izin istekleri, durum)
    claudeEvent$: Observable<ClaudeSessionEventResponse> = this.claudeEventSubject.asObservable();
    connectionState$: Observable<'connected' | 'disconnected' | 'reconnecting'> = this.connectionStateSubject.asObservable();

    async start(): Promise<void> {
        this.consumers++;
        await this.ensureConnected();
    }

    async stop(): Promise<void> {
        this.consumers = Math.max(0, this.consumers - 1);
        if (this.consumers > 0) return;
        await this.disconnect();
    }

    private async ensureConnected(): Promise<void> {
        if (this.startPromise) return this.startPromise;
        // Bağlı ya da kendiliğinden yeniden bağlanıyorsa yeniden başlatılmaz
        if (this.connection && this.connection.state !== signalR.HubConnectionState.Disconnected) return;
        if (!localStorage.getItem('accessToken')) return;

        this.connection ??= this.buildConnection();
        const connection = this.connection;
        this.startPromise = connection.start()
            .then(async () => {
                this.connectionStateSubject.next('connected');
                this.restartAttempts = 0;
                if (this.hasConnected) {
                    // Bağlantı koptuktan sonra yeniden kuruldu: açık talep odasına dönülür, aradaki olaylar için yenilenir
                    await this.rejoinCurrentRoom(connection);
                    this.resyncSubject.next();
                }
                this.hasConnected = true;
            })
            .catch(err => {
                // Her denemede değil, yalnız ilk hatada yazılır
                if (this.restartAttempts === 0) console.error('UserRequest hub connection error:', err);
                this.connectionStateSubject.next('disconnected');
                this.scheduleRestart();
            })
            .finally(() => (this.startPromise = null));
        return this.startPromise;
    }

    // Bağlantı kurulamadıysa ya da kendiliğinden yeniden bağlanma bıraktıysa, sayfa açık kaldıkça yeniden denenir
    private scheduleRestart(): void {
        if (this.consumers === 0 || this.restartTimer) return;

        const delay = Math.max(MIN_RESTART_DELAY_MS, RETRY_DELAYS_MS[this.restartAttempts] ?? MAX_RETRY_DELAY_MS);
        this.restartAttempts++;
        this.restartTimer = setTimeout(() => {
            this.restartTimer = null;
            if (this.consumers > 0) this.ensureConnected();
        }, delay);
    }

    private clearRestart(): void {
        if (this.restartTimer) clearTimeout(this.restartTimer);
        this.restartTimer = null;
        this.restartAttempts = 0;
    }

    // Yeni bağlantı sunucuda gruplara yeniden eklenir; açık talep odasına doğrudan katılınır (joinRequestRoom
    // başlatma sözünü beklediği için burada kullanılmaz)
    private async rejoinCurrentRoom(connection: signalR.HubConnection): Promise<void> {
        if (this.currentClaudeSessionId) {
            await connection.invoke('JoinClaudeSession', this.currentClaudeSessionId).catch(() => {});
        }
        if (!this.currentRequestId) return;
        try {
            await connection.invoke('JoinRequestRoom', this.currentRequestId);
        } catch (err) {
            console.error('JoinRequestRoom error:', err);
        }
    }

    private buildConnection(): signalR.HubConnection {
        const connection = new signalR.HubConnectionBuilder()
            // Erişim token'ı kısa ömürlü: süresi dolduysa bağlanmadan önce yenilenir
            .withUrl(HUB_URL, { accessTokenFactory: async () => (await this.authSession.getValidAccessToken()) ?? '' })
            .withAutomaticReconnect({
                nextRetryDelayInMilliseconds: context => RETRY_DELAYS_MS[context.previousRetryCount] ?? MAX_RETRY_DELAY_MS,
            })
            .configureLogging(signalR.LogLevel.Warning)
            .build();
        this.registerHandlers(connection);
        this.registerConnectionEvents(connection);
        return connection;
    }

    private async disconnect(): Promise<void> {
        this.clearRestart();
        this.hasConnected = false;
        if (this.currentRequestId) {
            await this.leaveRequestRoom(this.currentRequestId);
        }
        const connection = this.connection;
        this.connection = null;
        if (!connection) return;

        try {
            await connection.stop();
        } catch {
            // no-op
        }
        this.connectionStateSubject.next('disconnected');
    }

    async joinRequestRoom(requestId: string): Promise<void> {
        const normalizedRequestId = this.normalizeRequestId(requestId);
        if (!normalizedRequestId) return;

        if (this.startPromise) await this.startPromise;
        if (!this.connection || this.connection.state !== signalR.HubConnectionState.Connected) return;

        if (this.currentRequestId && this.currentRequestId !== normalizedRequestId) {
            await this.leaveRequestRoom(this.currentRequestId);
        }

        try {
            await this.connection.invoke('JoinRequestRoom', normalizedRequestId);
            this.currentRequestId = normalizedRequestId;
        } catch (err) {
            console.error('JoinRequestRoom error:', err);
        }
    }

    async leaveRequestRoom(requestId: string): Promise<void> {
        const normalizedRequestId = this.normalizeRequestId(requestId);
        if (!normalizedRequestId) return;

        if (this.currentRequestId === normalizedRequestId) {
            this.currentRequestId = null;
        }
        if (!this.connection || this.connection.state !== signalR.HubConnectionState.Connected) return;

        try {
            await this.connection.invoke('LeaveRequestRoom', normalizedRequestId);
        } catch (err) {
            console.error('LeaveRequestRoom error:', err);
        }
    }

    // Claude oturumunun canlı olaylarına katılır (yalnız oturumu açan yönetici; API sessizce reddeder). Bağlantı
    // koparsa yeniden kurulunca kendiliğinden yeniden katılınır; kaçan olayları sayfa resync$ ile API'den okur.
    async joinClaudeSession(sessionId: string): Promise<void> {
        this.currentClaudeSessionId = sessionId;
        if (this.startPromise) await this.startPromise;
        if (!this.connection || this.connection.state !== signalR.HubConnectionState.Connected) return;
        await this.connection.invoke('JoinClaudeSession', sessionId).catch(() => {});
    }

    async leaveClaudeSession(sessionId: string): Promise<void> {
        if (this.currentClaudeSessionId === sessionId) this.currentClaudeSessionId = null;
        if (!this.connection || this.connection.state !== signalR.HubConnectionState.Connected) return;
        await this.connection.invoke('LeaveClaudeSession', sessionId).catch(() => {});
    }

    // "Yazıyor" bilgisi: yalnız katılınmış talep odasına gider. Bağlantı yoksa ya da gönderilemezse sessizce geçilir
    // (gösterge karşı tarafta kendiliğinden kalkar).
    sendTyping(requestId: string, isTyping: boolean): void {
        const normalizedRequestId = this.normalizeRequestId(requestId);
        if (!normalizedRequestId || normalizedRequestId !== this.currentRequestId) return;
        if (!this.connection || this.connection.state !== signalR.HubConnectionState.Connected) return;

        this.connection.send('SendTyping', normalizedRequestId, isTyping).catch(() => {});
    }

    private registerHandlers(connection: signalR.HubConnection): void {
        connection.on('ReceiveRequestMessage', (payload: unknown) => {
            const message = this.normalizeIncomingMessage(payload);
            if (message) this.newMessageSubject.next(message);
        });

        connection.on('RequestActivity', (payload: unknown) => {
            const activity = this.normalizeActivity(payload);
            // Aynı bağlantı birden çok grupta olabilir (kendi grubu + yöneticiler); olay bir kez işlenir
            if (!activity || this.seenEventIds.includes(activity.eventId)) return;
            this.seenEventIds = [...this.seenEventIds.slice(-(SEEN_EVENT_LIMIT - 1)), activity.eventId];
            this.activitySubject.next(activity);
        });

        connection.on('NotificationsChanged', () => this.inboxChangedSubject.next());

        connection.on('ClaudeEvent', (payload: ClaudeSessionEventResponse) => {
            if (payload?.sessionId && payload.kind) this.claudeEventSubject.next(payload);
        });

        connection.on('RequestMessageUpdated', (payload: unknown) => {
            const message = this.normalizeIncomingMessage(payload);
            if (message) this.messageUpdatedSubject.next(message);
        });

        connection.on('RequestMessagesRead', (payload: unknown) => {
            const data = this.asRecord(payload);
            const requestId = this.normalizeRequestId(String(data?.['requestId'] ?? data?.['RequestId'] ?? ''));
            if (!data || !requestId) return;
            this.messagesReadSubject.next({
                requestId,
                readByManager: Boolean(data['readByManager'] ?? data['ReadByManager']),
                readDate: String(data['readDate'] ?? data['ReadDate'] ?? new Date().toISOString()),
            });
        });

        connection.on('RequestTyping', (payload: unknown) => {
            const data = this.asRecord(payload);
            const requestId = this.normalizeRequestId(String(data?.['requestId'] ?? data?.['RequestId'] ?? ''));
            const userId = String(data?.['userId'] ?? data?.['UserId'] ?? '');
            if (!data || !requestId || !userId) return;
            this.typingSubject.next({
                requestId,
                userId,
                userName: String(data['userName'] ?? data['UserName'] ?? ''),
                isFromManager: Boolean(data['isFromManager'] ?? data['IsFromManager']),
                isTyping: Boolean(data['isTyping'] ?? data['IsTyping']),
            });
        });
    }

    private asRecord(payload: unknown): Record<string, unknown> | null {
        return payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : null;
    }

    private normalizeIncomingMessage(payload: unknown): UserRequestMessageResponse | null {
        if (!payload || typeof payload !== 'object') return null;

        const data = payload as Record<string, unknown>;
        const pick = (camel: string, pascal: string): unknown => data[camel] ?? data[pascal];

        const id = String(pick('id', 'Id') ?? '');
        const requestId = String(pick('requestId', 'RequestId') ?? '');
        const createdDate = String(pick('createdDate', 'CreatedDate') ?? new Date().toISOString());

        // Yalnız dosyadan oluşan mesajın metni boş olabilir
        if (!id || !requestId) return null;

        return {
            id,
            requestId: this.normalizeRequestId(requestId) || requestId,
            senderUserId: String(pick('senderUserId', 'SenderUserId') ?? ''),
            message: String(pick('message', 'Message') ?? ''),
            fileUrl: (pick('fileUrl', 'FileUrl') as string | null | undefined) ?? null,
            fileType: (pick('fileType', 'FileType') as string | null | undefined) ?? null,
            isRead: Boolean(pick('isRead', 'IsRead')),
            isBlocked: Boolean(pick('isBlocked', 'IsBlocked')),
            createdDate,
            updatedDate: String(pick('updatedDate', 'UpdatedDate') ?? createdDate),
            senderUserName: String(pick('senderUserName', 'SenderUserName') ?? ''),
            from: String(pick('from', 'From') ?? ''),
            isFromManager: Boolean(pick('isFromManager', 'IsFromManager')),
            isInternal: Boolean(pick('isInternal', 'IsInternal')),
            readDate: (pick('readDate', 'ReadDate') as string | null | undefined) ?? null,
            isEdited: Boolean(pick('isEdited', 'IsEdited')),
            editedDate: (pick('editedDate', 'EditedDate') as string | null | undefined) ?? null,
            editedByUserName: (pick('editedByUserName', 'EditedByUserName') as string | null | undefined) ?? null,
        };
    }

    private normalizeActivity(payload: unknown): UserRequestActivityEvent | null {
        if (!payload || typeof payload !== 'object') return null;

        const data = payload as Record<string, unknown>;
        const pick = (camel: string, pascal: string): unknown => data[camel] ?? data[pascal];
        const eventId = String(pick('eventId', 'EventId') ?? '');
        const requestId = this.normalizeRequestId(String(pick('requestId', 'RequestId') ?? ''));
        if (!eventId || !requestId) return null;

        return {
            eventId,
            type: String(pick('type', 'Type') ?? ''),
            requestId,
            requestNo: String(pick('requestNo', 'RequestNo') ?? ''),
            subject: String(pick('subject', 'Subject') ?? ''),
            actorUserId: String(pick('actorUserId', 'ActorUserId') ?? ''),
            actorName: String(pick('actorName', 'ActorName') ?? ''),
            preview: (pick('preview', 'Preview') as string | null | undefined) ?? null,
            fromManager: Boolean(pick('fromManager', 'FromManager')),
            date: String(pick('date', 'Date') ?? new Date().toISOString()),
        };
    }

    private normalizeRequestId(requestId: string | null | undefined): string {
        return (requestId || '').trim().toLowerCase();
    }

    private registerConnectionEvents(connection: signalR.HubConnection): void {
        connection.onreconnecting(() => this.connectionStateSubject.next('reconnecting'));

        connection.onreconnected(async () => {
            this.connectionStateSubject.next('connected');
            if (this.currentClaudeSessionId) await this.joinClaudeSession(this.currentClaudeSessionId);
            if (this.currentRequestId) {
                const requestId = this.currentRequestId;
                this.currentRequestId = null;
                await this.joinRequestRoom(requestId);
            }
            // Bağlantı kopukken gelen olaylar kaçırıldı; listeler ve zil yeniden okunur
            this.resyncSubject.next();
        });

        connection.onclose(() => {
            this.connectionStateSubject.next('disconnected');
            // Bilerek kapatılan bağlantı (disconnect) artık this.connection değildir; yalnız kopan bağlantı yeniden kurulur
            if (connection === this.connection) this.scheduleRestart();
        });
    }

    ngOnDestroy(): void {
        this.consumers = 0;
        this.disconnect();
    }
}
