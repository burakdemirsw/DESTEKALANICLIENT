import { Component, OnInit } from '@angular/core';
import { PushState } from '@core/models/push-notification/push-notification.models';
import { PushNotificationsService } from '@core/services/push-notifications.service';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

/** Profilim > Telefon Bildirimleri: bu cihazda bildirimleri açar, kapatır ve dener. */
@Component({
    selector: 'app-push-notification-card',
    imports: [TranslatePipe],
    templateUrl: './push-notification-card.html',
    styleUrl: './push-notification-card.scss',
})
export class PushNotificationCard implements OnInit {
    state: PushState | null = null;
    busy = false;
    testing = false;

    constructor(private push: PushNotificationsService) {}

    async ngOnInit(): Promise<void> {
        try {
            this.state = await this.push.getState();
        } catch {
            this.state = 'unsupported';
        }
    }

    async enable(): Promise<void> {
        if (this.busy) return;
        this.busy = true;
        try {
            this.state = await this.push.enable();
            if (this.state === 'on') showToast('success', t('Bu cihazda bildirimler açıldı.'));
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Bildirimler açılamadı. Lütfen tekrar deneyin.'));
        } finally {
            this.busy = false;
        }
    }

    async disable(): Promise<void> {
        if (this.busy) return;
        this.busy = true;
        try {
            await this.push.disable();
            this.state = 'off';
            showToast('success', t('Bu cihazda bildirimler kapatıldı.'));
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Bildirimler kapatılamadı. Lütfen tekrar deneyin.'));
        } finally {
            this.busy = false;
        }
    }

    async sendTest(): Promise<void> {
        if (this.testing) return;
        this.testing = true;
        try {
            if (await this.push.sendTest()) {
                showToast('success', t('Deneme bildirimi gönderildi.'));
            } else {
                showToast('error', t('Deneme bildirimi gönderilemedi. Bildirimleri kapatıp yeniden açın.'));
            }
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Deneme bildirimi gönderilemedi. Bildirimleri kapatıp yeniden açın.'));
        } finally {
            this.testing = false;
        }
    }
}
