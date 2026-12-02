import { t } from '@core/i18n/translate';
import { isAllowedAttachment, isMediaAttachmentName, sanitizeAttachmentFileName } from './file-security';

// Talep açarken ve yanıt yazarken eklenen dosyanın ortak kuralları: dosya seçme, Ctrl+V ile yapıştırma ve
// sürükleyip bırakma aynı denetimden geçer. İzin verilen türler file-security.ts'tedir; sınırlar sunucudaki
// AttachmentFilePolicy ile aynıdır (dosya başına 5 MB, video / ses 50 MB, birlikte gönderilenlerin toplamı 100 MB;
// yeni talepte ve bir yanıtta en çok 5 dosya).
export const MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_MEDIA_ATTACHMENT_SIZE_BYTES = 50 * 1024 * 1024;
export const MAX_TOTAL_ATTACHMENT_BYTES = 100 * 1024 * 1024;
export const MAX_REQUEST_ATTACHMENTS = 5;
// iPhone'da fotoğraf seçilince HEIC'in JPEG'e çevrilmesi için resim türleri, telefonda galeriden video / ses
// seçilebilmesi için video ve ses türleri MIME olarak da yazılır.
export const ATTACHMENT_ACCEPT = [
    'image/jpeg,image/png,image/gif,image/webp,image/bmp',
    'video/mp4,video/quicktime,video/webm',
    'audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/ogg,audio/aac',
    '.jpg,.jpeg,.png,.gif,.webp,.bmp,.pdf,.docx,.xlsx,.pptx,.txt,.csv,.log,.zip',
    '.mp4,.mov,.webm,.mp3,.m4a,.wav,.ogg,.opus,.aac',
].join(',');
// Ekranda gösterilirken çevrilir (`| t` ya da t(ATTACHMENT_RULES_TEXT)); modül yüklenirken dil belli değildir.
export const ATTACHMENT_RULES_TEXT =
    'Resim (JPG, PNG, WEBP, GIF, BMP), PDF, Word / Excel / PowerPoint (DOCX, XLSX, PPTX), metin (TXT, CSV, LOG), ZIP, video (MP4, MOV, WEBM) ya da ses kaydı (MP3, M4A, WAV, OGG, OPUS, AAC); en çok 5 dosya. Dosya başına en çok 5 MB, video ve ses kaydı için 50 MB; toplam en çok 100 MB. EXE gibi çalıştırılabilir dosyalar eklenemez.';

export type AttachmentCheck = { file: File; error: null } | { file: null; error: string };

// Dosyayı denetler, adını güvenli hâle getirir. Panodan gelen ekran görüntüsünün adı tarayıcıda "image.png"
// olduğu için tarihli bir ad verilir.
export function prepareAttachment(file: File): AttachmentCheck {
    const fileName = isGenericPastedName(file.name) ? buildScreenshotName(file.type) : file.name;
    const sanitizedName = sanitizeAttachmentFileName(fileName);

    if (!isAllowedAttachment(file.type || '', sanitizedName)) {
        return { file: null, error: t('{name}: bu dosya türü eklenemez. {rules}', { name: sanitizedName, rules: t(ATTACHMENT_RULES_TEXT) }) };
    }
    if (file.size === 0) {
        return { file: null, error: t('{name}: dosya boş.', { name: sanitizedName }) };
    }
    if (isMediaAttachmentName(sanitizedName)) {
        if (file.size > MAX_MEDIA_ATTACHMENT_SIZE_BYTES) {
            return { file: null, error: t('{name}: video / ses dosyası 50 MB\'ı geçemez.',{ name: sanitizedName }) };
        }
    } else if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
        return { file: null, error: t('{name}: dosya boyutu 5 MB\'ı geçemez.',{ name: sanitizedName }) };
    }

    return {
        file: new File([file], sanitizedName, {
            type: file.type || 'application/octet-stream',
            lastModified: file.lastModified,
        }),
        error: null,
    };
}

