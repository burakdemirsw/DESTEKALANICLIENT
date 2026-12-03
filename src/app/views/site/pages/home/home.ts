import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { productJsonLd } from '@/app/utils/site-seo';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SitePlan } from '@core/models/site-content/site-content.models';
import { SeoService } from '@core/services/seo.service';
import { SiteContentService } from '@core/services/site-content.service';
import { pickLanguage } from '@/app/utils/site-content';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SiteFaq } from '../../components/site-faq/site-faq';
import { SiteMock } from '../../components/site-mock/site-mock';
import { SiteReferences } from '../../components/site-references/site-references';
import { SiteSignupPopup } from '../../components/site-signup-popup/site-signup-popup';
import { HOME_FAQ, faqJsonLd } from '../../content/faq.content';
import { HOME_FEATURES, TOUR_STEPS } from '../../content/features.content';
import { SITE_PRIMARY_CTA } from '../../content/site-nav.content';
import { SITE_TEXT_PARAMS } from '../../content/site-text';
import { SOLUTIONS } from '../../content/solutions.content';

const DESCRIPTION =
  'Müşteri destek taleplerini tek listede toplayan, sorumlusuna yönlendiren ve mesai saatine göre ölçen sade ticket sistemi. Türkçe ve İngilizce arayüz, havale ile ödeme.';

/** Bugünkü dağınık düzen ile talep sistemi (anasayfadaki kısa karşılaştırma) */
interface BeforeAfter {
  before: string;
  after: string;
}

/**
 * Tanıtım sitesinin anasayfası (/home): ürünün ne olduğu, talebin yolculuğu, öne çıkan özellikler, kimler için
 * olduğu ve sık sorulanlar. Müşteri sayısı, logo ya da yorum gibi doğrulanamayan bilgi yazılmaz; logolar yalnız
 * Müşterilerim'de işaretlenen gerçek şirketlerden gelir (`SiteReferences`).
 */
@Component({
  selector: 'app-site-home',
  imports: [RouterLink, SiteMock, SiteFaq, SiteCta, SiteReferences, SiteSignupPopup, TranslatePipe],
  templateUrl: './home.html',
})
export class HomePage implements OnInit {
  private readonly siteContent = inject(SiteContentService);

  readonly textParams = SITE_TEXT_PARAMS;
  readonly cta = SITE_PRIMARY_CTA;
  readonly tour = TOUR_STEPS;
  readonly features = HOME_FEATURES;
  readonly solutions = SOLUTIONS;
  /** Plan özeti: Fiyatlandırma sayfasıyla aynı kaynak (API `SiteContent/plans`) */
  plans: SitePlan[] = [];
  readonly faq = HOME_FAQ;

  /** Turda seçili adım */
  activeStep = TOUR_STEPS[0];

  readonly facts = [
    {
      icon: 'fa-solid fa-bullseye',
      title: 'Yalnız talep yönetimi',
      text: 'Sohbet, çağrı merkezi ve chatbot yok. Ekibiniz ilk gün kullanmaya başlar.',
    },
    {
      icon: 'fa-solid fa-building',
      title: 'Müşteriniz bir şirkettir',
      text: 'Her müşteri şirketin kullanıcıları yalnız kendi şirketinin taleplerini görür.',
    },
    {
      icon: 'fa-solid fa-business-time',
      title: 'Mesaiye göre ölçüm',
      text: 'Yanıt ve çözüm süreleri yalnız çalışma saatlerinizde geçen zamanla hesaplanır.',
    },
    {
      icon: 'fa-solid fa-language',
      title: 'Yerli ve iki dilli',
      text: 'Arayüz, bildirimler ve e-postalar Türkçe ve İngilizcedir; ödeme havale ile yapılır.',
    },
  ];

  readonly pains = [
    {
      question: '"Talebim ne oldu?"',
      text: 'Müşteri işin hangi aşamada olduğunu göremez; öğrenmek için yeniden yazar ya da arar.',
    },
    {
      question: '"Buna kim bakıyor?"',
      text: 'Ortak e-posta kutusunda işin sahibi yoktur; iki kişi yanıtlar ya da kimse yanıtlamaz.',
    },
    {
      question: '"Geçen ay kaç istek geldi?"',
      text: 'Sayılmayan iş yönetilemez; hangi müşterinin ne kadar destek aldığı bilinmez.',
    },
  ];

  readonly beforeAfter: BeforeAfter[] = [
    { before: 'İstekler e-posta, telefon ve mesaj gruplarına dağılır.', after: 'Her istek numaralı bir taleptir, tek listede durur.' },
    { before: 'Kimin bakacağı konuşarak belirlenir.', after: 'Talep, konusunun sorumlusuna kendiliğinden düşer.' },
    { before: 'Yanıt bekleyen iş, hatırlayan olursa takip edilir.', after: 'Sistem hatırlatır, süresi dolan talebi tamamlar.' },
    { before: 'Destek yükü tahminle konuşulur.', after: 'Şirket, uygulama ve temsilci bazında raporlanır.' },
  ];

  constructor() {
    const seo = inject(SeoService);
    const description = t(DESCRIPTION);
    seo.apply({
      title: t('Destek talebi (ticket) yönetim sistemi'),
      description,
      jsonLd: [...productJsonLd(seo.absoluteUrl('/home'), description), faqJsonLd(HOME_FAQ)],
    });
  }

  async ngOnInit(): Promise<void> {
    this.plans = await this.siteContent.getPlans();
  }

  planName(plan: SitePlan): string {
    return pickLanguage(plan.name, plan.nameEn);
  }

  planTagline(plan: SitePlan): string {
    return pickLanguage(plan.tagline, plan.taglineEn);
  }

  selectStep(key: string): void {
    this.activeStep = this.tour.find(step => step.key === key) ?? this.tour[0];
  }
}
