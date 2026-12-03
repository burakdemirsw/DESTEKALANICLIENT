import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { UserRequestsService } from '@core/services/user-requests.service';
import { CustomerReminderResponse } from '@core/models/user-request/user-request-reminder.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Şirket kullanıcısının geciken talebini destek ekibine hatırlatması (talep detayı). Talebin gecikip gecikmediğine ve
// günlük sınıra API karar verir (CustomerReminderPolicy); talep gecikmediyse hiçbir şey gösterilmez.
@Component({
    selector: 'app-request-remind-support',
    imports: [TranslatePipe],
    templateUrl: './request-remind-support.html',
    styleUrl: './request-remind-support.scss',
})
export class RequestRemindSupport implements OnChanges {
    @Input({ required: true }) requestId = '';
    // Değişince durum yeniden okunur (yeni yanıt ya da durum değişikliği gecikmeyi bitirebilir)
    @Input() refreshKey = '';
    @Output() reminded = new EventEmitter<void>();

    state: CustomerReminderResponse | null = null;
    sending = false;

    // Aynı anda iki yükleme sürerse yalnız sonuncunun sonucu yazılır
    private loadVersion = 0;

    constructor(private requestsService: UserRequestsService) {}

    ngOnChanges(changes: SimpleChanges): void {
        if ((changes['requestId'] || changes['refreshKey']) && this.requestId) this.load();
    }

    async send(): Promise<void> {
        if (this.sending || !this.state?.remainingToday) return;

        this.sending = true;
        try {
            const response = await this.requestsService.sendCustomerReminder(this.requestId);
            this.loadVersion++;
            this.state = response?.data ?? null;
            showToast('success', t('Hatırlatmanız destek ekibine iletildi.'));
            this.reminded.emit();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Hatırlatma gönderilemedi.'));
            // Hak başka bir kullanıcı tarafından kullanılmış ya da talep yanıtlanmış olabilir
            this.load();
        } finally {
            this.sending = false;
        }
    }

    // Okunamazsa alan gösterilmez; talep detayının geri kalanı etkilenmez
    private async load(): Promise<void> {
        const version = ++this.loadVersion;
        let state: CustomerReminderResponse | null = null;
        try {
            state = (await this.requestsService.getCustomerReminder(this.requestId))?.data ?? null;
        } catch {
            state = null;
        }
        if (version === this.loadVersion) this.state = state;
    }
}
