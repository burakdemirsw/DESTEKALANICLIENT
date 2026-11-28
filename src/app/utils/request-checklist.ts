// Talep kontrol listesi maddelerinin metin ve adet sınırı. API'deki karşılığı: Application/Helpers/RequestChecklistPolicy.cs
// (iki kural birlikte güncellenir).
export const CHECKLIST_MAX_TEXT_LENGTH = 500;
export const CHECKLIST_MAX_ITEMS = 50;

// Yeni talep formundaki maddeler: boş satırlar atılır, kalanlar kırpılır
export function normalizeChecklistTexts(items: readonly string[]): string[] {
    return items.map(item => item.trim()).filter(item => item.length > 0);
}

// "2 / 5 tamamlandı" yüzdesi (madde yoksa 0)
export function checklistProgress(completed: number, total: number): number {
    return total > 0 ? Math.round((completed / total) * 100) : 0;
}
