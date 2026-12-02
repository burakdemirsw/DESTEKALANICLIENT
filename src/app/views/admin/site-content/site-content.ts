import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { UrlQueryStateService } from '@core/services/url-query-state.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SiteListState } from './site-content-admin';
import { SitePlansTab } from './plans/site-plans';
import { SitePagesTab } from './pages/site-pages';
import { SiteSettingsTab } from './settings/site-settings';

type SiteContentTab = 'planlar' | 'sayfalar' | 'ayarlar';

const TABS: readonly SiteContentTab[] = ['planlar', 'sayfalar', 'ayarlar'];
const DEFAULT_TAB: SiteContentTab = 'planlar';

/**
 * Tanıtım Sitesi: sitedeki planlar ve fiyatlar, sayfa metinleri (Hakkımızda, Güvenlik, yasal metinler) ve iletişim
 * formu alıcıları (API `SiteContent`, yalnız Platform Yöneticisi; yetkiyi API verir). Her sekme ayrı bileşendir; sayfa
 * yalnız seçili sekmeyi ve sekmedeki aramayı adreste tutar (`sekme`, `q`, `page`).
 */
@Component({
  selector: 'app-site-content-page',
  imports: [TranslatePipe, SitePlansTab, SitePagesTab, SiteSettingsTab],
  templateUrl: './site-content.html',
  styleUrl: './site-content.scss',
})
export class SiteContentPage implements OnInit {
  activeTab: SiteContentTab = DEFAULT_TAB;
  // Sekme açılırken adresten okunan arama / sayfa; sekme değişince sıfırlanır
  initialQuery = '';
  initialPage = 1;

  constructor(
    private urlState: UrlQueryStateService,
    private route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    const tab = this.urlState.read(this.route, 'sekme') as SiteContentTab;
    this.activeTab = TABS.includes(tab) ? tab : DEFAULT_TAB;
    this.initialQuery = this.urlState.read(this.route, 'q');
    const page = Number(this.urlState.read(this.route, 'page'));
    this.initialPage = Number.isInteger(page) && page > 0 ? page : 1;
  }

  setTab(tab: SiteContentTab): void {
    if (tab === this.activeTab) return;
    this.activeTab = tab;
    this.initialQuery = '';
    this.initialPage = 1;
    this.writeUrl({ query: '', page: 1 });
  }

  onListState(state: SiteListState): void {
    this.writeUrl(state);
  }

  private writeUrl(state: SiteListState): void {
    this.urlState.write(this.route, {
      sekme: this.activeTab === DEFAULT_TAB ? null : this.activeTab,
      q: state.query.trim(),
      page: state.page > 1 ? state.page : null,
    });
  }
}
