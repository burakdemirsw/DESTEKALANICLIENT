// Firmanın müşteri özeti (`CustomerSummary`, yalnız firma yöneticisi): Anasayfa'daki "Müşteri Sayısı" kartı ve
// Müşterilerim listesinin kolonları. Müşteri şirketi, içinde destek personeli olmayan şirkettir; personelin şirketi
// firmanın kendi şirketidir (`isOwnFirm`) ve sayılara girmez.
export interface CustomerSummaryResponse {
    // Müşteri şirketi sayısı (pasifler dahil) ve aktif olanlar
    customerCount: number;
    activeCustomerCount: number;
    // Aktif müşteri şirketlerinin engellenmemiş kullanıcı sayısı
    customerUserCount: number;
    companies: CustomerCompanyStats[];
}

// Şirket başına sayılar; şirket listesiyle `companyId` üzerinden birleştirilir
export interface CustomerCompanyStats {
    companyId: string;
    userCount: number;
    // Kapanmamış talep sayısı
    openRequestCount: number;
    lastRequestDate: string | null;
    isOwnFirm: boolean;
}
