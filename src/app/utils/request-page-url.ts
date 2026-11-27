// Talepteki "sorunun yaşandığı sayfa" adresinin kuralı. Yalnız http / https adresi kabul edilir (javascript:, data:
// gibi adresler reddedilir); şemasız yazılan adresin ("site.com/sayfa") başına https:// eklenir.
// API'deki karşılığı: Core/Application/Helpers/RequestPageUrlPolicy.cs (iki kural birlikte güncellenir).
export const REQUEST_PAGE_URL_MAX_LENGTH = 1000;

// Boş değerde '', geçerli adreste düzenlenmiş adres, geçersiz adreste null döner.
export function normalizeRequestPageUrl(value: string | null | undefined): string | null {
    const text = (value ?? '').trim();
    if (!text) return '';

    const withScheme = text.includes('://') ? text : `https://${text}`;
    if (withScheme.length > REQUEST_PAGE_URL_MAX_LENGTH || /\s/.test(withScheme)) return null;

    try {
        const url = new URL(withScheme);
        const isWeb = url.protocol === 'http:' || url.protocol === 'https:';
        return isWeb && !!url.hostname ? withScheme : null;
    } catch {
        return null;
    }
}

// Bağlantı olarak gösterilecek adres; boş ya da geçersizse null (bağlantı gösterilmez).
export function requestPageUrlHref(value: string | null | undefined): string | null {
    return normalizeRequestPageUrl(value) || null;
}
