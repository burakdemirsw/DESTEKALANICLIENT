// Giriş yapanın kendi açtığı, durumu değişmiş talep (GET UserRequests/my-status-changes)
export interface RequestStatusChangeResponse {
    requestId: string;
    requestNo: string;
    subject?: string | null;
    // Yeniden açılan talepte boş olabilir
    oldStatusName?: string | null;
    statusName: string;
    changedDate: string;
    // Talep tamamlandı ve henüz değerlendirilmedi
    canRate: boolean;
}

export interface RequestStatusChangesResponse {
    items: RequestStatusChangeResponse[];
    // "Görüldü" işaretlenirken olduğu gibi geri gönderilir
    checkedDate: string;
}
