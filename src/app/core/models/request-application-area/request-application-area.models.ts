import { PaginationRequest } from '../pagination.model';

// Talep uygulamasının hata alanı (alt başlığı): örn. Raf Takip > Sipariş Toplama, Paketleme, Faturalaştırma
export interface RequestApplicationAreaResponse {
    id: string;
    applicationId: string;
    applicationName: string;
    name: string;
    description?: string | null;
    order: number;
    isBlocked: boolean;
    createdDate: string;
    updatedDate: string;
}

export interface CreateRequestApplicationAreaRequest {
    applicationId: string;
    name: string;
    description?: string | null;
    order: number;
}

export interface UpdateRequestApplicationAreaRequest {
    applicationId: string;
    name: string;
    description?: string | null;
    order: number;
    isBlocked: boolean;
}

// applicationId verilirse yalnız o uygulamanın alanları gelir
export interface RequestApplicationAreaPagedRequest extends PaginationRequest {
    applicationId?: string;
}
