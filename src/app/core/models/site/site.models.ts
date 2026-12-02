// Herkese açık tanıtım sitesinin (views/site) içerik ve istek modelleri.
// İçerik API'den gelmez: views/site/content altındaki dosyalarda durur ve JS paketine girer.

/** Sayfanın arama motoruna / paylaşım önizlemesine verdiği bilgi (SeoService.apply) */
export interface SeoMeta {
  /** Sekme başlığı; sonuna ürün adı eklenir */
  title: string;
  description: string;
  /** Yapısal veri (schema.org); sayfadan çıkılınca kaldırılır */
  jsonLd?: object[];
  /** İçeriği henüz hazır olmayan sayfa (ör. metni girilmemiş yasal sayfa) dizine girmez */
  noindex?: boolean;
  type?: 'website' | 'article';
}

export interface SiteLink {
  label: string;
  path: string;
  /** routerLink'e verilen query param'lar (ör. iletişim formunda konuyu seçili açmak için) */
  query?: Record<string, string>;
}

export interface SiteFooterColumn {
  title: string;
  links: SiteLink[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqGroup {
  title: string;
  items: FaqItem[];
}

/** Temsili ürün ekranı (components/site-mock) */
export type SiteMockKind = 'list' | 'thread' | 'routing' | 'automation' | 'report';

export interface FeatureItem {
  /** Font Awesome sınıfı */
  icon: string;
  title: string;
  text: string;
}

export interface FeatureGroup {
  /** Sayfa içi bağlantı (#talep-acma) */
  id: string;
  eyebrow: string;
  title: string;
  lead: string;
  mock: SiteMockKind;
  items: FeatureItem[];
}

/** Talebin yolculuğundaki adım (anasayfa ve Nasıl Çalışır) */
export interface TourStep {
  key: string;
  label: string;
  title: string;
  text: string;
  points: string[];
  mock: SiteMockKind;
}

/** Hesabın kurulum adımı (Nasıl Çalışır) */
export interface SetupStep {
  title: string;
  text: string;
  points: string[];
}

export interface PlanLimit {
  label: string;
  /** null: henüz açıklanmadı */
  value: string | null;
}

export interface SitePlan {
  key: string;
  name: string;
  tagline: string;
  /** Aylık fiyat (TL, KDV hariç); null: henüz açıklanmadı */
  monthlyPrice: number | null;
  /** Yıllık ödemede aylık karşılığı (TL, KDV hariç); null: henüz açıklanmadı */
  yearlyMonthlyPrice: number | null;
  /** true: ücretsiz plan (fiyat yerine "Ücretsiz" yazar) */
  isFree?: boolean;
  featured?: boolean;
  highlights: string[];
  limits: PlanLimit[];
}

export interface ComparisonRow {
  topic: string;
  other: string;
  ours: string;
}

/**
 * Karşılaştırma sayfası. Rakip ürün / marka adı YAZILMAZ: Ticari Reklam ve Haksız Ticari Uygulamalar
 * Yönetmeliği md. 8/1-a karşılaştırmalı reklamda rakibin adına, markasına, logosuna yer verilmesini yasaklar.
 * Karşılaştırma yöntemle / ürün türüyle yapılır.
 */
export interface ComparisonPage {
  slug: string;
  /** Liste kartındaki kısa ad */
  name: string;
  title: string;
  description: string;
  lead: string;
  /** Tablodaki karşı kolonun başlığı (ör. "E-posta kutusuyla") */
  otherLabel: string;
  rows: ComparisonRow[];
  /** Karşı yöntemin daha uygun olduğu durumlar (dürüst karşılaştırma) */
  whenOther: string[];
  whenOurs: string[];
  faq: FaqItem[];
}

export interface SolutionPoint {
  title: string;
  text: string;
}

export interface SolutionPage {
  slug: string;
  name: string;
  title: string;
  description: string;
  lead: string;
  mock: SiteMockKind;
  pains: SolutionPoint[];
  answers: FeatureItem[];
  /** Örnek bir talebin adımları */
  flow: string[];
  faq: FaqItem[];
}

export interface ArticleSection {
  heading: string;
  paragraphs: string[];
  list?: string[];
}

export interface GuideArticle {
  slug: string;
  title: string;
  description: string;
  summary: string;
  /** yyyy-MM-dd */
  published: string;
  readMinutes: number;
  sections: ArticleSection[];
  related: SiteLink[];
}

export interface LegalDocument {
  slug: string;
  title: string;
  description: string;
  /** false: metin henüz girilmedi; sayfa dizine girmez, alt bilgide bağlantısı gösterilmez */
  published: boolean;
  /** yyyy-MM-dd */
  updated?: string;
  sections: ArticleSection[];
}

export interface SiteUpdate {
  /** yyyy-MM-dd */
  date: string;
  title: string;
  items: string[];
}

/** Liste sayfası (Çözümler, Karşılaştırma, Rehber) */
export interface SiteCollection {
  eyebrow: string;
  title: string;
  lead: string;
  seo: SeoMeta;
  items: SiteCollectionItem[];
}

export interface SiteCollectionItem {
  title: string;
  text: string;
  path: string;
  /** Kartın altındaki küçük bilgi (ör. okuma süresi) */
  note?: string;
}

/** İletişim / demo talebi formu (SiteContact ucu; oturum gerekmez) */
export interface SiteContactRequest {
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
  /** Tuzak alan: insanlar görmez ve boş bırakır, dolu gelen istek kaydedilmez */
  website: string;
}

/**
 * "Bizi kullanan firmalar" alanının bir şirketi (oturumsuz `SiteReferences`). Müşterilerim'de "Tanıtım sitesinde göster"
 * işaretli gerçek şirketlerdir; adresler API'de yalnız http(s) ise döner.
 */
export interface SiteReference {
  name: string;
  logoUrl: string | null;
  website: string | null;
}
