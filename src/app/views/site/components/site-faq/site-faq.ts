import { Component, Input } from '@angular/core';
import { FaqItem } from '@core/models/site/site.models';

/**
 * Soru-cevap listesi. Tarayıcının kendi aç / kapa öğesi (<details>) kullanılır: yanıtlar sayfanın içindedir,
 * arama motoru okur, klavyeyle açılır.
 */
@Component({
  selector: 'app-site-faq',
  templateUrl: './site-faq.html',
})
export class SiteFaq {
  @Input({ required: true }) items: FaqItem[] = [];
}
