import { ComparisonPage } from '@core/models/site/site.models';

// RAKİP ÜRÜN / MARKA ADI YAZILMAZ. Ticari Reklam ve Haksız Ticari Uygulamalar Yönetmeliği md. 8/1-a (28.12.2018
// değişikliği) karşılaştırmalı reklamda rakibin ürün adına, markasına, logosuna, ticaret unvanına yer verilmesini
// yasaklar. Karşılaştırma yöntemle ya da ürün türüyle yapılır; iddialar doğrulanabilir ve abartısız olur, karşı
// yöntemin daha uygun olduğu durumlar da yazılır. Metinler Türkçe anahtardır, gösterildiği yerde çevrilir; ürün adı
// `{app}` yazılır (bkz. site-text.ts). İngilizcesinde de rakip adı yazılmaz.

export const COMPARISONS: ComparisonPage[] = [
  {
    slug: 'e-posta-ile-destek',
    name: 'E-posta kutusuyla destek',
    title: 'E-posta kutusuyla destek vermek yerine talep sistemi',
    description:
      'Ortak e-posta kutusuyla destek vermenin sınırları ve destek talebi sistemine geçince neyin değiştiği: sahiplik, takip, ölçüm.',
    lead: 'Ortak bir destek adresi başlangıçta yeter. Müşteri ve ekip büyüdükçe aynı soru çıkar: bu e-postaya kim bakıyor, yanıtlandı mı, ne kadar sürdü?',
    otherLabel: 'E-posta kutusuyla',
    rows: [
      {
        topic: 'Sahiplik',
        other: 'E-postayı kimin üstlendiği belli olmaz; iki kişi yanıtlar ya da kimse yanıtlamaz.',
        ours: 'Talep sorumlusuna düşer; üstlenen kişi ve atama geçmişi talepte görünür.',
      },
      {
        topic: 'Durum',
        other: 'Okundu / okunmadı dışında durum yoktur; müşteri "ne oldu" diye yeniden yazar.',
        ours: 'Yeni, işleme alındı, cevaplandı, tamamlandı; müşteri durumu panelden kendisi görür.',
      },
      {
        topic: 'Eksik bilgi',
        other: 'Hangi uygulama, hangi ekran, ne kadar acil: çoğu zaman ikinci e-postayla sorulur.',
        ours: 'Form uygulamayı, konuyu, önceliği ve ekran görüntüsünü baştan ister.',
      },
      {
        topic: 'Ekip içi konuşma',
        other: 'İletme ve "yanıtla" zincirleri; yanlışlıkla müşteriye giden iç yazışmalar.',
        ours: 'İç not müşteriye görünmez; @ ile anılan kişiye bildirim gider.',
      },
      {
        topic: 'Takip',
        other: 'Yanıt bekleyen e-postayı hatırlamak kişiye kalır.',
        ours: 'Sistem müşteriye hatırlatır, yanıt gelmezse talebi belirlediğiniz sürede tamamlar.',
      },
      {
        topic: 'Ölçüm',
        other: 'Kaç istek geldi, ne kadar sürede çözüldü: elle sayılır.',
        ours: 'Şirkete, uygulamaya, saate ve temsilciye göre raporlar hazırdır.',
      },
    ],
    whenOther: [
      'Ayda yalnız birkaç istek alıyorsanız ve tek kişi bakıyorsa.',
      'Müşterileriniz panele giriş yapmayı kesinlikle istemiyorsa: talepler panelden açılır, e-postadan talep açılmaz.',
    ],
    whenOurs: [
      'Destek adresine birden çok kişi bakıyorsa.',
      'Müşteriler "talebim ne oldu" diye soruyorsa.',
      'Hangi müşterinin ne kadar destek aldığını bilmek istiyorsanız.',
    ],
    faq: [
      {
        question: 'Müşterilerim yine e-posta alacak mı?',
        answer: 'Evet. Talep açıldığında, yanıtlandığında ve tamamlandığında ilgili kişiye e-posta gider; e-postadaki bağlantı talebi açar.',
      },
      {
        question: 'Geçiş ne kadar sürer?',
        answer: 'Uygulamalarınızı, kategorilerinizi ve sorumluları tanımlayıp müşteri şirketlerinizi eklemeniz yeterlidir; sunucu ya da program kurulmaz.',
      },
    ],
  },
  {
    slug: 'whatsapp-ve-excel-ile-takip',
    name: 'WhatsApp grupları ve Excel',
    title: 'WhatsApp grupları ve Excel ile destek takibi yerine talep sistemi',
    description:
      'Müşteri isteklerini mesaj grupları ve Excel tablosuyla takip etmenin riskleri; talep sistemiyle kayıt, sorumluluk ve geçmiş nasıl korunur.',
    lead: 'Mesaj grubu hızlıdır, ama kayıt tutmaz. İstek üç gün sonra yukarıda kalır; Excel\'e yazmayı unutan olur, yazan da güncellemeyi unutur.',
    otherLabel: 'Mesaj grubu ve Excel ile',
    rows: [
      {
        topic: 'Kayıt',
        other: 'İstekler sohbet akışında kaybolur; tabloya elle taşınır.',
        ours: 'Her istek numaralı bir taleptir; açıklaması, dosyaları ve yazışması tek yerdedir.',
      },
      {
        topic: 'Sorumluluk',
        other: 'Gruptaki herkes görür, kimin yapacağı konuşmayla belirlenir.',
        ours: 'Talep konusunun sorumlusuna düşer; üstlenen kişi görünür.',
      },
      {
        topic: 'Mesai dışı',
        other: 'Mesaj gece de gelir; yanıt beklentisi oluşur.',
        ours: 'Mesai dışında açılan talebe ilk çalışma saatiniz bildirilir.',
      },
      {
        topic: 'Birden çok iş',
        other: 'Tek mesajda beş istek; hangisi yapıldı, hangisi kaldı belli olmaz.',
        ours: 'Kontrol listesinde her iş ayrı maddedir; yapılan işaretlenir.',
      },
      {
        topic: 'Geçmiş',
        other: 'Çalışan ayrılınca ya da telefon değişince yazışma gider.',
        ours: 'Talep geçmişi şirketin kaydında kalır; yeni gelen ekip üyesi okuyup devam eder.',
      },
      {
        topic: 'Görünürlük',
        other: 'Müşterinin yöneticisi durumu ancak sorarak öğrenir.',
        ours: 'Müşteri şirketin kullanıcıları şirketin tüm taleplerini ve durumlarını görür.',
      },
    ],
    whenOther: [
      'Anlık, kısa bir bilgi alışverişi gerekiyorsa: mesajlaşma bunun için daha hızlıdır.',
      'Tek müşteriniz ve çok az isteğiniz varsa.',
    ],
    whenOurs: [
      'Aynı istek birden çok kez soruluyorsa.',
      '"Bunu söylemiştik" tartışmaları yaşanıyorsa.',
      'Destek yükünü müşteri bazında görmek istiyorsanız.',
    ],
    faq: [
      {
        question: 'Müşteriyle telefonla ya da mesajla konuşmaya devam edebilir miyiz?',
        answer: 'Elbette. Telefonla gelen isteği ekibiniz müşteri adına talep olarak açar; böylece konuşulan şey kayda geçer ve takip edilir.',
      },
      {
        question: 'Talebi mesajla paylaşabilir miyim?',
        answer: 'Evet. Talebin bağlantısı kopyalanıp paylaşılabilir; mesajlaşma uygulamasındaki önizlemede talebin numarası, konusu ve durumu görünür.',
      },
    ],
  },
  {
    slug: 'yurt-disi-destek-yazilimlari',
    name: 'Yurt dışı kaynaklı destek yazılımları',
    title: 'Yurt dışı kaynaklı destek yazılımlarına yerli ve sade bir alternatif',
    description:
      'Yurt dışı kaynaklı help desk yazılımları ile yerli, sade bir destek talebi sisteminin fiyatlama, dil, kapsam ve ödeme açısından karşılaştırması.',
    lead: 'Yurt dışı kaynaklı destek yazılımları geniş kapsamlıdır. Küçük ve orta ölçekli bir destek ekibi için bu kapsamın büyük kısmı kullanılmaz; fatura ise dövizle gelir.',
    otherLabel: 'Yurt dışı kaynaklı yazılımlarla',
    rows: [
      {
        topic: 'Fiyatlama',
        other: 'Genellikle temsilci başına ve döviz üzerinden fiyatlanır; kur değiştikçe maliyet değişir.',
        ours: 'Fiyat Türk lirasıdır; planlar ve sınırlar baştan bellidir.',
      },
      {
        topic: 'Ödeme',
        other: 'Çoğunlukla yurt dışı kredi kartı ödemesi gerekir.',
        ours: 'Banka havalesi / EFT ile ödenir; kredi kartı istenmez.',
      },
      {
        topic: 'Dil',
        other: 'Arayüz ve destek çoğu zaman İngilizcedir; Türkçe çeviri kısmi olabilir.',
        ours: 'Arayüz, bildirimler ve e-postalar Türkçe ve İngilizcedir; her kullanıcı kendi dilini seçer.',
      },
      {
        topic: 'Kapsam',
        other: 'Sohbet, telefon, yapay zeka, bilgi bankası gibi pek çok modül; öğrenmesi zaman alır.',
        ours: 'Yalnız destek talebi yönetimi; ekip ilk gün kullanmaya başlar.',
      },
      {
        topic: 'Müşteri yapısı',
        other: 'Çoğunlukla tekil müşteri (kişi) üzerine kuruludur.',
        ours: 'Müşteri bir şirkettir: kullanıcıları, iletişim bilgileri ve kuralları şirkete bağlıdır.',
      },
      {
        topic: 'Entegrasyon',
        other: 'Geniş uygulama pazarı ve hazır entegrasyonlar.',
        ours: 'Hazır entegrasyon pazarı yoktur.',
      },
    ],
    whenOther: [
      'Birden çok ülkede, birden çok dilde destek veriyorsanız.',
      'Sohbet, telefon ve sosyal medya kanallarını tek üründe istiyorsanız.',
      'Hazır entegrasyonlara ve geniş bir uygulama pazarına ihtiyacınız varsa.',
    ],
    whenOurs: [
      'Müşterileriniz Türkiye\'deki şirketlerse ve Türkçe bir panel istiyorsanız.',
      'Maliyetin kura bağlı olmasını istemiyorsanız.',
      'İhtiyacınız talep yönetimiyse ve sade bir ürün arıyorsanız.',
    ],
    faq: [
      {
        question: 'Başka bir sistemdeki taleplerimi taşıyabilir miyim?',
        answer: 'Hazır bir aktarım aracı yoktur. Geçişte genellikle açık talepler yeni sistemde yeniden açılır, eski sistem bir süre arşiv olarak tutulur.',
      },
      {
        question: 'Türkçe dışında dil var mı?',
        answer: 'Evet. Panel, bildirimler ve e-postalar Türkçe ve İngilizcedir; her kullanıcı kendi dilini seçer, e-postalar alıcının dilinde gider.',
      },
    ],
  },
  {
    slug: 'cok-kanalli-platformlar',
    name: 'Çok kanallı destek platformları',
    title: 'Çok kanallı destek platformu mu, sade talep sistemi mi?',
    description:
      'WhatsApp, canlı destek, çağrı merkezi ve chatbot içeren çok kanallı platformlar ile yalnız destek talebi yönetimine odaklanan sade sistemin karşılaştırması.',
    lead: 'Çok kanallı platformlar WhatsApp, canlı destek, çağrı merkezi ve chatbot\'u bir araya getirir. {app} bunların hiçbirini yapmaz: yalnız destek talebini yönetir. Hangisinin size uygun olduğu müşterinizin kim olduğuna bağlıdır.',
    otherLabel: 'Çok kanallı platformlarla',
    rows: [
      {
        topic: 'Odak',
        other: 'Çok sayıda son kullanıcıyla hızlı, kısa konuşmalar; satış ve pazarlama mesajları.',
        ours: 'Şirket müşterilerle çözümü zaman alan, takip gerektiren talepler.',
      },
      {
        topic: 'Kanal',
        other: 'WhatsApp, sosyal medya, canlı destek, telefon.',
        ours: 'Panel üzerinden talep; bildirim ve e-posta.',
      },
      {
        topic: 'Kayıt biçimi',
        other: 'Konuşma: akar, kapanır.',
        ours: 'Talep: numarası, durumu, sorumlusu, kontrol listesi ve hedef süresi vardır.',
      },
      {
        topic: 'Müşteri yapısı',
        other: 'Kişi ya da telefon numarası.',
        ours: 'Şirket; kullanıcıları şirketin tüm taleplerini görür.',
      },
      {
        topic: 'Kurulum',
        other: 'Kanal bağlantıları, numara onayları, akış tasarımı.',
        ours: 'Uygulama, kategori ve sorumlu tanımları.',
      },
      {
        topic: 'Raporlama',
        other: 'Konuşma sayısı, yanıt hızı, kanal dağılımı.',
        ours: 'Şirket, uygulama ve hata alanına göre talep; mesaiye göre çözüm süresi.',
      },
    ],
    whenOther: [
      'Müşterileriniz son kullanıcılarsa (B2C) ve size WhatsApp ya da sosyal medyadan yazıyorsa.',
      'Satış öncesi sohbet, toplu mesaj ya da chatbot istiyorsanız.',
      'Çağrı merkezi işletiyorsanız.',
    ],
    whenOurs: [
      'Müşterileriniz şirketlerse (B2B) ve istekler çözüm süreci gerektiriyorsa.',
      'Her isteğin sorumlusu, durumu ve geçmişi olsun istiyorsanız.',
      'Kullanmayacağınız modüller için ödeme yapmak istemiyorsanız.',
    ],
    faq: [
      {
        question: 'İkisini birlikte kullanan var mı?',
        answer: 'Evet, olabilir: ilk temas mesajla kurulur, çözümü süren iş talep olarak açılıp takip edilir. Ekibiniz talebi müşteri adına açabilir.',
      },
    ],
  },
];

export function findComparison(slug: string | null): ComparisonPage | undefined {
  return COMPARISONS.find(comparison => comparison.slug === slug);
}
