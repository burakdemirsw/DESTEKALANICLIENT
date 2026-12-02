import { FeatureGroup, FeatureItem, SetupStep, TourStep } from '@core/models/site/site.models';

// Yalnız üründe GERÇEKTEN olan özellikler yazılır. Yeni özellik eklenince buraya, kaldırılınca buradan çıkarılır;
// olmayan özellik (canlı destek, WhatsApp, e-postadan talep açma, bilgi bankası) vaat edilmez.
// Metinler Türkçe anahtardır, gösterildiği yerde çevrilir; ürün adı `{app}` yazılır (bkz. site-text.ts).

/** Talebin yolculuğu: anasayfadaki tur ve Nasıl Çalışır */
export const TOUR_STEPS: TourStep[] = [
  {
    key: 'ac',
    label: 'Talep açılır',
    title: 'Müşteriniz sorunu bir kez, eksiksiz anlatır.',
    text: 'Form uygulamayı, konuyu ve aciliyeti sorar; ekran görüntüsü yapıştırılır, üzerine çizilir. Talep numarasını alır ve listenize düşer.',
    points: [
      'Uygulama, hata alanı, kategori ve öncelik seçimi',
      'Ekran görüntüsü, dosya, video ve ses kaydı',
      'Birden çok iş için kontrol listesi',
    ],
    mock: 'list',
  },
  {
    key: 'yonlendir',
    label: 'Doğru kişiye düşer',
    title: 'Talep, konusunun sorumlusuna kendiliğinden ulaşır.',
    text: 'Her uygulama ve kategori için sorumluları bir kez seçersiniz. Yeni talep onlara bildirim ve e-posta olarak gider; kimse "bu kimin işi" diye sormaz.',
    points: [
      'Uygulama ve kategori bazında sorumlular',
      'Önceliğe göre hedef çözüm süresi',
      'Öncelikli müşterilerin talepleri listede üstte',
    ],
    mock: 'routing',
  },
  {
    key: 'yanitla',
    label: 'Tek akışta yanıtlanır',
    title: 'Yazışma, dosyalar ve kararlar talebin içinde kalır.',
    text: 'Ekip iç notla kendi arasında konuşur, hazır yanıtla tek tıkta cevap verir. Müşteri mesajın görüldüğünü ve talebin hangi aşamada olduğunu her an bilir.',
    points: [
      'İç not, hazır yanıt ve @ ile kişi anma',
      '"Görüldü" ve "yazıyor" bilgisi',
      'Çözüm onayı ve 1-5 memnuniyet puanı',
    ],
    mock: 'thread',
  },
  {
    key: 'takip',
    label: 'Kendiliğinden takip edilir',
    title: 'Yanıt bekleyen talep unutulmaz.',
    text: 'Müşteriden dönüş gelmezse sistem hatırlatır, yine gelmezse talebi kapatır. Mesai dışında açılan talebe ilk çalışma saatinizi bildirir.',
    points: [
      'Duruma göre hatırlatma ve otomatik tamamlama',
      'Yeni talebe karşılama mesajı',
      'Mesai saatleri ve mesai dışı bilgilendirme',
    ],
    mock: 'automation',
  },
  {
    key: 'olc',
    label: 'Ölçülür',
    title: 'Hangi müşteri, hangi konuda, ne kadar sürede?',
    text: 'Raporlar şirkete, uygulamaya, saate ve temsilciye göre hazırdır. Süreler mesai saatinize göre hesaplanır; gece ve hafta sonu sayılmaz.',
    points: [
      'Dört hazır rapor, önceki dönemle karşılaştırma',
      'İlk yanıt ve çözüm süresi, hedefe uyum',
      'Excel\'e aktarma',
    ],
    mock: 'report',
  },
];

/** Anasayfadaki kısa özellik ızgarası */
export const HOME_FEATURES: FeatureItem[] = [
  {
    icon: 'fa-solid fa-inbox',
    title: 'Tek talep listesi',
    text: 'E-posta, telefon ve mesaj arasında dağılan istekler numaralı, durumlu tek listede toplanır.',
  },
  {
    icon: 'fa-solid fa-user-check',
    title: 'Sorumluya yönlendirme',
    text: 'Talep, uygulamasının ya da kategorisinin sorumlularına bildirim ve e-postayla düşer.',
  },
  {
    icon: 'fa-solid fa-list-check',
    title: 'Kontrol listesi',
    text: 'Bir talepte birden çok iş varsa her biri madde olur; yapılan işaretlenir, ilerleme görünür.',
  },
  {
    icon: 'fa-solid fa-reply',
    title: 'Hazır yanıtlar',
    text: 'Sık yazılan cevaplar tek tıkla eklenir; istenirse talebin durumunu da birlikte değiştirir.',
  },
  {
    icon: 'fa-solid fa-bell',
    title: 'Hatırlatma ve otomatik kapanış',
    text: 'Yanıt vermeyen müşteriye sistem hatırlatır; belirlediğiniz süre dolunca talebi tamamlar.',
  },
  {
    icon: 'fa-solid fa-chart-column',
    title: 'Mesaiye göre raporlar',
    text: 'İlk yanıt ve çözüm süreleri yalnız çalışma saatlerinizde geçen süreyle ölçülür.',
  },
];

