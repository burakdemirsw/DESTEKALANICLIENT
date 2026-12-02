/**
 * Tanıtım Sitesi yönetim ekranı (`views/admin/site-content`, yalnız Platform Yöneticisi): planlar ve fiyatlar, sayfa
 * metinleri, site ayarları. İçerik kurallarının hata metinleri ve sitedeki plan / sayfa metinleri `site-content.ts`'tedir.
 */
export const EN_SITE_ADMIN: Record<string, string> = {
  // Sayfa ve sekmeler (menü adı ve sayfa başlığı da "Tanıtım Sitesi"dir)
  'Tanıtım Sitesi': 'Marketing Site',
  'Tanıtım sitesindeki planlar ve fiyatlar, sayfa metinleri ve iletişim formu ayarları. Kaydedilen değişiklikler sitede kısa süre içinde görünür.':
    'Plans and prices, page texts and contact form settings of the marketing site. Saved changes appear on the site shortly.',
  'Planlar ve Fiyatlar': 'Plans and Prices',
  'Sayfa Metinleri': 'Page Texts',
  'Ayarlar': 'Settings',

  // Ortak
  'Türkçe': 'Turkish',
  'İngilizce': 'English',
  'Boş bırakılan İngilizce alan sitede Türkçesiyle gösterilir.': 'Any English field left empty is shown in Turkish on the site.',
  'Sitede': 'On Site',
  'Sayfalar': 'Pages',

  // Planlar ve Fiyatlar
  'Sitedeki Fiyatlandırma sayfasında gösterilen planlar. Planlar sabittir; adı, fiyatı, sınırları ve sitede gösterilip gösterilmeyeceği düzenlenir.':
    "The plans shown on the site's Pricing page. The set of plans is fixed; you edit each plan's name, price, limits and whether it is shown on the site.",
  'Plan ara...': 'Search plans...',
  'Plan': 'Plan',
  'Aylık / Yıllık Fiyat': 'Monthly / Yearly Price',
  'KDV hariç': 'excl. VAT',
  'Açıklanmadı': 'Not announced',
  'Aylık: {price}': 'Monthly: {price}',
  'Yıllık: {price} / ay': 'Yearly: {price} / month',
  'Destek ekibi kullanıcısı: {value}': 'Support team users: {value}',
  'Müşteri şirket: {value}': 'Customer companies: {value}',
  'Dosya alanı: {value}': 'File storage: {value}',
  'Gösteriliyor': 'Shown',
  'Gizli': 'Hidden',
  'Satılmaz': 'Not for sale',
  'Fiyatlar Türk lirasıdır ve KDV hariçtir. Yıllık fiyat, yıllık ödemede aylık karşılığıdır.':
    'Prices are in Turkish lira and exclude VAT. The yearly price is the monthly equivalent when billed yearly.',
  'Planlar yüklenemedi.': 'Plans could not be loaded.',

  // Plan düzenleme
  'Planı Düzenle: {name}': 'Edit Plan: {name}',
  'Plan adı': 'Plan name',
  'Kısa açıklama': 'Short description',
  'Her satıra bir özellik yazın ({count} / {max} madde).': 'Write one feature per line ({count} / {max} items).',
  'Fiyat (TL, KDV hariç)': 'Price (TRY, excl. VAT)',
  'Ücretsiz plan': 'Free plan',
  'Aylık fiyat': 'Monthly price',
  'Yıllık ödemede aylık fiyat': 'Monthly price when billed yearly',
  'Ücretsiz planda fiyat girilmez; sitede "Ücretsiz" yazar.': 'A free plan has no price; the site shows "Free".',
  'Boş bırakılan fiyat açıklanmamış sayılır.': 'A price left empty counts as not announced.',
  'Sınırlar': 'Limits',
  'Sayı': 'Number',
  'Dosya alanı (GB)': 'File storage (GB)',
  'Sitede göster': 'Show on site',
  'Bu plan satılmaz (yalnız ürün sahibinin firması içindir); sitede gösterilemez.':
    "This plan is not for sale (it is only for the product owner's firm) and cannot be shown on the site.",
  'Önerilen plan olarak işaretle': 'Mark as the recommended plan',
  'Şu an {name} önerilen olarak işaretli; sitede en çok bir plan önerilen olabilir.':
    '{name} is currently marked as recommended; at most one plan can be recommended on the site.',
  'Sırası küçük olan plan sitede önce gösterilir.': 'Plans with a lower order are shown first on the site.',
  'Sıra 0 veya daha büyük bir tam sayı olmalıdır.': 'Order must be a whole number of 0 or more.',
  '{label}: 1 veya daha büyük bir tam sayı girin.': '{label}: enter a whole number of 1 or more.',
  'Plan kaydedildi.': 'Plan saved.',
  'Plan kaydedilemedi.': 'Plan could not be saved.',

  // Sayfa Metinleri
  'Tanıtım sitesindeki Hakkımızda, Güvenlik ve yasal metin sayfaları. Yayındaki yasal metinlerin bağlantısı sitenin alt bilgisinde görünür.':
    'The About, Security and legal pages of the marketing site. Links to published legal texts appear in the site footer.',
  'Sayfa ara...': 'Search pages...',
  'Sayfa': 'Page',
  'Tür': 'Type',
  'Son güncelleme': 'Last updated',
  'Sitede Aç': 'Open on Site',
  'Yasal metin': 'Legal text',
  'Yayında': 'Published',
  'Taslak': 'Draft',
  'Sayfa metinleri yüklenemedi.': 'Page texts could not be loaded.',

  // Sayfa metni düzenleme
  'Sayfa Metnini Düzenle: {name}': 'Edit Page Text: {name}',
  'Yazım kuralları': 'Formatting rules',
  'Yer tutucular': 'Placeholders',
  'Metin HTML olarak işlenmez; yalnız bu kurallar uygulanır.': 'The text is not processed as HTML; only these rules apply.',
  'Başlığın altında ve arama motoru sonuçlarında görünür ({count} / {max}).':
    'Shown under the title and in search engine results ({count} / {max}).',
  'Metin': 'Text',
  'Önizleme': 'Preview',
  'İngilizce metin boş; sitede Türkçe metin gösterilir.': 'The English text is empty; the site shows the Turkish text.',
  'Önizlenecek metin yok.': 'There is no text to preview.',
  'Sitede yayında': 'Published on site',
  'Yasal metin yayında değilse sayfa "hazırlanıyor" yazar ve arama motoruna kapalıdır.':
    'If a legal text is not published, its page says it is "being prepared" and is hidden from search engines.',
  '## Başlık': '## Heading',
  'Bölüm başlığı': 'Section heading',
  '### Alt başlık': '### Subheading',
  'Alt başlık': 'Subheading',
  '- madde': '- item',
  'Madde listesi; art arda yazılan satırlar tek liste olur': 'Bulleted list; consecutive lines form one list',
  'Düz satırlar': 'Plain lines',
  'Paragraf; boş satır yeni paragraf başlatır': 'Paragraph; a blank line starts a new paragraph',
  '**kalın**': '**bold**',
  'Kalın yazı': 'Bold text',
  '[metin](/iletisim)': '[text](/iletisim)',
  'Site içi bağlantı; ?konu=demo gibi sorgu da yazılabilir': 'Link within the site; a query such as ?konu=demo can be added',
  '[metin](https://…)': '[text](https://…)',
  'Dış bağlantı, yeni sekmede açılır; mailto: da yazılabilir. Başka adres türü düz metin kalır':
    'External link, opens in a new tab; mailto: also works. Other address types stay as plain text',
  'Sayfa metni kaydedildi.': 'Page text saved.',
  'Sayfa metni kaydedilemedi.': 'Page text could not be saved.',

  // Ayarlar
  'İletişim Formu': 'Contact Form',
  'İletişim formu alıcıları': 'Contact form recipients',
  'Adresleri virgülle ya da her satıra bir adres yazarak ayırın.': 'Separate addresses with commas or write one address per line.',
  'Tanıtım sitesindeki iletişim formundan gelen mesajlar bu adreslere gider. Boş bırakılırsa platform yöneticilerine gönderilir.':
    "Messages from the marketing site's contact form go to these addresses. If left empty, they are sent to the platform administrators.",
  'Son kaydedilme: {date}': 'Last saved: {date}',
  'Site ayarları yüklenemedi.': 'Site settings could not be loaded.',
  'Site ayarları kaydedildi.': 'Site settings saved.',
  'Site ayarları kaydedilemedi.': 'Site settings could not be saved.',
};
