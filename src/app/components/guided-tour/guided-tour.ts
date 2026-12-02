import { DOCUMENT } from '@angular/common';
import { Component, ElementRef, NgZone, OnDestroy, computed, effect, inject, viewChild } from '@angular/core';
import { GuidedTourService } from '@core/services/guided-tour.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

interface Box {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

const HOLE_PADDING = 6;
const HOLE_RADIUS = 8;
const POPOVER_GAP = 12;
const VIEWPORT_MARGIN = 12;
/** Bootstrap telefon kırılımı (_guided-tour.scss'teki @media ile aynı): kart alttan açılan panel olur. */
const PHONE_MAX_WIDTH = 575.98;
/** Hedef bu kadar kare görünmezse (form kapandı, talep gönderildi) tur kapanır. */
const LOST_TARGET_FRAMES = 12;
/** Karartmanın dış sınırı: ekrandan büyük bir dikdörtgen (SVG kendi alanına kırpar). */
const OUTER_PATH = 'M-10 -10H100000V100000H-10Z';

// Yardım turunun ekranı (GuidedTourService yürütür): ekranı karartır, sıradaki alanın çevresinde delik bırakır
// (delikteki alan tıklanabilir, dışarısı tıklamayı yutar), yanında açıklama kartını gösterir. Konum her karede
// ölçülür: kaydırma, pencere boyutu ve modal kayması ayrıca dinlenmez. Ana yerleşimde (MainLayout) bir kez durur.
@Component({
    selector: 'app-guided-tour',
    imports: [TranslatePipe],
    templateUrl: './guided-tour.html',
})
export class GuidedTourOverlay implements OnDestroy {
    readonly tour = inject(GuidedTourService);
    private readonly zone = inject(NgZone);
    private readonly document = inject(DOCUMENT);

    private readonly dimPath = viewChild<ElementRef<SVGPathElement>>('dimPath');
    private readonly ring = viewChild<ElementRef<SVGRectElement>>('ring');
    private readonly popover = viewChild<ElementRef<HTMLElement>>('popover');
    private readonly nextButton = viewChild<ElementRef<HTMLButtonElement>>('nextButton');

    /** Ekran okuyucuya adım değişince okunur. */
    readonly announcement = computed(() => {
        const view = this.tour.view();
        return view
            ? t('{number}. adım: {title}. {text}', { number: view.number, title: t(view.step.title), text: t(view.step.text) })
            : '';
    });

    private frameId: number | null = null;
    private listening = false;
    private lostFrames = 0;
    /** Hedefi kırpan (taşmayı gizleyen) üst öğeler: delik görünen kısımla sınırlanır (örn. formun kayan gövdesi). */
    private clipAncestors: HTMLElement[] = [];
    private lastLayout = '';
    /** Yeni adımın kartı ilk kez yerleşince İleri düğmesine odaklanılır (klavyeyle Enter ilerletir). */
    private focusPending = false;

    constructor() {
        effect(() => {
            if (this.tour.running()) {
                this.attach();
            } else {
                this.detach();
            }
        });

        effect(() => {
            const view = this.tour.view();
            this.lostFrames = 0;
            this.lastLayout = '';
            this.clipAncestors = view ? this.findClipAncestors(view.target) : [];
            this.focusPending = !!view;
            if (view) this.scrollToTarget(view.target);
        });
    }

    ngOnDestroy(): void {
        this.detach();
        this.tour.end();
    }

    private attach(): void {
        if (this.listening) return;
        this.listening = true;
        this.zone.runOutsideAngular(() => {
            window.addEventListener('keydown', this.onKeydown, true);
            this.frameId = requestAnimationFrame(this.onFrame);
        });
    }

    private detach(): void {
        if (!this.listening) return;
        this.listening = false;
        window.removeEventListener('keydown', this.onKeydown, true);
        if (this.frameId !== null) cancelAnimationFrame(this.frameId);
        this.frameId = null;
    }

    private readonly onFrame = (): void => {
        this.frameId = requestAnimationFrame(this.onFrame);
        this.layout();
    };

    private layout(): void {
        const path = this.dimPath()?.nativeElement;
        if (!path) return;

        const view = this.tour.view();
        let hole: Box | null = null;
        if (view) {
            if (!view.target.isConnected || view.target.getClientRects().length === 0) {
                if (++this.lostFrames >= LOST_TARGET_FRAMES) {
                    this.zone.run(() => this.tour.end());
                    return;
                }
            } else {
                this.lostFrames = 0;
                hole = this.measure(view.target);
            }
        }

        const width = window.innerWidth;
        const height = window.innerHeight;
        const popover = this.popover()?.nativeElement ?? null;
        const key = [
            hole ? `${hole.left},${hole.top},${hole.right},${hole.bottom}` : 'none',
            width,
            height,
            popover ? `${popover.offsetWidth}x${popover.offsetHeight}` : '',
        ].join('|');
        if (key === this.lastLayout) return;
        this.lastLayout = key;

        path.setAttribute('d', hole ? OUTER_PATH + this.roundedRect(hole) : OUTER_PATH);
        this.drawRing(hole);
        if (!popover) return;

        this.placePopover(popover, hole, width, height);
        const nextButton = this.nextButton()?.nativeElement;
        if (this.focusPending && nextButton) {
            this.focusPending = false;
            nextButton.focus({ preventScroll: true });
        }
    }

