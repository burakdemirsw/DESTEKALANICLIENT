import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output } from '@angular/core';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { getAttachmentExtension, isImageAttachmentName } from '@/app/utils/file-security';
import { isAnnotatableImage } from '@/app/utils/image-annotation';

// Uzantıya göre dosya simgesi (Font Awesome regular); listede olmayan tür düz dosya simgesiyle gösterilir.
const FILE_ICONS: Record<string, string> = {
    '.pdf': 'fa-file-pdf',
    '.docx': 'fa-file-word',
    '.xlsx': 'fa-file-excel',
    '.csv': 'fa-file-excel',
    '.pptx': 'fa-file-powerpoint',
    '.txt': 'fa-file-lines',
    '.log': 'fa-file-lines',
    '.zip': 'fa-file-zipper',
    '.mp4': 'fa-file-video',
    '.mov': 'fa-file-video',
    '.webm': 'fa-file-video',
    '.mp3': 'fa-file-audio',
    '.m4a': 'fa-file-audio',
    '.wav': 'fa-file-audio',
    '.ogg': 'fa-file-audio',
    '.opus': 'fa-file-audio',
    '.aac': 'fa-file-audio',
};

/**
 * Eklenen dosyaların kutucuk görünümü (yeni talepte açıklamaya yapıştırılanlar, talep detayında yanıta eklenenler):
 * resim küçük önizlemesiyle, diğer
 * dosyalar türünün simgesiyle gösterilir. X dosyayı kaldırır; liste çağıranda durur (`removeFile` olayı):
 *
 *   <app-attachment-tiles [files]="descriptionFiles" [disabled]="saving" (removeFile)="removeAttachment($event)" />
 *
 * [annotatable] verilirse üzerine çizilebilen resimlerin sol üstünde kalem düğmesi çıkar, `annotateFile` olayı
 * yayılır (çizim penceresi çağırandadır: components/image-annotator).
 *
 * Önizleme adresleri (blob:) dosya listeden çıkınca ve bileşen kapanınca bırakılır. Liste boşsa hiçbir şey gösterilmez.
 */
@Component({
    selector: 'app-attachment-tiles',
    imports: [TranslatePipe],
    templateUrl: './attachment-tiles.html',
    styleUrl: './attachment-tiles.scss',
})
export class AttachmentTiles implements OnChanges, OnDestroy {
    @Input({ required: true }) files: File[] = [];
    @Input() disabled = false;
    @Input() annotatable = false;
    // Çizim eklenmiş dosyalar (Set ya da Map): kalem düğmesinin metni "Çizimi düzenle" olur
    @Input() annotatedFiles: { has(file: File): boolean } | null = null;
    @Output() removeFile = new EventEmitter<File>();
    @Output() annotateFile = new EventEmitter<File>();

    private previewUrls = new Map<File, string>();

    ngOnChanges(): void {
        const current = new Set(this.files);
        for (const [file, url] of this.previewUrls) {
            if (current.has(file)) continue;
            URL.revokeObjectURL(url);
            this.previewUrls.delete(file);
        }
        for (const file of this.files) {
            if (isImageAttachmentName(file.name) && !this.previewUrls.has(file)) {
                this.previewUrls.set(file, URL.createObjectURL(file));
            }
        }
    }

    ngOnDestroy(): void {
        this.previewUrls.forEach(url => URL.revokeObjectURL(url));
        this.previewUrls.clear();
    }

    previewUrl(file: File): string | null {
        return this.previewUrls.get(file) ?? null;
    }

    canAnnotate(file: File): boolean {
        return this.annotatable && isAnnotatableImage(file);
    }

    annotateLabel(file: File): string {
        return this.annotatedFiles?.has(file) ? t('Çizimi düzenle: {name}', { name: file.name }) : t('Üzerine çiz: {name}', { name: file.name });
    }

    iconOf(file: File): string {
        return 'fa-regular ' + (FILE_ICONS[getAttachmentExtension(file.name)] ?? 'fa-file');
    }
}
