export interface RequestStatusResponse {
    id: string;
    name: string;
    description: string;
    order: number;
    colorCode?: string | null;
    isBlocked: boolean;
    createdDate: string;
    updatedDate: string;
    // Talep bu duruma geçince (ya da bu durumla kapatılınca) talep sahibine e-posta gider
    notifyRequester?: boolean;
}

export interface CreateRequestStatusRequest {
    name: string;
    description: string;
    order: number;
    colorCode?: string | null;
    notifyRequester?: boolean;
}

export interface UpdateRequestStatusRequest {
    name: string;
    description: string;
    order: number;
    colorCode?: string | null;
    isBlocked: boolean;
    notifyRequester?: boolean;
}
