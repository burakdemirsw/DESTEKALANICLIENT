import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { RouterModule } from '@angular/router';
import { UserRequestsService } from '@core/services/user-requests.service';
import {
    UserRequestReminderResponse,
    UserRequestRemindersResponse,
} from '@core/models/user-request/user-request-reminder.models';
import { describeHttpError } from '@/app/utils/feedback';
import { formatDateTime, toTime } from '@/app/utils/support-request.utils';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Tür ve gönderim durumu etiketleri (satır kurulurken çevrilir); yeni değer eklenince yalnız bu tablolara eklenir
const KIND_INFO: Record<string, { label: string; icon: string }> = {
    Reminder: { label: 'Yanıt hatırlatması', icon: 'fa-regular fa-bell' },
    AutoClosed: { label: 'Otomatik tamamlandı bildirimi', icon: 'fa-regular fa-circle-check' },
};

const DELIVERY_LABELS: Record<string, string> = {
    sent: 'E-posta gönderildi',
    pending: 'E-posta gönderim sırasında',
    failed: 'E-posta gönderilemedi',
    noMail: 'E-posta adresi yok; yalnız bildirim gitti',
    unknown: 'Gönderim kaydı silinmiş (30 günden eski)',
};

interface ReminderRow {
    id: string;
    label: string;
    icon: string;
    date: string;
    recipient: string;
    autoCloseNote: string;
    delivery: string;
    failed: boolean;
    error: string;
}

// Talebin yanıt hatırlatmaları paneli (talep detayının sağ kolonu, yalnız destek yöneticisi): talep sahibine giden
// hatırlatmalar / otomatik tamamlanma bildirimleri, gönderim durumları ve yanıt gelmezse sıradaki planlı işlem.
// Durumda hatırlatma kapalıysa ve hiç kayıt yoksa panel gösterilmez.
@Component({
    selector: 'app-request-reminders-panel',
    imports: [RouterModule, TranslatePipe],
    templateUrl: './request-reminders-panel.html',
    styleUrl: './request-reminders-panel.scss',
})
export class RequestRemindersPanel implements OnChanges {
    @Input({ required: true }) requestId = '';
    // Değişince liste yeniden okunur (talebin durumu / son güncellemesi: yeni yanıt planı değiştirir)
    @Input() refreshKey = '';

    data: UserRequestRemindersResponse | null = null;
    rows: ReminderRow[] = [];
    loading = false;
    loadError = '';

    // Aynı anda iki yükleme sürerse yalnız sonuncunun sonucu yazılır
    private loadVersion = 0;

    constructor(private requestsService: UserRequestsService) {}

    ngOnChanges(changes: SimpleChanges): void {
        if ((changes['requestId'] || changes['refreshKey']) && this.requestId) this.load();
    }

    get visible(): boolean {
        if (this.loadError) return true;
        return !!this.data && (this.rows.length > 0 || !!this.data.reminderAfterDays);
    }

    // "2 gün yanıt gelmezse hatırlatılır, 3 gün sonra tamamlanır"
    get settingsNote(): string {
        const reminderDays = this.data?.reminderAfterDays;
        if (!reminderDays) return '';
        const closeDays = this.data?.autoCloseAfterDays;
        return closeDays
            ? t('{reminderDays} gün yanıt gelmezse hatırlatılır, {closeDays} gün sonra tamamlanır', { reminderDays, closeDays })
            : t('{reminderDays} gün yanıt gelmezse hatırlatılır', { reminderDays });
    }

    // Yanıt gelmezse sıradaki işlem; tarih geçtiyse arka plan işi kısa süre içinde yapar (15 dakikada bir çalışır)
    get planText(): string {
        const nextReminder = this.data?.nextReminderDate;
        if (nextReminder) {
            return this.isPast(nextReminder)
                ? t('Yanıt gelmediği için hatırlatma kısa süre içinde gidecek.')
                : t('Yanıt gelmezse {date} tarihinde hatırlatma gidecek.', { date: formatDateTime(nextReminder) });
        }
        const autoClose = this.data?.plannedAutoCloseDate;
        if (autoClose) {
            return this.isPast(autoClose)
                ? t('Yanıt gelmediği için talep kısa süre içinde otomatik tamamlanacak.')
                : t('Yanıt gelmezse talep {date} tarihinde otomatik tamamlanacak.', { date: formatDateTime(autoClose) });
        }
        return '';
    }

    async load(): Promise<void> {
        const version = ++this.loadVersion;
        this.loading = true;
        this.loadError = '';
        try {
            const response = await this.requestsService.getReminders(this.requestId);
            if (version !== this.loadVersion) return;
            this.data = response?.data ?? null;
            this.rows = (this.data?.items ?? []).map(item => this.toRow(item));
        } catch (err) {
            if (version !== this.loadVersion) return;
            this.data = null;
            this.rows = [];
            // Uç henüz yayınlanmamışsa (eski API) panel sessizce gizlenir
            const status = (err as { status?: number } | null)?.status;
            this.loadError = status === 404 ? '' : describeHttpError(err) || t('Hatırlatmalar yüklenemedi.');
        } finally {
            if (version === this.loadVersion) this.loading = false;
        }
    }

    private toRow(item: UserRequestReminderResponse): ReminderRow {
        const kindInfo = KIND_INFO[item.kind];
        const kind = kindInfo ? { label: t(kindInfo.label), icon: kindInfo.icon } : { label: item.kind, icon: 'fa-regular fa-envelope' };
        const recipient = [item.recipientName?.trim(), item.recipientEmail?.trim()].filter(Boolean).join(' · ');
        const deliveryLabel = DELIVERY_LABELS[item.deliveryStatus];
        const delivery = deliveryLabel ? t(deliveryLabel) : item.deliveryStatus;
        return {
            id: item.id,
            label: kind.label,
            icon: kind.icon,
            date: formatDateTime(item.createdDate),
            recipient,
            autoCloseNote: item.autoCloseDate ? t('Yazılan otomatik tamamlanma tarihi: {date}', { date: formatDateTime(item.autoCloseDate) }) : '',
            delivery: item.deliveryStatus === 'sent' && item.sentDate ? `${delivery} (${formatDateTime(item.sentDate)})` : delivery,
            failed: item.deliveryStatus === 'failed',
            error: item.deliveryError?.trim() || '',
        };
    }

    private isPast(value: string): boolean {
        const time = toTime(value);
        return !!time && time <= Date.now();
    }
}
