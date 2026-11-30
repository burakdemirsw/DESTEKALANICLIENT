// Mesai saatleri: gün adları ve müşteriye gösterilen mesai dışı metni tek yerdedir. Kural (mesai içi mi, ilk çalışma
// saati) API'deki WorkingHoursPolicy'dedir; e-postadaki cümle de oradadır.
import { WorkingHoursStatusResponse } from '@core/models/working-hour/working-hour.models';

// .NET DayOfWeek sırasıyla (0 = Pazar)
const DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

export function workingDayName(dayOfWeek: number): string {
    return DAY_NAMES[dayOfWeek] ?? '';
}

function isOutsideHours(status: WorkingHoursStatusResponse | null): status is WorkingHoursStatusResponse {
    return !!status && status.isDefined && !status.isWithinWorkingHours;
}

function firstWorkingTime(status: WorkingHoursStatusResponse): string {
    return status.nextStartText ? `ilk çalışma saatimizde (${status.nextStartText})` : 'ilk çalışma saatimizde';
}

// Yeni talep formunun üstündeki not; mesai içindeyse ya da mesai tanımlı değilse boş
export function outsideHoursFormNotice(status: WorkingHoursStatusResponse | null): string {
    if (!isOutsideHours(status)) return '';
    return `Şu an mesai saatlerimiz dışındayız. Talebinizi şimdi açabilirsiniz; ${firstWorkingTime(status)} ilgilenilecektir.`;
}

// Talep açıldıktan sonraki bilgi; mesai içindeyse ya da mesai tanımlı değilse boş
export function outsideHoursCreatedNotice(status: WorkingHoursStatusResponse | null): string {
    if (!isOutsideHours(status)) return '';
    return `Mesai saatlerimiz dışında olduğu için talebinizle ${firstWorkingTime(status)} ilgilenilecektir.`;
}
