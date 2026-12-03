# Proje Kuralları — Destek Alanı Client

Angular 20 standalone (Ubold şablonu). Bileşen, servis, model, datatable, routing, auth ve UI temel kuralları
`.github/instructions/read_before_coding.instructions.md`'dedir; bu dosya onu tamamlar. Çakışma olursa o dosyadaki
projeye özel kural geçerlidir.

@.github/instructions/read_before_coding.instructions.md

Aşağıdaki kurallar yeni yazılan ve dokunulan koda uygulanır; dokunulmayan sayfalar yalnız bu yüzden, istenmeden
değiştirilmez.

## Proje Kapsamı (Destek Alanı)

- **Bu uygulamada yalnız sistemin temel alanları, şirket yapısı ve destek talebi (Destek Merkezi) yapısı vardır.**
  E-ticaret, yapay zeka, sohbet / mesajlaşma, sosyal medya, entegrasyon, abonelik / plan, takım, sipariş, ürün ve
  müşteri panelleri 26.11.2026'da client, API ve veritabanından kaldırıldı. Bunlara ait sayfa, servis, model, uç nokta ya
  da tablo yeniden eklenmez; gerekiyorsa önce kullanıcıya sorulur.
  - **İstisna, çok firmalı SaaS kararı (02.12.2026, kullanıcı kararı):** uygulama, firmaların kendi müşterileri için
    abone olduğu bir ürün olarak açılıyor (Platform > abone firma > müşteri şirketi > kullanıcı). Firma kaydı, planlar ve
    sınırlar (Ücretsiz / Standart / Profesyonel satılır; "Sınırsız" satılmaz, yalnız sahibin kendisi için), platform
    yönetimi ve iki dil (TR / EN) bu karar kapsamında eklenir; abonelik / plan yapısı yalnız bunun için geri gelir.
    Ödeme şimdilik yalnız havale, ürün adı en sona bırakıldı. API'de abone firma katmanı kuruldu (API `CLAUDE.md` →
    "Abone Firma"); şimdilik tek firma (Raf Takip) vardır ve client'ta değişiklik gerekmedi.
  - Kalan sayfalar: Anasayfa (`/dashboard`); Destek Merkezi (`/admin/user-requests`,
    `/admin/user-requests/:id`, `/admin/request-drafts` (Taslaklar), `/admin/claude-sessions`,
    `/admin/claude-sessions/:id`, `/admin/companies` (Müşterilerim), `/admin/companies/:id`); Raporlar (`/admin/reports/companies`,
    `/admin/reports/applications`, `/admin/reports/hours`, `/admin/reports/agents`); API (`/admin/api-keys`,
    `/admin/api-docs`, `/admin/reports/api-usage`); Talep Ayarları (`/admin/request-applications`,
    `/admin/request-application-areas`, `/admin/request-categories`, `/admin/request-responsibles`,
    `/admin/company-request-settings`, `/admin/request-statuses`, `/admin/request-priorities`,
    `/admin/canned-replies`); Firma Yönetimi (`/admin/firm-settings`, `/admin/working-hours`,
    `/admin/agent-tasks`, `/admin/onboarding` (menüde gizli)); Şirket Bilgileri
    (`/admin/company-detail`); Sistem Yönetimi (`/admin/company-contacts`,
    `/admin/contact-types`, `/admin/user-labels`, `/admin/user-types`, `/admin/roles`, `/admin/role-assignments`, `/admin/menus`,
    `/admin/role-menus`, `/admin/mail-settings`, `/admin/aws-s3-settings`, `/admin/cloudinary-settings`,
    `/admin/app-logs`, `/admin/site-content` (Tanıtım Sitesi), `/admin/platform/firms` (Abone Firmalar)); profil (`/users/profile`), sürüm notları, kısa talep bağlantısı (`/t/:code`), süreli önizleme (`/p/:token`), auth (müşteri
    kaydı `/auth/sign-up`, firma kaydı `/auth/firm-sign-up`) ve hata sayfaları; oturumsuz tanıtım sitesi
    (`/home`, `/ozellikler` …; bkz. "Tanıtım sitesi").
  - **Şirket iletişim bilgileri** (27.11.2026): müşteriden sürekli istenen bilgiler (AnyDesk No, Telefon No vb.) şirkete
    bağlı tutulur. Tipler İletişim Tipleri'nde (`ContactTypes`), bilgiler Şirket İletişim Bilgileri'nde
    (`CompanyContacts`) tanımlanır; talep detayında talebin şirketinin İletişim Bilgileri paneli
    (`components/company-contacts-panel`) gösterilir, oradan da eklenir / düzenlenir. Ekle / düzenle penceresi ortaktır
    (`components/company-contact-modal`). Uçlar yalnız yöneticiye açıktır; 30.11.2026'dan beri tek istisna: şirket
    kullanıcısı talep detayında kendi şirketinin bilgilerini görür ve ekler (panel `[canManage]="false"`:
    `CompanyContacts/company/{şirket}` GET / POST, tipler `ContactTypes/active`; başka şirket API'de 403). Düzenleme,
    silme, İletişim Tipleri ve Şirket İletişim Bilgileri ekranları yöneticide kalır.
  - **Talepte iletişim tercihi** (27.11.2026): yeni talep formunda "Sizinle nasıl iletişim kuralım?" (Telefon ile /
    Uzaktan bağlantı ile; isteğe bağlı) sorulur (`components/request-contact-picker`). Hangi tipin hangi yöntemde
    listeleneceği İletişim Tipleri'ndeki "Talepteki İletişim Yöntemi"dir. Yöntemlerin adı / simgesi tek yerdedir:
    `utils/request-contact-method.ts` (değerler API'deki `RequestContactMethod` ile aynı). Seçenekler
    `UserRequests/contact-options`'tan gelir: şirket kullanıcısına da açıktır, yalnız kendi şirketinin bilgilerini
    döner; yeni yazılan bilgi istenirse şirkete eklenir. Seçilen bilgi talebe kopyalanır, talep detayında Talep
    Bilgileri'nde görünür.
  - **Sistem durumları** (02.12.2026): talep akışının durumları (İşleme Alındı, Yanıt Bekliyor, Cevaplandı,
    Tamamlandı, İptal) her firmada `systemKey` taşır; Talep Durumları'nda kilit simgesiyle gösterilir, Sil ve Pasif
    seçeneği çıkmaz (API de reddeder: `REQUEST_STATUS_012`). Client'ta durum Id'si sabit yazılmaz.
  - **Yanıt hatırlatması / otomatik tamamlama** (28.11.2026): süreler durum bazında Talep Durumları'nda verilir
    ("Müşteriden yanıt gelmezse hatırlat", "… otomatik tamamla"; örn. Cevaplandı). Hatırlatmayı ve tamamlamayı API'nin
    arka plan işi yapar; client yalnız ayarı yazar ve gösterir. Talep detayında yöneticiye Hatırlatmalar paneli
    (`components/request-reminders-panel`, `UserRequests/{id}/reminders`) gönderilenleri ve sıradaki planı gösterir;
    sistemin yaptığı değişiklik geçmişte "Sistem" adıyla (`ReminderSent`, `AutoClosed`) yazar.
  - **Hata alanı** (28.11.2026): talep uygulamasının alt başlığıdır (örn. Raf Takip > Sipariş Toplama, Paketleme);
    Hata Alanları ekranında (`/admin/request-application-areas`, `RequestApplicationAreas`) uygulamaya bağlı tanımlanır.
    Yeni talep formunda uygulamadan sonra isteğe bağlı seçilir, talep listesi (`alan` query param) ve Excel buna göre
    süzülür / yazar. Seçim kuralı tek yerdedir: `utils/request-application-area.ts` (pasif alan yeni talepte
    listelenmez, talepte seçili olan korunur). Okuma ucu şirket kullanıcısına açık, yazma uçları yalnız yönetici.
    Yönetici yeni talep formunda listede olmayan alanı yerinde ekler (`components/request-area-quick-add`; yalnız ad,
    sıra uygulamanın sonu).
    Talep güncelleme ucu tüm alanları birlikte aldığı için `applicationAreaId` gönderilmezse alan silinir: güncelleme
    gövdesi kuran her yer (`assign`, talep detayı, Talep Düzenle) onu da gönderir.
  - **Talep kontrol listesi** (29.11.2026): talepte birden çok iş varsa her biri madde olur (`UserRequests/{id}/checklist`,
    `checklist/update|set-completed|delete/{itemId}`). Talep detayında yanıtların üstünde
    `components/request-checklist-panel`, yeni talep formunda "Kontrol Listesi" (taslağa da yazılır). Madde eklemeyi
    talebi gören herkes yapar (şirket kullanıcısı yalnız açık talepte), tamamlandı işaretini yalnız yönetici koyar;
    şirket kullanıcısı yalnız kendi eklediği, tamamlanmamış maddeyi düzenler / siler (API maddede `canEdit` döner).
    Sınırlar (500 karakter, 5 madde; 02.12.2026'da 50'den indirildi, daha fazla maddesi olan eski talepte maddeler
    durur, yenisi eklenmez) `utils/request-checklist.ts` ile API'deki `RequestChecklistPolicy`'de birlikte
    değişir. Madde işlemleri şimdilik bildirim (zil / mail) ve geçmiş kaydı üretmez.
  - **Mesaj aralığı** (29.11.2026): her mesaj bildirim (zil + e-posta) ürettiği için şirket kullanıcısı aynı talebe son
    mesajından 10 sn geçmeden yeni mesaj gönderemez (yönetici muaf; yeniden açma açıklaması sınırlanmaz). Sınırı API
    uygular (429, `USER_REQUEST_MESSAGE_001`); talep detayı Gönder düğmesini pasif yapıp geri sayım gösterir. Süre
    `utils/request-message-cooldown.ts` ile API'deki `RequestMessagePolicy`'de birlikte değişir.
  - **Müşteri hatırlatması** (03.12.2026, kullanıcı isteği): şirket kullanıcısı geciken talebini talep detayındaki
    "Hatırlat" ile destek ekibine hatırlatır (`components/request-remind-support`, `UserRequests/{id}/customer-reminder`;
    talebi üstlenene, yoksa sorumlulara e-posta + zil). Gecikme: önceliğin hedef süresi aşılmış; hedef süre yoksa 24
    saattir destek yanıtı bekliyor. Sınır talep başına günde 2'dir. Kuralın tamamı API'dedir (`CustomerReminderPolicy`),
    client sabit tutmaz. Destek ekibinin müşteriye giden yanıt hatırlatması (yukarıda) ayrıdır.
  - **Hazır yanıta bağlı durum** (30.11.2026): Hazır Yanıtlar'da yanıta isteğe bağlı talep durumu bağlanır
    (`CannedReplies.requestStatusId`). Talep detayında bu yanıt eklenip gönderilince (iç not değilse, talep zaten o
    durumda değilse) "Talep X durumuna çekilecektir" onayı sorulur; onaylanırsa durum sağ paneldeki hızlı değişiklikle
    (`saveQuickField`) değişir. Durumu API kendiliğinden değiştirmez. Hazır yanıt güncelleme ucu tüm alanları birlikte
    alır: `requestStatusId` gönderilmezse eşleştirme silinir.
  - **Şirket Talep Ayarları** (30.11.2026; `/admin/company-request-settings`, `CompanyRequestSettings`, yalnız
    yönetici): her şirketin talep açabileceği uygulamalar ve şirketin öncelik seviyesi (seviyeler aynı ekranda
    tanımlanır: ad + sıra, sırası küçük olan daha öncelikli; `components/company-priority-levels`). Yeni talep formu
    uygulamaları `CompanyRequestSettings/my-applications`'tan sınırlar (şirket kullanıcısına açık; yöneticiye tümü
    döner); tanımlı olmayan uygulamayı API 403 ile reddeder. Öncelikli şirketlerin açık talepleri yöneticinin
    listesinde üstte sıralanır (sırayı API verir), şirket adının yanında seviye görünür (`companyPriorityName` yalnız
    yöneticiye döner). Ayar güncelleme ucu tüm alanları birlikte alır: gönderilmeyen eşleştirme silinir.
    - **Günlük talep sınırı** (30.11.2026): aynı ekranda şirkete "Günlük Talep Sınırı" verilir (boş = sınırsız,
      `dailyRequestLimit`; güncelleme gövdesinde gönderilmezse sınır kalkar). Gün takvim günüdür (sunucu saatiyle 00:00),
      iptal edilenler dahil o gün açılan tüm talepler sayılır; yönetici sınıra takılmaz ama açtığı talep sayılır. Sınırı
      API uygular (429, `COMPANY_REQUEST_LIMIT_001`); talep açılınca toast'ta ve Anasayfa'da ("Bugün kalan talep
      hakkı" kartı, hak dolunca kırmızı) bugün kalan hak yazar (`CompanyRequestSettings/my-daily-quota`). Aralık (1–1000) `utils/daily-request-limit.ts` ile API'deki
      `DailyRequestLimitPolicy`'de birlikte değişir.
    - **İleri tarihli talep** (04.12.2026, kullanıcı isteği): günlük hakkı dolan müşteri yeni talep formunda tarih ve saat
      seçer (`components/request-schedule-picker`, kural `utils/request-schedule.ts` ile API'deki `RequestSchedulePolicy`'de
      birlikte değişir; en çok 60 gün). Talep o günün hakkından sayılır, o ana kadar yalnız açan görür (`isScheduled`), o an
      destek ekibine düşer ve bildirilir. Talebin günü her yerde `requestOpenedDate` ile okunur (`requestDate`; `createdDate`
      formun gönderildiği andır): liste, Anasayfa ve raporlar dahil.
  - **Taslaklar** (04.12.2026, kullanıcı isteği; `/admin/request-drafts`, `UserRequestDrafts`): gönderilmeden çıkılan yeni
    talep formu hesaba taslak olarak kaydedilir; herkes yalnız kendi taslağını görür, dosya eki saklanmaz. Yazılırken kopya
    tarayıcıdadır (`RequestDraftService`), form kapanınca ya da sayfadan çıkılınca Taslaklar'a geçer. "Yeni Talep" boş form
    açar; taslak "Devam Et" ile açılır (`/admin/user-requests?taslak=`), talep gönderilince silinir.
  - **Mesai Saatleri** (30.11.2026; `/admin/working-hours`, `WorkingHours`, yalnız yönetici): haftanın her günü açık /
    kapalı ve tek saat aralığı (bitiş dahil değil). Mesai kaydedilene kadar tanımsızdır ve bildirim yapılmaz. Mesai
    dışında müşteriye ilk çalışma saati bildirilir: yeni talep formunun üstünde, açık talebin detayında (kırmızı
    `.warning-note`), talep açılınca toast'ta (`WorkingHours/status`, şirket kullanıcısına açık; yöneticiye
    gösterilmez) ve "Talebiniz Alındı" e-postasında
    (API). Kural API'deki `WorkingHoursPolicy`'dedir (sunucu saati); client metinleri `utils/working-hours.ts`'tedir.
    Resmî tatiller tanımlı değildir.
  - **Görüldü, yazıyor, mesaj düzenleme** (30.11.2026): talep detayında mesajı gönderen tarafa "Gönderildi / Görüldü"
    gösterilir (`isRead`, `readDate`; karşı taraf okuyunca SignalR `RequestMessagesRead`). "Yazıyor" bilgisi kayda
    geçmez: `utils/request-typing.ts` (süreler tek yerde) → hub `SendTyping` → `RequestTyping`; iç not yazılırken
    gönderilmez. Mesajı yalnız yönetici ve yalnız tamamlanmamış talepte düzenler (`UserRequests/messages/{id}/update`;
    tamamlanan talepte düğme gizlenir, API 400 döner: `USER_REQUEST_MESSAGE_004`); mesajda "Düzenlendi" ve
    zamanı herkese, düzenleyenin adı yalnız yöneticiye görünür (`RequestMessageUpdated`). Düzenleme bildirim üretmez.
  - **Toplu durum değiştirme** (30.11.2026): Destek Taleplerim'de (`/admin/user-requests`) yönetici sayfadaki talepleri
    seçip durumlarını birlikte değiştirir. API'de toplu uç yoktur: `UserRequestsService.setStatus` her talebi yeniden
    okuyup güncelleme ucuyla sırayla değiştirir (talep detayındaki hızlı durum değişikliğiyle aynı; her talep ayrı
    geçmiş / bildirim üretir). Seçim yalnız ekrandaki sayfanın talepleridir.
    - **Toplu bilgilendirme maili** (01.12.2026): aynı seçimle "Bilgilendirme Maili" talep sahiplerine talebin güncel
      durumunu ve destek ekibinin son yanıtını e-postayla yeniden bildirir (örn. Cevaplandı'da bekleyenlere). Her talep
      için `UserRequests/{id}/notify-status` çağrılır (`UserRequestsService.sendStatusInfo`; yalnız yönetici); durum
      değişmez, geçmişe `StatusInfoSent` yazılır. Talep sahibinin adresi yoksa uç `mailQueued: false` döner.
  - **Şirket adına talep** (01.12.2026): yönetici yeni talep formunda "Şirket" seçerek başka şirket adına talep açar
    (`CreateUserRequestRequest.targetCompanyId`, with-files'ta da; iletişim seçenekleri
    `UserRequests/contact-options?targetCompanyId=`). Talep o şirketin talebi olur, şirketin kullanıcıları görür;
    talep sahibi açan yöneticidir (kullanıcı isteği), bu yüzden yanıt bildirimleri müşteriye gitmez. API şirket
    kullanıcısından gelen `targetCompanyId`'yi yok sayar. Alan adı bilerek `companyId` değildir (bkz. "Formlarda
    companyId / userId Kullanma").
  - **Kullanıcı etiketleri** (01.12.2026; `/admin/user-labels`, `UserLabels`, yalnız yönetici): Firma Sahibi, Depocu
    vb.; bir kullanıcıya birden çok etiket, yetkiyi etkilemez. Kullanıcıya Şirketler > şirket detayı > Kullanıcılar
    penceresinden atanır (`UserLabels/user/{userId}`: listenin tamamı birlikte gider). Etiketler yalnız yöneticiye
    döner: kullanıcı listesinde `labels`, talep detayında `userLabels` (talep sahibinin adının altında).
  - **Bildirim e-postası yalnız doğrulanmış adrese** (01.12.2026): API, e-postasını doğrulamamış şirket kullanıcısına
    talep bildirim maili göndermez (zil gider); destek yöneticileri muaftır. Kayıt daveti, doğrulama kodu ve e-posta onay maili bu kuraldan etkilenmez.
  - **Telefon bildirimleri** (04.12.2026, kullanıcı isteği): Web Push; uygulama kapalıyken de gelir, mağaza uygulaması yoktur.
    Profilim'deki `components/push-notification-card` bu cihazda açar / kapatır / dener (`PushNotificationsService`,
    `PushNotifications`). Kime ne gideceği zille aynıdır (API). Bildirimi `public/push-sw.js` gösterir; `fetch` dinlemez,
    sayfa önbelleğe alınmaz (eklenmez: yayından sonra eski sürüm kalır). iPhone'da yalnız ana ekrana eklenen uygulamada
    çalışır (`public/manifest.json`, simgeler `public/app-icon-*.png`; logo değişince yeniden üretilir). Cihaz oturuma
    bağlıdır: çıkışta, şifre değişince ve oturum bitince gitmez; ana yerleşim açılınca `sync()` yeniden bağlar. Mesai dışında
    destek ekibine gidip gitmeyeceği Firma Ayarları > Mesai Dışı Bildirimler'dedir (e-posta seçeneğiyle aynı kart).
    - Bildirimler bu cihazda açık değilse Anasayfa'da günde bir kez pencere açılır (`components/push-notification-prompt`;
      izni reddedene ve desteklemeyen tarayıcıda açılmaz), diğer pencerelerden sonra (`pushPromptReady`). İçeriği karttakiyle
      ortaktır: `components/push-notification-setup`.
  - **E-postayla gelen yanıt** (02.12.2026, kullanıcı isteği): müşteri talep bildirim mailini "Yanıtla" ile cevaplayınca
    yanıt talebe mesaj olarak düşer. İşi API yapar (API `CLAUDE.md` → "E-postayla gelen müşteri yanıtı"): talep
    sahibine giden mailin konusunda "[#kod]" yazar, arka plan işi varsayılan mail hesabının gelen kutusunu (IMAP)
    dakikada bir okur. Client'ta yalnız iki yer vardır: Mail Ayarları'ndaki "Gelen Yanıtlar" (aç / kapa, IMAP sunucusu /
    portu, son kontrol ve son hata; tahmin `utils/mail-inbound.ts`, API'deki `DeriveImapAddress` ile birlikte değişir)
    ve talep detayında mesajın altında "E-posta ile" (`isFromEmail`). Yalnız talep şirketinin kullanıcısının yanıtı
    eklenir; tamamlanmış talep yeniden açılır, iptal edilmişe eklenmez (gönderene API "yeni talep açın" maili atar;
    maildeki düğme yeni talep formunu `NEW_REQUEST_QUERY` parametreleriyle dolu açar, adlar API'yle birlikte değişir).
    - Mail Ayarları penceresinde "Bağlantıyı Dene" formdaki bilgilerle (kaydetmeden) posta kutusuna bağlanır
      (`MailSettings/test-inbound`; mail okunmaz). Sayfa başlığındaki "Gelen Yanıtlar" düğmesi işlenen yanıt maillerini
      listeler (`views/admin/mail-settings/inbound-mails-modal`, `MailSettings/inbound-mails`; varsayılan süzgeç
      "Yalnız eklenmeyenler", nedeni Sonuç kolonunda). Sonuç etiketleri `utils/mail-inbound.ts`'tedir, API'deki
      `InboundMailResults` ile birlikte değişir.
  - **Profilde şifre değiştirme** (02.12.2026): profil sayfasındaki "Şifre" sekmesinde
    (`views/apps/users/profile/components/change-password`) kullanıcı mevcut + yeni şifreyle kendi şifresini değiştirir
    (`Users/change-password`; kullanıcı token'dan alınır). Mevcut şifre hatalıysa API 400 döner
    (`USER_012`; 401 değil, çünkü client 401'de oturumu kapatır).
    - **Şifre kuralı her yerde aynıdır** (02.12.2026, kullanıcı kararı): 8–128 karakter, en az bir büyük harf, bir küçük
      harf ve bir rakam. Kural `utils/password-policy.ts` (`describeNewPasswordError`, form altında
      `components/password-strength-bar` kural listesi) ile API'deki `PasswordPolicy`'de birlikte değişir; kayıt, firma
      kaydı, kullanıcı ekleme, şifre değiştirme / sıfırlama formlarının hepsi bunu kullanır.
    - **Şifre değişince diğer oturumlar kapanır:** API kullanıcının tüm oturumlarını siler; diğer cihazların token'ı
      401 alır, yenileme de geçmez → giriş sayfası. Şifreyi değiştiren cihaz açık kalır: uç yeni token ve yeni oturum
      döner, `UserService.changePassword` onu hemen kaydeder (kaydedilmezse sonraki yenileme 401 olur).
    - **Şifremi Unuttum** (`/auth/reset-pw`, giriş gerekmez): e-posta → 6 haneli kod (`Auth/forgot-password`; adres
      kayıtlı değilse de başarılı döner, metinler "kayıtlıysa" der) → kod + yeni şifre (`Auth/reset-password`). Sayfa
      giriş sayfasının stillerini kullanır (`sign-in.scss` + `reset-pw.scss`).
    - **Yöneticinin şifre sıfırlaması:** Şirketler > şirket detayı > Kullanıcılar satır menüsünde "Şifre Sıfırla"
      (`components/user-password-reset-modal`, `Users/{id}/reset-password`, yalnız yönetici). Şifre e-postayla gitmez,
      yönetici iletir; kullanıcının oturumları kapanır. Yönetici kendi satırında bu öğeyi görmez (profilini kullanır).
  - **Giriş adımları** (02.12.2026, kullanıcı kararı): şifresi kurala uymayan kullanıcı girişte yeni şifre belirler
    (403 `AUTH_006`; aynı `Auth/login` isteği `newPassword` eklenerek tekrarlanır; adım ve hata kodu
    `utils/login-steps.ts`'tedir). Kayıt (müşteri, firma, davet) token vermez: giriş sayfasına
    `history.state.registeredEmail` ile geçilir.
    - **Girişte e-posta doğrulaması yoktur** (02.12.2026, kullanıcı isteği: şirketlerin girdiği adreslerin çoğu gerçek
      posta kutusu değil, kod boşa gidiyordu). Aynı gün eklenen kod adımı (`AUTH_005`, `mailCode`) kaldırıldı; yeniden
      eklenmez, gerekiyorsa önce kullanıcıya sorulur. Doğrulanmamış adrese yine bildirim e-postası gitmez (yukarıda).
  - **Müşteri kaydı ve firma kaydı ayrıdır** (02.12.2026, kullanıcı isteği): `/auth/sign-up` müşteri kaydıdır
    (`Auth/register`; kullanıcının şirketi açılır, "Destek Alanı" rolü). `/auth/firm-sign-up` firma kaydıdır
    (`views/auth/basic/firm-sign-up`, oturumsuz `FirmSignup`): yeni abone firma, firmanın kendi şirketi ve "Destek Alanı
    Yönetici" rolünde ilk kullanıcı açılır, API firmanın başlangıç kayıtlarını (durumlar, öncelikler, Destek Asistanı)
    yazar. Tuzak alan (`website`), IP başına saatte 3 / platformda saatte 30 kayıt sınırı API'dedir; alan sınırları
    `utils/firm-signup.ts` ile API'deki `FirmSignupPolicy`'de birlikte değişir. Yeni firma Ücretsiz planla açılır (`FIRM_SIGNUP_PLAN_KEY`, API'deki `TenantPlanPolicy.SignupPlanKey` ile birlikte değişir); formun üstünde bu plan ve sitede açıklanan sınırları yazar (`SiteContent/plans`; plan sitede yoksa ya da okunamazsa not çıkmaz). Ücretli plana geçişi platform yöneticisi Abone Firmalar'dan yapar (ödeme havale); fiyat sayfasındaki plan düğmeleri hâlâ iletişim formuna gider (kayda çevirmek kullanıcı kararıdır, bkz. "Çağrı düğmeleri").
    - **Müşteri kaydı bağlantısı gizlidir** (02.12.2026, kullanıcı isteği): giriş ve firma kaydı sayfalarında
      `/auth/sign-up`'a bağlantı yoktur; müşteri davetle gelir. Sayfa ve `Auth/register` ucu kapatılmadı, adresi bilen
      yine kayıt olur. Bağlantıyı geri koymak kullanıcı kararıdır.
  - **Kurulum sihirbazı** (02.12.2026, kullanıcı isteği; `/admin/onboarding`, menüde gizli kayıt + yalnız firma
    yöneticisi): yeni firmanın talep durumları, uygulama / kategorileri, iletişim sorusu ve mesai saatleri. Adımlar var
    olan uçlarla hemen kaydedilir (`utils/onboarding.ts`: adımlar, kategori önerileri, hazır mesai seçenekleri).
    Bitince ya da "Sonra tamamlarım"da `TenantSettings/onboarding/complete`; bitmemişse Anasayfa hatırlatır ve oturum
    başına bir kez sihirbaza götürür (`sessionStorage`). Firma kaydından önce açılmış firmalar kurulmuş sayılır.
  - **Firma Ayarları** (02.12.2026; `/admin/firm-settings`, `TenantSettings`, yalnız firma yöneticisi): firmanın kendi
    ayarları. Şimdilik talep formundaki iletişim sorusunda Telefon / Uzaktan bağlantı ayrı ayrı açılır / kapanır;
    kapatılan yöntem `UserRequests/contact-options`'ta hiç dönmez (picker değişmeden gizler), kapalı yöntemle gelen
    talebi API reddeder (400 `COMPANY_CONTACT_007`). İkisi de kapalıysa soru sorulmaz.
    - **Dil ve saat dilimi** (02.12.2026, A8; `views/admin/firm-settings/locale-card`, `TenantSettings/locale`): firmanın varsayılan dili (dil seçmemiş kullanıcılar ve onlara giden e-postalar) ve saat
      dilimi (IANA adı; liste tarayıcıdan, `utils/time-zones.ts`). Mesai, günlük talep sınırının günü, raporların
      günleri ve zamanlı görev saati API'de firmanın saat dilimine göredir. API zamanları farkıyla (`+03:00`) yazar;
      ekranda her kullanıcı saatleri kendi cihazının saatiyle görür (`DatePipe` / `new Date()` yeterli). Tarih
      metninden elle saat kesilmez (`.slice(11, 16)` vb.); yalnız gün gereken yerde ilk 10 karakter sunucunun günüdür.
      Tarayıcıda hesaplanan raporlar (Raporlar grubu) henüz tarayıcının saatiyle gün / mesai hesaplar.
    - **Mesai dışında e-posta** (04.12.2026, kullanıcı isteği; `views/admin/firm-settings/mail-card`,
      `TenantSettings/notifications`): kapatılırsa mesai dışında destek ekibine (yönetici, temsilci) talep e-postası
      gitmez, sonradan da gönderilmez; zil gider, müşteri e-postaları değişmez. Varsayılan açık. Kuralı API uygular; mesai
      tanımlı değilse etkisi yoktur.
  - **Plan sınırları** (02.12.2026, A9): firmanın planı API'de `Tenants.PlanId`'dir (yeni firma kaydı Ücretsiz, ürün
    sahibinin firması Sınırsız; planı Platform Yöneticisi Abone Firmalar'dan verir). Planın sınırlarını (destek
    personeli, müşteri şirketi, talep eki depolama GB; boş = uygulanmaz, 0 = sınırsız) API uygular (403
    `PLAN_LIMIT_001`–`004`): yalnız yeni kayıtta ve engel kaldırılırken; sınırı aşan var olan kayıt silinmez. Personel =
    engellenmemiş yönetici / temsilci (Destek Asistanı sayılmaz), müşteri = firmanın kendi şirketi dışındaki
    engellenmemiş şirketler. Firma Ayarları'nda "Plan ve Kullanım" kartı (`TenantSettings/plan`,
    `components/plan-usage`; gösterim kuralı `utils/tenant-plan.ts`) salt okunurdur.
  - **Abone Firmalar** (02.12.2026, A11; `/admin/platform/firms`, `PlatformTenants`, yalnız `Platform Yöneticisi`):
    firmalar plan, kullanım, talep sayısı ve yönetici e-postasıyla listelenir; plan ve dönem sonu (bilgi amaçlı)
    değiştirilir, firma engellenir / açılır. Sınırsız plan yalnız sahibin firmasına verilir, sahibin firması
    engellenemez (API de reddeder). Menü kaydı API reposunda `Sql/DestekAlani_AboneFirmalar_Menu_2026-12-02.sql`.
  - **Müşterilerim** (02.12.2026, kullanıcı kararı): eski Şirketler ekranı (`views/admin/companies`, adres
    değişmedi) "Müşterilerim" adıyla Destek Merkezi'ndedir. Kullanıcı, açık talep, son talep kolonları ve Anasayfa'daki
    "Müşteri sayısı" kartı (yalnız `isFirmAdmin`) `CustomerSummary` ucundan gelir (yalnız firma yöneticisi). İçinde
    destek personeli olan şirket firmanın kendi şirketidir: sayılmaz, listede "Kendi firmanız" yazar.
  - **Müşteri daveti** (02.12.2026, A6): şirket detayı > Kullanıcılar'daki Davetler paneli
    (`components/company-invitations`) davet gönderir (`Auth/send-register-invitation`: ad, soyad, e-posta), listeler,
    yeniden gönderir, iptal eder (`RegisterInvitations`; servis `RegisterInvitationService`). Firma yöneticisi her
    şirkette, şirket kullanıcısı kendi şirketinde kullanır (yetkiyi API verir). Davet edilen e-postadaki
    `/auth/invite?kod=…` sayfasında (`views/auth/basic/invite`, oturumsuz) adını ve şifresini yazar; kayıt token vermez,
    giriş sayfasına `history.state.registeredEmail` ile geçilir; adresi doğrulanmış sayılır. Token adreste değil
    istek gövdesinde gider (`Auth/invitation-preview`). E-posta gidemezse yanıtta `mailSent: false` (uyarı toast'ı).
  - **Kısa talep bağlantısı** (02.12.2026, kullanıcı isteği): "Bağlantıyı Kopyala" `/t/{kod}` verir
    (`utils/request-short-link.ts` → `requestShareUrl`; kod yoksa uzun adres). Kod talepte rastgele 8 karakterdir
    (`shortCode`, API `UserRequestShortCode`; sıralı talep no kullanılmaz, önizleme taranamasın). `/t/:code`
    (`views/short-link`, `signedInGuard`) `UserRequestLinks/{kod}` ile talebi bulup detaya geçer; WhatsApp vb.
    önizlemesi `web.config`'teki "Kisa Talep Link Onizleme" kuralıyla API'nin `LinkPreview/t/{kod}` ucundan gelir.
  - **Süreli önizleme bağlantısı** (03.12.2026, kullanıcı isteği): destek personeli talep için süreli bağlantı açar
    (talep detayı ve liste satır menüsü → "Önizleme Bağlantısı", `components/request-share-modal`,
    `UserRequestShareLinks`); `/p/{kod}`'u açan kişi (`views/shared-request`, oturumsuz `SharedRequests`) talebi, yanıtları
    ve ekleri giriş yapmadan okur, yazamaz. İç not, gizlenen mesaj ve iletişim bilgisi dönmez. Kod yalnız açılırken
    görünür (API özetini saklar). Süreler `utils/request-share-link.ts` ile API'deki `RequestShareLinkPolicy`'de
    birlikte değişir. Giriş isteyen `/t/{kod}` ayrıdır, değişmedi. Sayfa kalan süreyi geri sayar ve "Giriş Yap" verir:
    Destek Taleplerim talep numarası aranmış açılır (`q`, `durum`; `LIST_QUERY` ile birlikte değişir).
  - **Taleplerinizde ne değişti / bekleyen değerlendirmeler** (04.12.2026, kullanıcı isteği; Anasayfa, yalnız şirket
    kullanıcısı, yalnız kendi açtığı talepler): `components/request-status-changes` karşılama ekranından sonra durumu
    değişen talepleri gösterir. Girişten sonra bir kez (oturum açık kaldıysa günde bir) sorulur
    (`utils/request-status-changes.ts`), her Anasayfa açılışında istek atılmaz; düğmesi son 7 günü ister. Son bakılan an
    hesapta tutulur (`UserRequests/my-status-changes`, `/seen`), kural API'dedir (`RequestStatusChangePolicy`). Puanlanmamış
    tamamlanan talepler (30 gün, `requestsAwaitingRating`) Anasayfa'da listelenir. Değerlendirme penceresi ortaktır:
    `components/request-rating-modal`.
  - **Geliştirici API'si** (03.12.2026, kullanıcı isteği; "entegrasyon yeniden eklenmez" kuralının istisnası): firmalar
    taleplerini key + secret ile kendi sistemlerine çeker ve yanıtlar (`api/public/v1/requests`; talep açma yoktur).
    API Anahtarları (`/admin/api-keys`, `ApiKeys`): firma yöneticisi tüm şirketler ya da tek müşteri şirketi için, şirket
    kullanıcısı yalnız kendi şirketi için anahtar açar; temsilci açamaz. Anahtar bir kullanıcı adına çalışır, secret
    yalnız açılınca görünür. API Dokümanı (`/admin/api-docs`) metinlerini `utils/api-docs.ts`'ten alır; API'deki
    `PublicRequestsController` / `PublicApiDtos` ile birlikte değişir.
    - **İstek sınırı ve kullanım raporu** (03.12.2026, kullanıcı isteği): dakikalık / günlük sınırı firma yöneticisi API
      Anahtarları satır menüsünden değiştirir; şirketin tüm anahtarları paylaşır. Değerler `utils/api-key.ts` ile API'deki
      `ApiLimitPolicy`'de birlikte değişir. API > API Kullanımı (`views/admin/reports/api-usage-report`,
      `ApiUsage`) talep raporlarından ayrıdır: talepleri değil anahtarların günlük istek sayılarını okur.
  - **Hazır yanıt sırası** (03.12.2026): Hazır Yanıtlar'daki "Sırala" (`components/canned-reply-sort-modal`) sürükleyerek
    ya da oklarla sıralar; kaydetme listenin tamamını yazar (`CannedReplies/reorder`). Talep detayı aynı sırayla listeler.
  - **Giriş ve oturum** (02.12.2026, A12): erişim token'ı 30 dk'dır; oturum cihaz başına API'de tutulur
    (`UserSessions`; 14 gün kullanılmazsa, her durumda 90 günde biter). Token'ı yalnız `AuthSessionService` yeniler
    (`Auth/refresh-token`, aynı anda tek istek; yenileme token'ı her çağrıda değişir, yanıttaki iki token birlikte
    kaydedilir). `authInterceptor` süresi dolmuş token'ı istekten önce yeniler, 401'de bir kez yenileyip yeniden dener;
    yenileme de geçmezse oturumu kapatıp giriş sayfasına gider. 401'de oturumu kapatan tek yer orasıdır
    (`httpErrorInterceptor` kapatmaz). Guard'lar ve SignalR (`accessTokenFactory`) token'ı
    `getValidAccessToken()` ile alır: `localStorage`'daki token doğrudan okunup gönderilmez. Çıkış
    (`UserService.logout` → `endSession`, `Auth/logout`) yalnız o cihazın oturumunu kapatır.
    - Hatalı şifrede 5 denemeden sonra hesap 15 dk kilitlenir (429 `AUTH_007`), giriş uçlarında IP başına dakikada 20
      istek sınırı vardır (429 `RATE_LIMIT_001`); sayfalar API'nin mesajını gösterir. Kurallar API'dedir (API
      `CLAUDE.md` → "Giriş güvenliği").
  - **İki dil (TR / EN)** (02.12.2026, A7): arayüz Türkçe ve İngilizcedir. Dil sayfa açılırken bir kez belirlenir
    (`core/i18n/language.ts`: cihazda seçilen dil `da_lang`, yoksa tarayıcının dili; Türkçe değilse İngilizce) ve
    sayfa açıkken değişmez: dil seçici (`components/language-switcher`; üst çubuk, giriş sayfaları, tanıtım sitesi)
    seçimi cihaza ve hesaba (`Users/language`) yazıp sayfayı yeniden yükler. Girişte cihazda seçim yoksa hesabın dili
    (`AuthResponse.language`, boşsa firmanın varsayılanı) benimsenir. İngilizce sözlük ayrı JS parçasıdır (`main.ts`
    yükler); Türkçe kullanan indirmez.
    - **Ekranda görünen her metin çevrilir:** şablonda `{{ 'Kaydet' | t }}`, öznitelikte `[placeholder]="'Ara...' | t"`,
      değişkenle `{{ 'Talep {no} açıldı' | t: { no: item.requestNo } }}`; TS'te `t('Kaydet')` (`@core/i18n/translate`;
      toast, onay metni, Excel başlığı dahil). Bileşen `TranslatePipe`'ı (`@core/i18n/translate.pipe`) import eder.
      Anahtar Türkçe metnin kendisidir, İngilizcesi `src/app/i18n/en/<alan>.ts`'tedir (ortak düğme / durum
      `common.ts`, menü adları `menu.ts`; yeni dosya `index.ts`'e eklenir, aynı anahtar iki dosyada olmaz). Sözlükte
      olmayan metin Türkçe görünür.
    - Cümle parçalara bölünüp birleştirilmez (İngilizcede sıra değişir): değişkenli tek metin yazılır. Modül yüklenirken
      çalışan sabitlere (`const X = [{ label: 'Aç' }]`) `t()` yazılmaz, dil o an belli değildir: metin kullanıldığı yerde
      çevrilir (`{{ x.label | t }}` ya da fonksiyonun içinde `t(x.label)`).
    - Firmanın girdiği veri (durum, uygulama, kategori, öncelik adı, hazır yanıt, şirket adı) çevrilmez. Menü adları
      API'den Türkçe gelir, `app-menu` sözlükten çevirir: yeni menünün adı `i18n/en/menu.ts`'e de yazılır.
    - Tarih / sayı biçimi dile uyar: `DatePipe` / `DecimalPipe` `LOCALE_ID`'den ('tr' / 'en-GB'), kodda
      `toLocaleString(appLocale())`; sabit `'tr-TR'` yazılmaz.
    - API hata mesajlarını seçili dilde verir (`languageInterceptor` → `Accept-Language`); client yeniden çevirmez.
      E-postalar alıcının dilindedir (hesabındaki dil, yoksa firmanın varsayılanı), üstlerinde firmanın adı yazar, tarihleri firmanın saatiyledir (API → `MailLocale`).
    - Denetim: `node tools/i18n/check.js` İngilizcesi eksik ve iki dosyada birden olan metinleri listeler (eksik varsa
      çıkış kodu 1); `node tools/i18n/check.js <klasör> --untranslated` `| t` ile sarılmamış görünen Türkçe şablon
      metinlerini yaklaşık listeler.
  - **Karşılama ekranı / ekran koruyucu** (02.12.2026, kullanıcı isteği): siyah zeminli marka ekranı
    (`components/brand-showcase`; Boğaziçi Soft adı) girişten sonra Anasayfa'da günde bir kez karşılama olarak
    (`components/welcome-splash`), ekran 5 dk hareketsiz kalınca her sayfada ekran koruyucu olarak
    (`components/idle-screensaver`, ana yerleşimde; hareketsizliği `IdleService` izler) açılır. Süreler
    `utils/brand-showcase.ts`'tedir, stiller `assets/scss/pages/_brand-showcase.scss`. "Ürünlerimiz" alanı kullanıcı
    isteğiyle kaldırıldı, yeniden eklenmez. Bu ekran bilerek siyah / beyazdır; "Tasarım"daki gri zemin kuralı
    uygulanmaz.
  - **Tanıtım sitesi** (02.12.2026, kullanıcı isteği; `views/site`, oturumsuz): ürünü tanıtan, arama motoruna dönük
    sayfalar: `/home` (eski siyah landing `views/landing` kaldırıldı), `/ozellikler`, `/nasil-calisir`,
    `/fiyatlandirma`, `/iletisim`, `/hakkimizda`, `/guvenlik`, `/sss`, `/yenilikler`, `/cozumler(/:slug)`,
    `/karsilastirma(/:slug)`, `/rehber(/:slug)`, `/yasal/:slug`. Rotalar `views/site/site.route.ts`'tedir (`SiteLayout`
    altında, `data.site`); guard yoktur, menü kaydı / rol eşleşmesi gerekmez.
    - **Metinler tek yerdedir:** `views/site/content/*.content.ts` (özellikler, SSS, çözümler, karşılaştırmalar,
      rehber yazıları, yenilikler, menü / alt bilgi). Yeni çözüm, karşılaştırma ya da rehber yazısı içerik dosyasına
      eklenir (sayfa kodu değişmez) ve `public/sitemap.xml`'e yazılır. Planlar ile Hakkımızda, Güvenlik ve yasal sayfa
      metinleri koda değil veritabanına yazılır (aşağıda).
    - **Veritabanındaki içerik** (02.12.2026, kullanıcı isteği; Sistem Yönetimi > Tanıtım Sitesi `/admin/site-content`,
      `views/admin/site-content`, yalnız `Platform Yöneticisi`): planlar / fiyatlar / sınırlar (Fiyatlandırma ve
      anasayfadaki plan özeti), Hakkımızda, Güvenlik ve yasal sayfaların metinleri, iletişim formunun alıcıları. Site
      oturumsuz `SiteContent/plans`, `pages/{anahtar}`, `legal-links`'ten okur (API 5 dk önbellekler, ekrandan
      kaydedince temizlenir); yönetim uçları `SiteContent/admin/...`. Model `core/models/site-content`, servis
      `SiteContentService`, kurallar `utils/site-content.ts` (API'deki `SiteContentPolicy` ile birlikte değişir).
      - Planlar sabittir (`ucretsiz`, `standart`, `profesyonel`, `sinirsiz`; anahtarlar firmanın planı işinde de
        kullanılır, değiştirilmez): ad, fiyat, madde, sınır ve "sitede göster" düzenlenir, yeni plan eklenmez. Sınırsız
        satılmaz, sitede gösterilemez (API reddeder). Fiyat / sınır boşsa açıklanmamıştır (sayfa "Fiyat açıklanacak"
        der, karşılaştırma tablosu çizilmez); sınırda 0 = sınırsız. Fiyat rakamı koda yazılmaz; para birimi dolardır
        (04.12.2026, kullanıcı isteği; tek yer `utils/site-content.ts` → `PLAN_CURRENCY`).
      - Her metin Türkçe ve İngilizce ayrı alandadır; İngilizcesi boşsa Türkçesi gösterilir (`pickLanguage`). Bu
        metinler sözlükten çevrilmez.
      - Sayfa metni düz yazıdır, `[innerHTML]` ile basılmaz: `## başlık`, `### alt başlık`, `- madde`, boş satır yeni
        paragraf, `**kalın**`, `[metin](/adres)` (site içi bağlantı; `https://` ve `mailto:` dışarı açılır, başka hedef
        düz metin kalır), `{urun}` ürün adı, `{firma}` geliştiren firma. Çözümleyen `utils/site-markup.ts`, çizen
        `components/site-markup`, sayfa çerçevesi `components/site-text-page`.
      - Yayında olmayan metnin sayfası "hazırlanıyor" notuyla açılır ve `noindex`'tir; yasal sayfa yalnız yayındaysa
        alt bilgide ve Güvenlik'te listelenir, bilinmeyen `/yasal/:slug` 404'tür. Sitemap statiktir: yasal sayfa yayına
        alınınca `public/sitemap.xml`'e de yazılır (client yayını gerekir).
      - Sayfalar tarayıcıda çizildiği için metin değişikliği yayın gerektirmez. Prerender açılırsa metinler build anında
        donar, ekrandan yapılan değişiklik yeni build'e kadar görünmez; bu yüzden şimdilik prerender yoktur.
    - **Yalnız üründe çalışan özellik yazılır;** müşteri sayısı, logo, yorum, sertifika, fiyat ya da plan içeriği
      uydurulmaz. Tek logo kaynağı "Bizi kullanan firmalar" şerididir (`components/site-references`, oturumsuz
      `SiteReferences`): sahip firmanın Müşterilerim'de "Tanıtım sitesinde göster" işaretlediği gerçek şirketler (izin
      alınarak); liste boşsa şerit çizilmez. Fiyatlar ve plan sınırları kararlaşana kadar Tanıtım Sitesi ekranında boş
      bırakılır (sayfa "Fiyat açıklanacak" der). Ürün ekranları gerçek ekran görüntüsü değil, örnek verili çizimdir (`components/site-mock`).
      `/yenilikler` elle seçilir (`updates.content.ts`); yalnız yöneticiye açık Sürüm Notları'ndan beslenmez.
    - **Karşılaştırma sayfalarında rakip ürün / marka adı yazılmaz** (Ticari Reklam ve Haksız Ticari Uygulamalar
      Yönetmeliği md. 8: karşılaştırmalı reklamda rakibin adı, markası, logosu kullanılamaz). Karşılaştırma yöntem /
      tür bazındadır: e-posta kutusu, mesaj grupları ve Excel, yurt dışı kaynaklı yazılımlar, çok kanallı platformlar.
    - **Çağrı düğmeleri** `site-nav.content.ts`'teki `SITE_PRIMARY_CTA`'dan gelir (04.12.2026, kullanıcı isteği:
      "Demo İsteyin" yerine "Ücretsiz Kayıt Olun", `/auth/firm-sign-up`; dar başlıkta `shortLabel`). Fiyat sayfasının
      plan düğmeleri iletişim formunda kalır. İletişim formu oturumsuz `SiteContact` ucuna gider, mesaj destek
      ekibine e-postayla düşer (API: tuzak alan, adres başına bekleme, saatlik tavan). Alıcılar Tanıtım Sitesi >
      Ayarlar'dadır; boşsa API'nin `SiteContact:Recipients` ayarına, o da boşsa platform yöneticilerine gider. Sınırlar
      ve konular `utils/site-contact.ts` ile API'deki `SiteContactPolicy`'de birlikte değişir.
    - **Kayıt pencereleri ve telefon** (04.12.2026, kullanıcı isteği): yalnız `/home`'da, oturumu kapalı ziyaretçiye
      (`components/site-signup-popup`): biri 10 sn sonra, diğeri fare sayfadan çıkarken; her biri günde bir kez. Metin ve
      süreler `signup-popups.content.ts`'tedir. Telefonda sayfayı kilitlemez (alttan açılır). Sitedeki telefon numarası tek
      yerdedir: `utils/site-contact.ts` → `SITE_PHONE` (pencereler, İletişim, alt bilgi).
    - **SEO:** her tanıtım sayfası kurucusunda `SeoService.apply` ile başlık, açıklama, canonical, Open Graph ve
      (varsa) JSON-LD yazar; panel, auth ve hata sayfalarında `App`, `SeoService.reset` ile `noindex` basar. Alan adı
      üç yerde sabittir, birlikte değişir: `public/robots.txt`, `public/sitemap.xml`, `index.html`'deki `og:image`
      (`assets/images/site/og-cover.png`; üzerinde ürün adı yazar, ad değişince yeniden çizilir). Sayfalar tarayıcıda
      çizilir (prerender yok): JavaScript çalıştırmayan uygulamalar yalnız `index.html`'deki varsayılan etiketleri
      görür.
    - Yasal sayfalar (Kullanım Koşulları, Gizlilik, KVKK, Çerez) metni girilip yayına alınana kadar alt bilgide ve
      sitemap'te görünmez, `noindex` açılır. Metin kullanıcıdan gelir, tahminle yazılmaz.
    - Stiller `assets/scss/pages/_site.scss`'tedir (`.site` altında, `s-` / `m-` önekli; açık gri zemin, tek vurgu
      rengi, koyu zemin yalnız sayfa sonu çağrı bandında ve alt bilgide). Dosya `app.scss`'e yeni import ile eklenince
      açık `ng serve` yakalamayabilir: `app.scss` yeniden kaydedilir.
  - **Talep bağlantısı önizlemesi** (01.12.2026): talep linki (`/admin/user-requests/:id`) WhatsApp, Telegram vb.'de
    paylaşılınca önizlemede talep no, konu, şirket, durum, açıklamanın başı ve talepteki ilk resim görünür. Bu
    uygulamalar JavaScript çalıştırmadığı için bilgiyi Angular değil API verir: `src/app/web.config`'teki
    "Talep Link Onizleme" kuralı yalnız bu uygulamaların isteğini (User-Agent) aynı adreste API'nin
    `LinkPreview/user-requests/{id}` ucuna iletir (oturumsuz; linki bilen herkes önizlemeyi görür, kullanıcı kararı).
    İletme IIS ARR'nin proxy'siyle yapılır (Rewrite); Redirect kullanılmaz, çünkü sunucudaki ARR yönlendirme adresinin
    alan adını destek.raftakip.com'a çeviriyor (giden-yanıt kuralı da düzeltmiyor). Client'ta bu iş için kod yoktur.
  - **Tüm Talepler sayfası kaldırıldı** (01.12.2026, kullanıcı isteği): `/admin/user-requests/all` Destek
    Taleplerim'e yönlenir; "Bana Düşenler" listesi de kalktı (sorumlulara zil + e-posta gitmeye devam eder). Sayfa ve
    liste yeniden eklenmez; gerekiyorsa önce kullanıcıya sorulur.
  - **Otomatik Görevler / Agent hesabı** (01.12.2026; `/admin/agent-tasks`, `SupportAgent`, yalnız yönetici): "Destek
    Asistanı" zamanlı görevlerin hesabıdır (giriş yapılamaz, rolü yoktur; API'de `SupportAgentDefaults`). Görevleri
    API'nin arka plan işi yapar, client yalnız ayarı yazar ve her görev ayrı kaydedilir: yeni talebe bilgi mesajı
    (açıldığı durumda yanıtsız bekleyen talebe N dakika sonra Asistan adına mesaj; durum değişmez, talep yöneticide
    "yanıt bekliyor" kalır, e-posta gitmez), yanıt hatırlatma e-postasının konu / metni (süreler Talep Durumları'nda
    kalır), bekleyen talepler özeti (N günden uzun süredir hareketsiz açık talepler günde bir kez ayardaki adreslere).
    Metinler şablondur (`{talepNo}`, `{konu}`, `{adSoyad}` …). Ekran tanımları, sınırlar ve yer tutucular
    `utils/support-agent-task.ts` ile API'deki `SupportAgentTaskPolicy`'de birlikte değişir. Yeni zamanlı görev bu
    yapıya eklenir (API'de tanım + işleyici, client'ta tanım).
    - **Asistan firmanın kendi şirketinin kullanıcısıdır** (02.12.2026, kullanıcı kararı: ayrı hesap; personelden biri
      seçilmez). Müşterilerim > kendi firmanız > Kullanıcılar'da görünür (`UserResponse.isSupportAgent`: düzenle /
      şifre sıfırla yerine "Otomatik Görevler'de Düzenle", durum yerine "Destek Asistanı", e-posta gösterilmez), Rol
      Atamaları'nda listelenmez. Adı / soyadı Otomatik Görevler'in "Asistan hesabı" kutusundan değişir
      (`SupportAgent/account/save`; hesap yoksa açılır, sınır `AGENT_NAME_MAX_LENGTH`); talepteki mesajlar ve zil bu
      adla görünür. Kullanıcı uçları hesabı güncellemez, silmez, şifresini sıfırlamaz, rol vermez (400
      `SUPPORT_AGENT_003`); engelli kalır, giriş yapamaz.
  - **Claude Oturumları** (02.12.2026, kullanıcı isteği; `/admin/claude-sessions`, `ClaudeSessions`, yalnız yönetici):
    yönetici talebi kendi bilgisayarındaki Claude Code'a (aboneliğiyle) gönderir ve sohbet gibi kullanır: yapılanı
    canlı izler, mesaj yazar, model / çaba / mod seçer, izin kartlarını yanıtlar, durdurur. Bu, kapsamdaki "yapay
    zeka yeniden eklenmez" kuralının bilinen istisnasıdır; müşteriye açık bir yapay zeka özelliği değildir. Yalnız ürün
    sahibinin firmasında açıktır (API: `[OwnerTenantOnly]`, başka firmada 403 `CLAUDE_005`; menü de gizlenir).
    - Claude API'de değil, yöneticinin bilgisayarındaki **köprüde** çalışır: `tools/claude-worker`
      (`node tools/claude-worker`; `engine.js` Claude Code'u akış modunda çalıştırır, `remote.js` API ile konuşur,
      `--local` API'siz deneme sayfasıdır). Projeler (hangi repo), modeller ve izinli kullanıcılar
      (`allowedUsers`: e-posta; boşsa tüm yöneticiler) `config.json`'dadır, Claude'a verilen kurallar
      `system-prompt.txt`'tedir. Köprü API'ye yayın araçlarının anahtarıyla bağlanır (`ClaudeWorker/sync`).
      Bilgisayar kapalıyken yazılan mesaj sırada bekler; ekranda "çevrimdışı" görünür. Aynı anda açık Claude süreci
      sınırı (`maxProcesses`, 1–5) ve boşta kapanma süresi (`idleMinutes`) köprünün yönetim sayfasındadır
      (http://localhost:4317). Sınır dolunca en uzun süredir boşta duran süreç kapatılıp yer açılır (02.12.2026; oturum
      sonraki mesajda `--resume` ile sürer); yalnız hepsi çalışıyor ya da onay bekliyorsa hata verilir.
    - Talep detayındaki "Claude'a Gönder" (`components/claude-send-modal`) talebin bilgilerini ve yazışmasını metne
      çevirir (`utils/claude-session.ts` → `composeClaudeRequestText`; ekler henüz gitmez). Oturum Plan modunda
      (yalnız okur) başlar; "Çöz" Plan'daysa onaylı düzenleme moduna geçirir, her dosya değişikliği ve komut yine
      onaya düşer. **Otomatik mod** (02.12.2026, kullanıcı isteği; `auto`, Claude Code'un otomatik modu) onay sormaz,
      riskli işlemi Claude Code kendisi engeller; seçiliyken sohbet sayfasında kırmızı uyarı durur, "Çöz" modu
      değiştirmez. Mod listesi `CLAUDE_MODE_OPTIONS`, köprüdeki `MODES` ve API'deki `ClaudeSessionModes` birlikte değişir.
      Oturumu yalnız açan yönetici görür (API). Canlı olaylar SignalR'dadır (`claudeEvent$`), sayfa kaçırdığını
      `ClaudeSessions/{id}/events?after=`'tan tamamlar. Olay / komut türleri köprü, API (`ClaudeEventKinds`,
      `ClaudeCommandKinds`) ve sohbet sayfasında birlikte değişir. Claude'un yanıtı `[innerHTML]` ile basılmaz.
    - **Oturumu kapatma** (02.12.2026, kullanıcı isteği): Claude Oturumları satır menüsündeki ve sohbet sayfasının
      üstündeki "Oturumu Kapat" (ortak onay modalı `components/claude-close-modal`) işi biten oturumu kapatır
      (`ClaudeSessions/{id}/close`): köprüye `close` komutu gider, Claude çalışıyorsa
      durdurulur, süreci kapanır ve süreç sınırında yer açılır. Kapalı oturum (`closedDate`) listede varsayılan
      gizlidir ("Kapalıları göster", adreste `kapali=1`); mesaj / izin / ayar / durdurma API'de 409 (`CLAUDE_006`)
      döner, sohbet sayfasında yazma ve ayarlar kilitlenir. Listedeki ve sohbet sayfasındaki "Yeniden Aç"
      (`/reopen`) açar; sonraki mesajla Claude kaldığı yerden sürer (köprüye komut gitmez).
    - **Talep bir kez gönderilir** (02.12.2026, kullanıcı isteği): yöneticinin o talep için oturumu (kapalı da olsa)
      varsa API yeni oturumu reddeder (409 `CLAUDE_007`); talep detayında düğme "Gönderildi, Sohbete Git" olur
      (`ClaudeSessions?userRequestId=`, en son kullanılan oturum). Oturumu yalnız açan gördüğü için kural yönetici
      başınadır.
    - **Eşleştirmeler** (kullanıcı isteği): her uygulama ve her şirket Claude'a bağlı değildir. Claude Oturumları >
      "Eşleştirmeler" (`components/claude-links-modal`, `ClaudeSessions/settings`) uygulamayı bir projeye, şirketi
      "açık"a bağlar; kaydetme listelerin tamamını yazar (işaretlenmeyen silinir). Talep detayındaki düğme yalnız
      talebin hem şirketi hem uygulaması bağlıysa görünür (`ClaudeSessions/availability/{talep}`), proje
      eşleştirmeden gelir ve değiştirilemez; API bağlı olmayan talebi reddeder. Başlangıçta hiçbiri bağlı değildir.
      Talepsiz "Yeni Oturum" (Claude Oturumları) eşleştirmeye bakmaz, proje elle seçilir.
    - Henüz yok: talebe özel çalışma klasörü / dal (düzenleme modu köprüdeki projenin çalışma kopyasına yazar),
      yayın adımı, talep eklerinin (ekran görüntüsü) Claude'a gitmesi.
  - **Raporlar** (30.11.2026; yan menüde ayrı "Raporlar" grubu, yalnız yönetici): Şirket Bazlı
    (`/admin/reports/companies`), Uygulama Bazlı (`/admin/reports/applications`, hata alanı kırılımıyla), Saat ve Gün
    Yoğunluğu (`/admin/reports/hours`) ve Temsilci Performansı (`/admin/reports/agents`). API'de rapor ucu yoktur:
    seçilen dönemde AÇILAN talepler `UserRequests/paged` ile (dönem, şirket, uygulama süzgeciyle; en çok 20.000 talep)
    alınıp tarayıcıda hesaplanır (`SupportReportsService.getRequestsForReport`, hesaplar `utils/request-reports.ts`,
    dönemler `utils/report-period.ts`, en çok 3 yıl). Tamamlanan = durumu Tamamlandı (Anasayfa ile aynı), iptal = durumu
    İptal, açık = geri kalanlar; çözüm süresi açılıştan tamamlanmaya. Yalnız ilk yanıt süresi API'nin
    `SupportReports/performance` ucundan gelir (o uç şirket / uygulama süzgeci almaz, süzgeçli raporda gösterilmez).
    - **Süreler mesai saatine göre** (01.12.2026, kullanıcı isteği): Mesai Saatleri tanımlıysa ortalama / ortanca çözüm
      süresi ve ilk yanıt süresi (Anasayfa ve raporlar) yalnız mesai içinde geçen süredir; gece, kapalı gün sayılmaz.
      Raporlar mesaiyi sayfa tabanında bir kez alır (`RequestReportPage.workingDays`) ve `computeMetrics` /
      `groupRequests`'e verir; hesap `utils/working-hours.ts` → `workingMinutesBetween`, API'deki
      `WorkingHoursPolicy.WorkingMinutesBetween` ile aynıdır, birlikte değişir. Anasayfa'daki değerleri API hesaplar
      (`workingHoursBased`). Mesai tanımlı değilse ya da alınamazsa takvim süresi. Hedef süreler (hedef sürede kapanan,
      hedefi aşan açık talep, talepteki "Hedef süre aşıldı") takvim saatiyle kalır (kullanıcı kararı). Resmî tatiller yok.
    Ortak parçalar: süzgeç `components/report-filters` (adreste `donem`, `baslangic`, `bitis`, `sirket`, `uygulama`),
    özet / ısı tablosu / sayfalama `components/report-parts`, sayfa tabanı `views/admin/reports/request-report-page.ts`,
    stiller `assets/scss/pages/_reports.scss`. Yeni rapor bu parçalarla yazılır, menüsü Raporlar grubuna eklenir.
    - **Önceki dönemle karşılaştırma** (30.11.2026; süzgeçte varsayılan açık, kapalıyken adreste `karsilastir=0`):
      önceki dönemin talepleri aynı süzgeçle birlikte alınır. Önceki dönem `previousReportRange`'dedir: ay / yıl bazlı
      hazır dönemler takvimle kayar (Bu Ay 1-30 Kas → 1-30 Eki, Geçen Yıl → bir önceki yıl), Son 30 Gün ve özel aralık
      hemen önceki aynı uzunlukta dönemdir. Değişim kuralı `utils/request-reports.ts`'te (`compareCount`,
      `comparePercent`, `compareDuration`, `compareRating`): kötüleşme kırmızı, artış / iyileşme gri (talep sayısı iyi /
      kötü sayılmaz). Tablolarda "Önceki Döneme Göre" kolonu açılan talep değişimidir; yalnız önceki dönemde talebi
      olan şirket / uygulama / temsilci de (bu dönemde 0) listelenir. Önceki dönem alınamazsa rapor yine açılır.
  - **Destek talebi yapısını bozacak hiçbir alan kaldırılmaz.** Talep, talep mesajı / dosya eki, talep uygulaması,
    kategori, durum, öncelik, mail ayarları (bildirim e-postası) ve dosya depolama ayarları (S3 / Cloudinary) bu yapının
    parçasıdır.
