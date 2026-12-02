import { Component, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { breadcrumbJsonLd } from '@/app/utils/site-seo';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { ComparisonPage as ComparisonContent } from '@core/models/site/site.models';
import { SeoService } from '@core/services/seo.service';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SiteFaq } from '../../components/site-faq/site-faq';
import { SitePageHead } from '../../components/site-page-head/site-page-head';
import { COMPARISONS, findComparison } from '../../content/comparisons.content';
import { faqJsonLd } from '../../content/faq.content';
import { SITE_TEXT_PARAMS } from '../../content/site-text';

/**
 * Karşılaştırma sayfası (/karsilastirma/:slug). İçerik comparisons.content.ts'tedir; rakip ürün / marka adı
 * yazılmaz (oradaki açıklamaya bakın). Bilinmeyen adres 404 sayfasına düşer.
 */
@Component({
  selector: 'app-site-comparison',
  imports: [RouterLink, SitePageHead, SiteFaq, SiteCta, TranslatePipe],
  templateUrl: './comparison.html',
})
export class ComparisonPage implements OnDestroy {
  readonly textParams = SITE_TEXT_PARAMS;
  comparison: ComparisonContent | null = null;
  others: ComparisonContent[] = [];

  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly paramSub: Subscription;

  constructor() {
    this.paramSub = inject(ActivatedRoute).paramMap.subscribe(params => this.load(params.get('slug')));
  }

  ngOnDestroy(): void {
    this.paramSub.unsubscribe();
  }

  private load(slug: string | null): void {
    const comparison = findComparison(slug);
    if (!comparison) {
      this.router.navigate(['/error/404'], { skipLocationChange: true });
      return;
    }

    this.comparison = comparison;
    this.others = COMPARISONS.filter(other => other.slug !== comparison.slug);
    this.seo.apply({
      title: t(comparison.title),
      description: t(comparison.description),
      jsonLd: [
        breadcrumbJsonLd(
          [
            { label: t('Anasayfa'), path: '/home' },
            { label: t('Karşılaştırma'), path: '/karsilastirma' },
            { label: t(comparison.name), path: `/karsilastirma/${comparison.slug}` },
          ],
          path => this.seo.absoluteUrl(path),
        ),
        ...(comparison.faq.length ? [faqJsonLd(comparison.faq)] : []),
      ],
    });
  }
}
