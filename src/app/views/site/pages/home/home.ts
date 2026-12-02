import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { appName } from '@/app/constants';
import { productJsonLd } from '@/app/utils/site-seo';
import { SeoService } from '@core/services/seo.service';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SiteFaq } from '../../components/site-faq/site-faq';
import { SiteMock } from '../../components/site-mock/site-mock';
import { SiteReferences } from '../../components/site-references/site-references';
import { HOME_FAQ, faqJsonLd } from '../../content/faq.content';
import { HOME_FEATURES, TOUR_STEPS } from '../../content/features.content';
import { SITE_PLANS } from '../../content/plans.content';
import { SITE_PRIMARY_CTA } from '../../content/site-nav.content';
import { SOLUTIONS } from '../../content/solutions.content';

const DESCRIPTION =
  'Müşteri destek taleplerini tek listede toplayan, sorumlusuna yönlendiren ve mesai saatine göre ölçen sade ticket sistemi. Türkçe arayüz, havale ile ödeme.';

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
  imports: [RouterLink, SiteMock, SiteFaq, SiteCta, SiteReferences],
  templateUrl: './home.html',
})
export class HomePage {
  readonly appName = appName;
  readonly cta = SITE_PRIMARY_CTA;
  readonly tour = TOUR_STEPS;
  readonly features = HOME_FEATURES;
  readonly solutions = SOLUTIONS;
  readonly plans = SITE_PLANS;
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
      title: 'Türkçe ve yerli',
      text: 'Arayüz, bildirimler ve e-postalar Türkçedir; ödeme havale ile yapılır.',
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
    seo.apply({
      title: 'Destek talebi (ticket) yönetim sistemi',
      description: DESCRIPTION,
      jsonLd: [...productJsonLd(seo.absoluteUrl('/home'), DESCRIPTION), faqJsonLd(HOME_FAQ)],
    });
  }

  selectStep(key: string): void {
    this.activeStep = this.tour.find(step => step.key === key) ?? this.tour[0];
  }
}
