/** Firmanın planı ve sınırları (A9): Firma Ayarları > Plan ve Kullanım, platform yönetimi > Abone Firmalar (A11). */
export const EN_PLANS: Record<string, string> = {
  // Plan kullanımı (components/plan-usage, utils/tenant-plan)
  'Destek personeli': 'Support staff',
  'Müşteri şirketi': 'Customer companies',
  'Dosya depolama': 'File storage',
  'Plan seçilmedi': 'No plan',
  'sınır yok': 'no limit set',
  'sınırsız': 'unlimited',
  'Planınızın bir sınırına ulaşıldı: o alana yeni kayıt eklenemez. Planınızı yükseltmek için bizimle iletişime geçin.': 'You have reached one of your plan limits: no new records can be added there. Contact us to upgrade your plan.',

  // Firma Ayarları > Plan ve Kullanım
  'Plan ve Kullanım': 'Plan and Usage',
  'Dönem sonu: {date}': 'Period ends: {date}',
  'Sınır yalnız yeni kayıtta uygulanır: personel ve müşteri şirketinde engellenmemiş kayıtlar, depolamada talep ekleri sayılır. Planınızı değiştirmek için bizimle iletişime geçin.': 'Limits apply only to new records: active staff and customer companies are counted, and storage counts request attachments. Contact us to change your plan.',
  'Plan bilgisi yüklenemedi.': 'Plan details could not be loaded.',

  // Platform yönetimi > Abone Firmalar
  'Uygulamaya abone olan firmalar, planları ve kullanımları. Ödeme şimdilik havale ile alındığı için plan buradan elle verilir; sınırlar hemen geçerli olur. Sınırsız plan yalnız kendi firmanıza verilir.': 'Firms subscribed to the app, with their plans and usage. Payment is by bank transfer for now, so plans are assigned here by hand; limits take effect immediately. The Unlimited plan can only be given to your own firm.',
  'Firma, kısa ad veya yönetici e-postası ara...': 'Search by firm, short name or manager email...',
  'Firma ara': 'Search firms',
  'Firma': 'Firm',
  'Kullanım': 'Usage',
  'Planı Değiştir': 'Change Plan',
  'Engeli Kaldır': 'Unblock',
  'Firmayı Engelle': 'Block Firm',
  'Kurulum bitmedi': 'Setup not finished',
  'Son: {date}': 'Last: {date}',
  '{firm} firmasının planı değişince yeni sınırlar hemen geçerli olur; sınırı aşan mevcut kayıtlar silinmez, yalnız yeni kayıt eklenemez.': 'When the plan of {firm} changes, the new limits apply immediately; existing records over the limit are kept, only new ones cannot be added.',
  'Plan seçin': 'Select a plan',
  'Plan seçin.': 'Select a plan.',
  'Dönem Sonu (isteğe bağlı)': 'Period End (optional)',
  'Bilgi amaçlıdır: tarih geçince plan kendiliğinden değişmez.': 'For information only: the plan does not change by itself when the date passes.',
  'Planı Kaydet': 'Save Plan',
  'Firmalar yüklenemedi.': 'Firms could not be loaded.',
  'Geçerli bir tarih girin.': 'Enter a valid date.',
  '{firm} firmasının planı güncellendi.': 'The plan of {firm} has been updated.',
  '{firm} firmasının kullanıcıları yeniden giriş yapabilecek, zamanlı görevleri çalışacak.': 'Users of {firm} will be able to sign in again and its scheduled tasks will run.',
  '{firm} firmasının hiçbir kullanıcısı (müşterileri dahil) giriş yapamayacak, zamanlı görevleri ve e-postaları duracak. Veriler silinmez.': 'No user of {firm} (including its customers) will be able to sign in, and its scheduled tasks and emails will stop. No data is deleted.',
  'Firmanın engeli kaldırıldı.': 'The firm has been unblocked.',
  'Firma engellendi.': 'The firm has been blocked.',
  'İşlem tamamlanamadı.': 'The operation could not be completed.',

  // Firma Ayarları > Mesai Dışı Bildirimler
  'Mesai Dışı Bildirimler': 'Notifications Outside Working Hours',
  'Mesai saatleri dışında destek ekibine e-posta gönder': 'Email the support team outside working hours',
  'Mesai saatleri dışında destek ekibinin telefonuna bildirim gönder': 'Send phone notifications to the support team outside working hours',
  'Gönderiliyor': 'Sending',
  'Gönderilmiyor': 'Not sending',
  'Kapalı olan, mesai dışında yöneticilere ve temsilcilere gitmez, mesai başlayınca da gönderilmez; bildirim uygulamadaki zilde görünür. Müşterilere giden bildirimler değişmez.':
    'Whatever is off is not sent to managers and agents outside working hours, and not later either; the notification appears under the bell in the app. Notifications to customers do not change.',
  'Bildirim ayarları yüklenemedi.': 'The notification settings could not be loaded.',
  'Bildirim ayarları kaydedildi.': 'Notification settings saved.',
  'Bildirim ayarları kaydedilemedi.': 'The notification settings could not be saved.',

  // Firma Ayarları > Dil ve Saat Dilimi (A8)
  'Dil ve Saat Dilimi': 'Language and Time Zone',
  'Varsayılan Dil': 'Default Language',
  'Kendi dilini seçmemiş kullanıcılar ve onlara giden e-postalar bu dilde olur.': 'Users who have not chosen their own language, and the emails sent to them, use this language.',
  'Saat Dilimi': 'Time Zone',
  'Mesai saatleri, günlük talep sınırının günü, raporların günleri ve zamanlı görevlerin saati bu saat dilimine göredir. Ekranda saatler herkese kendi cihazının saatiyle görünür.': 'Working hours, the day of the daily request limit, report days and the time of scheduled tasks follow this time zone. On screen, everyone sees times in their own device\'s time.',
  'Dil ve saat dilimi yüklenemedi.': 'Language and time zone could not be loaded.',
  'Dil ve saat dilimi kaydedildi.': 'Language and time zone saved.',
  'Dil ve saat dilimi kaydedilemedi.': 'Language and time zone could not be saved.',

  // Firma kaydı: firmanın açılacağı plan
  'Firmanız {plan} planla açılır.': 'Your firm starts on the {plan} plan.',
  'Destek personeli: {value}': 'Support staff: {value}',
  'Müşteri şirketi: {value}': 'Customer companies: {value}',
  'Planları inceleyin': 'See the plans',
};
