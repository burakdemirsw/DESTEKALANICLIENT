import { Location } from '@angular/common';
import { Router } from '@angular/router';
import { AuthStateService } from '@core/services/auth-state.service';

/**
 * Hata sayfalarındaki "Anasayfa" düğmesinin adresi: oturum açıksa panel (/dashboard), değilse tanıtım sitesi (/home).
 * "/" tanıtım sitesine yönlendiği için oturumu açık kullanıcıyı panelden çıkarmasın diye ayrı tutulur.
 */
export function errorHomeLink(authState: AuthStateService): string {
  return authState.profile?.userId ? '/dashboard' : '/home';
}

/**
 * "Geri Dön": tarayıcı geçmişinde önceki sayfa varsa oraya döner; sayfa doğrudan açıldıysa (geçmiş yok) Anasayfa'ya
 * gider, düğme boşa basılmış olmaz.
 */
export function goBackOrHome(location: Location, router: Router, homeLink: string): void {
  if (window.history.length > 1) {
    location.back();
    return;
  }
  void router.navigateByUrl(homeLink);
}
