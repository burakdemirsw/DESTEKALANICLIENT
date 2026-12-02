import { Component, inject } from '@angular/core';
import { appName, credits } from '@/app/constants';
import { SeoService } from '@core/services/seo.service';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SitePageHead } from '../../components/site-page-head/site-page-head';

/** Hakkımızda (/hakkimizda): ürünü geliştiren firma, ürünün nereden çıktığı ve tasarım ilkeleri. */
@Component({
  selector: 'app-site-about',
  imports: [SitePageHead, SiteCta],
  templateUrl: './about.html',
})
export class AboutPage {
  readonly appName = appName;
  readonly credits = credits;

  readonly principles = [
    {
      icon: 'fa-solid fa-bullseye',
      title: 'Tek işi iyi yapmak',
      text: 'Ürün yalnız destek talebini yönetir. Her yeni özellik için önce "talep yönetimini kolaylaştırıyor mu" diye sorarız.',
    },
    {
      icon: 'fa-solid fa-eye',
      title: 'Müşteriye açıklık',
      text: 'Talebi açan kişi işin hangi aşamada olduğunu sormadan görür; mesai dışındaysa ne zaman bakılacağını bilir.',
    },
    {
      icon: 'fa-solid fa-scale-balanced',
      title: 'Adil ölçüm',
      text: 'Süreler mesai saatine göre hesaplanır; ekip çalışmadığı saatler için değerlendirilmez.',
    },
    {
      icon: 'fa-solid fa-comment-slash',
      title: 'Abartısız dil',
      text: 'Üründe olmayanı var gibi göstermeyiz. Size uygun değilse bunu da söyleriz.',
    },
  ];

  constructor() {
    inject(SeoService).apply({
      title: 'Hakkımızda',
      description: `${appName}, ${credits.name} tarafından geliştirilen destek talebi yönetim sistemidir. Ürünün nasıl ortaya çıktığı ve tasarım ilkeleri.`,
    });
  }
}
