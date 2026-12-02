import { RequestContactMethod } from '@core/models/contact-type/contact-type.models';
import {
    RequestContactChoiceRequest,
    RequestContactOptionsResponse,
} from '@core/models/company-contact/company-contact.models';

// Talepteki iletişim yöntemleri: değerler API'deki RequestContactMethod ile aynıdır. Yeni yöntem eklenince yalnız bu
// tabloya satır eklenir (İletişim Tipleri seçimi, yeni talep formu ve talep detayı buradan okur). Adlar Türkçe
// tutulur, gösterildiği yerde çevrilir (`{{ method.choiceLabel | t }}`).
export interface RequestContactMethodInfo {
    value: RequestContactMethod;
    // İletişim Tipleri ekranındaki adı
    label: string;
    // Yeni talep formundaki seçenek ve talep detayındaki gösterimi
    choiceLabel: string;
    icon: string;
    // Bilgiye tıklayınca açılacak bağlantının öneki (telefonda arama); yoksa bilgi düz metindir
    linkPrefix?: string;
}

export const REQUEST_CONTACT_METHODS: readonly RequestContactMethodInfo[] = [
    { value: 1, label: 'Telefon', choiceLabel: 'Telefon ile', icon: 'fa-solid fa-phone', linkPrefix: 'tel:' },
    { value: 2, label: 'Uzaktan Bağlantı', choiceLabel: 'Uzaktan bağlantı ile', icon: 'fa-solid fa-desktop' },
];

// API'deki ContactValue sınırı (CompanyContactService.MaxValueLength)
export const REQUEST_CONTACT_VALUE_MAX_LENGTH = 250;

export function findContactMethod(value: number | null | undefined): RequestContactMethodInfo | undefined {
    return REQUEST_CONTACT_METHODS.find(method => method.value === value);
}

// Telefon bağlantısında yalnız rakam ve + kalır ("0532 111 22 33" → "tel:05321112233"); öneki olmayan yöntemde boş.
export function contactLink(method: number | null | undefined, value: string | null | undefined): string {
    const prefix = findContactMethod(method)?.linkPrefix;
    const digits = (value ?? '').replace(/[^\d+]/g, '');
    return prefix && digits ? prefix + digits : '';
}

// Yeni talep formundaki seçim. method null: belirtilmedi. companyContactId '' ise yeni bilgi yazılır.
export interface RequestContactChoiceForm {
    method: RequestContactMethod | null;
    companyContactId: string;
    contactTypeId: string;
    value: string;
    saveToCompany: boolean;
}

export function emptyContactChoice(): RequestContactChoiceForm {
    return { method: null, companyContactId: '', contactTypeId: '', value: '', saveToCompany: true };
}

// Seçenekleri olan (en az bir tipi bağlı) yöntemler; hiçbiri yoksa form alanı gösterilmez.
export function availableContactMethods(options: RequestContactOptionsResponse | null): RequestContactMethodInfo[] {
    if (!options) return [];
    return REQUEST_CONTACT_METHODS.filter(method => options.types.some(type => type.contactMethod === method.value));
}

// Yöntem seçilmediyse ya da kayıtlı bilgi seçildiyse ya da yeni bilgi tipiyle yazıldıysa tamamdır.
export function isContactChoiceComplete(choice: RequestContactChoiceForm): boolean {
    if (choice.method === null || choice.companyContactId) return true;
    const length = choice.value.trim().length;
    return !!choice.contactTypeId && length > 0 && length <= REQUEST_CONTACT_VALUE_MAX_LENGTH;
}

export function toContactChoiceRequest(choice: RequestContactChoiceForm): RequestContactChoiceRequest | null {
    if (choice.method === null) return null;
    if (choice.companyContactId) {
        return { method: choice.method, companyContactId: choice.companyContactId, saveToCompany: false };
    }
    return {
        method: choice.method,
        contactTypeId: choice.contactTypeId,
        value: choice.value.trim(),
        saveToCompany: choice.saveToCompany,
    };
}
