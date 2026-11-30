// Ekran genişliğine bağlı yardımcılar; kırılımlar Bootstrap'inkilerle aynıdır (CLAUDE.md "Mobil Uyumluluk").

/** Telefon: 576px'ten dar ekran (Bootstrap sm altı). */
const PHONE_MEDIA_QUERY = '(max-width: 575.98px)';

export function isPhoneViewport(): boolean {
    return typeof window !== 'undefined'
        && typeof window.matchMedia === 'function'
        && window.matchMedia(PHONE_MEDIA_QUERY).matches;
}

/**
 * Yana kayan şeritte (örn. telefondaki durum sekmeleri) öğeyi ortaya getirir. Şerit kaymıyorsa bir şey yapmaz.
 * scrollIntoView'dan farkı: yalnız şeridi yatayda kaydırır, sayfa dikeyde oynamaz.
 */
export function centerInHorizontalStrip(strip: HTMLElement, item: HTMLElement): void {
    if (strip.scrollWidth <= strip.clientWidth) return;
    const stripRect = strip.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    strip.scrollLeft += itemRect.left - stripRect.left - (strip.clientWidth - itemRect.width) / 2;
}
