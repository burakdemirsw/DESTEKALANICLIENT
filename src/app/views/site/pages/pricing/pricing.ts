import { DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SitePlan } from '@core/models/site/site.models';
import { SeoService } from '@core/services/seo.service';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SiteFaq } from '../../components/site-faq/site-faq';
import { SitePageHead } from '../../components/site-page-head/site-page-head';
import { PRICING_FAQ, faqJsonLd } from '../../content/faq.content';
import { HAS_PUBLISHED_LIMITS, HAS_PUBLISHED_PRICES, SITE_PLANS } from '../../content/plans.content';
import { SITE_PRICE_CTA } from '../../content/site-nav.content';

/**
 * Fiyatlandırma (/fiyatlandirma). Planlar, fiyatlar ve sınırlar plans.content.ts'ten gelir; fiyat girilmemişse
 * rakam yerine "Fiyat açıklanacak" yazar ve ziyaretçi teklif formuna yönlenir. Rakam bu dosyaya yazılmaz.
 */
@Component({
  selector: 'app-site-pricing',
  imports: [RouterLink, DecimalPipe, SitePageHead, SiteFaq, SiteCta],
  templateUrl: './pricing.html',
})
export class PricingPage {
  readonly plans = SITE_PLANS;
  readonly hasPrices = HAS_PUBLISHED_PRICES;
  readonly hasLimits = HAS_PUBLISHED_LIMITS;
  readonly faq = PRICING_FAQ;
  readonly priceCta = SITE_PRICE_CTA;
  /** Karşılaştırma tablosunun satır başlıkları (tüm planlarda aynı sırada) */
  readonly limitLabels = SITE_PLANS[0].limits.map(limit => limit.label);

  /** Yıllık ödeme seçili mi (yalnız fiyat yayınlandıysa gösterilir) */
  yearly = true;

  readonly terms = [
    {
      icon: 'fa-solid fa-building-columns',
      title: 'Havale / EFT ile ödeme',
      text: 'Ödeme banka havalesiyle yapılır; kredi kartı bilgisi istenmez.',
    },
    {
      icon: 'fa-solid fa-turkish-lira-sign',
      title: 'Türk lirası',
      text: 'Planlar Türk lirası olarak fiyatlanır; maliyetiniz kura bağlı değildir.',
    },
    {
      icon: 'fa-solid fa-arrows-rotate',
      title: 'Plan değişikliği',
      text: 'İhtiyacınız değiştiğinde planınız güncellenir; verileriniz yerinde kalır.',
    },
  ];

  constructor() {
    inject(SeoService).apply({
      title: 'Fiyatlandırma: Ücretsiz, Standart ve Profesyonel planlar',
      description:
        'Destek talebi yönetim sistemi planları: Ücretsiz, Standart ve Profesyonel. Türk lirası fiyat, havale / EFT ile ödeme, kredi kartı istenmez.',
      jsonLd: [faqJsonLd(PRICING_FAQ)],
    });
  }

  /** Seçili ödeme dönemine göre planın aylık fiyatı; girilmemişse null */
  priceOf(plan: SitePlan): number | null {
    return this.yearly ? plan.yearlyMonthlyPrice ?? plan.monthlyPrice : plan.monthlyPrice;
  }

  limitOf(plan: SitePlan, label: string): string {
    return plan.limits.find(limit => limit.label === label)?.value ?? '-';
  }
}
