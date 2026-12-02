// Mesai saatleri: gün adları ve müşteriye gösterilen mesai dışı metni tek yerdedir. Kural (mesai içi mi, ilk çalışma
// saati) API'deki WorkingHoursPolicy'dedir; e-postadaki cümle de oradadır. Raporların mesai süresi hesabı
// (workingMinutesBetween) API'dekinin aynısıdır.
import { WorkingHourDay, WorkingHoursStatusResponse } from '@core/models/working-hour/working-hour.models';
import { t } from '@core/i18n/translate';

// .NET DayOfWeek sırasıyla (0 = Pazar). Modül yüklenirken dil belli olmadığı için ad gösterilirken çevrilir.
const DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

export function workingDayName(dayOfWeek: number): string {
    const name = DAY_NAMES[dayOfWeek];
    return name ? t(name) : '';
}

function isOutsideHours(status: WorkingHoursStatusResponse | null): status is WorkingHoursStatusResponse {
    return !!status && status.isDefined && !status.isWithinWorkingHours;
}

// Metinler bütün cümle olarak çevrilir: ilk çalışma saati biliniyorsa parantez içinde yazar ({time}).

// Yeni talep formunun üstündeki not; mesai içindeyse ya da mesai tanımlı değilse boş
export function outsideHoursFormNotice(status: WorkingHoursStatusResponse | null): string {
    if (!isOutsideHours(status)) return '';
    return status.nextStartText
        ? t('Şu an mesai saatlerimiz dışındayız. Talebinizi şimdi açabilirsiniz; ilk çalışma saatimizde ({time}) ilgilenilecektir.', { time: status.nextStartText })
        : t('Şu an mesai saatlerimiz dışındayız. Talebinizi şimdi açabilirsiniz; ilk çalışma saatimizde ilgilenilecektir.');
}

// Talep detayının üstündeki not (açık talepte); mesai içindeyse ya da mesai tanımlı değilse boş
export function outsideHoursDetailNotice(status: WorkingHoursStatusResponse | null): string {
    if (!isOutsideHours(status)) return '';
    return status.nextStartText
        ? t('Şu an mesai saatlerimiz dışındayız. Talebinizle ve mesajlarınızla ilk çalışma saatimizde ({time}) ilgilenilecektir.', { time: status.nextStartText })
        : t('Şu an mesai saatlerimiz dışındayız. Talebinizle ve mesajlarınızla ilk çalışma saatimizde ilgilenilecektir.');
}

// Talep açıldıktan sonraki bilgi; mesai içindeyse ya da mesai tanımlı değilse boş
export function outsideHoursCreatedNotice(status: WorkingHoursStatusResponse | null): string {
    if (!isOutsideHours(status)) return '';
    return status.nextStartText
        ? t('Mesai saatlerimiz dışında olduğu için talebinizle ilk çalışma saatimizde ({time}) ilgilenilecektir.', { time: status.nextStartText })
        : t('Mesai saatlerimiz dışında olduğu için talebinizle ilk çalışma saatimizde ilgilenilecektir.');
}

// Raporlar için: verilen an mesai içinde mi (API'deki kuralla aynı: o gün açık, başlangıç dahil, bitiş dahil değil).
// Saat tarayıcının saatidir; sunucu ile aynı saat dilimindedir.
export function isWithinWorkingDays(date: Date, days: readonly WorkingHourDay[]): boolean {
    const day = days.find(item => item.dayOfWeek === date.getDay());
    if (!day?.isOpen) return false;
    const minutes = date.getHours() * 60 + date.getMinutes();
    return minutes >= toMinutes(day.startTime) && minutes < toMinutes(day.endTime);
}

const DAY_MS = 24 * 60 * 60 * 1000;

// İki an arasında mesai içinde geçen süre (dakika): her günün açık aralığıyla kesişimlerin toplamı; gece, kapalı gün
// ve mesai dışı saatler sayılmaz. API'deki WorkingHoursPolicy.WorkingMinutesBetween ile aynı kuraldır, birlikte
// değişir. Bitiş başlangıçtan önceyse ya da açık gün yoksa 0. Resmî tatiller tanımlı değildir.
export function workingMinutesBetween(start: Date, end: Date, days: readonly WorkingHourDay[]): number {
    if (end.getTime() <= start.getTime()) return 0;

    const slots: ({ start: number; end: number } | null)[] = Array(7).fill(null);
    for (const day of days) {
        const from = toMinutes(day.startTime);
        const to = toMinutes(day.endTime);
        if (day.isOpen && from < to && day.dayOfWeek >= 0 && day.dayOfWeek <= 6) slots[day.dayOfWeek] = { start: from, end: to };
    }
    const weekly = slots.reduce((sum, slot) => sum + (slot ? slot.end - slot.start : 0), 0);
    if (weekly <= 0) return 0;

    const firstDay = startOfDay(start);
    const lastDay = startOfDay(end);
    let total = 0;
    for (let date = firstDay; date.getTime() <= lastDay.getTime();) {
        // Başlangıç ve bitiş gününün arasındaki tam haftalar tek seferde eklenir (uzun süren talepte döngü kısalır)
        const remainingDays = Math.round((lastDay.getTime() - date.getTime()) / DAY_MS);
        if (date.getTime() > firstDay.getTime() && remainingDays >= 7) {
            const weeks = Math.floor(remainingDays / 7);
            total += weeks * weekly;
            date = addDays(date, weeks * 7);
            continue;
        }

        const slot = slots[date.getDay()];
        if (slot) {
            const slotStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, slot.start).getTime();
            const slotEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, slot.end).getTime();
            const from = Math.max(start.getTime(), slotStart);
            const to = Math.min(end.getTime(), slotEnd);
            if (to > from) total += (to - from) / 60000;
        }
        date = addDays(date, 1);
    }
    return total;
}

function startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function toMinutes(time: string): number {
    const [hours, minutes] = (time || '').split(':').map(Number);
    return (Number.isFinite(hours) ? hours : 0) * 60 + (Number.isFinite(minutes) ? minutes : 0);
}
