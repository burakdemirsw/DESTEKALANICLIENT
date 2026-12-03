import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { PushState } from '@core/models/push-notification/push-notification.models';
import { PushNotificationsService } from '@core/services/push-notifications.service';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

/** Bu cihazda bildirimleri açar, kapatır ve dener (Profilim'deki kart ve Anasayfa'daki pencere). */
@Component({
    selector: 'app-push-notification-setup',
    imports: [TranslatePipe],
    templateUrl: './push-notification-setup.html',
    styleUrl: './push-notification-setup.scss',
})
export class PushNotificationSetup implements OnInit {
    /** Açma denemesinin sonucu: açıldı ya da izin verilmedi */
    @Output() enableResult = new EventEmitter<PushState>();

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
            this.enableResult.emit(this.state);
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
