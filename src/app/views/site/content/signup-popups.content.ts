import { SiteSignupPopupContent } from '@core/models/site/site.models';

// Anasayfadaki (/home) kayıt pencerelerinin metinleri ve süreleri (components/site-signup-popup).

/** Sayfa açıldıktan bu kadar sonra karşılama penceresi açılır */
export const WELCOME_POPUP_DELAY_MS = 10_000;

/** Ayrılma penceresi, sayfa açıldıktan ya da önceki pencere kapandıktan sonra en az bu kadar bekler */
export const LEAVE_POPUP_GAP_MS = 15_000;

/** Sayfada biraz vakit geçiren ziyaretçiye */
export const WELCOME_POPUP: SiteSignupPopupContent = {
  key: 'welcome',
  eyebrow: 'Ücretsiz planla başlayın',
  title: 'Destek taleplerinizi bugün toplamaya başlayın.',
  text: 'Firmanızı şimdi kaydedin, destek yapınızı birkaç adımda kurun. Sorunuz varsa bizi arayın.',
};

/** Fare sayfanın üstünden çıkarken (sekmeyi kapatmak üzere olan ziyaretçiye; dokunmatik ekranda açılmaz) */
export const LEAVE_POPUP: SiteSignupPopupContent = {
  key: 'leave',
  eyebrow: 'Ayrılmadan önce',
  title: 'Firmanızı ücretsiz kaydedin, kendiniz deneyin.',
  text: 'Aklınıza takılan bir şey mi var? Arayın, birlikte bakalım.',
};
