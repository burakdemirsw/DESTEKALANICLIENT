// Mesai Saatleri: haftanın her günü için açık / kapalı ve tek saat aralığı (API: WorkingHours).

// Saatler "HH:mm"; gün .NET DayOfWeek (0 = Pazar … 6 = Cumartesi)
export interface WorkingHourDay {
    dayOfWeek: number;
    isOpen: boolean;
    startTime: string;
    endTime: string;
}

// isDefined false ise mesai henüz kaydedilmemiştir: days önerilen varsayılandır, mesai dışı bildirimi yapılmaz
export interface WorkingHoursResponse {
    isDefined: boolean;
    days: WorkingHourDay[];
}

// 7 gün birlikte yazılır; en az bir gün açık olmalıdır
export interface SaveWorkingHoursRequest {
    days: WorkingHourDay[];
}

// Mesai tanımlı değilse isWithinWorkingHours true döner. nextStartText okunur hâldir ("yarın 09:00").
export interface WorkingHoursStatusResponse {
    isDefined: boolean;
    isWithinWorkingHours: boolean;
    nextStart: string | null;
    nextStartText: string | null;
}
