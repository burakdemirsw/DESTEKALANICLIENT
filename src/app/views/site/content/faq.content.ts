import { t } from '@core/i18n/translate';
import { FaqGroup, FaqItem } from '@core/models/site/site.models';
import { SITE_TEXT_PARAMS } from './site-text';

// Yanıtlar ürünün bugünkü hâlini anlatır; olmayan özellik "var" denmez. Fiyat rakamı burada yazılmaz
// (planlar ve fiyatlar veritabanındadır: Tanıtım Sitesi > Planlar ve Fiyatlar). Metinler Türkçe anahtardır, gösterildiği yerde çevrilir; ürün adı `{app}` yazılır
// (bkz. site-text.ts).

export const FAQ_GROUPS: FaqGroup[] = [
  {
    title: 'Genel',
    items: [
      {
        question: '{app} nedir?',
        answer: '{app}, müşterilerine yazılım ya da hizmet desteği veren ekipler için bir destek talebi (ticket) yönetim sistemidir. Müşteri şirketleriniz taleplerini panelden açar, ekibiniz hepsini tek listeden yanıtlar. Her talebin numarası, durumu, sorumlusu ve geçmişi vardır.',
      },
      {
        question: 'Kimler için uygun?',
        answer: 'Müşterisi şirketler olan ekipler için tasarlandı: yazılım firmaları, BT hizmet ve teknik servis firmaları, e-ticaret ve lojistik hizmeti veren firmalar. Her müşteriniz bir şirket olarak tanımlanır ve yalnız kendi taleplerini görür.',
      },
      {
        question: 'Canlı destek, WhatsApp ya da çağrı merkezi var mı?',
        answer: 'Hayır. Ürün bilerek sade tutuldu ve yalnız destek talebi yönetimine odaklanır. Sohbet penceresi, WhatsApp hattı ya da çağrı merkezi arıyorsanız çok kanallı bir platform sizin için daha uygundur.',
      },
      {
        question: 'Müşterilerim e-posta göndererek talep açabilir mi?',
        answer: 'Şimdilik hayır; talepler panelden açılır. Böylece her talep uygulaması, konusu ve önceliğiyle eksiksiz gelir. Yanıtlar ve durum değişiklikleri müşteriye e-postayla bildirilir.',
      },
      {
        question: 'Telefondan kullanılabilir mi?',
        answer: 'Evet. Ayrı bir uygulama kurmak gerekmez; panel telefon ve tablet tarayıcısında da çalışır.',
      },
    ],
  },
  {
    title: 'Kurulum ve kullanım',
    items: [
      {
        question: 'Kurulum gerekiyor mu?',
        answer: 'Hayır. Tarayıcıdan çalışır; sunucu ya da program kurmanız gerekmez. Uygulamalarınızı, kategorilerinizi, önceliklerinizi ve sorumluları tanımlayıp müşteri şirketlerinizi ekleyerek başlarsınız.',
      },
      {
        question: 'Kendi durumlarımı ve önceliklerimi tanımlayabilir miyim?',
        answer: 'Evet. Talep uygulamaları, hata alanları, kategoriler, durumlar, öncelikler (hedef süreleriyle), hazır yanıtlar ve mesai saatleri sizin tanımınızdır.',
      },
      {
        question: 'Müşterilerim sisteme nasıl dahil olur?',
        answer: 'Müşterinizi şirket olarak eklersiniz; kullanıcılarını siz ekleyebilir ya da davet e-postası gönderebilirsiniz. Her kullanıcı yalnız kendi şirketinin taleplerini görür.',
      },
      {
        question: 'Telefonla gelen bir isteği sisteme nasıl alırım?',
        answer: 'Ekibiniz talebi müşteri şirket adına açar. Talep o şirketin kullanıcılarına görünür ve diğer talepler gibi takip edilir.',
      },
      {
        question: 'Verilerimi dışarı alabilir miyim?',
        answer: 'Talep listesi ve rapor tabloları Excel\'de açılan dosya olarak indirilebilir.',
      },
    ],
  },
  {
    title: 'Fiyat ve ödeme',
    items: [
      {
        question: 'Hangi planlar var?',
        answer: 'Üç plan var: Ücretsiz, Standart ve Profesyonel. Planlar kişi başı değil firma başına fiyatlanır ve destek personeli, müşteri şirketi ve dosya alanı sınırlarıyla ayrılır; özelliklerin tümü her planda vardır. Güncel fiyatlar ve sınırlar Fiyatlandırma sayfasındadır.',
      },
      {
        question: 'Ödeme nasıl yapılır?',
        answer: 'Ödeme banka havalesi / EFT ile yapılır. Kredi kartı bilgisi istenmez.',
      },
      {
        question: 'Önce deneyebilir miyim?',
        answer: 'Evet. Ücretsiz planla başlayabilir ya da demo isteyip ürünü kendi senaryonuzla birlikte inceleyebilirsiniz.',
      },
    ],
  },
  {
    title: 'Güvenlik',
    items: [
      {
        question: 'Bir müşterim başka bir müşterimin talebini görebilir mi?',
        answer: 'Hayır. Her şirket kullanıcısı yalnız kendi şirketinin taleplerini, kullanıcılarını ve bilgilerini görür. Bu kural yalnız ekranda değil, sunucuda denetlenir.',
      },
      {
        question: 'Eklenen dosyalar denetleniyor mu?',
        answer: 'Evet. Çalıştırılabilir dosyalar, içeriği uzantısıyla uyuşmayan dosyalar ve makrolu Office belgeleri reddedilir; ZIP içindeki dosyalar da denetlenir.',
      },
      {
        question: 'Ekibin kendi arasındaki notları müşteri görür mü?',
        answer: 'Hayır. İç notları yalnız destek ekibi görür; müşteriye gösterilmez ve e-postası gitmez.',
      },
    ],
  },
];

/** Anasayfadaki kısa SSS */
export const HOME_FAQ: FaqItem[] = [
  FAQ_GROUPS[0].items[1],
  FAQ_GROUPS[0].items[2],
  FAQ_GROUPS[1].items[0],
  FAQ_GROUPS[2].items[1],
  FAQ_GROUPS[3].items[0],
];

/** Fiyatlandırma sayfasındaki SSS */
export const PRICING_FAQ: FaqItem[] = [
  ...FAQ_GROUPS[2].items,
  {
    question: 'Plan değiştirebilir miyim?',
    answer: 'Evet. İhtiyacınız değiştiğinde bize yazmanız yeterli; planınız güncellenir, verileriniz yerinde kalır.',
  },
];

/** SSS'yi arama motoruna yapısal veri (FAQPage) olarak, sayfanın dilinde verir */
export function faqJsonLd(items: FaqItem[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(item => ({
      '@type': 'Question',
      name: t(item.question, SITE_TEXT_PARAMS),
      acceptedAnswer: { '@type': 'Answer', text: t(item.answer, SITE_TEXT_PARAMS) },
    })),
  };
}
