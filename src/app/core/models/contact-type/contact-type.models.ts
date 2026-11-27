// Yeni talepteki iletişim yöntemi (API: Domain/Enums/RequestContactMethod.cs): 1 Telefon, 2 Uzaktan Bağlantı.
// Adları ve simgeleri utils/request-contact-method.ts'teki eşleme tablosundadır.
export type RequestContactMethod = 1 | 2;

// İletişim tipi (AnyDesk No, Telefon No vb.): şirketlerden istenen iletişim bilgisinin türü.
export interface ContactTypeResponse {
    id: string;
    name: string;
    description?: string | null;
    order: number;
    isBlocked: boolean;
    // Bu tipte girilmiş şirket iletişim bilgisi sayısı; kaydı olan tip silinemez, pasif yapılır
    contactCount: number;
    createdDate: string;
    updatedDate: string;
    // Yeni talepte bu yöntem seçilince bu tipteki şirket bilgileri listelenir; boşsa tip talep formunda gösterilmez
    contactMethod?: RequestContactMethod | null;
}

export interface CreateContactTypeRequest {
    name: string;
    description?: string | null;
    order?: number;
    contactMethod?: RequestContactMethod | null;
}

export interface UpdateContactTypeRequest {
    name: string;
    description?: string | null;
    order: number;
    isBlocked: boolean;
    contactMethod?: RequestContactMethod | null;
}
