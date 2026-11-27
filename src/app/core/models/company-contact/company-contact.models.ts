// Şirketin bir iletişim bilgisi (örn. AnyDesk No: 123 456 789). Bir şirkette aynı tipten birden çok kayıt olabilir.
export interface CompanyContactResponse {
    id: string;
    companyId: string;
    companyName: string;
    contactTypeId: string;
    contactTypeName: string;
    // Tip pasife alınmışsa kayıt yine gösterilir; tip yeni kayıtta seçilemez
    contactTypeIsBlocked: boolean;
    value: string;
    description?: string | null;
    createdDate: string;
    updatedDate: string;
}

// Şirket İletişim Bilgileri listesi: şirkete, tipe ve metne (şirket adı, tip, bilgi, not) göre süzülür.
export interface CompanyContactPagedRequest {
    companyId?: string | null;
    contactTypeId?: string | null;
    pageNumber?: number;
    pageSize?: number;
    searchTerm?: string;
    sortBy?: string;
    sortDescending?: boolean;
}

// Şirket istek adresinden gider (POST CompanyContacts/company/{şirket}); gövdede yoktur.
export interface CreateCompanyContactRequest {
    contactTypeId: string;
    value: string;
    description?: string | null;
}

// Kaydın şirketi değişmez; yanlış şirkete girildiyse silinip doğru şirkete eklenir.
export interface UpdateCompanyContactRequest {
    contactTypeId: string;
    value: string;
    description?: string | null;
}
