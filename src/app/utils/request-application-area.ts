import { RequestApplicationAreaResponse } from '@/app/core/models/request-application-area/request-application-area.models';

// Hata alanı (uygulamanın alt başlığı) seçim kuralları: yeni talep formu, Talep Düzenle penceresi ve liste filtresi
// aynı kuralı kullanır. Ekleme kuralları (ad uzunluğu, sıra) Hata Alanları ekranı ile yeni talepteki hızlı eklemede
// ortaktır.

/** Hata alanı adının en çok uzunluğu. */
export const REQUEST_AREA_NAME_MAX_LENGTH = 100;

/** Yeni alan uygulamanın alanlarının sonuna eklenir: uygulamadaki en büyük sıra + 1. */
export function nextAreaOrder(areas: RequestApplicationAreaResponse[], applicationId: string): number {
    return areas
        .filter(area => area.applicationId === applicationId)
        .reduce((max, area) => Math.max(max, area.order), 0) + 1;
}

/** Uygulamada aynı adlı alan (büyük / küçük harf ve baştaki / sondaki boşluk fark etmez); yoksa undefined. */
export function findAreaByName(
    areas: RequestApplicationAreaResponse[],
    applicationId: string,
    name: string,
): RequestApplicationAreaResponse | undefined {
    const key = name.trim().toLocaleLowerCase('tr');
    if (!key) return undefined;
    return areas.find(area => area.applicationId === applicationId && (area.name ?? '').trim().toLocaleLowerCase('tr') === key);
}

/**
 * Uygulamanın seçilebilir hata alanları, sıraya göre. Pasif alan listelenmez; keepId verilirse (talepte / filtrede
 * zaten seçili olan) pasif olsa da listede kalır. includeBlocked: liste filtresi gibi eski talepleri de arayan yerler
 * için pasifler de gelir.
 */
export function areasForApplication(
    areas: RequestApplicationAreaResponse[],
    applicationId: string | null | undefined,
    keepId?: string | null,
    includeBlocked = false,
): RequestApplicationAreaResponse[] {
    if (!applicationId) return [];
    return areas
        .filter(area => area.applicationId === applicationId && (includeBlocked || !area.isBlocked || area.id === keepId))
        .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'tr'));
}

/** Alan verilen uygulamaya ait mi (uygulama değişince seçili alanın temizlenmesi için). */
export function isAreaOfApplication(
    areas: RequestApplicationAreaResponse[],
    areaId: string | null | undefined,
    applicationId: string | null | undefined,
): boolean {
    return !!areaId && !!applicationId && areas.some(area => area.id === areaId && area.applicationId === applicationId);
}
