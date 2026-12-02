import { fillSitePlaceholders } from './site-content';

/**
 * Tanıtım sitesi sayfa metinlerinin (Hakkımızda, Güvenlik, yasal metinler) yazım biçimi. Metin HTML olarak
 * basılmaz (`[innerHTML]` yok): bloklara ayrılıp şablonla çizilir (`views/site/components/site-markup`).
 *
 *   ## Başlık            → bölüm başlığı          ### Alt başlık → alt başlık
 *   - madde              → madde listesi (art arda satırlar tek liste)
 *   düz satırlar         → paragraf (boş satır yeni paragraf başlatır)
 *   **kalın**            → kalın yazı
 *   [metin](/iletisim)   → site içi bağlantı (?konu=demo gibi sorgu da yazılabilir)
 *   [metin](https://…)   → dış bağlantı (yeni sekmede); mailto: da olur. Başka adres türü düz metin kalır.
 *   {urun}, {firma}      → ürün adı, geliştiren firma (utils/site-content.ts → SITE_TEXT_PLACEHOLDERS)
 */

export interface MarkupLink {
  /** Site içi: routerLink yolu; dış: tam adres */
  href: string;
  internal: boolean;
  query: Record<string, string> | null;
}

export interface MarkupInline {
  text: string;
  bold: boolean;
  link: MarkupLink | null;
}

export type MarkupBlockType = 'h2' | 'h3' | 'p' | 'ul';

export interface MarkupBlock {
  type: MarkupBlockType;
  /** h2 / h3 / p */
  inlines: MarkupInline[];
  /** ul: her madde bir satır */
  items: MarkupInline[][];
}

const INLINE_PATTERN = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

function parseLink(href: string): MarkupLink | null {
  if (href.startsWith('/') && !href.startsWith('//')) {
    const [path, queryString] = href.split('?');
    let query: Record<string, string> | null = null;
    if (queryString) {
      query = {};
      new URLSearchParams(queryString).forEach((value, key) => (query![key] = value));
    }
    return { href: path, internal: true, query };
  }
  if (/^(https?:\/\/|mailto:)/i.test(href)) {
    return { href, internal: false, query: null };
  }
  return null;
}

export function parseInline(text: string): MarkupInline[] {
  const parts: MarkupInline[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE_PATTERN)) {
    const index = match.index ?? 0;
    if (index > last) parts.push({ text: text.slice(last, index), bold: false, link: null });

    if (match[1] !== undefined) {
      parts.push({ text: match[1], bold: true, link: null });
    } else {
      // Desteklenmeyen adres türü bağlantı olmaz, yalnız metni kalır
      parts.push({ text: match[2], bold: false, link: parseLink(match[3]) });
    }
    last = index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), bold: false, link: null });
  return parts;
}

export function parseSiteMarkup(source: string | null | undefined): MarkupBlock[] {
  const blocks: MarkupBlock[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];

  const flush = () => {
    if (paragraph.length) {
      blocks.push({ type: 'p', inlines: parseInline(paragraph.join(' ')), items: [] });
      paragraph = [];
    }
    if (list.length) {
      blocks.push({ type: 'ul', inlines: [], items: list.map(parseInline) });
      list = [];
    }
  };

  for (const raw of fillSitePlaceholders(source ?? '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) {
      flush();
    } else if (line.startsWith('### ')) {
      flush();
      blocks.push({ type: 'h3', inlines: parseInline(line.slice(4).trim()), items: [] });
    } else if (line.startsWith('## ')) {
      flush();
      blocks.push({ type: 'h2', inlines: parseInline(line.slice(3).trim()), items: [] });
    } else if (/^[-*] /.test(line)) {
      if (paragraph.length) {
        blocks.push({ type: 'p', inlines: parseInline(paragraph.join(' ')), items: [] });
        paragraph = [];
      }
      list.push(line.slice(2).trim());
    } else {
      if (list.length) {
        blocks.push({ type: 'ul', inlines: [], items: list.map(parseInline) });
        list = [];
      }
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}
