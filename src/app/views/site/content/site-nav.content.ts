import { SiteFooterColumn, SiteLink } from '@core/models/site/site.models';
import { PUBLISHED_LEGAL_DOCUMENTS } from './legal.content';

/**
 * Tanıtım sitesinin ana çağrısı. Firma kaydı (kurulum sihirbazı) açılana kadar ziyaretçi iletişim formuna
 * gider; kayıt açılınca yalnız burası değişir, sayfalar aynı kalır.
 */
export const SITE_PRIMARY_CTA: SiteLink = { label: 'Demo İsteyin', path: '/iletisim', query: { konu: 'demo' } };
export const SITE_PRICE_CTA: SiteLink = { label: 'Teklif İsteyin', path: '/iletisim', query: { konu: 'fiyat' } };

export const SITE_NAV: SiteLink[] = [
  { label: 'Özellikler', path: '/ozellikler' },
  { label: 'Nasıl Çalışır', path: '/nasil-calisir' },
  { label: 'Çözümler', path: '/cozumler' },
  { label: 'Fiyatlandırma', path: '/fiyatlandirma' },
  { label: 'Rehber', path: '/rehber' },
];

export const SITE_FOOTER_COLUMNS: SiteFooterColumn[] = [
  {
    title: 'Ürün',
    links: [
      { label: 'Özellikler', path: '/ozellikler' },
      { label: 'Nasıl Çalışır', path: '/nasil-calisir' },
      { label: 'Fiyatlandırma', path: '/fiyatlandirma' },
      { label: 'Yenilikler', path: '/yenilikler' },
      { label: 'Güvenlik', path: '/guvenlik' },
    ],
  },
  {
    title: 'Çözümler',
    links: [
      { label: 'Yazılım firmaları', path: '/cozumler/yazilim-firmalari' },
      { label: 'BT hizmet ve teknik servis', path: '/cozumler/bt-destek' },
      { label: 'E-ticaret ve lojistik hizmetleri', path: '/cozumler/e-ticaret' },
      { label: 'Karşılaştırmalar', path: '/karsilastirma' },
    ],
  },
  {
    title: 'Kaynaklar',
    links: [
      { label: 'Rehber', path: '/rehber' },
      { label: 'Sık Sorulan Sorular', path: '/sss' },
      { label: 'Hakkımızda', path: '/hakkimizda' },
      { label: 'İletişim', path: '/iletisim' },
    ],
  },
];

/** Yalnız metni girilmiş yasal sayfalar listelenir */
export const SITE_LEGAL_LINKS: SiteLink[] = PUBLISHED_LEGAL_DOCUMENTS.map(document => ({
  label: document.title,
  path: `/yasal/${document.slug}`,
}));