- **Roller dört tanedir (02.12.2026, kullanıcı kararı); adları API'de ve talep ekranlarında kullanılır,
  değiştirilmez:** `Platform Yöneticisi` (yalnız Burak Demir: Menüler, Roller, Menü Atamaları, Kullanıcı Tipleri,
  Sistem Logları, Mail / S3 / Cloudinary Ayarları), `Destek Alanı Yönetici` (firma yöneticisi: tüm şirketlerin
  taleplerini görür, tanımları, ayarları, kullanıcıları ve raporları yönetir, talep siler), `Destek Temsilcisi` (firmanın
  tüm taleplerini görür ve yanıtlar; tanım / ayar değiştiremez, Raporlar'ı görmez; menüsü Anasayfa, Destek Taleplerim,
  Taslaklar, profil) ve `Destek Alanı` (talep açan şirket kullanıcısı; yalnız kendi şirketinin taleplerini görür, kayıt olana
  otomatik atanır). Bir kullanıcının birden çok rolü olabilir; menü rollerin birleşimidir.
  - Client'ta rol tek yerden okunur: `SupportRoleService.getCurrentRoles()` → `isAdmin` (destek personeli: yönetici ya
    da temsilci; talep ekranlarındaki "yönetici görünümü" budur), `isFirmAdmin` (talep silme, hata alanı ekleme,
    Claude'a Gönder, kullanıcı yönetimi, Sürüm Notları paneli), `isPlatformAdmin`, `isCustomer`. Tanım / ayar değiştiren
    yeni bir düğme `isFirmAdmin` ile gösterilir.
  - **Yetkiyi API verir, menü yalnız gösterir.** Şirket kullanıcısının başka şirketin kaydını görmesi, tanım / ayar
    değiştirmesi API'de 403 ile engellenir; client'ta yalnız menüyü ya da düğmeyi gizlemek yetki sayılmaz. Yeni bir
    yönetim ekranının uçları API'de yönetici kontrolüyle yazılır (bkz. backend `CLAUDE.md`).
- **Talepler sorumlulara düşer:** Talep Sorumluları ekranında her talep uygulaması / kategorisi için sorumlu destek
  personeli seçilir. Talep, uygulamasının ya da kategorisinin sorumlularına düşer (zil + e-posta);
  sorumlusu olmayan talep tüm destek personeline düşer. Sorumlu (ve talepte atanan kişi) yalnız `Destek Alanı Yönetici`
  ya da `Destek Temsilcisi` rolündeki kullanıcı olabilir.
- **Yan menü yalnız destek alanını içerir:** Anasayfa, Destek Merkezi (Destek Taleplerim, Taslaklar, Müşterilerim,
  Claude Oturumları), Raporlar
  (Şirket Bazlı, Uygulama Bazlı, Saat ve Gün Yoğunluğu, Temsilci Performansı; yalnız yönetici), API (API Anahtarları, API Dokümanı, API Kullanımı), Talep Ayarları
  (Talep Uygulamaları, Hata Alanları, Talep Kategorileri, Talep Sorumluları, Şirket Talep Ayarları, Talep Durumları,
  Talep Öncelikleri, Hazır Yanıtlar), Firma Yönetimi
  (Firma Ayarları, Mesai Saatleri, Otomatik Görevler; API, Talep Ayarları ve Firma Yönetimi grupları 04.12.2026, kullanıcı isteği), Şirket
  Bilgileri, Sistem Yönetimi (Şirket İletişim Bilgileri, Kullanıcı Etiketleri, İletişim Tipleri, … Sistem Logları, Tanıtım Sitesi, Abone Firmalar, Sürüm Notları;
  platform ekranları yalnız `Platform Yöneticisi` rolünde).
  Yeni sayfa bu gruplardan birine eklenir (bkz. "Yeni Sayfa / Menü"); `Destek Alanı` rolüne yalnız Anasayfa, Destek
  Taleplerim, Taslaklar, API Anahtarları, API Dokümanı, Şirket Bilgileri ve profil atanmıştır.
  - **Sürüm Notları (`/release-notes`) yalnız yöneticiye açıktır** (28.11.2026): menüsü Sistem Yönetimi'nin en
    altındadır, yalnız `Destek Alanı Yönetici` rolüne atanır. Sayfaya giden bağlantılar (Anasayfa'daki "Son
    Güncellemede Neler Değişti" paneli vb.) şirket kullanıcısına gösterilmez, yoksa 403'e düşer; rolü bilmeyen sayfada
    (tanıtım sayfası `/home`) sürüm düz metindir.

## Build ve Yerel Sunucu

- **`ng build` (ve diğer production build komutları) ASLA sormadan çalıştırılmaz.** Build uzun sürüyor ve makineyi
  meşgul ediyor. Değişikliği doğrulamak için build gerekiyorsa önce kullanıcıya sorulur ve onay beklenir.
- **Sayfaya bakmak / ekran görüntüsü almak için kullanıcının açık tuttuğu `ng serve` kullanılır (varsayılan
  `http://localhost:4200`); başka portta ikinci bir `ng serve` başlatılmaz.** Her `ng serve` 4-5 GB RAM tutuyor, makine
  aynı anda iki-üç tanesini kaldırmıyor.
  - Ana proje (rts-admin-panel) de 4200'ü kullanır: 4200'de açık olan uygulamanın bu proje (Destek Alanı) olduğu
    kontrol edilir; değilse kullanıcıya sorulur.
  - 4200 cevap vermiyorsa önce çalışan bir `ng serve` süreci var mı bakılır: varsa derleniyordur (ilk derleme birkaç
    dakika sürer), bitmesi beklenir.
  - Hiç `ng serve` yoksa sunucu kendiliğinden açılmaz, kullanıcıya sorulur. Kullanıcı onaylayıp açılan sunucu iş bitince
    kapatılır.

## Sürüm ve Sürüm Notları

- **Uygulama sürümü `src/environments/version.ts`'tedir: `APP_VERSION_BASE` + `.` + `APP_BUILD_NUMBER` (örn. 2.0.0.12).**
  Build numarası her `ng build`'de (production ve development; `--watch` hariç) `tools/build-number` builder'ı tarafından
  bir artırılır, build tarihi `APP_BUILD_DATE`'e yazılır; elle değiştirilmez. Ana sürüm atlatılacaksa yalnız
  `APP_VERSION_BASE` düzenlenir. Build başarısız olursa numara ve sürüm notu geri alınır.
  - `angular.json`'da build hedefi `./tools/build-number:application`, serve hedefi `@angular/build:dev-server` kalır.
    Serve `@angular-devkit/build-angular:dev-server`'a döndürülmez: özel build builder'ını tanımaz, webpack'e düşer ve
    `ng serve` bozulur. `ng serve` numara artırmaz.
  - Builder şeması `tools/build-number/application.schema.json`, `@angular/build`'in şemasının kopyasıdır; her
    `npm install` / `yarn` sonrasında (postinstall) yenilenir. Angular güncellenince `node tools/build-number/sync-schema.js`.
  - Commit mesajının başına sürüm eklenir (`.git/hooks/prepare-commit-msg`): `fix` → `[v2.0.0.12 - 26.11.2026 16:51] fix`.
    Hook repoya girmez; repo yeniden klonlanınca ana projedeki (`rts-admin-panel-live/admin-panel`) hook kopyalanır.
  - Sürüm alt bilgide (footer) görünür; tıklanınca /release-notes açılır.
- **Her build'in değişiklikleri `src/assets/release-notes/v<sürüm>.txt` dosyasında müşterinin anlayacağı dille
  yazılır** (örn. `v2.0.0.12.txt`). Kullanıcıya görünen bir değişiklik yapıldığında madde hemen
  `src/assets/release-notes/sonraki-surum.txt`'ye eklenir; build maddeleri o build'in numarasıyla `v<sürüm>.txt`'ye
  taşır ve bekleyen dosyayı boşaltır, build başarısız olursa geri alır.
  - Biçim: ekran adı başlık (menüdeki / sayfadaki adıyla), altında `- ` ile ne değiştiği; kod, tablo, dosya adı ve
    teknik terim yazılmaz. Yalnız iç değişiklikler (refactor, yorum, CLAUDE.md, build aracı) yazılmaz. Bir maddenin
    devamı girintili satıra yazılır.
  - Dosyaya eklemeden önce yeniden okunur (paralel oturumlar aynı dosyaya yazar); aynı ekranın başlığı varsa madde onun
    altına eklenir. `#` ile başlayan satırlar açıklamadır, taşınmaz.
  - Kullanıcı build aldığını söyleyip not isterse ya da not boş kaldıysa (`- Bu sürüm için değişiklik notu yazılmadı.`)
    ilgili `v<sürüm>.txt` doğrudan düzenlenir.
  - Notlar /release-notes (Sürüm Notları) sayfasında gösterilir. Sayfa notları HTTP ile okumaz: build, notu olan
    sürümleri `src/app/core/data/release-notes.data.ts`'e yazar (klasörü her build'de baştan tarar) ve notlar JS paketine
    girer; yayında assets klasörü atılmasa da görünür. Bu dosya elle düzenlenmez; elle doldurulan eski bir not sonraki
    build'de sayfaya girer.

## Yayın (Sunucuya Gönderme)

- **"Yayınla" denince client ve / veya API `destek-publish` skill'iyle `tools/publish` üzerinden gönderilir**
  (`client.js`: `dist/ubold-ng`, `api.js`: API'nin publish klasörü). İstekler API'nin `Deploy` uçlarına
  (`X-Deploy-Key` ile) gider; client'ı da API, sunucudaki client klasörüne açar. Komutlar build almaz; build kuralları
  ("Build ve Yerel Sunucu") aynen geçerlidir.
  - `client.js` web.config'i göndermez (API de paketteki web.config'i yazmaz). `src/app/web.config` değişince
    `web-config.js` ile ayrıca gönderilir (01.12.2026): önce sunucudakiyle farkı gösterir (`--dry-run` yalnız bunu
    yapar), API XML'i denetleyip eskisini API klasöründe `_deploy/client-web-config-backup` altına yedekler; yazdıktan
    sonra site açılmazsa eski dosya hemen geri yazılır.
  - Anahtar yalnız bu bilgisayarda (`~/.destekalani/deploy-key.json`) ve sunucudaki API'nin `appsettings.json`'unda
    (`Deploy:Key`) durur; repoya, yanıta, commit'e yazılmaz. Sunucudaki ilk kurulum adımları skill'dedir.

## Backend (DESTEKALANIAPI)

- **Backend reposuna (`source/repos/DESTEKALANIAPI`) erişmeden önce kullanıcıya sorulur.** Backend dosyası okumak,
  aramak ya da değiştirmek (entity / servis / controller) gerekiyorsa önce neyin neden gerektiği söylenir ve onay
  beklenir; onay yalnız o iş için geçerlidir, sonraki işte yeniden sorulur.
  - İstek / yanıt şeması için önce `src/assets/api/` altındaki OpenAPI dosyasına (`v1 (10).yaml`) bakılır; bunun için
    onay gerekmez.
  - Onay gelmezse iş bu repo üzerinden yapılır; backend'de gereken değişiklik (uç nokta, DTO, entity) kullanıcıya liste
    olarak verilir.
- Backend reposunun tam yolu `C:\Users\ASUS\source\repos\DESTEKALANIAPI`'dir (çözüm `DestekAlanıApi.slnx`, API projesi
  `Presentation/Api`). "Proje Kapsamı" backend için de geçerlidir: orada da yalnız sistem, şirket ve destek talebi yapısı
  vardır.

