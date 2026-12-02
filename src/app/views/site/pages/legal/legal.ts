import { Component, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { formatSiteDate } from '@/app/utils/site-seo';
import { LegalDocument } from '@core/models/site/site.models';
import { SeoService } from '@core/services/seo.service';
import { findLegalDocument } from '../../content/legal.content';

/**
 * Yasal sayfa (/yasal/:slug): Kullanım Koşulları, Gizlilik, KVKK, Çerez. Metinler legal.content.ts'tedir; metni
 * girilmemiş sayfa "hazırlanıyor" notuyla açılır ve arama motoruna kapalıdır. Bilinmeyen adres 404'e düşer.
 */
@Component({
  selector: 'app-site-legal',
  imports: [RouterLink],
  templateUrl: './legal.html',
})
export class LegalPage implements OnDestroy {
  document: LegalDocument | null = null;
  updatedText = '';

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
    const document = findLegalDocument(slug);
    if (!document) {
      this.router.navigate(['/error/404'], { skipLocationChange: true });
      return;
    }

    this.document = document;
    this.updatedText = document.updated ? formatSiteDate(document.updated) : '';
    this.seo.apply({
      title: document.title,
      description: document.description,
      noindex: !document.published,
    });
  }
}
