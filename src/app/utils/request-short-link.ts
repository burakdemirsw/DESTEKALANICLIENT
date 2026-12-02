// Talebin paylaşılan bağlantısı. Kısa kod varsa /t/{kod} (örn. destek.raftakip.com/t/Ab3xK9pQ), yoksa (kodu henüz
// verilmemiş eski talep) talep detayının adresi. Kod API'de üretilir (Domain/Entities/Common/UserRequestShortCode.cs;
// biçim birlikte değişir); /t/{kod} sayfası (views/short-link) kodu talebe çevirip detaya geçer. WhatsApp vb.
// önizlemesi için web.config bu adresi de API'ye iletir.
export const REQUEST_SHORT_LINK_PREFIX = 't';

const SHORT_CODE_PATTERN = /^[A-Za-z0-9]{6,12}$/;

/** Adresten gelen değer kısa kod biçiminde mi (API'ye sorulmadan önce). */
export function isRequestShortCode(value: string | null | undefined): value is string {
    return !!value && SHORT_CODE_PATTERN.test(value);
}

/** Talebin paylaşılacak tam adresi (panoya kopyalanır). */
export function requestShareUrl(origin: string, requestId: string, shortCode?: string | null): string {
    const path = isRequestShortCode(shortCode)
        ? `/${REQUEST_SHORT_LINK_PREFIX}/${shortCode}`
        : `/admin/user-requests/${encodeURIComponent(requestId)}`;
    return origin + path;
}
