import { appName } from '@/app/constants';

/**
 * İçerik metinlerindeki yer tutucular. Ürün adı metne gömülmez, `{app}` yazılır; metin gösterildiği yerde
 * `| t: SITE_TEXT_PARAMS` (şablon) ya da `t(metin, SITE_TEXT_PARAMS)` (kod) ile doldurulur. Böylece ürün adı
 * değişince çeviri anahtarı bozulmaz (anahtar Türkçe metnin kendisidir).
 */
export const SITE_TEXT_PARAMS = { app: appName };
