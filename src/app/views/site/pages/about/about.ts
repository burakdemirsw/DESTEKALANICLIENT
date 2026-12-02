import { Component } from '@angular/core';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SiteTextPage } from '../../components/site-text-page/site-text-page';

/**
 * Hakkımızda (/hakkimizda). Başlık, açıklama ve metin veritabanındadır (Tanıtım Sitesi > Sayfa Metinleri, anahtar
 * "hakkimizda"); sayfa yalnız çerçeveyi çizer.
 */
@Component({
  selector: 'app-site-about',
  imports: [SiteTextPage, SiteCta, TranslatePipe],
  templateUrl: './about.html',
})
export class AboutPage {}
