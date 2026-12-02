/**
 * Firma Ayarları > Dil ve Saat Dilimi (A8): seçilebilecek saat dilimleri (IANA adı). Liste tarayıcıdan gelir
 * (`Intl.supportedValuesOf`); desteklemeyen tarayıcıda yaygın bölgelerin listesi kullanılır. Tanınmayan adı API
 * reddeder (TENANT_SETTINGS_002).
 */
export interface TimeZoneOption {
    id: string;
    /** "Europe/Istanbul (GMT+3)" */
    label: string;
}

export const DEFAULT_TIME_ZONE = 'Europe/Istanbul';

// Intl.supportedValuesOf olmayan tarayıcılar için
const FALLBACK_TIME_ZONES = [
    'Europe/Istanbul', 'Europe/London', 'Europe/Berlin', 'Europe/Paris', 'Europe/Amsterdam', 'Europe/Madrid',
    'Europe/Rome', 'Europe/Athens', 'Europe/Kiev', 'Europe/Moscow', 'Asia/Baku', 'Asia/Tbilisi', 'Asia/Dubai',
    'Asia/Riyadh', 'Asia/Tehran', 'Asia/Karachi', 'Asia/Kolkata', 'Asia/Almaty', 'Asia/Tashkent', 'Asia/Bangkok',
    'Asia/Singapore', 'Asia/Shanghai', 'Asia/Tokyo', 'Australia/Sydney', 'Africa/Cairo', 'Africa/Lagos',
    'Africa/Johannesburg', 'America/Sao_Paulo', 'America/New_York', 'America/Chicago', 'America/Denver',
    'America/Los_Angeles', 'America/Toronto', 'America/Mexico_City', 'UTC',
];

type IntlWithSupportedValues = typeof Intl & { supportedValuesOf?: (key: 'timeZone') => string[] };

/** Seçim listesi; kayıtlı değer listede yoksa (eski ad) başa eklenir ki seçili görünsün. */
export function timeZoneOptions(current?: string | null): TimeZoneOption[] {
    let ids: string[];
    try {
        ids = (Intl as IntlWithSupportedValues).supportedValuesOf?.('timeZone') ?? FALLBACK_TIME_ZONES;
    } catch {
        ids = FALLBACK_TIME_ZONES;
    }
    const all = current && !ids.includes(current) ? [current, ...ids] : ids;
    return all.map(id => ({ id, label: `${id.replace(/_/g, ' ')}${offsetSuffix(id)}` }));
}

// " (GMT+3)"; tarayıcı kısaltmayı veremezse boş
function offsetSuffix(id: string): string {
    try {
        const part = new Intl.DateTimeFormat('en-GB', { timeZone: id, timeZoneName: 'shortOffset' })
            .formatToParts(new Date())
            .find(p => p.type === 'timeZoneName');
        return part ? ` (${part.value})` : '';
    } catch {
        return '';
    }
}
