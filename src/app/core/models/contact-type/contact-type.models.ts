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
}

export interface CreateContactTypeRequest {
    name: string;
    description?: string | null;
    order?: number;
}

export interface UpdateContactTypeRequest {
    name: string;
    description?: string | null;
    order: number;
    isBlocked: boolean;
}
