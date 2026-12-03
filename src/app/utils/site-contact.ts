// İletişim / demo talebi formunun kuralları. API'deki karşılığı: Application/Helpers/SiteContactPolicy.cs
// (sınırlar ve konu listesi birlikte değişir). Sınırı API uygular; buradaki değerler formu yönlendirir.

/** Tanıtım sitesinde gösterilen telefon (kayıt pencereleri, İletişim, alt bilgi) */
export const SITE_PHONE = { label: '0539 346 55 84', href: 'tel:+905393465584' } as const;

export const SITE_CONTACT_LIMITS = {
  fullName: 100,
  companyName: 150,
  email: 150,
  phone: 30,
  message: 2000,
} as const;

/** Mesaj en az bu kadar karakter olmalıdır (tek kelimelik boş istekleri eler) */
export const SITE_CONTACT_MIN_MESSAGE = 10;

export interface SiteContactTopic {
  /** API'ye giden ve adresteki `konu` değeri */
  value: string;
  label: string;
}

export const SITE_CONTACT_TOPICS: SiteContactTopic[] = [
  { value: 'demo', label: 'Demo istiyorum' },
  { value: 'fiyat', label: 'Fiyat teklifi istiyorum' },
  { value: 'diger', label: 'Başka bir sorum var' },
];

export const DEFAULT_SITE_CONTACT_TOPIC = SITE_CONTACT_TOPICS[0].value;

/** Adresten gelen konu listede yoksa varsayılan konu döner */
export function normalizeSiteContactTopic(value: string | null | undefined): string {
  return SITE_CONTACT_TOPICS.some(topic => topic.value === value) ? (value as string) : DEFAULT_SITE_CONTACT_TOPIC;
}

export function isValidSiteContactEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}
