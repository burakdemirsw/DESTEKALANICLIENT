// Talep konusunun kuralı: konu sorunu birkaç kelimeyle özetleyen kısa bir başlıktır. Web adresi (bağlantı) konuya
// yazılmaz, talep formundaki "Sorunun Yaşandığı Sayfa" alanına yazılır (bkz. request-page-url.ts).
export const REQUEST_SUBJECT_MAX_LENGTH = 100;

// Bağlantı sayılan yazımlar. Dosya adı ("rapor.xlsx") ve sürüm numarası ("2.0.0.12") bağlantı sayılmasın diye uzantısı
// olan çıplak ad yalnız ardından yol ("/") geliyorsa ya da bilinen bir alan adı uzantısıyla bitiyorsa bağlantıdır.
const LINK_PATTERNS: readonly RegExp[] = [
    /\b[a-z][a-z0-9+.-]*:\/\//i,                              // https://..., http://..., ftp://...
    /\bwww\./i,                                               // www.site.com
    /\blocalhost(?::\d+|\/)/i,                                // localhost:4200, localhost/sayfa
    /\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+|\/)/,                   // 192.168.1.10:8080, 10.0.0.5/sayfa
    /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?::\d+)?\//i,  // site.com/sayfa
    /\b[a-z0-9-]+\.(?:com|net|org|info|biz|io|app|dev|tr)\b/i, // site.com, site.com.tr
];

export function requestSubjectHasLink(value: string | null | undefined): boolean {
    const text = (value ?? '').trim();
    return !!text && LINK_PATTERNS.some(pattern => pattern.test(text));
}
