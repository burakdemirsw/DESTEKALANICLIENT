import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthSessionService } from '@/app/core/services/auth-session.service';

// Yalnız oturum açık mı diye bakar (menü yetkisine bakmaz): menüsü olmayan geçiş sayfaları içindir (örn. /t/{kod}
// kısa talep bağlantısı; gidilen sayfanın kendi AuthGuard'ı menü yetkisini denetler). Erişim token'ının süresi
// dolduysa oturumla yenilenir; oturum yoksa ya da bittiyse giriş sayfasına, dönüş adresiyle gider.
export const signedInGuard: CanActivateFn = async (_route, state) => {
    const router = inject(Router);
    const session = inject(AuthSessionService);

    const token = await session.getValidAccessToken();
    return !!token || router.createUrlTree(['/auth/sign-in'], { queryParams: { returnUrl: state.url } });
};
