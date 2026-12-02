import { SolutionPage } from '@core/models/site/site.models';

// Kullanım alanı sayfaları. Örnek akışlar temsilidir; gerçek müşteri adı, rakam ya da yorum yazılmaz.
// Metinler Türkçe anahtardır, gösterildiği yerde çevrilir; ürün adı `{app}` yazılır (bkz. site-text.ts).

export const SOLUTIONS: SolutionPage[] = [
  {
    slug: 'yazilim-firmalari',
    name: 'Yazılım firmaları',
    title: 'Yazılım firmaları için müşteri destek talebi sistemi',
    description:
      'Müşterilerine yazılım desteği veren firmalar için: hata bildirimi, istek ve soruları uygulama ve modül bazında toplayan, sorumlusuna yönlendiren destek talebi sistemi.',
    lead: 'Ürününüzü kullanan her şirket hata bildirir, istekte bulunur, soru sorar. Bunlar e-posta, telefon ve mesaj arasında dağıldığında hangi müşterinin neyi beklediğini kimse bilmez.',
    mock: 'list',
    pains: [
      {
        title: '"Hangi ekranda, ne oldu?"',
        text: 'Eksik gelen hata bildirimi, geliştiricinin ilk yarım saatini soru sormaya harcatır.',
      },
      {
        title: 'Aynı hata, beş ayrı kanal',
        text: 'Aynı sorun bir müşteriden e-postayla, diğerinden telefonla gelir; kimse ikisini eşleştirmez.',
      },
      {
        title: 'Sürüm sonrası yoğunluk',
        text: 'Güncellemeden sonra gelen talepler hangi modülde toplanıyor, görünmez.',
      },
    ],
    answers: [
      {
        icon: 'fa-solid fa-cubes',
        title: 'Uygulama ve hata alanı',
        text: 'Her ürününüz bir uygulama, modülleri hata alanı olur (ör. Sipariş Toplama, Faturalaştırma). Talep doğru başlıkla gelir.',
      },
      {
        icon: 'fa-solid fa-image',
        title: 'İşaretli ekran görüntüsü',
        text: 'Müşteri görüntüyü yapıştırır, sorunu okla gösterir; sorunun yaşandığı sayfanın adresini ekler.',
      },
      {
        icon: 'fa-solid fa-user-check',
        title: 'Modülün sorumlusuna',
        text: 'Talep, o uygulamanın ya da kategorinin sorumlusu olan ekip üyelerine düşer.',
      },
      {
        icon: 'fa-solid fa-chart-column',
        title: 'Uygulama bazlı rapor',
        text: 'Talepler hangi uygulamada ve hata alanında yoğunlaşıyor; önceki döneme göre arttı mı.',
      },
    ],
    flow: [
      'Müşteri "Faturalaştırma" alanında, ekran görüntüsüyle talep açar.',
      'Talep faturalaştırma sorumlusuna bildirim ve e-postayla düşer.',
      'Sorumlu iç notla geliştiriciye sorar, müşteriye hazır yanıtla bilgi verir.',
      'Düzeltme yayınlanınca talep "Cevaplandı"ya çekilir; müşteri çözümü onaylar ve puan verir.',
    ],
    faq: [
      {
        question: 'Birden çok ürünümüz var; ayrı ayrı yönetilebilir mi?',
        answer: 'Evet. Her ürün ayrı bir talep uygulaması olarak tanımlanır; her müşterinin hangi uygulamalar için talep açabileceği ayrıca belirlenir.',
      },
      {
        question: 'Geliştirme araçlarıyla entegrasyon var mı?',
        answer: 'Hazır entegrasyon yoktur. Talebin bağlantısı kopyalanıp kullandığınız araçtaki işe eklenebilir.',
      },
    ],
  },
  {
    slug: 'bt-destek',
    name: 'BT hizmet ve teknik servis firmaları',
    title: 'BT hizmet ve teknik servis firmaları için destek talebi sistemi',
    description:
      'Birden çok şirkete BT desteği ve teknik servis veren firmalar için: müşteri şirket bazında talep takibi, uzaktan bağlantı bilgileri, öncelik ve hedef süre yönetimi.',
    lead: 'Onlarca şirkete aynı anda destek verirken her birinin bağlantı bilgisi, yetkilisi ve önceliği farklıdır. Bunları akılda ya da not defterinde tutmak ekip büyüdükçe sürdürülemez.',
    mock: 'routing',
    pains: [
      {
        title: '"AnyDesk numaranız neydi?"',
        text: 'Her talepte aynı bağlantı bilgisi yeniden sorulur.',
      },
      {
        title: 'Herkes acil',
        text: 'Öncelik müşterinin sesine göre belirlenir; sözleşmesi öncelikli olan müşteri sırada bekler.',
      },
      {
        title: 'Gece gelen talepler',
        text: 'Mesai dışında açılan talebe ne zaman bakılacağı müşteriye söylenmez.',
      },
    ],
    answers: [
      {
        icon: 'fa-solid fa-address-card',
        title: 'Şirket iletişim bilgileri',
        text: 'Uzaktan bağlantı numarası, telefon gibi bilgiler şirkete kayıtlıdır; talebin yanında hazır görünür.',
      },
      {
        icon: 'fa-solid fa-arrow-up-wide-short',
        title: 'Müşteri öncelik seviyesi',
        text: 'Öncelikli müşterilerin talepleri listede üstte sıralanır; önceliğe hedef çözüm süresi verilir.',
      },
      {
        icon: 'fa-solid fa-clock',
        title: 'Mesai saatleri',
        text: 'Mesai dışında talep açan müşteriye ilk çalışma saatiniz kendiliğinden bildirilir.',
      },
      {
        icon: 'fa-solid fa-building',
        title: 'Müşteri adına talep',
        text: 'Telefonla gelen isteği ekibiniz o şirket adına açar; iş kayıtsız kalmaz.',
      },
    ],
    flow: [
      'Müşteri "Uzaktan bağlantı ile" seçeneğiyle talep açar; kayıtlı bağlantı numarası talebe eklenir.',
      'Talep, önceliğine göre listede yerini alır ve sorumlu teknisyene düşer.',
      'Teknisyen bağlanır, yaptığı işi talebe yazar; kontrol listesindeki maddeleri işaretler.',
      'Müşteri yanıt vermezse sistem hatırlatır; süre dolunca talep tamamlanır.',
    ],
    faq: [
      {
        question: 'Müşteri bazında günlük talep sayısı sınırlanabilir mi?',
        answer: 'Evet. Her şirkete günlük talep sınırı verilebilir; müşteri bugün kalan hakkını panelinde görür.',
      },
      {
        question: 'Yerinde servis ve stok takibi var mı?',
        answer: 'Hayır. Ürün destek talebini yönetir; saha servis planlama ve stok takibi kapsamında değildir.',
      },
    ],
  },
  {
    slug: 'e-ticaret',
    name: 'E-ticaret ve lojistik hizmet sağlayıcıları',
    title: 'E-ticaret ve lojistik hizmet sağlayıcıları için destek talebi sistemi',
    description:
      'E-ticaret altyapısı, entegrasyon, depo ve lojistik hizmeti veren firmalar için: mağaza ve marka müşterilerinden gelen talepleri şirket bazında toplayan destek sistemi.',
    lead: 'Müşterileriniz mağazalar ve markalar; onların işi sizin sisteminizde dönüyor. Sipariş, entegrasyon ya da sevkiyatla ilgili bir sorun onlar için bekleyemez, sizin için ise günde onlarcası vardır.',
    mock: 'report',
    pains: [
      {
        title: 'Kampanya günlerinde yığılma',
        text: 'Yoğun günlerde gelen istekler mesaj gruplarında birbirine karışır.',
      },
      {
        title: 'Aynı markadan beş kişi',
        text: 'Mağaza sahibi, depocu ve muhasebeci ayrı ayrı yazar; kimin neyi sorduğu izlenemez.',
      },
      {
        title: 'Hangi müşteri ne kadar yük getiriyor?',
        text: 'Destek maliyeti müşteri bazında bilinmez; fiyatlama sezgiyle yapılır.',
      },
    ],
    answers: [
      {
        icon: 'fa-solid fa-users',
        title: 'Şirketin tüm talepleri tek listede',
        text: 'Aynı markanın kullanıcıları şirketin bütün taleplerini görür; aynı sorun iki kez açılmaz.',
      },
      {
        icon: 'fa-solid fa-tags',
        title: 'Kullanıcı etiketleri',
        text: 'Firma sahibi, depocu, mağaza çalışanı: talebi açanın kim olduğunu ekibiniz adının altında görür.',
      },
      {
        icon: 'fa-solid fa-calendar-days',
        title: 'Saat ve gün yoğunluğu',
        text: 'Talepler hangi gün ve saatte yoğunlaşıyor; vardiya planı buna göre yapılır.',
      },
      {
        icon: 'fa-solid fa-building',
        title: 'Şirket bazlı rapor',
        text: 'Hangi müşteri kaç talep açtı, ne kadar sürede çözüldü, önceki döneme göre değişti mi.',
      },
    ],
    flow: [
      'Depo sorumlusu "Sipariş Toplama" alanında talep açar, hatalı ekranın görüntüsünü ekler.',
      'Talep operasyon sorumlusuna düşer; markanın diğer kullanıcıları da durumu görür.',
      'Ekip çözümü yazar; birden çok adım varsa kontrol listesinden ilerleme izlenir.',
      'Ay sonunda şirket bazlı rapor, markanın destek yükünü gösterir.',
    ],
    faq: [
      {
        question: 'Son kullanıcıların (alışveriş yapanların) sorularını yönetebilir miyim?',
        answer: 'Hayır. {app} şirket müşterileriniz (mağazalar, markalar) için tasarlandı. Alışveriş yapan son kullanıcılarla WhatsApp ya da canlı destek üzerinden konuşmak için çok kanallı bir platform daha uygundur.',
      },
      {
        question: 'Pazaryeri ya da e-ticaret altyapısı entegrasyonu var mı?',
        answer: 'Hayır, hazır entegrasyon yoktur.',
      },
    ],
  },
];

export function findSolution(slug: string | null): SolutionPage | undefined {
  return SOLUTIONS.find(solution => solution.slug === slug);
}
