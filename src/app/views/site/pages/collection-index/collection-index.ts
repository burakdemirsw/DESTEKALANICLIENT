import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SiteCollection } from '@core/models/site/site.models';
import { SeoService } from '@core/services/seo.service';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SitePageHead } from '../../components/site-page-head/site-page-head';
import { SITE_COLLECTIONS, SiteCollectionKey } from '../../content/collections.content';
import { SITE_TEXT_PARAMS } from '../../content/site-text';

/**
 * Liste sayfası: Çözümler (/cozumler), Karşılaştırma (/karsilastirma) ve Rehber (/rehber) aynı bileşeni kullanır.
 * Hangi listenin gösterileceği rotanın `collection` verisinden gelir; yeni liste collections.content.ts'e eklenir.
 */
@Component({
  selector: 'app-site-collection-index',
  imports: [RouterLink, SitePageHead, SiteCta, TranslatePipe],
  templateUrl: './collection-index.html',
})
export class CollectionIndexPage {
  readonly collection: SiteCollection;
  readonly textParams = SITE_TEXT_PARAMS;

  constructor() {
    const key = inject(ActivatedRoute).snapshot.data['collection'] as SiteCollectionKey;
    this.collection = SITE_COLLECTIONS[key];
    const seo = this.collection.seo;
    inject(SeoService).apply({ ...seo, title: t(seo.title), description: t(seo.description) });
  }
}
