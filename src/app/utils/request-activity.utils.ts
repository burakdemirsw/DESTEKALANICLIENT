import { UserRequestActivityEvent } from '@/app/core/models/user-request/user-request-activity.models';
import { t } from '@core/i18n/translate';

// Anlık talep olayının (SignalR "RequestActivity") bildirim metinleri. Uygulama geneli bildirim ve talep detayı ortak
// kullanır; yeni olay tipi yalnız buradaki tabloya eklenir. Metinler çağrıldığında çevrilir (modül yüklenirken değil).

const ACTIVITY_TITLES: Record<string, (requestNo: string, actor: string) => string> = {
    message: (requestNo, actor) => t('{requestNo} · {actor} yanıt yazdı', { requestNo, actor }),
    note: (requestNo, actor) => t('{requestNo} · {actor} iç not ekledi', { requestNo, actor }),
    created: requestNo => t('Yeni talep: {requestNo}', { requestNo }),
    reopened: requestNo => t('{requestNo} yeniden açıldı', { requestNo }),
    resolved: requestNo => t('{requestNo} çözüldü olarak onaylandı', { requestNo }),
    status: (requestNo, actor) => t('{requestNo} · {actor} durumu değiştirdi', { requestNo, actor }),
    updated: (requestNo, actor) => t('{requestNo} · {actor} talebi güncelledi', { requestNo, actor }),
    closed: (requestNo, actor) => t('{requestNo} · {actor} talebi kapattı', { requestNo, actor }),
};

// Önizlemesi yeni durum adı olan olaylar
const STATUS_PREVIEW_TYPES = new Set(['status', 'closed']);

export function getRequestActivityTitle(activity: UserRequestActivityEvent): string {
    const requestNo = activity.requestNo || t('Talep');
    const actor = activity.actorName?.trim() || t('Bir kullanıcı');
    return ACTIVITY_TITLES[activity.type]?.(requestNo, actor) ?? requestNo;
}

// Bildirimin alt satırı: yeni durum, mesaj önizlemesi ya da talebin konusu (en çok maxLength karakter)
export function getRequestActivityText(activity: UserRequestActivityEvent, maxLength: number): string {
    const preview = activity.preview?.trim();
    let text: string;
    if (preview && STATUS_PREVIEW_TYPES.has(activity.type)) {
        text = t('Yeni durum: {status}', { status: preview });
    } else {
        text = activity.type === 'created' || !preview ? activity.subject : preview;
    }
    return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
}
