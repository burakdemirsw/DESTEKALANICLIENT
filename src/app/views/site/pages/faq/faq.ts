import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SeoService } from '@core/services/seo.service';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SiteFaq } from '../../components/site-faq/site-faq';
import { SitePageHead } from '../../components/site-page-head/site-page-head';
import { FAQ_GROUPS, faqJsonLd } from '../../content/faq.content';

/** Sık Sorulan Sorular (/sss). Sorular faq.content.ts'tedir; arama motoruna soru-cevap olarak da verilir. */
@Component({
  selector: 'app-site-faq-page',
  imports: [RouterLink, SitePageHead, SiteFaq, SiteCta, TranslatePipe],
  templateUrl: './faq.html',
})
export class FaqPage {
  readonly groups = FAQ_GROUPS;

  constructor() {
    inject(SeoService).apply({
      title: t('Sık sorulan sorular'),
      description: t(
        'Destek talebi yönetim sistemi hakkında sık sorulanlar: kimler için uygun, kurulum, planlar ve ödeme, güvenlik.',
      ),
      jsonLd: [faqJsonLd(FAQ_GROUPS.flatMap(group => group.items))],
    });
  }
}
