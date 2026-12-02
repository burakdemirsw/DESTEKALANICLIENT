import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteLink } from '@core/models/site/site.models';
import { SITE_PRIMARY_CTA } from '../../content/site-nav.content';

/** Sayfa sonundaki koyu çağrı bandı. Ana düğme her sayfada aynıdır (SITE_PRIMARY_CTA). */
@Component({
  selector: 'app-site-cta',
  imports: [RouterLink],
  templateUrl: './site-cta.html',
})
export class SiteCta {
  @Input() title = 'Taleplerinizi tek yerden yönetmeye hazır mısınız?';
  @Input() text = 'Ekibinizi ve müşteri yapınızı dinleyelim, ürünü kendi senaryonuzla birlikte inceleyelim.';
  /** İkinci, daha sakin bağlantı (ör. Fiyatlandırma) */
  @Input() secondary: SiteLink = { label: 'Fiyatlandırmayı görün', path: '/fiyatlandirma' };

  readonly primary = SITE_PRIMARY_CTA;
}
