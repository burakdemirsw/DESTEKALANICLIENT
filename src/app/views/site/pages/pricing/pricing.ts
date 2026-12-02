import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SitePlan } from '@core/models/site-content/site-content.models';
import { SiteLink } from '@core/models/site/site.models';
import { SeoService } from '@core/services/seo.service';
import { SiteContentService } from '@core/services/site-content.service';
import { formatPlanLimit, pickLanguage, pickLanguageList } from '@/app/utils/site-content';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SiteFaq } from '../../components/site-faq/site-faq';
import { SitePageHead } from '../../components/site-page-head/site-page-head';
import { PRICING_FAQ, faqJsonLd } from '../../content/faq.content';
import { SITE_PRICE_CTA } from '../../content/site-nav.content';

interface PlanLimitRow {
  label: string;
  format: (plan: SitePlan) => string;
}

/**
 * Fiyatlandırma (/fiyatlandirma). Planlar, fiyatlar ve sınırlar veritabanındadır (Tanıtım Sitesi > Planlar ve
 * Fiyatlar; API `SiteContent/plans`). Fiyat girilmemişse rakam yerine "Fiyat açıklanacak" yazar ve ziyaretçi teklif
 * formuna yönlenir; hiçbir plana sınır girilmemişse karşılaştırma tablosu gösterilmez. Rakam bu dosyaya yazılmaz.
 */
@Component({
  selector: 'app-site-pricing',
  imports: [RouterLink, DecimalPipe, SitePageHead, SiteFaq, SiteCta, TranslatePipe],
  templateUrl: './pricing.html',
})
export class PricingPage implements OnInit {
  private readonly siteContent = inject(SiteContentService);

  plans: SitePlan[] = [];
  loading = true;
  hasPrices = false;
  hasLimits = false;

  readonly faq = PRICING_FAQ;
  readonly priceCta = SITE_PRICE_CTA;
  readonly ctaSecondary: SiteLink = { label: t('Özellikleri inceleyin'), path: '/ozellikler' };

  /** Karşılaştırma tablosunun satırları; sınır alanları API'deki Plan tablosuyla aynıdır */
  readonly limitRows: PlanLimitRow[] = [
    { label: 'Destek ekibi kullanıcısı', format: plan => formatPlanLimit(plan.agentLimit) },
    { label: 'Müşteri şirket', format: plan => formatPlanLimit(plan.companyLimit) },
    { label: 'Dosya alanı', format: plan => formatPlanLimit(plan.storageLimitGb, 'GB') },
  ];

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
      title: t('Fiyatlandırma: Ücretsiz, Standart ve Profesyonel planlar'),
      description: t(
        'Destek talebi yönetim sistemi planları: Ücretsiz, Standart ve Profesyonel. Türk lirası fiyat, havale / EFT ile ödeme, kredi kartı istenmez.',
      ),
      jsonLd: [faqJsonLd(PRICING_FAQ)],
    });
  }

  async ngOnInit(): Promise<void> {
    this.plans = await this.siteContent.getPlans();
    this.hasPrices = this.plans.some(plan => !plan.isFree && plan.monthlyPrice !== null);
    this.hasLimits = this.plans.some(
      plan => plan.agentLimit !== null || plan.companyLimit !== null || plan.storageLimitGb !== null,
    );
    this.loading = false;
  }

  nameOf(plan: SitePlan): string {
    return pickLanguage(plan.name, plan.nameEn);
  }

  taglineOf(plan: SitePlan): string {
    return pickLanguage(plan.tagline, plan.taglineEn);
  }

  featuresOf(plan: SitePlan): string[] {
    return pickLanguageList(plan.features, plan.featuresEn);
  }

  /** Seçili ödeme dönemine göre planın aylık fiyatı; girilmemişse null */
  priceOf(plan: SitePlan): number | null {
    return this.yearly ? plan.yearlyMonthlyPrice ?? plan.monthlyPrice : plan.monthlyPrice;
  }
}
