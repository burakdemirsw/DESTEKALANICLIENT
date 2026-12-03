/** Üst çubuk, yan menü, alt bilgi, profil menüsü ve ortak bileşenler (bildirim zili, satır menüsü, tanıtım turu, karşılama / ekran koruyucu …). */
export const EN_LAYOUT: Record<string, string> = {
  // Üst çubuk, yan menü, alt bilgi ve profil menüsü
  'Sürüm notlarını aç': 'Open release notes',
  'Sürüm {version}': 'Version {version}',
  'Kullanıcı': 'User',
  'Tekrar hoş geldiniz!': 'Welcome back!',
  'Profil': 'Profile',
  'Menüyü daralt / genişlet': 'Collapse / expand menu',

  // Bildirim zili (notification-bell)
  'Bildirimler': 'Notifications',
  '{count} yeni': '{count} new',
  'Tümünü okundu yap': 'Mark all as read',
  'Bildirimler yükleniyor…': 'Loading notifications…',
  'Bildirimler yüklenemedi.': 'Notifications could not be loaded.',
  'Bağlantınızı kontrol edip tekrar deneyin.': 'Check your connection and try again.',
  'Tekrar dene': 'Try again',
  'Okunmadı': 'Unread',
  'Bildirim yok': 'No notifications',
  'Taleplerdeki yeni yanıtlar ve değişiklikler burada görünür.': 'New replies and changes on requests appear here.',
  'Bildirimler okundu yapılamadı.': 'Notifications could not be marked as read.',

  // Ortak bileşenler: onay penceresi, bağlantılı metin, anma önerileri, resim önizleme, hata metni
  'Onay': 'Confirmation',
  'Yeni sekmede açılır': 'Opens in a new tab',
  'Anılacak kişi': 'Person to mention',
  'Destek Ekibi': 'Support Team',
  'Resim önizleme': 'Image preview',
  'Önceki resim': 'Previous image',
  'Önceki resim (←)': 'Previous image (←)',
  'Sonraki resim': 'Next image',
  'Sonraki resim (→)': 'Next image (→)',
  'Bu işlem için yetkiniz yok.': 'You are not authorized to perform this action.',

  // Kendi hesabını ekleme penceresi (own-account-prompt)
  'Kendi Hesabınızı Ekleyin': 'Add Your Own Account',
  'Adım 1 / 2 · Bilgileriniz': 'Step 1 / 2 · Your details',
  'Adım 2 / 2 · E-posta doğrulama': 'Step 2 / 2 · Email verification',
  'Şirketinizin ortak e-posta adresiyle {email} giriş yaptınız. Taleplerinizi kendi adınıza açıp takip edebilmeniz için kendi e-posta adresinizle şirketinize kullanıcı ekleyin. Adresin size ait olduğunu doğrulamak için bu adrese bir kod göndereceğiz.':
    'You signed in with your company\'s shared email address {email}. Add a user to your company with your own email address so that you can open and track requests in your own name. We will send a code to that address to verify that it belongs to you.',
  '{email} adresine 6 haneli bir doğrulama kodu gönderdik. Kod 10 dakika geçerlidir; gelen kutunuzda göremezseniz istenmeyen (spam) klasörüne bakın.':
    'We sent a 6-digit verification code to {email}. The code is valid for 10 minutes; if you cannot find it in your inbox, check your spam folder.',
  'Ad': 'Name',
  'Soyad': 'Surname',
  'Kendi E-posta Adresiniz': 'Your Own Email Address',
  'ad.soyad@ornek.com': 'name.surname@example.com',
  'Şifre': 'Password',
  'Şifreyi gizle': 'Hide password',
  'Şifreyi göster': 'Show password',
  'Cinsiyet': 'Gender',
  'Erkek': 'Male',
  'Kadın': 'Female',
  'Diğer': 'Other',
  'Doğrulama Kodu': 'Verification Code',
  'E-postayı Değiştir': 'Change Email',
  'Gönderiliyor...': 'Sending...',
  'Tekrar Gönder ({seconds} sn)': 'Resend ({seconds} s)',
  'Kodu Tekrar Gönder': 'Resend Code',
  'Daha Sonra': 'Later',
  'Doğrulama Kodu Gönder': 'Send Verification Code',
  'Ekleniyor...': 'Adding...',
  'Hesabımı Ekle': 'Add My Account',
  'Ad zorunludur.': 'Name is required.',
  'Soyad zorunludur.': 'Surname is required.',
  'E-posta zorunludur.': 'Email is required.',
  'Geçerli bir e-posta adresi girin.': 'Enter a valid email address.',
  'Şirket e-postası yerine kendi e-posta adresinizi girin.':
    'Enter your own email address instead of the company email.',
  'Doğrulama kodu zorunludur.': 'Verification code is required.',
  'Kod 6 haneli bir sayı olmalıdır.': 'The code must be a 6-digit number.',
  'Yeni doğrulama kodu gönderildi.': 'A new verification code has been sent.',
  'Doğrulama kodu gönderilemedi. Lütfen tekrar deneyin.': 'The verification code could not be sent. Please try again.',
  'Hesabınız eklendi. Bundan sonra kendi e-postanızla giriş yapabilirsiniz.':
    'Your account has been added. From now on you can sign in with your own email.',
  'Hesabınız eklenemedi. Lütfen tekrar deneyin.': 'Your account could not be added. Please try again.',

  // Yardım turu (guided-tour; adımlar utils/guided-tours.ts)
  '{number}. adım': 'Step {number}',
  '{number}. adım: {title}. {text}': 'Step {number}: {title}. {text}',
  'Turu kapat': 'Close tour',
  'Turu kapat (Esc)': 'Close tour (Esc)',
  'Bitir': 'Finish',
  'Sonraki adım hazırlanıyor': 'Preparing the next step',
  'Talep Nasıl Açılır?': 'How Do I Open a Request?',
  'Yeni Talep': 'New Request',
  'Talep açmak için bu düğmeye basın. "İleri"ye basarsanız talep formu sizin için açılır.':
    'Press this button to open a request. If you press "Next", the request form opens for you.',
  'Şirket': 'Company',
  'Bir müşteri adına talep açacaksanız şirketini seçin; kendi talebiniz için "Kendi şirketim" kalsın.':
    'If you are opening a request on behalf of a customer, select their company; for your own request, leave "My own company" selected.',
  'Sorunu yaşadığınız uygulamayı seçin. Talebiniz bu uygulamanın destek ekibine iletilir.':
    'Select the application where you have the problem. Your request is forwarded to that application\'s support team.',
  'Sorun uygulamanın hangi bölümündeyse seçin. Emin değilseniz boş bırakabilirsiniz.':
    'Select the part of the application where the problem is. If you are not sure, you can leave it empty.',
  'Talebinizin türünü seçin. Doğru kategori, talebin doğru kişiye daha hızlı ulaşmasını sağlar.':
    'Select the type of your request. The right category helps it reach the right person faster.',
  'Aciliyet': 'Urgency',
  'Sorun işinizi durduruyorsa daha yüksek aciliyeti seçin.':
    'If the problem is stopping your work, choose a higher urgency.',
  'Sorunu birkaç kelimeyle özetleyin. Örneğin: "Sipariş faturalaşmıyor".':
    'Summarize the problem in a few words. For example: "The order is not being invoiced".',
  'Hangi ekranda ne yaptığınızı, ne beklediğinizi ve ne olduğunu yazın. Ekran görüntüsünü buraya Ctrl+V ile yapıştırabilirsiniz.':
    'Describe which screen you were on, what you did, what you expected and what happened. You can paste a screenshot here with Ctrl+V.',
  'Talebinizde birden çok iş varsa her birini ayrı madde olarak yazın. Bu alan isteğe bağlıdır.':
    'If your request involves several tasks, write each one as a separate item. This field is optional.',
  'Sorunun Yaşandığı Sayfa': 'Page Where the Problem Occurs',
  'Sorunu yaşadığınız sayfanın adresini tarayıcının adres çubuğundan kopyalayıp yapıştırın. Bu alan isteğe bağlıdır.':
    'Copy the address of the page where you have the problem from the browser\'s address bar and paste it here. This field is optional.',
  'İletişim Tercihi': 'Contact Preference',
  'Destek ekibinin size nasıl ulaşmasını istediğinizi seçin. Bu alan isteğe bağlıdır.':
    'Choose how you would like the support team to reach you. This field is optional.',
  'Dosya Ekleri': 'Attachments',
  'Ekran görüntüsü ya da dosya eklemek için "Dosya Seç"e basın veya dosyayı bu pencereye sürükleyin.':
    'To add a screenshot or file, press "Choose File" or drag the file into this window.',
  'Bilgileri doldurup "Talebi Gönder"e basın. Talebinizin durumunu Destek Taleplerim sayfasından izleyebilirsiniz.':
    'Fill in the details and press "Send Request". You can follow the status of your request on the My Support Requests page.',

  // Karşılama ekranı ve ekran koruyucu (welcome-splash, idle-screensaver, brand-showcase)
  'Devam etmek için fareyi oynatın ya da ekrana dokunun': 'Move the mouse or touch the screen to continue',
  'Geçmek için tıklayın': 'Click to skip',
  'Ekran koruyucu': 'Screen saver',
  'Hoş geldiniz': 'Welcome',
  'Hoş Geldiniz': 'Welcome',
  'Son giriş: {date}': 'Last sign-in: {date}',

  // Sürüm Notları (views/release-notes)
  'Her güncellemede eklenen yenilikler ve düzeltmeler': 'New features and fixes added in each update',
  'Sürüm numarasını kopyala': 'Copy version number',
  'Kullandığınız sürüm': 'Your version',
  'Notlarda ara: ekran adı, kelime, sürüm no, tarih...': 'Search notes: screen name, word, version no, date...',
  'Aramayı temizle': 'Clear search',
  '{versions} sürümde {notes} not bulundu': '{notes} notes found in {versions} versions',
  '{count} sürüm': '{count} versions',
  'Sürüm': 'Version',
  'Bu sürümün görünen notlarını kopyala': 'Copy the visible notes of this version',
  'Bu sürümün notlarını kopyala': 'Copy the notes of this version',
  'Kopyalandı': 'Copied',
  'Kopyala': 'Copy',
  'Bu ekranın maddelerini kopyala': 'Copy the items for this screen',
  'Sürüm notları yükleniyor...': 'Loading release notes...',
  '"{term}" ile eşleşen not bulunamadı.': 'No notes match "{term}".',
  'Henüz yayınlanmış sürüm notu yok.': 'No release notes have been published yet.',
  'Daha Eski Sürümler': 'Older Versions',
  'Sürüm numarası kopyalandı': 'Version number copied',
  'Sürüm {version} notları kopyalandı': 'Version {version} notes copied',
  '{section} maddeleri kopyalandı': '{section} items copied',
  'Not maddeleri kopyalandı': 'Note items copied',
  'Sürüm notları okunamadı. Sayfayı yenileyip tekrar deneyin.':
    'Release notes could not be read. Refresh the page and try again.',
  'Kopyalanamadı': 'Could not copy',
  'Sürüm {version} - {date}': 'Version {version} - {date}',

  // Profilim > Telefon Bildirimleri
  'Telefon Bildirimleri': 'Phone Notifications',
  'Bu Cihazda Bildirimler Kapalı': 'Notifications Are Off on This Device',
  'Yeni talep ve yanıtlar, uygulama kapalıyken de bu cihaza bildirim olarak gelir.':
    'New requests and replies reach this device as notifications, even when the app is closed.',
  'Bu cihazda bildirimler açık.': 'Notifications are on for this device.',
  'Deneme Bildirimi Gönder': 'Send Test Notification',
  'Bildirimleri Kapat': 'Turn Off Notifications',
  'Bu Cihazda Bildirimleri Aç': 'Turn On Notifications on This Device',
  'Açılıyor...': 'Turning on...',
  'iPhone ve iPad\'de önce uygulamayı ana ekrana ekleyin:': 'On iPhone and iPad, add the app to the home screen first:',
  'Safari\'de Paylaş düğmesine dokunun.': 'Tap the Share button in Safari.',
  '"Ana Ekrana Ekle"yi seçin.': 'Choose "Add to Home Screen".',
  'Ana ekrandaki Destek Alanı\'nı açıp giriş yapın ve bildirimleri bu sayfadan açın.':
    'Open Destek Alanı from the home screen, sign in and turn on notifications on this page.',
  'Bu cihazda bildirim izni reddedilmiş. Tarayıcının ya da telefonun ayarlarından Destek Alanı\'na bildirim izni verip sayfayı yenileyin.':
    'Notification permission was denied on this device. Allow notifications for Destek Alanı in the browser or phone settings and refresh the page.',
  'Bu tarayıcı bildirimleri desteklemiyor. Android\'de Chrome, iPhone\'da iOS 16.4 ve üstü gerekir.':
    'This browser does not support notifications. Chrome is required on Android, and iOS 16.4 or later on iPhone.',
  'Bu cihazda bildirimler açıldı.': 'Notifications are now on for this device.',
  'Bildirimler açılamadı. Lütfen tekrar deneyin.': 'Notifications could not be turned on. Please try again.',
  'Bu cihazda bildirimler kapatıldı.': 'Notifications are now off for this device.',
  'Bildirimler kapatılamadı. Lütfen tekrar deneyin.': 'Notifications could not be turned off. Please try again.',
  'Deneme bildirimi gönderildi.': 'Test notification sent.',
  'Deneme bildirimi gönderilemedi. Bildirimleri kapatıp yeniden açın.':
    'The test notification could not be sent. Turn notifications off and on again.',

  // Sayfa başlıkları (route data.title; menü adıyla aynı olanlar menu.ts'tedir)
  'Talep Detayı': 'Request Details',
  'Şirket Bazlı Rapor': 'Report by Company',
  'Uygulama Bazlı Rapor': 'Report by Application',
  'Şirket Detayı': 'Company Details',
  'Claude Oturumu': 'Claude Session',
  'AWS S3 Ayarları': 'AWS S3 Settings',
  'Firma Hesabı Oluştur': 'Create Firm Account',
  'Şifremi Unuttum': 'Forgot Password',
  'E-posta Onaylama': 'Email Confirmation',
  'E-posta Onaylandı': 'Email Confirmed',
};
