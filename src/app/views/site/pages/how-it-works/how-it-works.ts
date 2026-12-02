import { Component, inject } from '@angular/core';
import { SeoService } from '@core/services/seo.service';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SiteMock } from '../../components/site-mock/site-mock';
import { SitePageHead } from '../../components/site-page-head/site-page-head';
import { SETUP_STEPS, TOUR_STEPS } from '../../content/features.content';

/** Nasıl Çalışır (/nasil-calisir): hesabın kurulumu (4 adım) ve bir talebin açılıştan rapora yolculuğu. */
@Component({
  selector: 'app-site-how-it-works',
  imports: [SitePageHead, SiteMock, SiteCta],
  templateUrl: './how-it-works.html',
})
export class HowItWorksPage {
  readonly setup = SETUP_STEPS;
  readonly tour = TOUR_STEPS;

  constructor() {
    inject(SeoService).apply({
      title: 'Nasıl çalışır: kurulumdan ilk talebe dört adım',
      description:
        'Destek talebi sisteminin kurulumu: uygulamalarınızı ve sorumluları tanımlayın, müşteri şirketlerinizi ekleyin, talepleri tek listeden yönetin.',
    });
  }
}
