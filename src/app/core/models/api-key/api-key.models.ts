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
    todayCount: number;
    /** Sınırları şirketin tüm anahtarları paylaşır. */
    minuteLimit: number;
    /** 0 = sınırsız */
    dailyLimit: number;
}

export interface UpdateApiLimitsRequest {
    minuteLimit: number;
    dailyLimit: number;
}

/** Anahtarın bir günlük kullanımı; companyName boşsa anahtar tüm şirketlerin taleplerini görür. */
export interface ApiUsageResponse {
    apiKeyId: string;
    keyName: string;
    companyId?: string | null;
    companyName?: string | null;
    /** yyyy-MM-dd */
    day: string;
    requestCount: number;
    errorCount: number;
    rejectedCount: number;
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
