import { Routes } from '@angular/router';
import { SiteLayout } from './site-layout/site-layout';

/**
 * Herkese açık tanıtım sitesi: guard ve yan menü yok, menü kaydı / rol eşleşmesi gerekmez.
 * `site: true` bu sayfaların arama motoruna açık olduğunu söyler (App, diğer sayfaları dizine kapatır); başlık ve
 * açıklamayı her sayfa SeoService.apply ile kendisi verir, bu yüzden `data.title` yazılmaz.
 * Yeni sayfa eklenince public/sitemap.xml'e de adresi eklenir.
 */
export const SITE_ROUTES: Routes = [
  {
    path: '',
    component: SiteLayout,
    data: { site: true },
    children: [
      { path: 'home', loadComponent: () => import('./pages/home/home').then(mod => mod.HomePage) },
      { path: 'ozellikler', loadComponent: () => import('./pages/features/features').then(mod => mod.FeaturesPage) },
      { path: 'fiyatlandirma', loadComponent: () => import('./pages/pricing/pricing').then(mod => mod.PricingPage) },
      {
        path: 'nasil-calisir',
        loadComponent: () => import('./pages/how-it-works/how-it-works').then(mod => mod.HowItWorksPage),
      },
      { path: 'iletisim', loadComponent: () => import('./pages/contact/contact').then(mod => mod.ContactPage) },
      { path: 'hakkimizda', loadComponent: () => import('./pages/about/about').then(mod => mod.AboutPage) },
      { path: 'guvenlik', loadComponent: () => import('./pages/security/security').then(mod => mod.SecurityPage) },
      { path: 'sss', loadComponent: () => import('./pages/faq/faq').then(mod => mod.FaqPage) },
      { path: 'yenilikler', loadComponent: () => import('./pages/updates/updates').then(mod => mod.UpdatesPage) },
      {
        path: 'cozumler',
        data: { collection: 'cozumler' },
        loadComponent: () => import('./pages/collection-index/collection-index').then(mod => mod.CollectionIndexPage),
      },
      {
        path: 'cozumler/:slug',
        loadComponent: () => import('./pages/solution/solution').then(mod => mod.SolutionPage),
      },
      {
        path: 'karsilastirma',
        data: { collection: 'karsilastirma' },
        loadComponent: () => import('./pages/collection-index/collection-index').then(mod => mod.CollectionIndexPage),
      },
      {
        path: 'karsilastirma/:slug',
        loadComponent: () => import('./pages/comparison/comparison').then(mod => mod.ComparisonPage),
      },
      {
        path: 'rehber',
        data: { collection: 'rehber' },
        loadComponent: () => import('./pages/collection-index/collection-index').then(mod => mod.CollectionIndexPage),
      },
      {
        path: 'rehber/:slug',
        loadComponent: () => import('./pages/guide-article/guide-article').then(mod => mod.GuideArticlePage),
      },
      { path: 'yasal/:slug', loadComponent: () => import('./pages/legal/legal').then(mod => mod.LegalPage) },
    ],
  },
];
