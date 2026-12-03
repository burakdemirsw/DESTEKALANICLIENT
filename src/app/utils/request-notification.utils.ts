import { UserRequestNotification } from '@/app/core/models/user-request/user-request-notification.models';
import { appLocale } from '@core/i18n/language';
import { t } from '@core/i18n/translate';
import { formatDateTime, getRelativeTimeLabel, toDateKey, toTime } from './support-request.utils';

// Talep bildirimlerinin (zil paneli ve köşede çıkan anlık bildirim) ortak görünüm yardımcıları.

// Bildirim / olay türüne göre simge; yeni tür eklenince yalnız bu tabloya eklenir
const TYPE_ICONS: Record<string, string> = {
    created: 'fa-ticket',
    message: 'fa-comment',
    note: 'fa-note-sticky',
    status: 'fa-arrows-rotate',
    updated: 'fa-pen-to-square',
    assigned: 'fa-user-check',
    routed: 'fa-share',
    priority: 'fa-flag',
    closed: 'fa-circle-check',
    resolved: 'fa-star',
    reopened: 'fa-rotate-left',
    mention: 'fa-at',
    reminder: 'fa-hourglass-half',
    customerReminder: 'fa-bell',
};

export function getNotificationIcon(type: string): string {
    return TYPE_ICONS[type] ?? 'fa-bell';
}

export interface NotificationRow {
    notification: UserRequestNotification;
    icon: string;
    // Listede görünen kısa zaman ("12 dk önce", "14:20", "24.11.2026 09:15")
    timeLabel: string;
    // Üzerine gelince görünen tam tarih
    fullDate: string;
}

export interface NotificationGroup {
    label: string;
    rows: NotificationRow[];
}

const GROUP_LABELS = ['Bugün', 'Dün', 'Daha Önce'] as const;

// Bildirimleri Bugün / Dün / Daha Önce başlıkları altında toplar; grup içinde API'nin sırası korunur, boş grup dönmez.
// Grubun label'ı seçili dildedir; zaman etiketi Türkçe sabitle (GROUP_LABELS) karşılaştırılır.
export function groupNotificationsByDay(items: UserRequestNotification[], now = new Date()): NotificationGroup[] {
    const todayKey = toDateKey(now);
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const yesterdayKey = toDateKey(yesterday);

    const groups: NotificationGroup[] = GROUP_LABELS.map(label => ({ label: t(label), rows: [] }));
    for (const notification of items) {
        const time = toTime(notification.createdDate);
        const dayKey = time ? toDateKey(new Date(time)) : '';
        const index = dayKey === todayKey ? 0 : dayKey === yesterdayKey ? 1 : 2;
        const label = GROUP_LABELS[index];

        groups[index].rows.push({
            notification,
            icon: getNotificationIcon(notification.type),
            timeLabel: getTimeLabel(notification.createdDate, label),
            fullDate: formatDateTime(notification.createdDate),
        });
    }
    return groups.filter(group => group.rows.length > 0);
}

function getTimeLabel(value: string, groupLabel: string): string {
    if (groupLabel === 'Bugün') return getRelativeTimeLabel(value);
    if (groupLabel === 'Dün') {
        return new Date(toTime(value)).toLocaleTimeString(appLocale(), { hour: '2-digit', minute: '2-digit' });
    }
    return formatDateTime(value);
}
