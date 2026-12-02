import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { JwtHelperService } from '@auth0/angular-jwt';

// Yalnız oturum açık mı diye bakar (menü yetkisine bakmaz): menüsü olmayan geçiş sayfaları içindir (örn. /t/{kod}
// kısa talep bağlantısı; gidilen sayfanın kendi AuthGuard'ı menü yetkisini denetler). Oturum yoksa ya da süresi
// dolduysa giriş sayfasına, dönüş adresiyle gider.
export const signedInGuard: CanActivateFn = (_route, state) => {
    const router = inject(Router);
    const jwtHelper = inject(JwtHelperService);
    const token = localStorage.getItem('accessToken');

    let signedIn = !!token;
    if (token) {
        try {
            signedIn = !jwtHelper.isTokenExpired(token);
        } catch {
            // JWT biçiminde değilse varlığı yeterli (AuthGuard ile aynı)
            signedIn = true;
        }
    }

    return signedIn || router.createUrlTree(['/auth/sign-in'], { queryParams: { returnUrl: state.url } });
};
