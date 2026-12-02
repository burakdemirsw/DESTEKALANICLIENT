import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SeoService } from '@core/services/seo.service';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SiteMock } from '../../components/site-mock/site-mock';
import { SitePageHead } from '../../components/site-page-head/site-page-head';
import { FEATURE_GROUPS } from '../../content/features.content';

/** Özellikler (/ozellikler): ürünün yaptıkları, konu başlıklarına göre. İçerik features.content.ts'tedir. */
@Component({
  selector: 'app-site-features',
  imports: [RouterLink, SitePageHead, SiteMock, SiteCta, TranslatePipe],
  templateUrl: './features.html',
})
export class FeaturesPage {
  readonly groups = FEATURE_GROUPS;

  constructor() {
    inject(SeoService).apply({
      title: t('Özellikler: talep açma, yönlendirme, otomasyon ve raporlar'),
      description: t(
        'Destek talebi formu, sorumluya yönlendirme, iç not ve hazır yanıtlar, hatırlatma ve otomatik tamamlama, mesai saatleri ve mesaiye göre raporlar.',
      ),
    });
  }
}
