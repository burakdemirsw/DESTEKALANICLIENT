// Destek performans raporu (POST SupportReports/performance). Süreler dakika cinsindendir.
export interface SupportPerformanceReportRequest {
    startDate: string; // yyyy-MM-dd
    endDate: string; // yyyy-MM-dd
}

export interface SupportPerformanceGroupItem {
    userId?: string | null;
    name: string;
    openCount: number;
    closedCount: number;
    averageResolutionMinutes?: number | null;
    averageSatisfaction?: number | null;
}

export interface SupportPerformanceReportResponse {
    startDate: string;
    endDate: string;
    openedCount: number;
    closedCount: number;
    answeredCount: number;
    averageFirstResponseMinutes?: number | null;
    medianFirstResponseMinutes?: number | null;
    averageResolutionMinutes?: number | null;
    openCount: number;
    awaitingManagerReplyCount: number;
    awaitingCustomerReplyCount: number;
    overdueOpenCount: number;
    closedWithinTargetCount: number;
    closedWithTargetCount: number;
    averageSatisfaction?: number | null;
    ratedCount: number;
    byManager: SupportPerformanceGroupItem[];
    // true: ilk yanıt ve çözüm süreleri yalnız mesai içinde geçen süredir (Mesai Saatleri tanımlı); hedef süre
    // hesapları takvim saatidir. Eski API'de gelmez.
    workingHoursBased?: boolean;
}

// Rapor ekranlarının süzgeci (Şirket / Uygulama / Saat ve Gün / Temsilci raporları). Tarihler yyyy-MM-dd, iki uç dahil;
// boş companyId / applicationId tümü demektir.
export interface RequestReportFilter {
    startDate: string;
    endDate: string;
    companyId: string;
    applicationId: string;
}

// Raporun hesaplandığı talepler. totalCount dönemdeki talep sayısıdır; items sınıra takıldıysa ondan azdır.
export interface RequestReportData<T> {
    items: T[];
    totalCount: number;
}