/** Özellikler sayfası */
export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    id: 'talep-acma',
    eyebrow: 'Talep açma',
    title: 'Eksik bilgiyle açılan talep, iki kat yazışma demektir.',
    lead: 'Form müşteriyi yönlendirir: ne soracağınızı baştan sorar, ekran görüntüsünü yapıştırmayı kolaylaştırır.',
    mock: 'list',
    items: [
      {
        icon: 'fa-solid fa-table-list',
        title: 'Yönlendiren talep formu',
        text: 'Uygulama, hata alanı, kategori ve öncelik seçilir. Kategorinin açıklaması yol gösterir; aynı konuda açık talep varsa form bunu gösterir.',
      },
      {
        icon: 'fa-solid fa-image',
        title: 'Ekran görüntüsü ve dosya',
        text: 'Görüntü Ctrl+V ile yapıştırılır, üzerine ok ve çerçeve çizilir. Belge, video ve ses kaydı da eklenir; zararlı olabilecek dosyalar reddedilir.',
      },
      {
        icon: 'fa-solid fa-list-check',
        title: 'Kontrol listesi',
        text: 'Tek talepte birden çok iş varsa her biri ayrı madde olarak yazılır; ekibiniz yaptıkça işaretler.',
      },
      {
        icon: 'fa-solid fa-phone',
        title: 'İletişim tercihi',
        text: 'Müşteri "telefonla" ya da "uzaktan bağlantıyla" ulaşılmak istediğini seçer; kayıtlı numarası ve bağlantı bilgisi talebe eklenir.',
      },
      {
        icon: 'fa-solid fa-floppy-disk',
        title: 'Taslak saklama',
        text: 'Yarım kalan talep kaybolmaz; pencere kapansa da yazılanlar bir sonraki açılışta yerindedir.',
      },
      {
        icon: 'fa-solid fa-hashtag',
        title: 'Numara ve durum',
        text: 'Her talep bir numara alır. Durum sekmeleri, arama ve süzgeçlerle istenen talep saniyeler içinde bulunur.',
      },
    ],
  },
  {
    id: 'yanit',
    eyebrow: 'Yanıt ve iş birliği',
    title: 'Müşteriyle konuşma ve ekibin iç konuşması aynı yerde.',
    lead: 'Talebin tüm geçmişi tek akıştadır: kim ne yazdı, durum ne zaman değişti, kim üstlendi.',
    mock: 'thread',
    items: [
      {
        icon: 'fa-solid fa-comments',
        title: 'Tek akışta yazışma',
        text: 'Yanıtlar, dosyalar ve durum değişiklikleri sırayla görünür. Yeni yanıt sayfa yenilenmeden düşer.',
      },
      {
        icon: 'fa-solid fa-note-sticky',
        title: 'İç not',
        text: 'Ekip kendi arasında not düşer; iç notu müşteri görmez, e-postası da gitmez.',
      },
      {
        icon: 'fa-solid fa-at',
        title: 'Kişi anma',
        text: 'Yanıtta @ ile anılan kişiye bildirim ve e-posta gider; konu ilgilisine kendiliğinden ulaşır.',
      },
      {
        icon: 'fa-solid fa-reply',
        title: 'Hazır yanıtlar',
        text: 'Ekibin ortak cevap kitaplığı. Bir yanıta durum bağlanırsa gönderilince talep o duruma çekilir.',
      },
      {
        icon: 'fa-solid fa-check-double',
        title: 'Görüldü ve yazıyor',
        text: 'Mesajın karşı tarafça görülüp görülmediği ve o an yanıt yazılıp yazılmadığı görünür.',
      },
      {
        icon: 'fa-solid fa-star',
        title: 'Çözüm onayı ve memnuniyet',
        text: 'Yanıttan sonra müşteriye "sorununuz çözüldü mü" sorulur; kapanan talebe 1-5 puan ve yorum verilir.',
      },
    ],
  },
  {
    id: 'yonlendirme',
    eyebrow: 'Yönlendirme ve öncelik',
    title: 'Kimin işi olduğu, ne kadar acil olduğu baştan bellidir.',
    lead: 'Kuralları bir kez tanımlarsınız; talepler ona göre dağılır ve sıralanır.',
    mock: 'routing',
    items: [
      {
        icon: 'fa-solid fa-user-check',
        title: 'Talep sorumluları',
        text: 'Her uygulama ve kategori için sorumlu kişiler seçilir. Sorumlusu olmayan talep tüm ekibe düşer.',
      },
      {
        icon: 'fa-solid fa-gauge-high',
        title: 'Öncelik ve hedef süre',
        text: 'Önceliğe hedef çözüm süresi verilir; süreyi aşan talepler listede ve panoda işaretlenir.',
      },
      {
        icon: 'fa-solid fa-arrow-up-wide-short',
        title: 'Müşteri öncelik seviyesi',
        text: 'Öncelikli müşterilerinizin açık talepleri listenizde üstte sıralanır.',
      },
      {
        icon: 'fa-solid fa-sliders',
        title: 'Müşteriye özel kurallar',
        text: 'Her müşteri şirketin hangi uygulamalar için talep açabileceği ve günlük talep sınırı ayrı belirlenir.',
      },
      {
        icon: 'fa-solid fa-layer-group',
        title: 'Toplu işlemler',
        text: 'Seçilen taleplerin durumu birlikte değiştirilir ya da sahiplerine güncel durum e-postası gönderilir.',
      },
      {
        icon: 'fa-solid fa-building',
        title: 'Müşteri adına talep',
        text: 'Telefonla gelen isteği ekibiniz müşteri şirket adına açar; şirketin kullanıcıları talebi görür.',
      },
    ],
  },
  {
    id: 'otomasyon',
    eyebrow: 'Otomasyon ve mesai',
    title: 'Takip işini sistem yapar.',
    lead: 'Hatırlatmayı, kapatmayı ve bilgilendirmeyi siz yazmazsınız; süreleri ve metinleri bir kez belirlersiniz.',
    mock: 'automation',
    items: [
      {
        icon: 'fa-solid fa-bell',
        title: 'Yanıt hatırlatması',
        text: 'Müşteriden yanıt beklenen talep belirlediğiniz gün kadar sessiz kalırsa hatırlatma e-postası gider.',
      },
      {
        icon: 'fa-solid fa-circle-check',
        title: 'Otomatik tamamlama',
        text: 'Hatırlatmaya da yanıt gelmezse talep kendiliğinden tamamlanır; e-postada kapanacağı tarih yazar.',
      },
      {
        icon: 'fa-solid fa-robot',
        title: 'Karşılama mesajı',
        text: 'Yeni talep belirlediğiniz süre içinde yanıtlanmazsa müşteriye "talebiniz alındı" mesajı yazılır.',
      },
      {
        icon: 'fa-solid fa-envelope-open-text',
        title: 'Bekleyen talepler özeti',
        text: 'Uzun süredir hareketsiz açık talepler her gün seçtiğiniz adreslere liste olarak gönderilir.',
      },
      {
        icon: 'fa-solid fa-clock',
        title: 'Mesai saatleri',
        text: 'Mesai dışında talep açan müşteriye ilk çalışma saatiniz formda, talepte ve e-postada bildirilir.',
      },
      {
        icon: 'fa-solid fa-clock-rotate-left',
        title: 'Değişiklik geçmişi',
        text: 'Durum, öncelik ve atama değişiklikleri ile sistemin yaptığı işlemler talebin geçmişine yazılır.',
      },
    ],
  },
  {
    id: 'raporlar',
    eyebrow: 'Raporlar',
    title: 'Destek yükünüzü rakamla görün.',
    lead: 'Hazır dönemler ya da istediğiniz tarih aralığı; şirkete ve uygulamaya göre süzülür, önceki dönemle karşılaştırılır.',
    mock: 'report',
    items: [
      {
        icon: 'fa-solid fa-building',
        title: 'Şirket bazlı',
        text: 'Hangi müşteri kaç talep açtı, ne kadar sürede çözüldü, ne kadar memnun kaldı.',
      },
      {
        icon: 'fa-solid fa-cubes',
        title: 'Uygulama bazlı',
        text: 'Talepler hangi uygulamada, hangi hata alanında yoğunlaşıyor.',
      },
      {
        icon: 'fa-solid fa-calendar-days',
        title: 'Saat ve gün yoğunluğu',
        text: 'Haftanın hangi günü ve saati yoğun; mesai dışında ve hafta sonu kaç talep açılıyor.',
      },
      {
        icon: 'fa-solid fa-user-clock',
        title: 'Temsilci performansı',
        text: 'Kişi başına çözülen talep, ortalama çözüm süresi, ilk yanıt süresi ve memnuniyet.',
      },
      {
        icon: 'fa-solid fa-business-time',
        title: 'Mesaiye göre süre',
        text: 'Ortalama ve ortanca süreler yalnız çalışma saatlerinizde geçen zamanla hesaplanır.',
      },
      {
        icon: 'fa-solid fa-file-excel',
        title: 'Excel\'e aktarma',
        text: 'Talep listesi ve rapor tabloları Excel\'de açılan dosya olarak indirilir.',
      },
    ],
  },
  {
    id: 'erisim',
    eyebrow: 'Bildirim ve erişim',
    title: 'Herkes kendi işini görür, hiçbir gelişmeyi kaçırmaz.',
    lead: 'Müşteri şirketi yalnız kendi taleplerini görür; ekibiniz tüm müşterileri tek panelden yönetir.',
    mock: 'thread',
    items: [
      {
        icon: 'fa-solid fa-bolt',
        title: 'Anlık bildirim',
        text: 'Yeni talep, yanıt ve durum değişikliği sayfa yenilenmeden ekrana düşer; okunmamışlar zilde sayılır.',
      },
      {
        icon: 'fa-solid fa-envelope',
        title: 'E-posta bildirimleri',
        text: 'Talep açılınca, yanıtlanınca, atanınca ve tamamlanınca ilgili kişiye e-posta gider.',
      },
      {
        icon: 'fa-solid fa-user-shield',
        title: 'Şirket bazlı yetki',
        text: 'Her müşteri şirket yalnız kendi taleplerini ve kullanıcılarını görür; yetkiyi sunucu denetler.',
      },
      {
        icon: 'fa-solid fa-address-card',
        title: 'Müşteri kartı',
        text: 'Şirketin kullanıcıları, etiketleri (firma sahibi, depocu…) ve iletişim bilgileri talebin yanında durur.',
      },
      {
        icon: 'fa-solid fa-mobile-screen',
        title: 'Telefonda da çalışır',
        text: 'Uygulama kurmak gerekmez; panel telefon ve tablet tarayıcısında da kullanılır.',
      },
      {
        icon: 'fa-solid fa-link',
        title: 'Paylaşılabilir talep bağlantısı',
        text: 'Talebin bağlantısı mesajlaşma uygulamasında paylaşılınca numarası, konusu ve durumu önizlemede görünür.',
      },
    ],
  },
];

