import { t } from '@core/i18n/translate';
import { environment } from '../../environments/environment';

// Talebin süreli önizleme bağlantısı (/p/{kod}): bağlantıyı açan kişi giriş yapmadan talebi ve yazışmasını okur.
// Süreler ve kod biçimi API'deki RequestShareLinkPolicy ile birlikte değişir.
export const REQUEST_SHARE_PREFIX = 'p';

// Ad gösterilirken çevrilir (`| t`); modül yüklenirken dil belli değildir
export const REQUEST_SHARE_DURATIONS: readonly { hours: number; label: string }[] = [
    { hours: 1, label: '1 saat' },
    { hours: 24, label: '1 gün' },
    { hours: 72, label: '3 gün' },
    { hours: 168, label: '7 gün' },
    { hours: 720, label: '30 gün' },
];

export const DEFAULT_REQUEST_SHARE_HOURS = 168;

const TOKEN_PATTERN = /^[A-Za-z0-9]{24}$/;

/** Adresten gelen değer önizleme kodu biçiminde mi (API'ye sorulmadan önce). */
export function isRequestShareToken(value: string | null | undefined): value is string {
    return !!value && TOKEN_PATTERN.test(value);
}

/** Paylaşılacak tam adres (panoya kopyalanır). */
export function requestPreviewUrl(origin: string, token: string): string {
    return `${origin}/${REQUEST_SHARE_PREFIX}/${token}`;
}

/** Bağlantının kapanmasına kalan süre: "6 gün 23 saat", "5 saat 12 dk", "4 dk 9 sn". */
export function formatShareRemaining(milliseconds: number): string {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    if (hours >= 24) return t('{days} gün {hours} saat', { days: Math.floor(hours / 24), hours: hours % 24 });
    if (hours > 0) return t('{hours} saat {minutes} dk', { hours, minutes: minutes % 60 });
    return t('{minutes} dk {seconds} sn', { minutes, seconds: seconds % 60 });
}

/** Paylaşılan talepteki mesajın eki; oturum istemediği için doğrudan resim / indirme adresi olarak kullanılır. */
export function sharedFileUrl(token: string, messageId: string): string {
    return `${environment.apiBaseUrl}/SharedRequests/${token}/files/${messageId}`;
}
