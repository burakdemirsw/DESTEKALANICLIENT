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

/** Paylaşılan talepteki mesajın eki; oturum istemediği için doğrudan resim / indirme adresi olarak kullanılır. */
export function sharedFileUrl(token: string, messageId: string): string {
    return `${environment.apiBaseUrl}/SharedRequests/${token}/files/${messageId}`;
}
