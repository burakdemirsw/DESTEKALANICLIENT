export const toPascalCase = (value: string) =>
    value
        .replace(/[-_ ]+/g, ' ')
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join('');

export const toTitleCase = (value?: string) => {
    if (!value) return '';
    return value
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
};

export function splitArray<T>(array: T[], chunkSize: number): T[][] {
    const result: T[][] = [];
    for (let i = 0; i < array.length; i += chunkSize) {
        result.push(array.slice(i, i + chunkSize));
    }
    return result;
}

/**
 * Çevrilmiş cümleyi yer tutucusunun (örn. `{email}`) önü ve arkası olarak böler: değer şablonda arada biçimli
 * (<strong>) basılır, cümle tek çeviri anahtarı kalır (dillerde sözcük sırası değişir). Yer tutucu yoksa metnin tamamı
 * öndedir.
 */
export function splitAtPlaceholder(text: string, placeholder: string): { before: string; after: string } {
    const index = text.indexOf(placeholder);
    if (index < 0) return { before: text, after: '' };
    return { before: text.slice(0, index), after: text.slice(index + placeholder.length) };
}

export function generateInitials(name: string): string {
    const names = name.split(' ');
    return names.map(n => n.charAt(0)).join('').toUpperCase();
}

export const abbreviatedNumber = (val: number) => {

    let s = ["", "k", "m", "b", "t"];
    if (val === 0) return 0;
    let sNum = Math.floor(Math.log10(val) / 3);
    let sVal = parseFloat(
        (sNum != 0
                ? val / Math.pow(1000, sNum)
                : val
        ).toPrecision(2)
    );
    if (sVal % 1 != 0) {
        sVal = Number.parseInt(sVal.toFixed(1));
    }
    return sVal + s[sNum];
}