    // Hedefin ekranda görünen kutusu (kenar boşluğuyla); tamamı kaydırılıp gizlendiyse null (delik açılmaz)
    private measure(target: HTMLElement): Box | null {
        const rect = target.getBoundingClientRect();
        let box: Box = {
            left: rect.left - HOLE_PADDING,
            top: rect.top - HOLE_PADDING,
            right: rect.right + HOLE_PADDING,
            bottom: rect.bottom + HOLE_PADDING,
        };
        for (const ancestor of this.clipAncestors) {
            const clip = ancestor.getBoundingClientRect();
            box = {
                left: Math.max(box.left, clip.left),
                top: Math.max(box.top, clip.top),
                right: Math.min(box.right, clip.right),
                bottom: Math.min(box.bottom, clip.bottom),
            };
        }
        if (box.right - box.left < 1 || box.bottom - box.top < 1) return null;
        return {
            left: Math.round(box.left),
            top: Math.round(box.top),
            right: Math.round(box.right),
            bottom: Math.round(box.bottom),
        };
    }

    private roundedRect(box: Box): string {
        const width = box.right - box.left;
        const height = box.bottom - box.top;
        const r = Math.min(HOLE_RADIUS, width / 2, height / 2);
        return `M${box.left + r} ${box.top}H${box.right - r}A${r} ${r} 0 0 1 ${box.right} ${box.top + r}`
            + `V${box.bottom - r}A${r} ${r} 0 0 1 ${box.right - r} ${box.bottom}H${box.left + r}`
            + `A${r} ${r} 0 0 1 ${box.left} ${box.bottom - r}V${box.top + r}A${r} ${r} 0 0 1 ${box.left + r} ${box.top}Z`;
    }

    private drawRing(hole: Box | null): void {
        const ring = this.ring()?.nativeElement;
        if (!ring) return;
        if (!hole) {
            ring.setAttribute('visibility', 'hidden');
            return;
        }
        ring.setAttribute('x', String(hole.left));
        ring.setAttribute('y', String(hole.top));
        ring.setAttribute('width', String(hole.right - hole.left));
        ring.setAttribute('height', String(hole.bottom - hole.top));
        ring.setAttribute('rx', String(HOLE_RADIUS));
        ring.setAttribute('visibility', 'visible');
    }

    // Masaüstünde kart alanın altına (sığmazsa üstüne) konur; telefonda alttan açılan paneldir, alan ekranın
    // altındaysa panel üste alınır ki alanı örtmesin.
    private placePopover(popover: HTMLElement, hole: Box | null, viewportWidth: number, viewportHeight: number): void {
        const height = popover.offsetHeight;

        if (viewportWidth <= PHONE_MAX_WIDTH) {
            popover.style.transform = '';
            const atTop = !!hole && hole.bottom > viewportHeight - height - POPOVER_GAP && hole.top > height + POPOVER_GAP;
            popover.classList.toggle('gt-popover-top', atTop);
        } else {
            popover.classList.remove('gt-popover-top');
            const width = popover.offsetWidth;
            let left = (viewportWidth - width) / 2;
            let top = (viewportHeight - height) / 2;
            if (hole) {
                const below = hole.bottom + POPOVER_GAP;
                const above = hole.top - POPOVER_GAP - height;
                if (below + height <= viewportHeight - VIEWPORT_MARGIN) {
                    top = below;
                } else if (above >= VIEWPORT_MARGIN) {
                    top = above;
                } else {
                    top = viewportHeight - height - VIEWPORT_MARGIN;
                }
                left = hole.left;
            }
            left = Math.max(VIEWPORT_MARGIN, Math.min(left, viewportWidth - width - VIEWPORT_MARGIN));
            top = Math.max(VIEWPORT_MARGIN, Math.min(top, viewportHeight - height - VIEWPORT_MARGIN));
            popover.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
        }
        popover.classList.add('is-placed');
    }

    // Esc turu kapatır (alttaki formun Esc ile kapanmasını da engeller); ← / → ve Enter adımlar arasında gezer.
    // Yazı alanındayken ok ve Enter yazmaya bırakılır.
    private readonly onKeydown = (event: KeyboardEvent): void => {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            this.zone.run(() => this.tour.end());
            return;
        }

        const view = this.tour.view();
        if (!view || event.altKey || event.ctrlKey || event.metaKey) return;
        const active = this.document.activeElement;
        if (this.isEditable(active)) return;

        const onControl = !!active?.closest('button, a[href], [role="button"]');
        if (event.key === 'ArrowRight' || (event.key === 'Enter' && !onControl)) {
            event.preventDefault();
            event.stopPropagation();
            this.zone.run(() => this.tour.next());
        } else if (event.key === 'ArrowLeft' && view.canPrev) {
            event.preventDefault();
            event.stopPropagation();
            this.zone.run(() => this.tour.prev());
        }
    };

    private isEditable(element: Element | null): boolean {
        if (!(element instanceof HTMLElement)) return false;
        return element.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName);
    }

    // Sabit konumlu (fixed) öğenin üstündekiler onu kırpmaz: arama orada durur (örn. modal)
    private findClipAncestors(target: HTMLElement): HTMLElement[] {
        const ancestors: HTMLElement[] = [];
        for (let element = target.parentElement; element && element !== this.document.body; element = element.parentElement) {
            const style = getComputedStyle(element);
            if (style.overflowX !== 'visible' || style.overflowY !== 'visible') ancestors.push(element);
            if (style.position === 'fixed') break;
        }
        return ancestors;
    }

    private scrollToTarget(target: HTMLElement): void {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
    }
}