## Veritabanı

- **Veritabanında işlem yapılacaksa (sorgu, SP / tablo scripti) ilk DB işleminden önce kullanıcıya hangi veritabanında
  çalışılacağı sorulur.** Tahminle bağlanılmaz. Seçim o konuşma ve o veritabanı içindir; başka bir veritabanına
  geçmeden önce yeniden sorulur. (Uygulamanın menü, rol ve talep tabloları `BgzSupport` veritabanındadır.)
- Uygulamanın veritabanı adresi: SQL Server `192.168.2.38,1433`, veritabanı `BgzSupport`. Bağlantı cümlesinin tamamı
  backend reposunda `Presentation/Api/appsettings.json` → `ConnectionStrings:DefaultConnection`'dadır; buraya yazılmaz.
  - 26.11.2026 temizliğinin scripti backend reposunda `Sql/DestekAlani_Temizlik_2026-11-26.sql`'dir; öncesinin tam
    yedeği SQL sunucusunun yedek klasöründedir (`BgzSupport_temizlik_oncesi_20261126.bak`).
  - **192.168.2.38'e ulaşılamazsa (VPN kapalı, bağlantı zaman aşımı) dış adres denenir** (02.12.2026, kullanıcı isteği):
    `195.175.214.66,1445` (03.12.2026'da değişti; aynı sunucu, `MISIGOSRV`, canlı `BgzSupport`). Bağlantı cümlesinin tamamı
    yalnız bu bilgisayarda, `~/.destekalani/db-fallback.json`'dadır (`connectionString`; `server`, `user`, `password` ayrı
    alanlarda); repoya kopyalanmaz. Eski port 1433 başka sunucuya (`DENTALSRV`) çıkar, orada `BgzSupport` yoktur:
    kullanılmaz. Adrese ulaşılamazsa VPN açılması istenir; başka veritabanına geçilmez.
