import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SiteLegalLink } from '@core/models/site-content/site-content.models';
import { SiteContentService } from '@core/services/site-content.service';
import { appName, credits, currentYear } from '@/app/constants';
import { SITE_PHONE } from '@/app/utils/site-contact';
import { pickLanguage } from '@/app/utils/site-content';
import { APP_BUILD_DATE, APP_VERSION } from '@/environments/version';
import { SITE_FOOTER_COLUMNS, SITE_PRIMARY_CTA } from '../../content/site-nav.content';

/** Tanıtım sitesinin alt bilgisi: site haritası, geliştiren firma ve sürüm. */
@Component({
  selector: 'app-site-footer',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './site-footer.html',
})
export class SiteFooter implements OnInit {
  private readonly siteContent = inject(SiteContentService);

  readonly appName = appName;
  readonly credits = credits;
  readonly year = currentYear;
  readonly columns = SITE_FOOTER_COLUMNS;
  /** Yalnız metni yayında olan yasal sayfalar (veritabanından; alınamazsa satır çizilmez) */
  legalLinks: SiteLegalLink[] = [];
  readonly cta = SITE_PRIMARY_CTA;
  readonly phone = SITE_PHONE;
  // Sürüm Notları yalnız yöneticiye açık; bu sayfa rolü bilmediği için sürüm düz metindir
  readonly appVersion = APP_VERSION;
  /** Yayın tarihi: sürümün build tarihi ("26.11.2026 21:13"); yalnız gün gösterilir, saat ipucundadır */
  readonly buildDate = APP_BUILD_DATE;
  readonly releaseDate = APP_BUILD_DATE.split(' ')[0];

  async ngOnInit(): Promise<void> {
    this.legalLinks = await this.siteContent.getLegalLinks();
  }

  legalTitle(link: SiteLegalLink): string {
    return pickLanguage(link.title, link.titleEn);
  }
}
