import { appLocale } from '@core/i18n/language';
import { t } from '@core/i18n/translate';

// Destek talebi ekranlarının (Anasayfa, Talepler, Talep Detayı) ortak yardımcıları.

// API'deki RequestClosedPolicy ile birlikte değişir (tamamlanan talepte mesaj düzenleme API'de de reddedilir)
const CLOSED_STATUS_NAMES = ['tamamlandı', 'tamamlandi', 'completed', 'closed', 'kapandı', 'kapandi', 'kapalı', 'kapali'];

// Talepler listesi (/admin/user-requests) "Yeni" durum sekmesiyle açılır. Tümü sekmesi adreste durum=tumu ile tutulur;
// listeye tüm durumlarla gidecek bağlantılar (Anasayfa "Tümünü gör" vb.) bu değeri verir.
export const REQUEST_LIST_DEFAULT_STATUS_NAME = 'Yeni';
export const REQUEST_LIST_ALL_STATUSES = 'tumu';

// Durum tanımları içinde adı verilen durumun id'si (büyük / küçük harf ve baştaki / sondaki boşluk önemsiz); yoksa boş.
export function findStatusIdByName(statuses: { id: string; name: string }[], name: string): string {
    const target = name.trim().toLocaleLowerCase('tr');
    return statuses.find(status => (status.name ?? '').trim().toLocaleLowerCase('tr') === target)?.id ?? '';
}

export interface ClosableRequest {
    isClosed?: boolean | null;
    closedDate?: string | null;
    statusName?: string | null;
}

// Talep kapalı mı: API'nin kapanış bilgisi (isClosed / closedDate) önceliklidir; durum adı yalnız yedek olarak bakılır.
export function isRequestClosed(request: ClosableRequest | null | undefined, statusName?: string | null): boolean {
    if (!request) return false;
    if (request.isClosed || request.closedDate) return true;
    const name = (statusName ?? request.statusName ?? '').trim().toLowerCase();
    return CLOSED_STATUS_NAMES.includes(name);
}

// Durumu "Tamamlandı" olan talep kapanmıştır. Anasayfa açık / kapanan sayılarını yalnız buna göre hesaplar
// (kapanış tarihi dolu olsa da durumu değişmiş talep açık sayılır).
export const COMPLETED_STATUS_NAME = 'Tamamlandı';

export function isRequestCompleted(request: { statusName?: string | null } | null | undefined): boolean {
    const normalize = (value: string) => value.trim().toLocaleLowerCase('tr').replaceAll('ı', 'i');
    return normalize(request?.statusName ?? '') === normalize(COMPLETED_STATUS_NAME);
}

// Durumu "İptal" (ya da "İptal Edildi") olan talep iptal edilmiştir; raporlarda açık sayılmaz.
export const CANCELLED_STATUS_NAME = 'İptal';

export function isRequestCancelled(request: { statusName?: string | null } | null | undefined): boolean {
    const normalize = (value: string) => value.trim().toLocaleLowerCase('tr');
    return normalize(request?.statusName ?? '').startsWith(normalize(CANCELLED_STATUS_NAME));
}

// Tamamlanan talebin kapanış zamanı: kapatılırken yazılan tarih; durum listeden değiştirilip tarih yazılmadıysa son
// güncelleme. Tamamlanmamış talepte boş döner.
export function requestCompletedDate(request: { statusName?: string | null; closedDate?: string | null; updatedDate?: string | null }): string | null {
    if (!isRequestCompleted(request)) return null;
    return request.closedDate || request.updatedDate || null;
}

// Talebin destek ekibine düştüğü an; ileri tarihli olmayan talepte açılış anıdır. Listeler, Anasayfa ve raporlar talebin
// gününü buna göre hesaplar.
export function requestOpenedDate(request: { requestDate?: string | null; createdDate?: string | null }): string {
    return request.requestDate || request.createdDate || '';
}

export function toTime(value?: string | null): number {
    if (!value) return 0;
    const time = new Date(value).getTime();
    return Number.isFinite(time) ? time : 0;
}

export function formatDateTime(value?: string | null): string {
    const time = toTime(value);
    if (!time) return '-';
    return new Date(time).toLocaleString(appLocale(), {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

// "az önce", "12 dk önce", "5 saat önce", "3 gün önce"
export function getRelativeTimeLabel(value?: string | null): string {
    const duration = getDurationLabel(value);
    if (!duration) return '';
    return duration === 'az' ? t('az önce') : t('{duration} önce', { duration });
}

// Geçen süre: "12 dk", "5 saat", "3 gün" (seçili dilde); bir dakikadan azsa "az" döner (çağıran karşılaştırır).
export function getDurationLabel(value?: string | null): string {
    const time = toTime(value);
    if (!time) return '';

    const diffMs = Date.now() - time;
    const minuteMs = 60 * 1000;
    if (diffMs < minuteMs) return 'az';

    const hourMs = 60 * minuteMs;
    const dayMs = 24 * hourMs;
    if (diffMs >= dayMs) return t('{count} gün', { count: Math.floor(diffMs / dayMs) });
    if (diffMs >= hourMs) return t('{count} saat', { count: Math.floor(diffMs / hourMs) });
    return t('{count} dk', { count: Math.floor(diffMs / minuteMs) });
}

export function toDateKey(date: Date): string {
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Adresten gelen yyyy-MM-dd tarihini doğrular; geçersizse null döner.
export function parseDateKey(value: string): Date | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

export function fullName(name?: string | null, lastName?: string | null): string {
    return [name, lastName].map(part => (part ?? '').trim()).filter(part => !!part).join(' ');
}