- Şifre ve bağlantı cümlesi yanıta, commit'e ya da repo dosyasına yazılmaz.
- SP / view düzenlenirken canlıdaki güncel tanım (`OBJECT_DEFINITION`) okunur; repodaki `.sql` dosyasına bakılarak
  yazılmaz. Basmadan hemen önce tanım yeniden okunur (`modify_date`); arada değiştiyse yeni hâlinin üzerine kurulur.
- SQL scriptleri idempotent yazılır (`IF NOT EXISTS`, `CREATE OR ALTER`); tekrar çalıştırıldığında hata vermez, veri
  çoğaltmaz.

## Yeni Sayfa / Menü

- **Yeni bir sayfa (route) eklendiğinde menü kaydı ve rol eşleşmesi de eklenir.** Sidebar menüsü API'den gelir
  (`MenusService` → `Menus`, `RoleMenus`); repoda menü kodu yazılmaz. `AuthGuard` her girişte
  `isUserAuthorized(userId, url)` sorar: rolüne menüsü atanmamış sayfa 403'e düşer.
  1. Menü kaydı (/admin/menus): `name`, `url` (route'un adresi, `/admin/xxx`; guard `:param` kısımlarını atar),
     `icon` (alt menüde her zaman `fa fa-circle`, 04.12.2026 kullanıcı isteği; üst menüde Font Awesome sınıfı), `parentId` (ilgili menü grubu: Anasayfa, Destek
     Merkezi, Raporlar, API, Talep Ayarları, Firma Yönetimi, Şirket Bilgileri, Sistem Yönetimi), `orderIndex`.
  2. Rol eşleşmesi (/admin/role-menus): sayfayı görecek rol(ler)e menü atanır (roller: "Destek Alanı Yönetici",
     "Destek Alanı").
  - Hangi gruba / role ekleneceği belli değilse kullanıcıya sorulur. Kayıt ekrandan eklenecekse kullanıcıya girilecek
    değerler liste olarak verilir; DB'ye doğrudan yazılacaksa "Veritabanı" kuralı geçerlidir ve script aynı `url` ya da
    aynı rol-menü eşleşmesi varsa tekrar eklemez.

## Detay Sayfası Yönlendirmeleri

- **Sayfada detay sayfası olan bir kayıt (destek talebi vb.) gösteriliyorsa ilgili detay sayfasına bağlantı verilir**;
  değer düz metin bırakılmaz. Kural yalnız listeler için değil; kart, başlık ve dialog için de geçerlidir.
  - Destek talebi → `/admin/user-requests/:id`; şirket → `/admin/companies/:id` (yalnız yönetici; şirket kullanıcısının
    kendi şirketi `/admin/company-detail`). Yeni detay sayfası eklendikçe buraya yazılır.
  - `<a [routerLink]="[...]">` kullanılır; düz tık aynı sekmede açar, Ctrl/Cmd/Shift + tıkı tarayıcı yeni sekmede açar.
  - Bağlantı metni kaydın numarası / adıdır; ID metin olarak gösterilmez (bkz. "HTML'de ID gösterme yasağı"), yalnız
    route'ta kullanılır.
  - Değer boşsa bağlantı gösterilmez (`@if`). Satırdaki başka bir tıklamayla çakışıyorsa
    `(click)="$event.stopPropagation()"` eklenir. `<button>` / `<option>` içine bağlantı konmaz.

## Listeden Detay / İşlem Ekranı Açma

- **Satırın detay / işlem düğmesine ya da satır menüsü öğesine düz tıklanınca sayfa aynı sekmede açılır; Ctrl (Mac'te
  Cmd) ya da Shift + tık yeni sekmede açar.** Her tıklamada `window.open(url, '_blank')` ile yeni sekme açılmaz, Ctrl ile
  yeni sekme de engellenmez.
  - Mümkünse `routerLink`'li `<a class="btn ...">` kullanılır. `(click)` ile gidiliyorsa olay geçirilir
    (`openDetail(row, $event)`): `ctrlKey || metaKey || shiftKey` ise `window.open(router.serializeUrl(...), '_blank')`,
    değilse `router.navigate`. Birden çok sayfada gerekirse bu mantık ortak servise alınır.
  - Modal / panel açan düğmeler kapsam dışıdır.

## Satır İşlemleri (İşlemler Kolonu)

- **Tablolarda satır işlemleri (detay, düzenle, sil, iptal vb.) her zaman ilk (en sol) kolonda ve tek bir açılır menü
  (dropdown) içinde olur**; satırda yan yana düğme dizilmez, işlemler sağ kolona konmaz.
  - Ortak bileşen kullanılır: `RowActions` (`@app/components/row-actions/row-actions`, `<app-row-actions>`). Hücre
    `<td class="actions-col">`, başlık `<th class="actions-col">İşlemler</th>` (sınıf `src/styles.scss`'te; kolonu
    dar tutar). Öğeler içerik olarak verilir: `<a class="dropdown-item" [routerLink]>`, `<button type="button"
    class="dropdown-item">`, solda gri simge (`me-2 text-muted`). Bileşen ⋮ düğmesini (en az 36px) ve menüyü
    sayfa gövdesine taşıyarak açar; tablo ya da modal içinde kesilmez. Sayfada ayrıca `ngbDropdown` yazılmaz.
  - Sıra: önce gezinme (Detay), sonra düzenleme; geri alınması zor işlemler (Sil, İptal Et) `dropdown-divider` ile
    ayrılıp en altta kırmızı metinle (`text-danger`) durur. O satırda yapılamayan işlem (iptal edilmiş talebi iptal
    etme) menüde gösterilmez; rolün yetkisi olmayan işlem de gösterilmez (yetkiyi yine API verir).
  - Sayfa açan öğe `routerLink`'li `<a>` olur (bkz. "Listeden Detay / İşlem Ekranı Açma"); onay isteyen işlem modal
    açar (bkz. "Onay ve Değer Sorma"). Satır tıklamasıyla çakışırsa `(click)="$event.stopPropagation()"`.
  - Örnek: Talep Uygulamaları (`views/admin/request-applications`), Şirketler (`views/admin/companies`).

## Filtre Formları

- **Filtre yazıları okunamıyorsa (etiket, placeholder, seçili değer ya da tarih kesiliyor / sığmıyorsa) filtreler alt
  satıra geçirilir; 5'ten fazla alanlı formlar baştan iki satıra bölünür.** Kontrol yalnız tam ekranda değil, yan menü
  açık ve küçük / orta ekranlarda da yapılır.
  - Alanlar mantıksal iki gruba ayrılır (örn. üstte tarihler + numara alanları, altta durum / tip seçimleri); her grup
    ayrı `<div class="row g-3">` olur, ikinci satır `mt-3` alır. Satırlar yaklaşık eşit alan taşır (9 → 5 + 4,
    8 → 4 + 4, 6 → 3 + 3).
- **Filtreyle arama yapılıp veri geldikten sonra filtre alanı kapatılır**; "Filtreleri Göster / Gizle" düğmesiyle
  tekrar açılır. Sonuç boşsa ya da istek hata verirse filtre açık kalır ki kullanıcı değiştirip tekrar arayabilsin.
- **Filtreli liste / rapor sayfalarında yapılan arama adres çubuğunda query param olarak tutulur.** Sayfa yenilenince ya
  da bağlantı paylaşılınca aynı filtreler, arama ve sayfa ile açılır; adreste param yoksa sayfa kendi varsayılanıyla
  açılır.
  - `Location.replaceState` kullanılır, `router.navigate` ile query param yazılmaz (tarayıcı geçmişi şişer). Boş ve
    varsayılan değerler yazılmaz; dizi virgülle birleşir, tarih `yyyy-MM-dd` olur.
  - Adresten gelen değer doğrulanmadan kullanılmaz (seçim listesinde var mı, sayı mı, geçerli tarih mi). Adresteki
    sayfa artık yoksa ilk sayfa açılır. Liste araması yazılırken 400 ms duraksamadan sonra yazılır, zamanlayıcı
    `ngOnDestroy`'da temizlenir.
  - Okuma / yazma ortak serviste (`src/app/core/services/`) durur; yoksa ilk ihtiyaçta yazılır, sonraki sayfalar onu
    kullanır.

## Tasarım

- **Sayfa tasarımları kurumsal ve sade olur: tek vurgu rengi (tema rengi), geri kalanı gri tonlar.** Kanal, platform,
  tip, kategori gibi bilgiler renkli çip / rozet yerine düz metin (gerekirse gri simgeyle) gösterilir; filtre grupları
  ince gri çerçeveli, başlıkları küçük ve gridir, renkli zemin / gradyan kullanılmaz.
  - Aktif / Pasif durum rozetleri `.github` kurallarındaki gibi kalır. Bunun dışında farklı renk yalnız iptal, silme
    gibi geri alınması zor ya da olumsuz alanlarda kullanılır (silme düğmesi, iptal edilen kayıt); bunlar renk yerine
    farklı biçimde de (soluk satır, küçük kırmızı nokta, çerçeveli düğme) gösterilebilir.
  - **Ana renk mavidir; mor kullanılmaz** (02.12.2026, kullanıcı isteği: "sistemin ana rengi mor olmasın"). Tek yer
    `assets/scss/_variables.scss` → `$primary` (`#2563eb`). Mor / çivit tonu vurgu rengi olarak yazılmaz; ana renkten
    kırmızıya / pembeye geçiş de yazılmaz (ortası mor görünür). Panel teması (`config/_theme-minimal.scss`) ve tanıtım
    sitesi (`pages/_site.scss`) koyu / açık tonlarını `$primary`'den türetir. Sayfa stillerinde renk kodu yerine
    `var(--ins-primary)` / `text-primary` kullanılır. Değeri sabit taşıyan yerler renkle birlikte değişir: giriş
    sayfaları (`views/auth/basic/sign-in/sign-in.scss` → `$accent…`, `reset-pw.scss`, `sign-up.scss`), logo
    (`assets/images/logos/destek-alani-logo.svg`) ve ondan üretilen `public/favicon.ico` ile API'deki
    `wwwroot/link-preview/destek-alani-logo.png`, paylaşım görseli (`assets/images/site/og-cover.png`).
  - **Kullanıcıyı uyaran bilgi yazıları kırmızıdır** (30.11.2026, kullanıcı isteği): mesai dışı notu, talep hakkı
    doldu vb. Ortak sınıf `.warning-note` (`src/styles.scss`; kırmızı yazı, ince kırmızı çerçeve, solda simge +
    `<span>` metin, `role="alert"`). Nötr açıklama / yardım metinleri gri kalır.

## Mobil Uyumluluk (Responsive)

- **Her yeni ya da değiştirilen ekran telefonda (375px), tablette (768px) ve masaüstünde düzgün çalışır; tasarım
  masaüstüyle birlikte telefon için de baştan düşünülür, sonradan yamanmaz.** Yan menü açık / kapalı da kontrol
  edilir. Sayfa yana kaymaz (yatay taşma olmaz).
  - Bootstrap grid ve kırılım sınıfları kullanılır (`col-12 col-md-6 col-xl-…`, `d-none d-md-block`, `flex-wrap`,
    `gap-*`); sabit `px` genişlik yerine `%`, `flex`, `max-width`. Özel kural gerekiyorsa Bootstrap kırılımlarıyla
    yazılır: `@media (max-width: 575.98px)` (telefon), `767.98px` (tablet).
  - Tablolar `table-responsive` içindedir. Telefonda çok kolonlu tabloda önemsiz kolonlar `d-none d-md-table-cell` ile
    gizlenir ya da satırlar kart görünümüne geçer; işlem düğmeleri alt alta sıkışmaz.
  - Başlık + düğme satırları (`card-header`, araç çubuğu) `flex-wrap gap-2` ile alt satıra geçebilir; telefonda arama
    alanı ve ana işlem düğmesi tam genişlik olabilir.
  - Dokunma alanları en az ~36px'tir; yalnız hover ile görünen işlem olmaz (telefonda hover yok).
  - Modallar telefonda ekrana sığar (`modal-dialog-scrollable`, gerekirse `modal-fullscreen-sm-down`); uzun içerik
    modalın içinde kayar.
  - Form alanlarının yazı boyutu telefonda 16px'ten küçük olmaz (iPhone Safari odaklanınca sayfayı yakınlaştırır).
  - Uzun metin, bağlantı ve kodlar satırı taşırmaz: `text-break` / `overflow-wrap: anywhere`, gerekirse `text-truncate`
    + `title`.
  - Ekran görüntüsüyle doğrulanırken masaüstüyle birlikte 375px genişlik de kontrol edilir.
  - Örnek: Sürüm Notları (`views/release-notes`): sürüm düğmesi, arama ve "Daha Eski Sürümler" telefonda tam genişlik.

## Onay ve Değer Sorma (Modal)

- **Onay istemek ya da kullanıcıdan değer (adet, açıklama, neden vb.) almak için tarayıcının `alert` / `confirm` /
  `prompt` pencereleri kullanılmaz; sayfanın içinde modal açılır** (projedeki `showModal` deseni:
  `@if (...) { <div class="modal fade show d-block"> ... }`). Silme, iptal gibi işlemlerin onayı bu modaldadır.
  - Modalda başlık (işlemin adı), ne olacağını söyleyen kısa metin, **Vazgeç** ve işlemin adını taşıyan onay düğmesi
    bulunur; silme / iptal gibi geri alınması zor işlemde onay düğmesi kırmızıdır. X ve Esc vazgeçmedir.
  - Değer soruluyorsa giriş alanı modalın içindedir; geçersiz değerde (aralık dışı, boş) onay düğmesi pasif olur ve
    neden geçersiz olduğu alanın altında yazar. Enter onaylar.
  - Bilgi / hata mesajı için `alert` yerine toast kullanılır: `Swal.fire({ toast: true, position: 'top-end', icon,
    title, showConfirmButton: false, timer })` (örnek: `user-request-detail.ts`).
  - Projede çok sayıda sayfada `confirm` / `alert` var: dokunulan sayfadakiler modala / toast'a çevrilir, dokunulmayan
    sayfalar yalnız bu yüzden değiştirilmez.

## Kullanım Kolaylıkları

- **Çalışılan sayfada kullanım kolaylığı yapılabilecek bir alan görülürse (kısayol, tek tıkla doldurma, otomatik odak,
  kaydırma hareketi vb.) kendiliğinden eklenmez, yanıtın sonunda kısa bir öneri listesi olarak sunulur.** Kullanıcı
  onaylarsa yapılır.
- **Hareketle (kaydırma vb.) tetiklenen ve sırayı / veriyi değiştiren işlem önce onay ister**; yalnız gösterilen kaydı
  değiştiren ya da liste açan hareket onaysız çalışır.
  - Kaydırma yakalanan alanda `touch-action: none` olur (Android'de aşağı çekince sayfa yenilenmesin); içinde kayan alan
    varsa o alan `touch-action: pan-y` + `overscroll-behavior: contain` alır.

## Kod Kalitesi (SQA)

Kod yazılırken dört kalite alanı gözetilir:

- **İşlevsel uygunluk: istenen özellik eksiksiz ve doğru çalışır.**
  - İstek tam karşılanır; istenmeyen özellik eklenmez, var olan davranış sessizce değiştirilmez.
  - Uç durumlar ele alınır: boş liste, boş / null değer, tek kayıt, son sayfa.
  - Ekran değişikliği mümkünse ekran görüntüsüyle doğrulanır (bkz. "Build ve Yerel Sunucu"). Doğrulanamayan kısım
    kullanıcıya açıkça söylenir.
- **Güvenilirlik ve güvenlik: sistem kararlı çalışır, veri korunur.**
  - HTTP çağrılarında hata yakalanır ve kullanıcıya anlaşılır mesaj gösterilir; işlem sürerken yükleniyor durumu
    gösterilir ve düğme pasif olur (çift tıklamayla iki kayıt oluşmaz).
  - `subscribe`, `setInterval`, SignalR gibi abonelikler `ngOnDestroy`'da kapatılır.
  - Silme, iptal gibi geri alınamaz işlemler onay ister. Şifre, token ve kişisel veri konsola / loga yazılmaz;
    kullanıcıdan ya da müşteri mesajından gelen ham metin `[innerHTML]` ile basılmaz.
- **Kullanılabilirlik ve uyumluluk: kolay kullanılır, her ortamda çalışır.**
  - Ekran mevcut sayfalarla tutarlıdır (`.github` UI kuralları, Tasarım, Filtre Formları); metinler Türkçe ve
    anlaşılırdır, boş sonuçta "Kayıt bulunamadı" gibi bir durum metni gösterilir.
  - Yan menü açık / kapalı, orta ekran ve telefon (375px) genişliğinde kontrol edilir; yatay taşma olmaz (bkz.
    "Mobil Uyumluluk").
  - Masaüstü Chrome / Edge ve iPhone Safari'de çalışmayan tarayıcı API'si kullanılmaz; kullanılacaksa yedek yol bırakılır.
- **Sürdürülebilirlik ve taşınabilirlik: kod kolay güncellenir, başka ortama uyarlanır.**
  - Kod çevresindeki koda benzer (isimlendirme, yapı, yorum yoğunluğu).
  - API adresi `environment`'tan, firma / kullanıcı bilgisi `AuthStateService`'ten gelir; sabit yazılmaz.
  - `any` yerine tip (interface / model) kullanılır; kullanılmayan import, ölü kod ve `console.log` bırakılmaz.

## SOLID

Yeni yazılan ve değiştirilen kod SOLID ilkelerine uyar; dokunulan bölge bu ilkelere göre yazılır.

- **S — Tek sorumluluk:** Bileşen yalnız ekranı yönetir; HTTP çağrısı servistedir (`src/app/core/services/*`,
  `HttpClientService` üzerinden), veri dönüştürme gibi işler servise ya da yardımcı fonksiyona (`src/app/utils`) alınır.
  Büyüyen ekran parçaları (modal, sekme, kart) alt bileşen olur.
- **O — Açık / kapalı:** Yeni tip / durum eklemek var olan kodu değiştirmeyi gerektirmemelidir: uzayan `if` / `switch`
  zinciri yerine eşleme tablosu (map) ya da API'deki tanım kullanılır. Ortak bileşen yeni ihtiyaç için `@Input` ile
  genişletilir, içine sayfaya özel `if` yazılmaz.
- **L — Yerine geçebilirlik:** Ortak arayüzü / temel sınıfı uygulayan sınıf onun sözleşmesini bozmaz. Var olan servis
  metodunun sözleşmesi (parametreler, dönen alanlar) değiştirilmez; gerekirse opsiyonel parametre eklenir, değiştirmek
  şartsa tüm çağıranlar bulunup güncellenir.
- **I — Arayüz ayrımı:** Model / interface ekranın ihtiyacı kadar alan taşır; her şeyi içeren tek dev model yerine
  küçük modeller yazılır. Ortak bileşenin kullanılmayan `@Input`'ları zorunlu tutulmaz.
- **D — Bağımlılığın tersine çevrilmesi:** Servisler injection ile alınır, `new` ile üretilmez; bileşenler
  `HttpClient`'ı doğrudan kullanmaz, servis üzerinden çalışır. Sabit değerler (URL, ayar) koda gömülmez.
