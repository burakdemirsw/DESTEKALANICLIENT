import {Routes} from '@angular/router';
import {MainLayout} from '@layouts/main-layout/main-layout';
import {signedInGuard} from '@core/guards/signed-in.guard';

export const routes: Routes = [
    {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full',
    },
    /** Kısa talep bağlantısı (/t/{kod}): menüsü yoktur, yalnız oturum istenir; talep detayına geçer (utils/request-short-link.ts). */
    {
        path: 't/:code',
        canActivate: [signedInGuard],
        loadComponent: () => import('./views/short-link/short-link').then((mod) => mod.ShortLinkPage)
    },
    /** Süreli önizleme bağlantısı (/p/{kod}): oturum istemez, talep salt okunur gösterilir (utils/request-share-link.ts). */
    {
        path: 'p/:token',
        loadComponent: () => import('./views/shared-request/shared-request').then((mod) => mod.SharedRequestPage)
    },
    /** Herkese açık tanıtım sitesi (/home, /ozellikler, /fiyatlandirma …) — guard ve yan menü yok; panel /dashboard'dadır. */
    {
        path: '',
        loadChildren: () => import('./views/site/site.route').then((mod) => mod.SITE_ROUTES)
    },
    {
        path: '',
        component: MainLayout,
        loadChildren: () => import('./views/views.route').then((mod) => mod.VIEWS_ROUTES)
    },
    {
        path: '',
        loadChildren: () => import('./views/auth/auth.route').then((mod) => mod.AUTH_ROUTES)
    },
    {
        path: '',
        loadChildren: () => import('./views/error/error.route').then((mod) => mod.ERROR_PAGES_ROUTES)
    },
    /**
     * Tanımsız adres (yanlış yazılmış bağlantı vb.): boş sayfa yerine 404 açılır, adres çubuğu değişmez. Her zaman en
     * sonda kalır; yeni rota grupları bunun üstüne eklenir.
     */
    {
        path: '**',
        loadComponent: () => import('./views/error/error-404/error-404').then((mod) => mod.Error404)
    },
];
