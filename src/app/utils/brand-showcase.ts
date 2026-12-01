// Karşılama ekranı ve ekran koruyucunun (components/brand-showcase) süreleri tek yerdedir.

/** Girişten sonraki karşılama ekranı bu süre sonunda kendiliğinden kapanır. */
export const WELCOME_SCREEN_MS = 4000;

/** Ekran bu süre hareketsiz kalırsa ekran koruyucu açılır. */
export const IDLE_SCREENSAVER_MS = 5 * 60 * 1000;

/** Kapanış animasyonunun süresi; `_brand-showcase.scss`'teki `brandOut` ile birlikte değişir. */
export const BRAND_SCREEN_FADE_MS = 600;
