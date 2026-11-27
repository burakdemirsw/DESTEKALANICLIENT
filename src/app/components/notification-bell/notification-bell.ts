import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NgbDropdown, NgbDropdownMenu, NgbDropdownToggle, Placement } from '@ng-bootstrap/ng-bootstrap';
import { NgIcon } from '@ng-icons/core';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import { UserRequestNotificationsService } from '@core/services/user-request-notifications.service';
import { UserRequestInboxService } from '@core/services/user-request-inbox.service';
import { UserRequestNotification } from '@core/models/user-request/user-request-notification.models';

const LIST_SIZE = 20;

// Bildirim türüne göre gri simge (yeni tür eklenince yalnız bu tabloya eklenir)
const TYPE_ICONS: Record<string, string> = {
    created: 'fa-ticket',
    message: 'fa-comment',
    note: 'fa-note-sticky',
    status: 'fa-arrows-rotate',
    assigned: 'fa-user-check',
    routed: 'fa-share',
    priority: 'fa-flag',
    closed: 'fa-circle-check',
    resolved: 'fa-star',
    reopened: 'fa-rotate-left',
    mention: 'fa-at',
};

// Yan menünün altında panel yukarı, üst çubukta aşağı açılır
const PLACEMENTS: Record<'sidenav' | 'topbar', Placement[]> = {
    sidenav: ['top-start', 'top-end', 'bottom-start', 'bottom-end'],
    topbar: ['bottom-end', 'bottom-start'],
};

/**
 * Zil: okunmamış talep bildirimi sayısı ve açılır son bildirimler listesi. Sayı UserRequestInboxService'ten gelir
 * (yeni bildirimde kendiliğinden yenilenir). Bildirime tıklanınca talep açılır (Ctrl / Cmd / Shift + tık yeni
 * sekmede); talep detayı açılınca o talebin bildirimleri okundu olur.
 *
 *   <app-notification-bell/>                    yan menünün altı
 *   <app-notification-bell variant="topbar"/>   üst çubuk
 */
@Component({
    selector: 'app-notification-bell',
    imports: [RouterLink, DatePipe, NgbDropdown, NgbDropdownToggle, NgbDropdownMenu, NgIcon],
    templateUrl: './notification-bell.html',
    styleUrl: './notification-bell.scss',
})
export class NotificationBell implements OnInit, OnDestroy {
    @Input() variant: 'sidenav' | 'topbar' = 'sidenav';

    items: UserRequestNotification[] = [];
    unreadCount = 0;
    loading = false;
    loadError = false;
    markingAll = false;

    private isOpen = false;
    private readonly subscriptions = new Subscription();

    constructor(
        private notificationsService: UserRequestNotificationsService,
        private inbox: UserRequestInboxService,
    ) {}

    get placement(): Placement[] {
        return PLACEMENTS[this.variant];
    }

    ngOnInit(): void {
        this.subscriptions.add(this.inbox.unreadCount$.subscribe(count => (this.unreadCount = count)));
        this.subscriptions.add(this.inbox.changed$.subscribe(() => {
            if (this.isOpen) this.load();
        }));
        this.inbox.attach();
    }

    ngOnDestroy(): void {
        this.subscriptions.unsubscribe();
        this.inbox.detach();
    }

    onOpenChange(open: boolean): void {
        this.isOpen = open;
        if (open) this.load();
    }

    async load(): Promise<void> {
        this.loading = true;
        this.loadError = false;
        try {
            const result = await this.notificationsService.getMine(LIST_SIZE);
            this.items = result.items;
            this.inbox.setUnreadCount(result.unreadCount);
        } catch {
            this.loadError = true;
        } finally {
            this.loading = false;
        }
    }

    async markAllAsRead(): Promise<void> {
        if (this.markingAll || this.unreadCount === 0) return;
        this.markingAll = true;
        try {
            await this.notificationsService.markAllAsRead();
            this.items = this.items.map(item => ({ ...item, isRead: true }));
            this.inbox.setUnreadCount(0);
        } catch {
            Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: 'Bildirimler okundu yapılamadı.', showConfirmButton: false, timer: 3000 });
        } finally {
            this.markingAll = false;
        }
    }

    // Bağlantı talebi açar; okundu bilgisi hemen gösterilir (talep detayı da açılınca işaretler)
    onItemClick(item: UserRequestNotification, dropdown: NgbDropdown): void {
        dropdown.close();
        if (item.isRead) return;

        item.isRead = true;
        this.inbox.setUnreadCount(this.unreadCount - 1);
        this.notificationsService.markAsRead(item.id).catch(() => {
            // Talep detayı açılınca yeniden işaretlenir; sayaç sonraki olayda düzelir
        });
    }

    iconFor(type: string): string {
        return TYPE_ICONS[type] ?? 'fa-bell';
    }
}
