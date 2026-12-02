// Tanıtım sitesinin arama motoruna verdiği yapısal veri (schema.org) ve tarih biçimi.
// Yalnız doğru olan bilgi yazılır: puan, yorum sayısı, fiyat gibi olmayan değerler eklenmez.
import { appName, credits } from '@/app/constants';
import { SiteLink } from '@core/models/site/site.models';

const DATE_FORMAT = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

/** "2026-12-02" → "2 Aralık 2026"; geçersiz tarihte metnin kendisi döner */
export function formatSiteDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return Number.isNaN(date.getTime()) ? isoDate : DATE_FORMAT.format(date);
}

/** Ürün ve geliştiren firma (anasayfa) */
export function productJsonLd(siteUrl: string, description: string): object[] {
  const publisher = { '@type': 'Organization', name: credits.name, url: credits.website };
  return [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: appName, url: siteUrl, inLanguage: 'tr' },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: appName,
      url: siteUrl,
      description,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      inLanguage: 'tr',
      publisher,
    },
  ];
}

/** Sayfanın sitedeki yeri (Anasayfa > Rehber > Yazı); `absolute` yolu tam adrese çevirir */
export function breadcrumbJsonLd(crumbs: SiteLink[], absolute: (path: string) => string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.label,
      item: absolute(crumb.path),
    })),
  };
}

export function articleJsonLd(title: string, description: string, published: string, url: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description,
    datePublished: published,
    inLanguage: 'tr',
    mainEntityOfPage: url,
    author: { '@type': 'Organization', name: credits.name, url: credits.website },
    publisher: { '@type': 'Organization', name: credits.name, url: credits.website },
  };
}
