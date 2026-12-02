import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SiteCollection } from '@core/models/site/site.models';
import { SeoService } from '@core/services/seo.service';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SitePageHead } from '../../components/site-page-head/site-page-head';
import { SITE_COLLECTIONS, SiteCollectionKey } from '../../content/collections.content';

/**
 * Liste sayfası: Çözümler (/cozumler), Karşılaştırma (/karsilastirma) ve Rehber (/rehber) aynı bileşeni kullanır.
 * Hangi listenin gösterileceği rotanın `collection` verisinden gelir; yeni liste collections.content.ts'e eklenir.
 */
@Component({
  selector: 'app-site-collection-index',
  imports: [RouterLink, SitePageHead, SiteCta],
  templateUrl: './collection-index.html',
})
export class CollectionIndexPage {
  readonly collection: SiteCollection;

  constructor() {
    const key = inject(ActivatedRoute).snapshot.data['collection'] as SiteCollectionKey;
    this.collection = SITE_COLLECTIONS[key];
    inject(SeoService).apply(this.collection.seo);
  }
}
