import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SiteLink } from '@core/models/site/site.models';
import { SITE_PRIMARY_CTA } from '../../content/site-nav.content';

/**
 * Sayfa sonundaki koyu çağrı bandı. Ana düğme her sayfada aynıdır (SITE_PRIMARY_CTA). Verilen başlık, metin ve ikinci
 * bağlantı olduğu gibi gösterilir (çağıran çevirir); varsayılanlar burada çevrilir.
 */
@Component({
  selector: 'app-site-cta',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './site-cta.html',
})
export class SiteCta {
  @Input() title = t('Taleplerinizi tek yerden yönetmeye hazır mısınız?');
  @Input() text = t('Firmanızı ücretsiz kaydedin; destek yapınızı birkaç adımda kurup talepleri toplamaya başlayın.');
  /** İkinci, daha sakin bağlantı (ör. Fiyatlandırma) */
  @Input() secondary: SiteLink = { label: t('Fiyatlandırmayı görün'), path: '/fiyatlandirma' };

  readonly primary = SITE_PRIMARY_CTA;
}
