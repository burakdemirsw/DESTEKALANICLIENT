// API: ApiKeysController (Application/DTOs/ApiKey)
export interface ApiKeyResponse {
    id: string;
    name: string;
    keyId: string;
    /** Boşsa anahtar firmanın tüm şirketlerinin taleplerini görür. */
    companyName?: string | null;
    userName: string;
    createdDate: string;
    lastUsedDate?: string | null;
}

export interface CreateApiKeyRequest {
    name: string;
    /** Yalnız firma yöneticisi: anahtarın açılacağı şirket kullanıcısı; boşsa tüm firma. */
    targetUserId?: string | null;
}

/** Secret yalnız anahtar açılınca döner. */
export interface CreatedApiKeyResponse {
    id: string;
    keyId: string;
    secret: string;
}

export interface ApiKeyCandidateResponse {
    userId: string;
    userName: string;
    companyId: string;
    companyName: string;
}
