import { Component, HostListener, Input, OnChanges } from '@angular/core';
import { PushNotificationSetup } from '@app/components/push-notification-setup/push-notification-setup';
import { PushState } from '@core/models/push-notification/push-notification.models';
import { PushNotificationsService } from '@core/services/push-notifications.service';
import { toDateKey } from '@/app/utils/support-request.utils';
import { TranslatePipe } from '@core/i18n/translate.pipe';

const SHOWN_KEY = 'da-push-prompt-shown';

// Anasayfa'da, bu cihazda bildirimler açık değilse günde bir kez açılan pencere. İzni reddetmiş ya da tarayıcısı
// desteklemeyen kullanıcıya açılmaz.
@Component({
    selector: 'app-push-notification-prompt',
    imports: [PushNotificationSetup, TranslatePipe],
    templateUrl: './push-notification-prompt.html',
    styleUrl: './push-notification-prompt.scss',
})
export class PushNotificationPrompt implements OnChanges {
    /** Anasayfa'nın diğer pencereleri kapandı */
    @Input() ready = false;

    visible = false;
    denied = false;

    constructor(private readonly push: PushNotificationsService) {}

    ngOnChanges(): void {
        if (this.ready) this.openIfNeeded();
    }

    @HostListener('document:keydown.escape')
    close(): void {
        this.visible = false;
    }

    onEnableResult(state: PushState): void {
        if (state === 'on') this.close();
        else this.denied = state === 'denied';
    }

    private async openIfNeeded(): Promise<void> {
        const today = toDateKey(new Date());
        if (localStorage.getItem(SHOWN_KEY) === today) return;
        try {
            const state = await this.push.getState();
            if (state !== 'off' && state !== 'install-required') return;
        } catch {
            return;
        }
        localStorage.setItem(SHOWN_KEY, today);
        this.visible = true;
    }
}
