// Mesai saatleri: gün adları ve müşteriye gösterilen mesai dışı metni tek yerdedir. Kural (mesai içi mi, ilk çalışma
// saati) API'deki WorkingHoursPolicy'dedir; e-postadaki cümle de oradadır.
import { WorkingHourDay, WorkingHoursStatusResponse } from '@core/models/working-hour/working-hour.models';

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

// Talep detayının üstündeki not (açık talepte); mesai içindeyse ya da mesai tanımlı değilse boş
export function outsideHoursDetailNotice(status: WorkingHoursStatusResponse | null): string {
    if (!isOutsideHours(status)) return '';
    return `Şu an mesai saatlerimiz dışındayız. Talebinizle ve mesajlarınızla ${firstWorkingTime(status)} ilgilenilecektir.`;
}

// Talep açıldıktan sonraki bilgi; mesai içindeyse ya da mesai tanımlı değilse boş
export function outsideHoursCreatedNotice(status: WorkingHoursStatusResponse | null): string {
    if (!isOutsideHours(status)) return '';
    return `Mesai saatlerimiz dışında olduğu için talebinizle ${firstWorkingTime(status)} ilgilenilecektir.`;
}

// Raporlar için: verilen an mesai içinde mi (API'deki kuralla aynı: o gün açık, başlangıç dahil, bitiş dahil değil).
// Saat tarayıcının saatidir; sunucu ile aynı saat dilimindedir.
export function isWithinWorkingDays(date: Date, days: readonly WorkingHourDay[]): boolean {
    const day = days.find(item => item.dayOfWeek === date.getDay());
    if (!day?.isOpen) return false;
    const minutes = date.getHours() * 60 + date.getMinutes();
    return minutes >= toMinutes(day.startTime) && minutes < toMinutes(day.endTime);
}

function toMinutes(time: string): number {
    const [hours, minutes] = (time || '').split(':').map(Number);
    return (Number.isFinite(hours) ? hours : 0) * 60 + (Number.isFinite(minutes) ? minutes : 0);
}
