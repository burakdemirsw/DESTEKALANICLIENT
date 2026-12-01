// Kullanıcı etiketleri (Firma Sahibi, Depocu, Mağaza Çalışanı vb.; API: UserLabels). Etiket yalnız bilgidir, yetkiyi
// etkilemez; yalnız destek yöneticisi görür ve yönetir.
export interface UserLabelResponse {
    id: string;
    name: string;
    isBlocked: boolean;
    // Etiketin atandığı kullanıcı sayısı
    userCount: number;
    createdDate: string;
    updatedDate: string;
}

// Ad zorunlu (en çok 100 karakter) ve benzersiz
export interface SaveUserLabelRequest {
    name: string;
    isBlocked: boolean;
}

// Kullanıcıya atanmış etiket (kullanıcı listesinde)
export interface UserLabelItem {
    id: string;
    name: string;
    isBlocked: boolean;
}

// Kullanıcının etiketlerinin tamamı birlikte gider: listede olmayan atama silinir
export interface SetUserLabelsRequest {
    labelIds: string[];
}
