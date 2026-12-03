// Talebin süreli önizleme bağlantısı (API: UserRequestShareLinks; yalnız destek personeli)
export interface UserRequestShareLinkResponse {
    id: string;
    createdDate: string;
    expiresDate: string;
    createdByUserName: string;
}

// Kod (token) yalnız bağlantı açılırken döner, sonradan okunamaz
export interface CreatedUserRequestShareLinkResponse {
    id: string;
    token: string;
    expiresDate: string;
}

// Bağlantıyı açan kişinin gördüğü talep (API: SharedRequests; oturumsuz)
export interface SharedUserRequestResponse {
    requestNo: string;
    subject: string;
    // Açıklama yazışmanın ilk mesajıysa boş gelir
    description?: string | null;
    firmName?: string | null;
    companyName?: string | null;
    statusName?: string | null;
    applicationName?: string | null;
    categoryName?: string | null;
    ownerName: string;
    createdDate: string;
    expiresDate: string;
    messages: SharedUserRequestMessageResponse[];
}

export interface SharedUserRequestMessageResponse {
    id: string;
    senderName: string;
    isFromStaff: boolean;
    message?: string | null;
    fileName?: string | null;
    fileType?: string | null;
    createdDate: string;
}
