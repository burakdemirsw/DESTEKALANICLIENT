import { Component, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { articleJsonLd, breadcrumbJsonLd, formatSiteDate } from '@/app/utils/site-seo';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { GuideArticle } from '@core/models/site/site.models';
import { SeoService } from '@core/services/seo.service';
import { SiteCta } from '../../components/site-cta/site-cta';
import { findGuide } from '../../content/guides.content';

/** Rehber yazısı (/rehber/:slug). İçerik guides.content.ts'tedir; bilinmeyen adres 404 sayfasına düşer. */
@Component({
  selector: 'app-site-guide-article',
  imports: [RouterLink, SiteCta, TranslatePipe],
  templateUrl: './guide-article.html',
})
export class GuideArticlePage implements OnDestroy {
  article: GuideArticle | null = null;
  publishedText = '';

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
    const article = findGuide(slug);
    if (!article) {
      this.router.navigate(['/error/404'], { skipLocationChange: true });
      return;
    }

    this.article = article;
    this.publishedText = formatSiteDate(article.published);
    const path = `/rehber/${article.slug}`;
    const title = t(article.title);
    const description = t(article.description);
    this.seo.apply({
      title,
      description,
      type: 'article',
      jsonLd: [
        articleJsonLd(title, description, article.published, this.seo.absoluteUrl(path)),
        breadcrumbJsonLd(
          [
            { label: t('Anasayfa'), path: '/home' },
            { label: t('Rehber'), path: '/rehber' },
            { label: title, path },
          ],
          crumbPath => this.seo.absoluteUrl(crumbPath),
        ),
      ],
    });
  }
}
