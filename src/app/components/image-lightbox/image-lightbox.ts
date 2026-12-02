import { AfterViewInit, Component, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild } from '@angular/core';
import { TranslatePipe } from '@core/i18n/translate.pipe';

export interface LightboxImage {
    id: string;
    url: string;
    name: string;
}

// Parmak yatayda bu kadar kayınca bırakıldığında önceki / sonraki resme geçilir
const SWIPE_THRESHOLD_PX = 50;
// Hareketin yönü (yatay / dikey) parmak bu kadar kaydıktan sonra belirlenir
const DIRECTION_LOCK_PX = 8;

/**
 * Tam ekran resim görüntüleyici: listedeki resimler arasında masaüstünde ok tuşlarıyla ya da yandaki düğmelerle,
 * telefonda parmakla yana kaydırarak gezilir. Gösterilen resim id ile tutulur; liste sonradan uzasa da (geç yüklenen
 * resim, yeni mesaj) aynı resim açık kalır:
 *
 *   @if (previewImageId; as activeId) {
 *     <app-image-lightbox [images]="galleryImages" [activeId]="activeId"
 *                         (activeIdChange)="previewImageId = $event" (closed)="closeImagePreview()" />
 *   }
 *
 * X, Esc ve resmin dışına tıklama kapatır. Gösterilen resim listede yoksa çağıran pencereyi kapatır.
 */
@Component({
    selector: 'app-image-lightbox',
    imports: [TranslatePipe],
    templateUrl: './image-lightbox.html',
    styleUrl: './image-lightbox.scss',
})
export class ImageLightbox implements AfterViewInit {
    @Input({ required: true }) images: LightboxImage[] = [];
    @Input({ required: true }) activeId = '';
    @Output() activeIdChange = new EventEmitter<string>();
    @Output() closed = new EventEmitter<void>();

    @ViewChild('dialog') private dialogRef?: ElementRef<HTMLElement>;

    // Parmakla sürüklenirken resmin yatay kayması (px)
    dragX = 0;
    dragging = false;
    private touchStartX = 0;
    private touchStartY = 0;
    private touchDx = 0;
    private tracking = false;
    private horizontal: boolean | null = null;
    // Kaydırmanın ardından tarayıcı tıklama da üretirse pencere kapanmasın
    private swiped = false;

    get index(): number {
        return this.images.findIndex(image => image.id === this.activeId);
    }

    get current(): LightboxImage | null {
        return this.images[this.index] ?? null;
    }

    get hasPrev(): boolean {
        return this.index > 0;
    }

    get hasNext(): boolean {
        const index = this.index;
        return index >= 0 && index < this.images.length - 1;
    }

    // Odak pencereye alınır: arkadaki yanıt kutusu odaktaysa ok tuşu imleci kaydırmasın
    ngAfterViewInit(): void {
        setTimeout(() => this.dialogRef?.nativeElement.focus());
    }

    @HostListener('document:keydown', ['$event'])
    onKeydown(event: KeyboardEvent): void {
        if (event.key === 'ArrowLeft') {
            event.preventDefault();
            this.prev();
        } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            this.next();
        } else if (event.key === 'Escape') {
            this.closed.emit();
        }
    }

    prev(): void {
        if (this.hasPrev) this.activeIdChange.emit(this.images[this.index - 1].id);
    }

    next(): void {
        if (this.hasNext) this.activeIdChange.emit(this.images[this.index + 1].id);
    }

    onBackdropClick(): void {
        if (this.swiped) {
            this.swiped = false;
            return;
        }
        this.closed.emit();
    }

    // ── Parmakla kaydırma (telefon / tablet) ──
    onTouchStart(event: TouchEvent): void {
        this.swiped = false;
        if (event.touches.length !== 1) {
            this.resetDrag();
            return;
        }
        this.touchStartX = event.touches[0].clientX;
        this.touchStartY = event.touches[0].clientY;
        this.touchDx = 0;
        this.horizontal = null;
        this.tracking = true;
    }

    onTouchMove(event: TouchEvent): void {
        if (!this.tracking) return;
        if (event.touches.length !== 1) {
            this.resetDrag();
            return;
        }
        const dx = event.touches[0].clientX - this.touchStartX;
        const dy = event.touches[0].clientY - this.touchStartY;
        if (this.horizontal === null && (Math.abs(dx) > DIRECTION_LOCK_PX || Math.abs(dy) > DIRECTION_LOCK_PX)) {
            this.horizontal = Math.abs(dx) > Math.abs(dy);
        }
        if (!this.horizontal) return;

        this.touchDx = dx;
        this.dragging = true;
        // İlk / son resimde kaydırma zorlaşır: geçilecek resim olmadığı belli olur
        const blocked = (dx > 0 && !this.hasPrev) || (dx < 0 && !this.hasNext);
        this.dragX = blocked ? dx / 4 : dx;
    }

    onTouchEnd(): void {
        if (!this.tracking) return;
        if (this.horizontal) {
            this.swiped = true;
            if (this.touchDx <= -SWIPE_THRESHOLD_PX) this.next();
            else if (this.touchDx >= SWIPE_THRESHOLD_PX) this.prev();
        }
        this.resetDrag();
    }

    private resetDrag(): void {
        this.tracking = false;
        this.dragging = false;
        this.horizontal = null;
        this.touchDx = 0;
        this.dragX = 0;
    }
}
