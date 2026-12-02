import { Component, Input } from '@angular/core';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { FaqItem } from '@core/models/site/site.models';
import { SITE_TEXT_PARAMS } from '../../content/site-text';

/**
 * Soru-cevap listesi. Tarayıcının kendi aç / kapa öğesi (<details>) kullanılır: yanıtlar sayfanın içindedir,
 * arama motoru okur, klavyeyle açılır.
 */
@Component({
  selector: 'app-site-faq',
  imports: [TranslatePipe],
  templateUrl: './site-faq.html',
})
export class SiteFaq {
  @Input({ required: true }) items: FaqItem[] = [];

  /** Soru ve yanıtlar Türkçe anahtardır, gösterilirken çevrilir; `{app}` ürün adıyla dolar */
  readonly textParams = SITE_TEXT_PARAMS;
}
