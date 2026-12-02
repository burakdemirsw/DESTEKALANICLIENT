import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgbDropdown, NgbDropdownMenu, NgbDropdownToggle, Placement } from '@ng-bootstrap/ng-bootstrap';
import { NgIcon } from '@ng-icons/core';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import { UserRequestNotificationsService } from '@core/services/user-request-notifications.service';
import { UserRequestInboxService } from '@core/services/user-request-inbox.service';
import { UserRequestNotification } from '@core/models/user-request/user-request-notification.models';
import { groupNotificationsByDay, NotificationGroup } from '@/app/utils/request-notification.utils';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

const LIST_SIZE = 20;

// Yükleniyor iskeletindeki satır sayısı
const SKELETON_ROWS = [1, 2, 3];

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
    imports: [RouterLink, NgbDropdown, NgbDropdownToggle, NgbDropdownMenu, NgIcon, TranslatePipe],
    templateUrl: './notification-bell.html',
    styleUrl: './notification-bell.scss',
})
export class NotificationBell implements OnInit, OnDestroy {
    @Input() variant: 'sidenav' | 'topbar' = 'sidenav';

    readonly skeletonRows = SKELETON_ROWS;

    items: UserRequestNotification[] = [];
    // Panelde Bugün / Dün / Daha Önce başlıklarıyla gösterilen liste (her yüklemede yeniden kurulur)
    groups: NotificationGroup[] = [];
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
            this.groups = groupNotificationsByDay(result.items);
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
            // Gruplar aynı nesneleri gösterir; yerinde işaretlenince panel de güncellenir
            this.items.forEach(item => (item.isRead = true));
            this.inbox.setUnreadCount(0);
        } catch {
            Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: t('Bildirimler okundu yapılamadı.'), showConfirmButton: false, timer: 3000 });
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
}
