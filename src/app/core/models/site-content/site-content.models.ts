/**
 * Tanıtım sitesi içerikleri (02.12.2026): planlar ve fiyatlar, sayfa metinleri (Hakkımızda, Güvenlik, yasal metinler)
 * ve site ayarları veritabanındadır (API `SiteContent`). Herkese açık uçlar yalnız yayındaki içeriği döner; yönetim
 * uçları (`admin/...`) yalnız Platform Yöneticisi'ne açıktır. Türkçe ve İngilizce alanlar ayrı tutulur; İngilizcesi boş
 * olan alan sitede Türkçesiyle gösterilir (`utils/site-content.ts` → `pickLanguage`).
 */

/** Plan anahtarları; "sinirsiz" satılmaz, sitede gösterilemez (API reddeder). */
export type PlanKey = 'ucretsiz' | 'standart' | 'profesyonel' | 'sinirsiz' | string;

/** Sitede gösterilen plan (GET SiteContent/plans): yalnız `isPublic` planlar, sıralı. */
export interface SitePlan {
  key: PlanKey;
  name: string;
  nameEn: string | null;
  tagline: string | null;
  taglineEn: string | null;
  /** Aylık fiyat (dolar, KDV hariç); null: henüz açıklanmadı */
  monthlyPrice: number | null;
  /** Yıllık ödemede aylık karşılığı (dolar, KDV hariç); null: yıllık fiyat yok */
  yearlyMonthlyPrice: number | null;
  isFree: boolean;
  /** "Önerilen" işaretli plan (en çok bir tane) */
  isFeatured: boolean;
  features: string[];
  featuresEn: string[];
  /** Sınırlar: null = açıklanmadı, 0 = sınırsız (`SITE_PLAN_UNLIMITED`) */
  agentLimit: number | null;
  companyLimit: number | null;
  storageLimitGb: number | null;
  orderIndex: number;
}

/** Yönetim ekranındaki plan (GET SiteContent/admin/plans): sitede gösterilmeyenler de gelir. */
export interface PlanAdmin extends SitePlan {
  id: string;
  /** Sitede gösterilir mi; "sinirsiz" için hep false */
  isPublic: boolean;
  updatedDate?: string;
}

/** POST SiteContent/admin/plans/update/{id}: tüm alanlar birlikte gider (gönderilmeyen alan boşalır). */
export interface UpdatePlanRequest {
  name: string;
  nameEn: string | null;
  tagline: string | null;
  taglineEn: string | null;
  monthlyPrice: number | null;
  yearlyMonthlyPrice: number | null;
  isFree: boolean;
  isFeatured: boolean;
  isPublic: boolean;
  features: string[];
  featuresEn: string[];
  agentLimit: number | null;
  companyLimit: number | null;
  storageLimitGb: number | null;
  orderIndex: number;
}

/** "page": sabit adresli sayfa (/hakkimizda, /guvenlik); "legal": /yasal/{key}, yayındaysa alt bilgide bağlantısı olur */
export type SitePageKind = 'page' | 'legal';

/** Sayfa metni (GET SiteContent/pages/{key}). Yayında değilse `body` / `bodyEn` null döner. */
export interface SitePage {
  key: string;
  kind: SitePageKind;
  title: string;
  titleEn: string | null;
  /** Başlığın altındaki kısa açıklama; arama motoru açıklaması (meta description) da budur */
  description: string | null;
  descriptionEn: string | null;
  /** Metin biçimi: `utils/site-markup.ts` (## başlık, - madde, [bağlantı](/adres), **kalın**) */
  body: string | null;
  bodyEn: string | null;
  isPublished: boolean;
  /** Metnin (Türkçe ya da İngilizce) en son değiştiği an; yasal sayfalarda "Son güncelleme" olarak yazar */
  contentUpdatedDate: string | null;
}

/** Yönetim ekranındaki sayfa (GET SiteContent/admin/pages): metin yayında olmasa da gelir. */
export interface SitePageAdmin extends SitePage {
  id: string;
  orderIndex: number;
  updatedDate?: string;
}

/** POST SiteContent/admin/pages/update/{id}: tüm alanlar birlikte gider. Yayınlamak için Türkçe metin dolu olmalı. */
export interface UpdateSitePageRequest {
  title: string;
  titleEn: string | null;
  description: string | null;
  descriptionEn: string | null;
  body: string | null;
  bodyEn: string | null;
  isPublished: boolean;
}

/** Alt bilgideki yasal bağlantı (GET SiteContent/legal-links): yalnız yayındaki yasal sayfalar, sıralı. */
export interface SiteLegalLink {
  key: string;
  title: string;
  titleEn: string | null;
}

/** GET SiteContent/admin/settings */
export interface SiteSettings {
  /** İletişim formu mesajlarının gideceği adresler (virgül ya da satırla ayrılmış); boşsa platform yöneticilerine gider */
  contactRecipients: string | null;
  updatedDate?: string | null;
}

/** POST SiteContent/admin/settings/update */
export interface UpdateSiteSettingsRequest {
  contactRecipients: string | null;
}
