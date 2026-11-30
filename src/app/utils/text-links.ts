// Düz metindeki web adresleri (talep mesajı, açıklama, kontrol listesi maddesi). Yalnız "http://", "https://" ya da
// "www." ile başlayan adres bağlantı olur; "site.com" gibi şemasız yazımlar sürüm numarası / dosya adıyla karışmasın
// diye düz metin kalır. javascript:, data: gibi adresler hiç eşleşmez.
// Adres boşlukta, tırnakta ya da kesme işaretinde biter ("https://site.com'da" → "https://site.com"); sondaki noktalama
// ve eşi olmayan kapanış parantezi adrese katılmaz. Eski iPhone Safari geriye bakışlı (lookbehind) ifadeyi tanımadığı
// için kullanılmaz.
const LINK_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>"'`’]+/gi;
const TRAILING_PUNCTUATION = /[.,;:!?*”»]$/;
const CLOSING_BRACKETS: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

export interface TextLinkPart {
    text: string;
    // Bağlantı parçasında açılacak adres; düz metinde null
    href: string | null;
}

// Metni düz metin ve bağlantı parçalarına ayırır; parçalar birleşince metnin kendisi çıkar.
export function splitLinks(text: string): TextLinkPart[] {
    const parts: TextLinkPart[] = [];
    let last = 0;
    for (const match of text.matchAll(LINK_PATTERN)) {
        const start = match.index ?? 0;
        const link = trimLinkEnd(match[0]);
        const href = toWebHref(link);
        if (!href) continue;

        if (start > last) parts.push({ text: text.slice(last, start), href: null });
        parts.push({ text: link, href });
        last = start + link.length;
    }
    if (last < text.length) parts.push({ text: text.slice(last), href: null });
    return parts;
}

function trimLinkEnd(candidate: string): string {
    let link = candidate;
    while (link) {
        const lastChar = link[link.length - 1];
        const opening = CLOSING_BRACKETS[lastChar];
        const unbalanced = !!opening && countChar(link, opening) < countChar(link, lastChar);
        if (!TRAILING_PUNCTUATION.test(lastChar) && !unbalanced) break;
        link = link.slice(0, -1);
    }
    return link;
}

function countChar(text: string, char: string): number {
    return text.split(char).length - 1;
}

// "www." ile başlayana https:// eklenir; http / https dışı ya da sunucusu olmayan adreste null döner.
function toWebHref(link: string): string | null {
    if (!link) return null;
    const withScheme = /^www\./i.test(link) ? `https://${link}` : link;
    try {
        const url = new URL(withScheme);
        const isWeb = url.protocol === 'http:' || url.protocol === 'https:';
        return isWeb && !!url.hostname ? url.href : null;
    } catch {
        return null;
    }
}
