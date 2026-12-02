import { GuideArticle } from '@core/models/site/site.models';

// Rehber yazıları: ürün reklamı değil, destek ekiplerine yararlı genel bilgi. Yeni yazı eklenince
// public/sitemap.xml'e de adresi eklenir.

export const GUIDES: GuideArticle[] = [
  {
    slug: 'destek-talebi-nedir',
    title: 'Destek talebi nedir? İyi bir talep nasıl yazılır?',
    description:
      'Destek talebinin (ticket) ne olduğu, e-postadan farkı ve hızlı çözülen bir talebin hangi bilgileri içermesi gerektiği.',
    summary: 'Destek talebinin tanımı, bir e-postadan farkı ve hızlı çözülen taleplerin ortak özellikleri.',
    published: '2026-12-02',
    readMinutes: 4,
    sections: [
      {
        heading: 'Destek talebi nedir?',
        paragraphs: [
          'Destek talebi, bir müşterinin sorununu, isteğini ya da sorusunu kayda geçiren ve çözülene kadar izlenen iş kaydıdır. İngilizce karşılığı olan "ticket" sözcüğü de yaygın kullanılır.',
          'Bir talebi sıradan bir mesajdan ayıran dört şey vardır: numarası, durumu, sorumlusu ve geçmişi. Numara sayesinde herkes aynı işten söz eder; durum işin hangi aşamada olduğunu, sorumlu kimin baktığını, geçmiş de o ana kadar ne yapıldığını gösterir.',
        ],
      },
      {
        heading: 'E-postadan farkı ne?',
        paragraphs: [
          'E-posta bir iletişim aracıdır; iş takibi için tasarlanmamıştır. Bir e-postanın "çözüldü" durumu, sahibi ya da hedef süresi olmaz. Yanıtlar farklı kişilerin kutularına dağılır, konu başlığı değişince yazışma kopar.',
          'Talep ise işin kendisidir: yazışma, dosyalar ve kararlar talebin içinde toplanır. Ekipten biri izne çıktığında yerine bakan kişi talebi okuyup kaldığı yerden devam eder.',
        ],
      },
      {
        heading: 'İyi bir talepte neler bulunur?',
        paragraphs: ['Hızlı çözülen taleplerin ortak özelliği, ilk mesajda gerekli bilgiyi taşımalarıdır:'],
        list: [
          'Tek cümlelik, sorunu söyleyen bir konu ("Fatura yazdırırken hata veriyor").',
          'Sorunun yaşandığı uygulama ve ekran.',
          'Ne yapıldığında ne olduğu: adımlar, beklenen ve gerçekleşen sonuç.',
          'Ekran görüntüsü; mümkünse sorunlu yer işaretlenmiş.',
          'Aciliyet: iş durdu mu, yoksa geçici bir çözüm var mı?',
          'Size nasıl ulaşılacağı: telefon ya da uzaktan bağlantı bilgisi.',
        ],
      },
      {
        heading: 'Birden çok istek varsa',
        paragraphs: [
          'Tek mesajda beş ayrı istek yazmak, hangisinin yapıldığını izlemeyi zorlaştırır. Konular birbirinden bağımsızsa ayrı talepler açmak, aynı işin parçalarıysa tek talepte kontrol listesi kullanmak en sağlıklı yoldur.',
        ],
      },
      {
        heading: 'Destek veren taraf için',
        paragraphs: [
          'Eksik bilgiyle gelen talep müşterinin değil, formun sorunudur. Talep formunuz uygulamayı, konuyu ve önceliği baştan soruyorsa ve ekran görüntüsü eklemek kolaysa, "biraz daha bilgi verir misiniz" yazışmaları belirgin biçimde azalır.',
        ],
      },
    ],
    related: [
      { label: 'Ticket sistemi nedir, ne zaman gerekir?', path: '/rehber/ticket-sistemi-nedir' },
      { label: 'Talep açma özellikleri', path: '/ozellikler' },
    ],
  },
  {
    slug: 'ticket-sistemi-nedir',
    title: 'Ticket sistemi nedir, ne zaman gerekir?',
    description:
      'Ticket (destek talebi) sisteminin ne işe yaradığı, hangi belirtiler görüldüğünde gerektiği ve seçerken sorulacak sorular.',
    summary: 'Ticket sisteminin yaptığı iş, ihtiyaç duyduğunuzu gösteren belirtiler ve seçim yaparken sorulacak sorular.',
    published: '2026-12-02',
    readMinutes: 5,
    sections: [
      {
        heading: 'Ticket sistemi ne yapar?',
        paragraphs: [
          'Ticket sistemi (destek talebi sistemi, yardım masası yazılımı), müşterilerden gelen istekleri tek yerde toplar, her birine numara ve durum verir, ilgili kişiye yönlendirir ve çözülene kadar izler.',
          'Temel işi üç soruya her an yanıt verebilmektir: Kimden ne istek geldi? Kim bakıyor? Hangi aşamada?',
        ],
      },
      {
        heading: 'Ne zaman gerekir?',
        paragraphs: ['Şu belirtilerden birkaçını görüyorsanız e-posta ve mesajla takip sınırına gelmiştir:'],
        list: [
          'Müşteriler "talebim ne oldu" diye yeniden yazıyor.',
          'Aynı isteğe iki kişi yanıt veriyor ya da hiç kimse vermiyor.',
          'Bir ekip üyesi izne çıktığında işleri askıda kalıyor.',
          'Hangi müşterinin ne kadar destek aldığını söyleyemiyorsunuz.',
          '"Bunu daha önce konuşmuştuk" tartışmaları yaşanıyor.',
          'Destek ekibini büyütmeniz gerekip gerekmediğine rakamla karar veremiyorsunuz.',
        ],
      },
      {
        heading: 'Hangi türü size uygun?',
        paragraphs: [
          'Destek yazılımları kabaca iki gruba ayrılır. Çok kanallı platformlar WhatsApp, canlı destek, telefon ve sosyal medyayı bir araya getirir; çok sayıda son kullanıcıyla kısa konuşmalar yapan ekipler içindir. Talep odaklı sistemler ise çözümü zaman alan, takip gerektiren işleri yönetir; müşterisi şirketler olan ekiplere uygundur.',
          'Müşterileriniz size mesajlaşma uygulamasından yazan son kullanıcılarsa birinci gruba, sözleşmeli şirketlerse ikinci gruba bakmak doğru başlangıçtır.',
        ],
      },
      {
        heading: 'Seçerken sorulacak sorular',
        paragraphs: ['Özellik listelerinde kaybolmamak için şu sorular çoğu zaman yeterlidir:'],
        list: [
          'Müşteri yapısı: sistem müşteriyi kişi olarak mı, şirket olarak mı tanıyor?',
          'Yönlendirme: talep doğru kişiye kendiliğinden düşüyor mu?',
          'Takip: yanıt bekleyen talebi sistem hatırlatıyor mu?',
          'Ölçüm: çözüm süresi mesai saatine göre mi, takvim saatine göre mi hesaplanıyor?',
          'Maliyet: fiyat hangi para biriminde, neye göre artıyor?',
          'Öğrenme süresi: ekip ve müşteriler ilk gün kullanabilir mi?',
        ],
      },
      {
        heading: 'Küçük başlamak',
        paragraphs: [
          'İlk gün bütün kuralları tanımlamak gerekmez. Birkaç kategori, üç öncelik ve dört durumla (yeni, işleme alındı, cevaplandı, tamamlandı) başlamak; ihtiyaç ortaya çıktıkça eklemek en az dirençle karşılaşılan yoldur.',
        ],
      },
    ],
    related: [
      { label: 'Çok kanallı platform mu, sade talep sistemi mi?', path: '/karsilastirma/cok-kanalli-platformlar' },
      { label: 'Nasıl çalışır', path: '/nasil-calisir' },
    ],
  },
  {
    slug: 'ilk-yanit-ve-cozum-suresi',
    title: 'İlk yanıt süresi ve çözüm süresi nasıl ölçülür?',
    description:
      'Destek ekiplerinin iki temel ölçütü: ilk yanıt süresi ve çözüm süresi. Ortalama ile ortanca farkı ve sürelerin neden mesai saatine göre hesaplanması gerektiği.',
    summary: 'İki temel destek ölçütü, ortalama ile ortanca arasındaki fark ve mesai saatine göre ölçmenin önemi.',
    published: '2026-12-02',
    readMinutes: 4,
    sections: [
      {
        heading: 'İki temel ölçüt',
        paragraphs: [
          'İlk yanıt süresi, talebin açılmasından destek ekibinin ilk yanıtına kadar geçen süredir. Müşterinin "duyuldum" hissini belirler.',
          'Çözüm süresi, talebin açılmasından tamamlanmasına kadar geçen süredir. İşin gerçekten ne kadar sürdüğünü gösterir.',
        ],
      },
      {
        heading: 'Takvim saati mi, mesai saati mi?',
        paragraphs: [
          'Cuma 17:45\'te açılıp pazartesi 09:30\'da yanıtlanan bir talep takvim saatiyle yaklaşık 64 saat beklemiştir. Mesainiz hafta içi 09:00 - 18:00 ise ekibiniz bu talebe 45 dakikada yanıt vermiştir.',
          'Süreleri takvim saatiyle ölçmek, ekibi çalışmadığı saatler için cezalandırır ve rakamları anlamsızlaştırır. Sağlıklı ölçüm, yalnız mesai içinde geçen süreyi sayar; gece, hafta sonu ve kapalı günler hesaba girmez.',
        ],
      },
      {
        heading: 'Ortalama yanıltabilir',
        paragraphs: [
          'On talebin dokuzu bir saatte, biri üç haftada çözüldüyse ortalama çözüm süresi günlerle ifade edilir; oysa tipik talep bir saatte çözülmektedir. Bu yüzden ortalamanın yanında ortancaya (medyan) da bakılır: taleplerin yarısı bu süreden kısa, yarısı uzun sürmüştür.',
          'Ortalama ile ortanca arasındaki fark büyükse, birkaç uzun süren talep vardır ve onlara ayrıca bakmak gerekir.',
        ],
      },
      {
        heading: 'Hedef süre koymak',
        paragraphs: [
          'Her önceliğe bir hedef çözüm süresi vermek, "acil" sözcüğünü tartışmadan çıkarır. Örneğin yüksek öncelik için 4 saat, normal için 1 iş günü. Hedefi aşan talepler listede işaretlendiğinde ekip neye öncelik vereceğini görür.',
          'İzlenecek oran basittir: hedef sürede kapanan taleplerin tüm kapanan taleplere oranı.',
        ],
      },
      {
        heading: 'Rakamı bağlamıyla okumak',
        paragraphs: ['Süreler tek başına hüküm vermek için yeterli değildir. Şunlarla birlikte okunmalıdır:'],
        list: [
          'Önceki dönemle karşılaştırma: iyileşiyor mu, kötüleşiyor mu?',
          'Talep sayısı: süre uzadıysa yük mü arttı?',
          'Kırılım: süreyi uzatan belirli bir uygulama, konu ya da müşteri mi?',
          'Memnuniyet puanı: hızlı kapanan talep gerçekten çözülmüş mü?',
        ],
      },
    ],
    related: [
      { label: 'Raporlar', path: '/ozellikler' },
      { label: 'Destek talebi nedir?', path: '/rehber/destek-talebi-nedir' },
    ],
  },
  {
    slug: 'destek-taleplerini-onceliklendirme',
    title: 'Destek taleplerini önceliklendirme: basit bir yöntem',
    description:
      'Destek taleplerine öncelik vermek için etki ve aciliyete dayanan basit bir yöntem, öncelik seviyeleri ve sık yapılan hatalar.',
    summary: 'Etki ve aciliyete dayanan üç seviyeli basit bir öncelik yöntemi ve sık yapılan hatalar.',
    published: '2026-12-02',
    readMinutes: 4,
    sections: [
      {
        heading: 'Neden öncelik?',
        paragraphs: [
          'Öncelik tanımlı değilse sıra, en çok arayan müşteriye göre belirlenir. Bu hem sessiz müşteriye haksızlıktır hem de ekibin gününü başkalarının yönetmesi demektir.',
        ],
      },
      {
        heading: 'İki soru: etki ve aciliyet',
        paragraphs: ['Bir talebin önceliğini iki soru belirler:'],
        list: [
          'Etki: sorun kaç kişiyi, işin ne kadarını etkiliyor? (Tek kullanıcı mı, bütün şirket mi?)',
          'Aciliyet: iş durdu mu, yoksa geçici bir çözümle devam edilebiliyor mu?',
        ],
      },
      {
        heading: 'Üç seviye çoğu ekibe yeter',
        paragraphs: ['Seviye sayısı arttıkça ayrım bulanıklaşır. Başlangıç için şu üçü yeterlidir:'],
        list: [
          'Yüksek: iş durdu, geçici çözüm yok (sipariş alınamıyor, fatura kesilemiyor).',
          'Normal: iş aksıyor ama sürüyor ya da geçici çözüm var.',
          'Düşük: soru, iyileştirme isteği, görsel kusur.',
        ],
      },
      {
        heading: 'Müşterinin önceliği ile talebin önceliği ayrı şeylerdir',
        paragraphs: [
          'Bazı müşterileriniz sözleşme gereği önceliklidir. Bu, o müşterinin her talebinin "yüksek" olduğu anlamına gelmez; aynı öncelikteki talepler arasında onun talebinin önce ele alınacağı anlamına gelir. İkisini ayrı tutmak, öncelik seviyelerinin anlamını korur.',
        ],
      },
      {
        heading: 'Sık yapılan hatalar',
        paragraphs: ['Öncelik sistemini işlemez hâle getiren alışkanlıklar şunlardır:'],
        list: [
          'Her şeyi "yüksek" açmaya izin vermek: tanımı formda açıkça yazın.',
          'Önceliği bir kez verip unutmak: durum değiştikçe öncelik de güncellenmelidir.',
          'Hedef süre koymamak: süresi olmayan öncelik yalnız bir etikettir.',
          'Düşük öncelikleri hiç ele almamak: haftada belirli bir zamanı onlara ayırın.',
        ],
      },
    ],
    related: [
      { label: 'İlk yanıt süresi ve çözüm süresi nasıl ölçülür?', path: '/rehber/ilk-yanit-ve-cozum-suresi' },
      { label: 'Yönlendirme ve öncelik özellikleri', path: '/ozellikler' },
    ],
  },
];

export function findGuide(slug: string | null): GuideArticle | undefined {
  return GUIDES.find(guide => guide.slug === slug);
}
