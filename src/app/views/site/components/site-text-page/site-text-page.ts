import { Component, Input, OnChanges, inject } from '@angular/core';
import { Router } from '@angular/router';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SitePage } from '@core/models/site-content/site-content.models';
import { SeoService } from '@core/services/seo.service';
import { SiteContentService } from '@core/services/site-content.service';
import { fillSitePlaceholders, pickLanguage } from '@/app/utils/site-content';
import { formatSiteDate } from '@/app/utils/site-seo';
import { SiteMarkup } from '../site-markup/site-markup';
import { SitePageHead } from '../site-page-head/site-page-head';

/**
 * Veritabanındaki bir sayfa metnini (Tanıtım Sitesi > Sayfa Metinleri; API `SiteContent/pages/{key}`) başlığı,
 * açıklaması ve arama motoru bilgileriyle çizer: Hakkımızda, Güvenlik ve yasal sayfalar bunu kullanır. Sayfaya özel
 * ek blok (ör. Güvenlik'teki yasal bağlantılar) içerik olarak verilir ve metnin altına çizilir.
 *
 * Yayında olmayan ya da yüklenemeyen metin "hazırlanıyor" notuyla açılır ve arama motoruna kapalıdır. Yalnız yasal
 * sayfada (anahtar adresten gelir: /yasal/:slug) API'de olmayan anahtar 404'e düşer; Hakkımızda / Güvenlik'in anahtarı
 * kodda sabittir, kayıt yoksa (ya da API eskiyse) sayfa yine "hazırlanıyor" notuyla açılır.
 */
@Component({
  selector: 'app-site-text-page',
  imports: [SitePageHead, SiteMarkup, TranslatePipe],
  templateUrl: './site-text-page.html',
})
export class SiteTextPage implements OnChanges {
  @Input({ required: true }) key = '';
  @Input() eyebrow = '';
  /** Yasal metin: dar sütun ve "Son güncelleme" tarihi */
  @Input() legal = false;

  /** Metin yayında değilken (ya da yüklenemezken) gösterilen not; bağlantı metin biçimiyle yazılır, tek cümle çevrilir */
  readonly pendingText = t(
    'Bu metin hazırlanıyor. Konuyla ilgili sorularınızı [iletişim formundan](/iletisim?konu=diger) bize yazabilirsiniz.',
  );

  loading = true;
  title = '';
  description = '';
  body = '';
  updatedText = '';

  private readonly siteContent = inject(SiteContentService);
  private readonly seo = inject(SeoService);
  private readonly router = inject(Router);
  /** Hızlı geçişte (/yasal/a → /yasal/b) geç gelen eski yanıt yeni sayfanın üzerine yazmasın */
  private requestId = 0;

  ngOnChanges(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    const requestId = ++this.requestId;
    this.loading = true;
    this.title = this.eyebrow;
    this.seo.apply({ title: this.eyebrow, description: '', noindex: true });

    const { page, notFound } = await this.siteContent.getPage(this.key);
    if (requestId !== this.requestId) return;

    if (notFound && this.legal) {
      this.router.navigate(['/error/404'], { skipLocationChange: true });
      return;
    }
    this.apply(page);
    this.loading = false;
  }

  private apply(page: SitePage | null): void {
    const published = !!page?.isPublished;
    this.title = page ? fillSitePlaceholders(pickLanguage(page.title, page.titleEn)) : this.eyebrow;
    this.description = page ? fillSitePlaceholders(pickLanguage(page.description, page.descriptionEn)) : '';
    this.body = published ? pickLanguage(page!.body, page!.bodyEn) : '';
    this.updatedText = published && page!.contentUpdatedDate ? formatSiteDate(page!.contentUpdatedDate.slice(0, 10)) : '';

    this.seo.apply({
      title: this.title,
      description: this.description,
      noindex: !published || !this.body,
    });
  }
}
