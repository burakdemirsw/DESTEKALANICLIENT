import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { appName, credits, currentYear } from '@/app/constants';
import { APP_BUILD_DATE, APP_VERSION } from '@/environments/version';
import { SITE_FOOTER_COLUMNS, SITE_LEGAL_LINKS, SITE_PRIMARY_CTA } from '../../content/site-nav.content';

/** Tanıtım sitesinin alt bilgisi: site haritası, geliştiren firma ve sürüm. */
@Component({
  selector: 'app-site-footer',
  imports: [RouterLink],
  templateUrl: './site-footer.html',
})
export class SiteFooter {
  readonly appName = appName;
  readonly credits = credits;
  readonly year = currentYear;
  readonly columns = SITE_FOOTER_COLUMNS;
  readonly legalLinks = SITE_LEGAL_LINKS;
  readonly cta = SITE_PRIMARY_CTA;
  // Sürüm Notları yalnız yöneticiye açık; bu sayfa rolü bilmediği için sürüm düz metindir
  readonly appVersion = APP_VERSION;
  /** Yayın tarihi: sürümün build tarihi ("26.11.2026 21:13"); yalnız gün gösterilir, saat ipucundadır */
  readonly buildDate = APP_BUILD_DATE;
  readonly releaseDate = APP_BUILD_DATE.split(' ')[0];
}
