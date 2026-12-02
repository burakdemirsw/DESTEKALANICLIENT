import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { appName } from '@/app/constants';
import { SeoMeta } from '@core/models/site/site.models';

const JSON_LD_ID = 'site-json-ld';

// index.html'deki varsayılan açıklama; panel sayfalarına dönülünce geri yazılır
const DEFAULT_DESCRIPTION =
  'Destek taleplerini tek yerden toplayan, sorumlusuna yönlendiren ve ölçen destek talebi yönetim sistemi.';

/**
 * Tanıtım sayfalarının arama motoru bilgisi: başlık, açıklama, kalıcı adres (canonical), paylaşım önizlemesi
 * (Open Graph) ve yapısal veri. Her tanıtım sayfası açılırken `apply` çağırır; panel / giriş sayfalarına geçilince
 * `reset` bunları kaldırır ve sayfayı dizine kapatır (App).
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  apply(seo: SeoMeta): void {
    const fullTitle = `${seo.title} | ${appName}`;
    const url = this.currentUrl();

    this.title.setTitle(fullTitle);
    this.meta.updateTag({ name: 'description', content: seo.description });
    this.meta.updateTag({ name: 'robots', content: seo.noindex ? 'noindex, follow' : 'index, follow' });
    this.meta.updateTag({ property: 'og:title', content: fullTitle });
    this.meta.updateTag({ property: 'og:description', content: seo.description });
    this.meta.updateTag({ property: 'og:type', content: seo.type ?? 'website' });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.setCanonical(url);
    this.setJsonLd(seo.jsonLd ?? []);
  }

  /** Panel, giriş ve hata sayfaları: dizine girmez, tanıtım sayfasından kalan bilgi temizlenir */
  reset(): void {
    this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
    this.meta.updateTag({ name: 'description', content: DEFAULT_DESCRIPTION });
    this.setCanonical(null);
    this.setJsonLd([]);
  }

  /** Sayfanın tam adresi (query ve # olmadan); yapısal veride de kullanılır */
  currentUrl(): string {
    const path = this.router.url.split(/[?#]/)[0];
    return `${this.document.location.origin}${path}`;
  }

  absoluteUrl(path: string): string {
    return `${this.document.location.origin}${path}`;
  }

  private setCanonical(url: string | null): void {
    const head = this.document.head;
    let link = head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!url) {
      link?.remove();
      return;
    }
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'canonical';
      head.appendChild(link);
    }
    link.href = url;
  }

  private setJsonLd(items: object[]): void {
    this.document.getElementById(JSON_LD_ID)?.remove();
    if (!items.length) {
      return;
    }
    const script = this.document.createElement('script');
    script.id = JSON_LD_ID;
    script.type = 'application/ld+json';
    // "<" kaçışı: içerikte "</script>" geçse de etiket kapanmaz
    script.textContent = JSON.stringify(items.length === 1 ? items[0] : items).replace(/</g, '\\u003c');
    this.document.head.appendChild(script);
  }
}
