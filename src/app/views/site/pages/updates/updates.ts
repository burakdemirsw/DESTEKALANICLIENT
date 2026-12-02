import { Component, inject } from '@angular/core';
import { formatSiteDate } from '@/app/utils/site-seo';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SeoService } from '@core/services/seo.service';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SitePageHead } from '../../components/site-page-head/site-page-head';
import { SITE_UPDATES } from '../../content/updates.content';

/**
 * Yenilikler (/yenilikler): ürüne eklenen, seçilmiş yenilikler. Sürüm Notları (/release-notes) yalnız yöneticiye
 * açık kalır; bu sayfa ondan beslenmez, içerik updates.content.ts'e elle yazılır.
 */
@Component({
  selector: 'app-site-updates',
  imports: [SitePageHead, SiteCta, TranslatePipe],
  templateUrl: './updates.html',
})
export class UpdatesPage {
  readonly updates = SITE_UPDATES.map(update => ({ ...update, dateText: formatSiteDate(update.date) }));

  constructor() {
    inject(SeoService).apply({
      title: t('Yenilikler: ürüne eklenen son özellikler'),
      description: t(
        'Destek talebi yönetim sistemine eklenen son özellikler: raporlar, otomatik görevler, kontrol listesi, hatırlatma ve daha fazlası.',
      ),
    });
  }
}
