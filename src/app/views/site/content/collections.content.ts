import { t } from '@core/i18n/translate';
import { SiteCollection } from '@core/models/site/site.models';
import { COMPARISONS } from './comparisons.content';
import { GUIDES } from './guides.content';
import { SOLUTIONS } from './solutions.content';

// Liste sayfaları (Çözümler, Karşılaştırma, Rehber): kartlar içerik dosyalarından üretilir; yeni çözüm, karşılaştırma
// ya da yazı eklenince liste kendiliğinden uzar. Metinler Türkçe anahtardır, gösterildiği yerde çevrilir.

export type SiteCollectionKey = 'cozumler' | 'karsilastirma' | 'rehber';

export const SITE_COLLECTIONS: Record<SiteCollectionKey, SiteCollection> = {
  cozumler: {
    eyebrow: 'Çözümler',
    title: 'Müşterisi şirketler olan ekipler için.',
    lead: 'Aynı ürün, farklı destek düzenleri. Sizin işinize en yakın olanı seçin.',
    seo: {
      title: 'Çözümler: yazılım, BT hizmet ve e-ticaret hizmet firmaları için destek talebi sistemi',
      description:
        'Yazılım firmaları, BT hizmet ve teknik servis firmaları, e-ticaret ve lojistik hizmet sağlayıcıları için destek talebi yönetimi.',
    },
    items: SOLUTIONS.map(solution => ({
      title: solution.name,
      text: solution.lead,
      path: `/cozumler/${solution.slug}`,
    })),
  },
  karsilastirma: {
    eyebrow: 'Karşılaştırma',
    title: 'Bugünkü yönteminizle yan yana koyun.',
    lead: 'Her karşılaştırmada karşı yöntemin daha uygun olduğu durumları da yazdık.',
    seo: {
      title: 'Karşılaştırma: e-posta, mesaj grupları ve diğer destek yazılımları',
      description:
        'Destek talebi sistemini e-posta kutusu, mesaj grupları ve Excel, yurt dışı kaynaklı yazılımlar ve çok kanallı platformlarla karşılaştırın.',
    },
    items: COMPARISONS.map(comparison => ({
      title: comparison.name,
      text: comparison.lead,
      path: `/karsilastirma/${comparison.slug}`,
    })),
  },
  rehber: {
    eyebrow: 'Rehber',
    title: 'Destek ekipleri için kısa yazılar.',
    lead: 'Talep yönetimi, önceliklendirme ve ölçüm üzerine uygulanabilir bilgiler.',
    seo: {
      title: 'Rehber: destek talebi, ticket sistemi ve destek ölçütleri',
      description:
        'Destek talebi nedir, ticket sistemi ne zaman gerekir, ilk yanıt ve çözüm süresi nasıl ölçülür, talepler nasıl önceliklendirilir.',
    },
    items: GUIDES.map(guide => ({
      title: guide.title,
      text: guide.summary,
      path: `/rehber/${guide.slug}`,
      // Dil sayfa açılırken belirlenir: not modül yüklenirken değil, gösterilirken çevrilir
      get note() {
        return t('{minutes} dk okuma', { minutes: guide.readMinutes });
      },
    })),
  },
};
