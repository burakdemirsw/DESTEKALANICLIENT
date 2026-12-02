import { LegalDocument } from '@core/models/site/site.models';

// Yasal sayfalar. METİNLER HENÜZ GİRİLMEDİ (`published: false`): sayfa "hazırlanıyor" notuyla açılır, arama
// motoruna kapalıdır ve alt bilgide bağlantısı gösterilmez. Metin (hukuk danışmanından) gelince `sections` doldurulur,
// `updated` yazılır ve `published: true` yapılır; bağlantı alt bilgide kendiliğinden görünür, adres
// public/sitemap.xml'e eklenir. Yasal metin taslağı burada uydurulmaz.

export const LEGAL_DOCUMENTS: LegalDocument[] = [
  {
    slug: 'kullanim-kosullari',
    title: 'Kullanım Koşulları',
    description: 'Hizmetin kullanım koşulları.',
    published: false,
    sections: [],
  },
  {
    slug: 'gizlilik',
    title: 'Gizlilik Politikası',
    description: 'Kişisel verilerin nasıl işlendiğine ilişkin gizlilik politikası.',
    published: false,
    sections: [],
  },
  {
    slug: 'kvkk',
    title: 'KVKK Aydınlatma Metni',
    description: '6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında aydınlatma metni.',
    published: false,
    sections: [],
  },
  {
    slug: 'cerez',
    title: 'Çerez Politikası',
    description: 'Sitede kullanılan çerezlere ilişkin bilgilendirme.',
    published: false,
    sections: [],
  },
];

export const PUBLISHED_LEGAL_DOCUMENTS: LegalDocument[] = LEGAL_DOCUMENTS.filter(document => document.published);

export function findLegalDocument(slug: string | null): LegalDocument | undefined {
  return LEGAL_DOCUMENTS.find(document => document.slug === slug);
}