/** Nasıl Çalışır: hesabın kurulumu */
export const SETUP_STEPS: SetupStep[] = [
  {
    title: 'Hesabınızı birlikte açalım',
    text: 'Demo isteyin; ekibinizi ve müşteri yapınızı dinleyip hesabınızı hazırlayalım.',
    points: ['Kısa bir tanışma görüşmesi', 'Size uygun planın belirlenmesi', 'Yönetici hesabınızın açılması'],
  },
  {
    title: 'Destek yapınızı tanımlayın',
    text: '{app} sizin düzeninize uyar: destek verdiğiniz uygulamaları ve iş kurallarınızı siz belirlersiniz.',
    points: [
      'Uygulamalar, hata alanları ve kategoriler',
      'Durumlar, öncelikler ve hedef süreler',
      'Sorumlular, hazır yanıtlar ve mesai saatleri',
    ],
  },
  {
    title: 'Müşteri şirketlerinizi ekleyin',
    text: 'Her müşteriniz bir şirket olarak eklenir; kullanıcıları yalnız kendi şirketlerinin taleplerini görür.',
    points: [
      'Şirket ve kullanıcılarının eklenmesi',
      'Şirketin talep açabileceği uygulamalar',
      'Öncelik seviyesi ve günlük talep sınırı',
    ],
  },
  {
    title: 'Talepleri yönetin, sonucu ölçün',
    text: 'Müşterileriniz talep açmaya başlar; ekibiniz tek listeden yanıtlar, raporlar kendiliğinden oluşur.',
    points: ['Bildirim ve e-posta ile anında haberdar olma', 'Hatırlatma ve otomatik kapanış', 'Haftalık ve aylık raporlar'],
  },
];