// Seçilen dosyaları denetleyip listeye ekler (en çok MAX_REQUEST_ATTACHMENTS). Geçersiz olanlar eklenmez, nedenleri
// dosya adıyla döner; aynı dosya (ad + boyut) ikinci kez eklenmez. Adı listede olan farklı bir dosya (aynı saniyede
// yapıştırılan iki ekran görüntüsü, iPhone'da hepsi "image.jpg" gelen fotoğraflar) "-2", "-3" ekiyle ayrılır.
export function mergeAttachments(current: File[], incoming: File[]): { files: File[]; errors: string[] } {
    const errors: string[] = [];
    const files = [...current];

    for (const file of incoming) {
        if (files.length >= MAX_REQUEST_ATTACHMENTS) {
            errors.push(t('En çok {count} dosya eklenebilir.', { count: MAX_REQUEST_ATTACHMENTS }));
            break;
        }
        const result = prepareAttachment(file);
        if (result.error !== null) {
            errors.push(result.error);
            continue;
        }
        const prepared = result.file;
        if (files.some(f => f.name === prepared.name && f.size === prepared.size)) continue;

        const totalSize = files.reduce((sum, f) => sum + f.size, 0);
        if (totalSize + prepared.size > MAX_TOTAL_ATTACHMENT_BYTES) {
            errors.push(t('{name}: birlikte gönderilen dosyaların toplamı 100 MB\'ı geçemez.',{ name: prepared.name }));
            continue;
        }

        const name = uniqueFileName(prepared.name, files.map(f => f.name));
        files.push(name === prepared.name ? prepared : new File([prepared], name, { type: prepared.type, lastModified: prepared.lastModified }));
    }

    return { files, errors };
}

// Listedeki dosyayı yenisiyle değiştirir (resmin üzerine çizilince); denetim ve ad kuralı mergeAttachments'takiyle
// aynıdır. Yeni dosya geçersizse liste değişmez, nedeni döner.
export function replaceAttachment(current: File[], index: number, file: File): { files: File[]; error: string | null } {
    const result = prepareAttachment(file);
    if (result.error !== null) return { files: current, error: result.error };

    const others = current.filter((_, i) => i !== index);
    const totalSize = others.reduce((sum, f) => sum + f.size, 0);
    if (totalSize + result.file.size > MAX_TOTAL_ATTACHMENT_BYTES) {
        return { files: current, error: t('{name}: birlikte gönderilen dosyaların toplamı 100 MB\'ı geçemez.',{ name: result.file.name }) };
    }

    const prepared = result.file;
    const name = uniqueFileName(prepared.name, others.map(f => f.name));
    const files = [...current];
    files[index] = name === prepared.name ? prepared : new File([prepared], name, { type: prepared.type, lastModified: prepared.lastModified });
    return { files, error: null };
}

function uniqueFileName(name: string, existingNames: string[]): string {
    const taken = new Set(existingNames.map(n => n.toLowerCase()));
    if (!taken.has(name.toLowerCase())) return name;

    const dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name;
    const extension = dot > 0 ? name.slice(dot) : '';
    let index = 2;
    while (taken.has(`${base}-${index}${extension}`.toLowerCase())) index++;
    return `${base}-${index}${extension}`;
}

// Panoda dosya (ekran görüntüsü) yoksa boş liste döner; o durumda yapıştırılan metin normal yapıştırılır.
// Dosya gezgininden kopyalanan birden çok dosya clipboardData.files'ta gelir; ekran görüntüsü yalnız items'ta
// olabileceği için files boşsa items okunur.
export function getClipboardFiles(event: ClipboardEvent): File[] {
    const files = Array.from(event.clipboardData?.files ?? []);
    if (files.length) return files;

    const items = Array.from(event.clipboardData?.items ?? []);
    return items
        .filter(item => item.kind === 'file')
        .map(item => item.getAsFile())
        .filter((file): file is File => !!file);
}

// Yetkili uçtan indirilen eki kullanıcının bilgisayarına kaydettirir.
export function saveAttachmentBlob(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Ek indirme hatasının kullanıcıya gösterilecek metni. Yanıt Blob beklendiği için sunucunun hata mesajı Blob içinde gelir.
export async function describeAttachmentDownloadError(err: unknown): Promise<string> {
    const httpError = err as { status?: number; error?: unknown } | null;
    if (httpError?.status === 0) return t('Sunucuya bağlanılamadı.');

    if (httpError?.error instanceof Blob) {
        try {
            const body = JSON.parse(await httpError.error.text()) as { message?: string };
            if (body?.message) return body.message;
        } catch {
            // Gövde JSON değilse durum koduna göre metin verilir.
        }
    }

    if (httpError?.status === 404) return t('Dosya bulunamadı.');
    if (httpError?.status === 403) return t('Bu dosyayı açma yetkiniz yok.');
    return t('Dosya indirilemedi.');
}

export function getDroppedFiles(event: DragEvent): File[] {
    return Array.from(event.dataTransfer?.files ?? []);
}

export function isFileDrag(event: DragEvent): boolean {
    return Array.from(event.dataTransfer?.types ?? []).includes('Files');
}

function isGenericPastedName(name: string): boolean {
    return !name || /^image\.(png|jpe?g|gif|webp|bmp)$/i.test(name);
}

function buildScreenshotName(mimeType: string): string {
    const extension = (mimeType.split('/')[1] || 'png').replace('jpeg', 'jpg');
    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    return `ekran-goruntusu-${stamp}.${extension}`;
}
