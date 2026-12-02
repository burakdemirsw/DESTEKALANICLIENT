import { DOCUMENT } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SiteFooter } from '../components/site-footer/site-footer';
import { SiteHeader } from '../components/site-header/site-header';

/**
 * Herkese açık tanıtım sitesinin yerleşimi: üst menü + sayfa + alt bilgi. Guard ve yan menü yoktur; panel
 * /dashboard'dadır. Stiller assets/scss/pages/_site.scss'tedir (hepsi `.site` altında).
 */
@Component({
  selector: 'app-site-layout',
  imports: [RouterOutlet, SiteHeader, SiteFooter, TranslatePipe],
  templateUrl: './site-layout.html',
})
export class SiteLayout implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private navigationSub: Subscription | null = null;

  ngOnInit(): void {
    // Sayfa değişince en üste, adreste # varsa o bölüme gidilir (router'ın genel ayarına dokunulmaz)
    this.navigationSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => this.scrollFor(event.urlAfterRedirects));
  }

  ngOnDestroy(): void {
    this.navigationSub?.unsubscribe();
  }

  /** "İçeriğe geç": klavyeyle gezen ziyaretçi menüyü atlar (base href yüzünden düz #bağlantı kullanılmaz) */
  skipToContent(event: Event): void {
    event.preventDefault();
    this.document.getElementById('icerik')?.focus();
  }

  private scrollFor(url: string): void {
    const fragment = url.split('#')[1];
    const view = this.document.defaultView;
    if (!fragment) {
      view?.scrollTo(0, 0);
      return;
    }
    // Bölüm, sayfa çizildikten sonra bulunur
    view?.setTimeout(() => this.document.getElementById(fragment)?.scrollIntoView(), 0);
  }
}
