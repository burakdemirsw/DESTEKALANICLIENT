import { Component, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { breadcrumbJsonLd } from '@/app/utils/site-seo';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SolutionPage as SolutionContent } from '@core/models/site/site.models';
import { SeoService } from '@core/services/seo.service';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SiteFaq } from '../../components/site-faq/site-faq';
import { SiteMock } from '../../components/site-mock/site-mock';
import { SitePageHead } from '../../components/site-page-head/site-page-head';
import { faqJsonLd } from '../../content/faq.content';
import { findSolution } from '../../content/solutions.content';
import { SITE_TEXT_PARAMS } from '../../content/site-text';

/** Çözüm sayfası (/cozumler/:slug). İçerik solutions.content.ts'tedir; bilinmeyen adres 404 sayfasına düşer. */
@Component({
  selector: 'app-site-solution',
  imports: [RouterLink, SitePageHead, SiteMock, SiteFaq, SiteCta, TranslatePipe],
  templateUrl: './solution.html',
})
export class SolutionPage implements OnDestroy {
  readonly textParams = SITE_TEXT_PARAMS;
  solution: SolutionContent | null = null;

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
    const solution = findSolution(slug);
    if (!solution) {
      this.router.navigate(['/error/404'], { skipLocationChange: true });
      return;
    }

    this.solution = solution;
    this.seo.apply({
      title: t(solution.title),
      description: t(solution.description),
      jsonLd: [
        breadcrumbJsonLd(
          [
            { label: t('Anasayfa'), path: '/home' },
            { label: t('Çözümler'), path: '/cozumler' },
            { label: t(solution.name), path: `/cozumler/${solution.slug}` },
          ],
          path => this.seo.absoluteUrl(path),
        ),
        ...(solution.faq.length ? [faqJsonLd(solution.faq)] : []),
      ],
    });
  }
}
