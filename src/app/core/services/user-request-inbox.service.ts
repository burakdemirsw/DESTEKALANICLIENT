import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, merge, Observable, Subject, Subscription } from 'rxjs';
import { UserRequestNotificationsService } from './user-request-notifications.service';
import { UserRequestSignalRService } from './user-request-signalr.service';

// Arka arkaya gelen olaylar tek istekte birleşir
const REFRESH_DEBOUNCE_MS = 400;

// Zilin ortak durumu: okunmamış bildirim sayısı. Yan menüdeki ve (telefonda) üst çubuktaki zil aynı sayıyı gösterir;
// yeni bildirimde (SignalR "NotificationsChanged") ve bağlantı yeniden kurulunca tek istekle yenilenir. Zil
// bileşenleri attach / detach ile bağlanır; son zil kalkınca dinleme durur.
@Injectable({ providedIn: 'root' })
export class UserRequestInboxService implements OnDestroy {
    private readonly unreadCountSubject = new BehaviorSubject<number>(0);
    private readonly changedSubject = new Subject<void>();
    private consumers = 0;
    private subscription: Subscription | null = null;
    private refreshTimer: ReturnType<typeof setTimeout> | null = null;

    readonly unreadCount$: Observable<number> = this.unreadCountSubject.asObservable();
    // Bildirimler değişti: açık paneller listeyi yeniden okur
    readonly changed$: Observable<void> = this.changedSubject.asObservable();

    constructor(
        private notificationsService: UserRequestNotificationsService,
        private signalR: UserRequestSignalRService,
    ) {}

    attach(): void {
        this.consumers++;
        if (this.consumers > 1) return;

        this.subscription = merge(this.signalR.inboxChanged$, this.signalR.resync$).subscribe(() => this.scheduleRefresh());
        this.refreshCount();
    }

    detach(): void {
        this.consumers = Math.max(0, this.consumers - 1);
        if (this.consumers > 0) return;
        this.stopListening();
    }

    // Panel listeyi okuyunca ya da okundu işaretleyince sayı doğrudan güncellenir
    setUnreadCount(count: number): void {
        this.unreadCountSubject.next(Math.max(0, count));
    }

    async refreshCount(): Promise<void> {
        try {
            this.setUnreadCount(await this.notificationsService.getUnreadCount());
        } catch {
            // Sayaç bir sonraki bildirimde ya da panel açılınca yenilenir
        }
    }

    ngOnDestroy(): void {
        this.stopListening();
    }

    private scheduleRefresh(): void {
        if (this.refreshTimer) clearTimeout(this.refreshTimer);
        this.refreshTimer = setTimeout(() => {
            this.refreshTimer = null;
            this.refreshCount();
            this.changedSubject.next();
        }, REFRESH_DEBOUNCE_MS);
    }

    private stopListening(): void {
        this.subscription?.unsubscribe();
        this.subscription = null;
        if (this.refreshTimer) clearTimeout(this.refreshTimer);
        this.refreshTimer = null;
    }
}
