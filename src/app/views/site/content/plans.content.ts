import { SitePlan } from '@core/models/site/site.models';

// Satılan planlar (02.12.2026 kararı): Ücretsiz, Standart, Profesyonel. "Sınırsız" plan satılmaz, burada yer almaz.
//
// FİYAT, SINIR VE PLAN İÇERİKLERİ HENÜZ AÇIKLANMADI: `monthlyPrice`, `yearlyMonthlyPrice` ve `limits[].value` null,
// `highlights` boştur; sayfa rakam yerine "Fiyat açıklanacak" yazar ve ziyaretçiyi teklif formuna yönlendirir.
// Kesinleşince YALNIZ bu dosya doldurulur: sayfa fiyatı, aylık / yıllık seçimini, plan maddelerini ve karşılaştırma
// tablosunu kendiliğinden gösterir. Tahmini / örnek rakam ve "şu özellik şu planda" gibi kararlaştırılmamış bilgi
// yazılmaz.

const UNPUBLISHED_LIMITS = [
  { label: 'Destek ekibi kullanıcısı', value: null },
  { label: 'Müşteri şirket', value: null },
  { label: 'Dosya alanı', value: null },
];

export const SITE_PLANS: SitePlan[] = [
  {
    key: 'ucretsiz',
    name: 'Ücretsiz',
    tagline: 'Ürünü kendi müşterilerinizle denemek için.',
    monthlyPrice: null,
    yearlyMonthlyPrice: null,
    isFree: true,
    highlights: [],
    limits: UNPUBLISHED_LIMITS,
  },
  {
    key: 'standart',
    name: 'Standart',
    tagline: 'Düzenli destek veren, büyüyen ekipler için.',
    monthlyPrice: null,
    yearlyMonthlyPrice: null,
    featured: true,
    highlights: [],
    limits: UNPUBLISHED_LIMITS,
  },
  {
    key: 'profesyonel',
    name: 'Profesyonel',
    tagline: 'Çok müşterili, ölçerek yöneten ekipler için.',
    monthlyPrice: null,
    yearlyMonthlyPrice: null,
    highlights: [],
    limits: UNPUBLISHED_LIMITS,
  },
];

/** Ücretli planlardan en az birinin fiyatı girildiyse sayfa rakam ve aylık / yıllık seçimini gösterir */
export const HAS_PUBLISHED_PRICES = SITE_PLANS.some(plan => plan.monthlyPrice !== null);

/** Sınır değerlerinden en az biri girildiyse karşılaştırma tablosu gösterilir */
export const HAS_PUBLISHED_LIMITS = SITE_PLANS.some(plan => plan.limits.some(limit => limit.value !== null));
