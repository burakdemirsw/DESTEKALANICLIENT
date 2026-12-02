import { Component, Input } from '@angular/core';

/** İç sayfaların başlığı: küçük üst başlık, H1 ve giriş cümlesi. Düğmeler içerik olarak verilir. */
@Component({
  selector: 'app-site-page-head',
  templateUrl: './site-page-head.html',
})
export class SitePageHead {
  @Input() eyebrow = '';
  @Input({ required: true }) title = '';
  @Input() lead = '';
}
