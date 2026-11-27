import { UserRequestActivityEvent } from '@/app/core/models/user-request/user-request-activity.models';

// Anlık talep olayının (SignalR "RequestActivity") bildirim metinleri. Uygulama geneli bildirim ve talep detayı ortak
// kullanır; yeni olay tipi yalnız buradaki tabloya eklenir.

const ACTIVITY_TITLES: Record<string, (requestNo: string, actor: string) => string> = {
    message: (requestNo, actor) => `${requestNo} · ${actor} yanıt yazdı`,
    note: (requestNo, actor) => `${requestNo} · ${actor} iç not ekledi`,
    created: requestNo => `Yeni talep: ${requestNo}`,
    reopened: requestNo => `${requestNo} yeniden açıldı`,
    resolved: requestNo => `${requestNo} çözüldü olarak onaylandı`,
    status: (requestNo, actor) => `${requestNo} · ${actor} durumu değiştirdi`,
    updated: (requestNo, actor) => `${requestNo} · ${actor} talebi güncelledi`,
    closed: (requestNo, actor) => `${requestNo} · ${actor} talebi kapattı`,
};

// Önizlemesi yeni durum adı olan olaylar
const STATUS_PREVIEW_TYPES = new Set(['status', 'closed']);

export function getRequestActivityTitle(activity: UserRequestActivityEvent): string {
    const requestNo = activity.requestNo || 'Talep';
    const actor = activity.actorName?.trim() || 'Bir kullanıcı';
    return ACTIVITY_TITLES[activity.type]?.(requestNo, actor) ?? requestNo;
}

// Bildirimin alt satırı: yeni durum, mesaj önizlemesi ya da talebin konusu (en çok maxLength karakter)
export function getRequestActivityText(activity: UserRequestActivityEvent, maxLength: number): string {
    const preview = activity.preview?.trim();
    let text: string;
    if (preview && STATUS_PREVIEW_TYPES.has(activity.type)) {
        text = `Yeni durum: ${preview}`;
    } else {
        text = activity.type === 'created' || !preview ? activity.subject : preview;
    }
    return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
}
