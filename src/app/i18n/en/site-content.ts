/**
 * Tanıtım sitesinin veritabanından gelen bölümleri: Fiyatlandırma, Hakkımızda / Güvenlik / yasal sayfaların çerçevesi
 * (`site-text-page`), anasayfadaki plan özeti ve içerik kurallarının hata metinleri (`utils/site-content.ts`).
 * Sitenin menü / alt bilgi metinleri (Fiyatlandırma, Hakkımızda, Güvenlik, Sık sorulanlar) `site.ts`'tedir.
 * Planların, sayfaların kendi metinleri çevrilmez: İngilizcesi veritabanında ayrı alandır (Tanıtım Sitesi ekranı).
 */
export const EN_SITE_CONTENT: Record<string, string> = {
  // Fiyatlandırma
  'Ekibinizin büyüklüğüne göre üç plan.': 'Three plans, sized to your team.',
  'Ücretsiz planla başlayın, ihtiyacınız arttıkça yükseltin. Ödeme havale ile yapılır, kredi kartı istenmez.':
    'Start on the free plan and upgrade as you grow. Payment is by bank transfer; no credit card required.',
  'Ödeme dönemi': 'Billing period',
  'Yıllık': 'Yearly',
  'Planlar yükleniyor...': 'Loading plans...',
  'Planlar şu anda gösterilemiyor.': 'Plans cannot be shown right now.',
  'Teklif için bize yazın.': 'Write to us for a quote.',
  'Önerilen': 'Recommended',
  'Ücretsiz': 'Free',
  '/ ay · KDV hariç': '/ month · excl. VAT',
  '/ ay · KDV hariç · yıllık ödemede': '/ month · excl. VAT · billed yearly',
  'Fiyat açıklanacak': 'Price to be announced',
  'Ekibinize uygun teklif için bize yazın.': 'Write to us for a quote that fits your team.',
  'Başlamak için yazın': 'Write to get started',
  'Planların fiyatları ve sınırları açıklandığında bu sayfada yer alacak.':
    'Plan prices and limits will appear on this page once they are announced.',
  'Planları karşılaştırın.': 'Compare the plans.',
  'Sınır': 'Limit',
  'Destek ekibi kullanıcısı': 'Support team users',
  'Müşteri şirket': 'Customer companies',
  'Dosya alanı': 'File storage',
  'Ödeme': 'Payment',
  'Sürpriz yok.': 'No surprises.',
  'Havale / EFT ile ödeme': 'Payment by bank transfer',
  'Ödeme banka havalesiyle yapılır; kredi kartı bilgisi istenmez.':
    'Payment is made by bank transfer; no credit card details are required.',
  'Türk lirası': 'Turkish lira',
  'Planlar Türk lirası olarak fiyatlanır; maliyetiniz kura bağlı değildir.':
    'Plans are priced in Turkish lira, so your cost does not depend on exchange rates.',
  'Plan değişikliği': 'Changing plans',
  'İhtiyacınız değiştiğinde planınız güncellenir; verileriniz yerinde kalır.':
    'When your needs change, your plan is updated and your data stays in place.',
  'Fiyat ve ödeme hakkında.': 'About pricing and payment.',
  'Ekibinize uygun planı birlikte belirleyelim.': "Let's find the right plan for your team together.",
  'Kaç kişilik bir ekiple, kaç müşteriye destek verdiğinizi yazın; size uygun planı ve teklifi iletelim.':
    'Tell us how large your team is and how many customers you support, and we will send you a matching plan and quote.',
  'Özellikleri inceleyin': 'Explore the features',
  'Fiyatlandırma: Ücretsiz, Standart ve Profesyonel planlar': 'Pricing: Free, Standard and Professional plans',
  'Destek talebi yönetim sistemi planları: Ücretsiz, Standart ve Profesyonel. Türk lirası fiyat, havale / EFT ile ödeme, kredi kartı istenmez.':
    'Support ticket system plans: Free, Standard and Professional. Priced in Turkish lira, paid by bank transfer, no credit card required.',

  // Anasayfadaki plan özeti
  'Üç plan, havale ile ödeme.': 'Three plans, paid by bank transfer.',
  'Kredi kartı bilgisi istenmez.': 'No credit card details required.',
  'Planları görün': 'See the plans',

  // Metin sayfaları (Hakkımızda, Güvenlik, yasal sayfalar)
  'Yasal': 'Legal',
  'Yasal metinler': 'Legal documents',
  'Son güncelleme: {date}': 'Last updated: {date}',
  'Bu metin hazırlanıyor. Konuyla ilgili sorularınızı [iletişim formundan](/iletisim?konu=diger) bize yazabilirsiniz.':
    'This text is being prepared. You can send us your questions on this topic through the [contact form](/iletisim?konu=diger).',

  // Plan sınırı ve içerik kurallarının hata metinleri
  'Sınırsız': 'Unlimited',
  'Sınırlar bu plandaki firmalara hemen uygulanır; "Açıklanmadı" seçilen sınır uygulanmaz.':
    'Limits apply immediately to firms on this plan; a limit set to "Not announced" is not enforced.',
  // Metin yer tutucularının açıklaması (SITE_TEXT_PLACEHOLDERS)
  'Ürünün adı': 'Product name',
  'Ürünü geliştiren firma': 'Company that develops the product',
  'Plan adı boş olamaz.': 'Plan name cannot be empty.',
  'Plan adı en çok {max} karakter olabilir.': 'Plan name can be at most {max} characters.',
  'Kısa açıklama en çok {max} karakter olabilir.': 'Short description can be at most {max} characters.',
  'Fiyat 0 ile {max} arasında olmalıdır.': 'Price must be between 0 and {max}.',
  'Fiyatta virgülden sonra en çok {max} basamak olabilir.': 'A price can have at most {max} decimal places.',
  'Yıllık ödemedeki aylık fiyat, aylık fiyattan yüksek olamaz.':
    'The monthly price on yearly billing cannot be higher than the monthly price.',
  'Sınırlar 0 (sınırsız) ile {max} arasında tam sayı olmalıdır.':
    'Limits must be whole numbers between 0 (unlimited) and {max}.',
  'En çok {max} madde yazılabilir.': 'At most {max} items can be entered.',
  'Bir madde en çok {max} karakter olabilir.': 'An item can be at most {max} characters.',
  'Sınırsız plan satılmaz; sitede gösterilemez.': 'The Unlimited plan is not for sale and cannot be shown on the site.',
  'Başlık boş olamaz.': 'Title cannot be empty.',
  'Başlık en çok {max} karakter olabilir.': 'Title can be at most {max} characters.',
  'Açıklama en çok {max} karakter olabilir.': 'Description can be at most {max} characters.',
  'Metin en çok {max} karakter olabilir.': 'Text can be at most {max} characters.',
  'Yayınlamak için Türkçe metni yazın.': 'Enter the Turkish text to publish.',
  'Geçersiz e-posta adresi: {address}': 'Invalid email address: {address}',
  'En çok {max} adres yazılabilir.': 'At most {max} addresses can be entered.',
};
