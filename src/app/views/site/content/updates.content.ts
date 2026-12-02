import { SiteUpdate } from '@core/models/site/site.models';

// Herkese açık "Yenilikler" sayfası: ürünü tanıtan, SEÇİLMİŞ yenilikler (yeniden eskiye).
// Sürüm Notları (/release-notes, yalnız yönetici) buraya kendiliğinden akmaz: orada iç ekranlar, müşteri adı geçen
// düzeltmeler ve küçük ayarlar da yazar. Müşterinin ilgisini çekecek bir özellik çıktığında buraya elle, ürünü
// bilmeyen birinin anlayacağı dille bir madde eklenir. Kişi, müşteri ve iç araç adı yazılmaz.

export const SITE_UPDATES: SiteUpdate[] = [
  {
    date: '2026-12-02',
    title: 'Şifre işlemleri ve paylaşılabilir talep bağlantısı',
    items: [
      'Kullanıcılar şifrelerini profil sayfasından kendileri değiştirir; değişince diğer cihazlardaki oturumlar kapanır.',
      '"Şifremi Unuttum" ile e-postaya gelen kodla yeni şifre belirlenir.',
      'Talep bağlantısı mesajlaşma uygulamalarında paylaşıldığında önizlemede talebin numarası, konusu ve durumu görünür.',
    ],
  },
  {
    date: '2026-12-01',
    title: 'Otomatik görevler, müşteri adına talep ve mesaiye göre süreler',
    items: [
      'Yanıtlanmayan yeni talebe belirlenen süre sonunda "talebiniz alındı" mesajı kendiliğinden yazılır.',
      'Uzun süredir bekleyen açık talepler her gün seçilen adreslere özet olarak gönderilir.',
      'Destek ekibi bir müşteri şirket adına talep açabilir.',
      'Seçilen taleplerin sahiplerine tek seferde bilgilendirme e-postası gönderilir.',
      'İlk yanıt ve çözüm süreleri yalnız mesai saatleri içinde geçen zamanla hesaplanır.',
      'Kullanıcılara etiket (firma sahibi, depocu vb.) verilebilir.',
    ],
  },
  {
    date: '2026-11-30',
    title: 'Raporlar, mesai saatleri ve müşteriye özel kurallar',
    items: [
      'Dört yeni rapor: şirket bazlı, uygulama bazlı, saat ve gün yoğunluğu, temsilci performansı.',
      'Raporlar önceki dönemle karşılaştırılır; kötüleşen değerler işaretlenir.',
      'Mesai saatleri tanımlanır; mesai dışında talep açan müşteriye ilk çalışma saati bildirilir.',
      'Her müşteri şirketin talep açabileceği uygulamalar, öncelik seviyesi ve günlük talep sınırı belirlenir.',
      'Mesajın karşı tarafça görülüp görülmediği ve o an yanıt yazılıp yazılmadığı görünür.',
      'Seçilen taleplerin durumu birlikte değiştirilir.',
      'Hazır yanıta talep durumu bağlanabilir.',
    ],
  },
  {
    date: '2026-11-29',
    title: 'Kontrol listesi ve ekran görüntüsüne çizim',
    items: [
      'Bir talepteki işler kontrol listesi maddeleri olarak yazılır; yapılan işaretlenir, ilerleme görünür.',
      'Yapıştırılan ekran görüntüsünün üzerine ok, çerçeve ve kalemle çizilebilir.',
    ],
  },
  {
    date: '2026-11-28',
    title: 'Hata alanları, hatırlatma ve otomatik tamamlama',
    items: [
      'Talep uygulamalarının altına hata alanları (modüller) tanımlanır; talepler bunlara göre süzülür.',
      'Müşteriden yanıt gelmeyen talep için belirlenen gün sonunda hatırlatma e-postası gider.',
      'Hatırlatmaya da yanıt gelmezse talep kendiliğinden tamamlanır.',
    ],
  },
  {
    date: '2026-11-27',
    title: 'Bildirimler, hazır yanıtlar ve iletişim tercihi',
    items: [
      'Bildirim paneli: yeni talep, yanıt ve durum değişiklikleri sayfa yenilenmeden görünür.',
      'Ekibin ortak hazır yanıt kitaplığı.',
      'Taleplere video ve ses kaydı eklenebilir.',
      'Müşteri talep açarken telefonla ya da uzaktan bağlantıyla ulaşılmak istediğini seçer.',
      'Yanıtta @ ile kişi anılabilir; anılan kişiye bildirim gider.',
    ],
  },
  {
    date: '2026-11-26',
    title: 'Yeni görünüm ve talep sorumluları',
    items: [
      'Sade, tek vurgu renkli yeni arayüz.',
      'Anasayfa panosu: durum özeti, ilk yanıt ve çözüm süreleri, memnuniyet puanı.',
      'Talepler, uygulamasının ya da kategorisinin sorumlularına düşer.',
      'İç not, çözüm onayı ve 1-5 memnuniyet puanı.',
      'Önceliğe hedef çözüm süresi verilir; süreyi aşan talepler işaretlenir.',
    ],
  },
];
