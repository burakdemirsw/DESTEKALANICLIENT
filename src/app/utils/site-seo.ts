// Tanıtım sitesinin arama motoruna verdiği yapısal veri (schema.org) ve tarih biçimi.
// Yalnız doğru olan bilgi yazılır: puan, yorum sayısı, fiyat gibi olmayan değerler eklenmez.
// Metinleri (başlık, açıklama, sayfa yolu adları) çağıran çevirip verir; dil (inLanguage) sayfanın dilidir.
import { appName, credits } from '@/app/constants';
import { appLocale, currentLanguage } from '@core/i18n/language';
import { SiteLink } from '@core/models/site/site.models';

/** "2026-12-02" → "2 Aralık 2026" (İngilizcede "2 December 2026"); geçersiz tarihte metnin kendisi döner */
export function formatSiteDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat(appLocale(), { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

/** Ürün ve geliştiren firma (anasayfa) */
export function productJsonLd(siteUrl: string, description: string): object[] {
  const publisher = { '@type': 'Organization', name: credits.name, url: credits.website };
  const inLanguage = currentLanguage();
  return [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: appName, url: siteUrl, inLanguage },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: appName,
      url: siteUrl,
      description,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      inLanguage,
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
    inLanguage: currentLanguage(),
    mainEntityOfPage: url,
    author: { '@type': 'Organization', name: credits.name, url: credits.website },
    publisher: { '@type': 'Organization', name: credits.name, url: credits.website },
  };
}
