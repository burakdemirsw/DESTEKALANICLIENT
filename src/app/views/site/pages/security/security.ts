import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteLink } from '@core/models/site/site.models';
import { SeoService } from '@core/services/seo.service';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SitePageHead } from '../../components/site-page-head/site-page-head';
import { SITE_LEGAL_LINKS } from '../../content/site-nav.content';

interface SecurityTopic {
  icon: string;
  title: string;
  points: string[];
}

/**
 * Güvenlik (/guvenlik). YALNIZ üründe çalışan ve doğrulanabilen önlemler yazılır. Sertifika (ISO vb.), "uçtan uca
 * şifreleme", verinin barındırıldığı yer ve yedekleme sıklığı gibi doğrulanmamış / kararlaştırılmamış bilgiler
 * yazılmaz; kesinleşince ilgili başlığa eklenir.
 */
@Component({
  selector: 'app-site-security',
  imports: [RouterLink, SitePageHead, SiteCta],
  templateUrl: './security.html',
})
export class SecurityPage {
  readonly legalLinks: SiteLink[] = SITE_LEGAL_LINKS;

  readonly topics: SecurityTopic[] = [
    {
      icon: 'fa-solid fa-user-shield',
      title: 'Erişim ve yetki',
      points: [
        'Her müşteri şirketin kullanıcıları yalnız kendi şirketinin taleplerini, kullanıcılarını ve bilgilerini görür.',
        'Yetki ekranda değil sunucuda denetlenir; menüde görünmeyen bir sayfaya adresi yazılarak da girilemez.',
        'Tanım ve ayar ekranlarını yalnız destek ekibinin yöneticileri değiştirebilir.',
        'Destek ekibinin iç notları müşteriye gösterilmez ve e-postayla gönderilmez.',
      ],
    },
    {
      icon: 'fa-solid fa-key',
      title: 'Hesap ve oturum',
      points: [
        'Şifre değiştirildiğinde kullanıcının diğer cihazlardaki oturumları kapatılır.',
        'Unutulan şifre, e-posta adresine gönderilen tek kullanımlık kodla yenilenir.',
        'Bildirim e-postaları yalnız adresini doğrulamış kullanıcılara gönderilir.',
        'Yönetici bir kullanıcının şifresini sıfırladığında o kullanıcının oturumları kapatılır.',
      ],
    },
    {
      icon: 'fa-solid fa-file-shield',
      title: 'Dosya ekleri',
      points: [
        'Çalıştırılabilir dosyalar, içeriği uzantısıyla uyuşmayan dosyalar ve makrolu Office belgeleri reddedilir.',
        'ZIP arşivlerinin içindeki dosyalar da aynı denetimden geçer.',
        'Talep ekleri, talebi görme yetkisi olan kullanıcılara açılır.',
      ],
    },
    {
      icon: 'fa-solid fa-clock-rotate-left',
      title: 'Kayıt ve izlenebilirlik',
      points: [
        'Durum, öncelik, atama ve kategori değişiklikleri talebin geçmişine kimin yaptığıyla birlikte yazılır.',
        'Sistemin kendiliğinden yaptığı işlemler (hatırlatma, otomatik tamamlama) geçmişte "Sistem" adıyla görünür.',
        'Düzenlenen mesajda "Düzenlendi" bilgisi ve düzenleme zamanı yer alır.',
      ],
    },
  ];

  readonly storedData = [
    'Kullanıcının adı, soyadı, e-posta adresi ve isteğe bağlı telefon numarası',
    'Şirket bilgileri ve şirkete kaydedilen iletişim bilgileri (ör. telefon, uzaktan bağlantı numarası)',
    'Taleplerin konusu, açıklaması, yazışmaları ve ekleri',
    'Talep geçmişi ve bildirim kayıtları',
  ];

  constructor() {
    inject(SeoService).apply({
      title: 'Güvenlik: erişim, oturum ve dosya güvenliği',
      description:
        'Destek talebi sisteminde şirket bazlı yetki, oturum güvenliği, dosya eki denetimi ve işlem kayıtları nasıl çalışır; sistemde hangi veriler tutulur.',
    });
  }
}
