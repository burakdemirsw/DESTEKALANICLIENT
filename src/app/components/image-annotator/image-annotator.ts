import {
    AfterViewInit,
    Component,
    ElementRef,
    EventEmitter,
    HostListener,
    Input,
    NgZone,
    OnDestroy,
    OnInit,
    Output,
    ViewChild,
} from '@angular/core';
import {
    AnnotatedImage,
    annotationCanvasSize,
    AnnotationPoint,
    AnnotationShape,
    AnnotationShapeTool,
    AnnotationTool,
    drawAnnotationShapes,
    findAnnotationShapeAt,
    renderAnnotatedImage,
} from '@/app/utils/image-annotation';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

const TOOLS: { tool: AnnotationTool; label: string; icon: string }[] = [
    { tool: 'pen', label: 'Kalem', icon: 'fa-solid fa-pen' },
    { tool: 'highlighter', label: 'Fosforlu Kalem', icon: 'fa-solid fa-highlighter' },
    { tool: 'rect', label: 'Dikdörtgen', icon: 'fa-regular fa-square' },
    { tool: 'arrow', label: 'Ok', icon: 'fa-solid fa-arrow-right-long' },
    { tool: 'eraser', label: 'Silgi', icon: 'fa-solid fa-eraser' },
];

const COLORS: { value: string; label: string }[] = [
    { value: '#e53935', label: 'Kırmızı' },
    { value: '#fdd835', label: 'Sarı' },
    { value: '#43a047', label: 'Yeşil' },
    { value: '#1e88e5', label: 'Mavi' },
    { value: '#212121', label: 'Siyah' },
    { value: '#ffffff', label: 'Beyaz' },
];

// Kalınlıklar ekranda görünen piksel olarak verilir; çizerken resmin ekrandaki ölçeğine göre resim pikseline çevrilir.
const SIZES: { label: string; line: number; highlight: number }[] = [
    { label: 'İnce', line: 2, highlight: 10 },
    { label: 'Orta', line: 4, highlight: 18 },
    { label: 'Kalın', line: 8, highlight: 28 },
];

// Bundan kısa sürüklenen dikdörtgen / ok yanlışlıkla tıklama sayılıp eklenmez (ekran pikseli).
const MIN_SHAPE_SIZE = 4;
// Silginin değdiği sayılan mesafe (ekran pikseli)
const ERASER_TOLERANCE = 6;

// Ekli resmin üzerine çizim penceresi (bkz. utils/image-annotation.ts). [source] çizimsiz resim, [initialShapes] daha
// önce çizilenlerdir (yeniden açılınca düzenlenebilsin diye). Kaydedince çizimli dosyayı ve çizimleri (saved) ile verir;
// çizimlerin hepsi silinip kaydedilirse çizimsiz resim döner. Dosyayı denetleyen sayfa sorun bulursa [error] ile
// yazdırır, pencere açık kalır. X / Esc / Vazgeç kapatır.
@Component({
    selector: 'app-image-annotator',
    imports: [TranslatePipe],
    templateUrl: './image-annotator.html',
    styleUrl: './image-annotator.scss',
})
export class ImageAnnotator implements OnInit, AfterViewInit, OnDestroy {
    @Input({ required: true }) source!: File;
    @Input() initialShapes: AnnotationShape[] = [];
    @Input() error = '';
    @Output() saved = new EventEmitter<AnnotatedImage>();
    @Output() cancelled = new EventEmitter<void>();

    @ViewChild('image', { static: true }) private imageRef!: ElementRef<HTMLImageElement>;
    @ViewChild('canvas', { static: true }) private canvasRef!: ElementRef<HTMLCanvasElement>;

    readonly tools = TOOLS;
    readonly colors = COLORS;
    readonly sizes = SIZES;

    imageUrl = '';
    loaded = false;
    loadError = false;
    busy = false;
    saveError = '';

    tool: AnnotationTool = 'pen';
    sizeIndex = 1;
    private toolColors: Record<AnnotationShapeTool, string> = {
        pen: '#e53935',
        highlighter: '#fdd835',
        rect: '#e53935',
        arrow: '#e53935',
    };

    shapes: AnnotationShape[] = [];
    private undoStack: AnnotationShape[][] = [];
    private redoStack: AnnotationShape[][] = [];
    private drawing: AnnotationShape | null = null;
    private eraseStart: AnnotationShape[] | null = null;
    private lastPoint: AnnotationPoint | null = null;
    private activePointerId: number | null = null;
    // Resim pikselinin ekran pikseline oranı (çizim başlarken ölçülür)
    private pointerScale = 1;
    private frame = 0;
    private readonly pointerMoveListener = (event: PointerEvent) => this.onPointerMove(event);

    constructor(private zone: NgZone) {}

    ngOnInit(): void {
        this.shapes = this.initialShapes;
        this.imageUrl = URL.createObjectURL(this.source);
    }

    // Çizim sırasında her harekette sayfanın yeniden denetlenmemesi için hareket Angular dışında dinlenir.
    ngAfterViewInit(): void {
        this.zone.runOutsideAngular(() => this.canvasRef.nativeElement.addEventListener('pointermove', this.pointerMoveListener));
    }

    ngOnDestroy(): void {
        this.canvasRef.nativeElement.removeEventListener('pointermove', this.pointerMoveListener);
        if (this.frame) cancelAnimationFrame(this.frame);
        if (this.imageUrl) URL.revokeObjectURL(this.imageUrl);
    }

    get currentColor(): string {
        return this.tool === 'eraser' ? '' : this.toolColors[this.tool];
    }

    get canUndo(): boolean {
        return this.undoStack.length > 0;
    }

    get canRedo(): boolean {
        return this.redoStack.length > 0;
    }

    get hasShapes(): boolean {
        return this.shapes.length > 0;
    }

    get displayError(): string {
        return this.saveError || this.error;
    }

    onImageLoad(): void {
        const image = this.imageRef.nativeElement;
        const size = annotationCanvasSize(image.naturalWidth, image.naturalHeight);
        const canvas = this.canvasRef.nativeElement;
        canvas.width = size.width;
        canvas.height = size.height;
        this.loaded = true;
        this.scheduleRender();
    }

    onImageError(): void {
        this.loadError = true;
    }

    selectTool(tool: AnnotationTool): void {
        this.tool = tool;
    }

    selectColor(color: string): void {
        if (this.tool !== 'eraser') this.toolColors[this.tool] = color;
    }

    onPointerDown(event: PointerEvent): void {
        if (this.busy || !this.loaded || this.activePointerId !== null) return;
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        event.preventDefault();

        const canvas = this.canvasRef.nativeElement;
        canvas.setPointerCapture(event.pointerId);
        this.activePointerId = event.pointerId;
        this.pointerScale = canvas.width / (canvas.getBoundingClientRect().width || canvas.width);

        const point = this.toImagePoint(event);
        this.lastPoint = point;
        if (this.tool === 'eraser') {
            this.eraseStart = this.shapes;
            this.eraseAt(point);
        } else {
            const size = SIZES[this.sizeIndex];
            const freehand = this.tool === 'pen' || this.tool === 'highlighter';
            this.drawing = {
                tool: this.tool,
                color: this.toolColors[this.tool],
                width: (this.tool === 'highlighter' ? size.highlight : size.line) * this.pointerScale,
                points: freehand ? [point] : [point, point],
            };
        }
        this.scheduleRender();
    }

    private onPointerMove(event: PointerEvent): void {
        if (event.pointerId !== this.activePointerId) return;
        const coalesced = event.getCoalescedEvents?.() ?? [];
        for (const item of coalesced.length ? coalesced : [event]) {
            this.extendGesture(this.toImagePoint(item));
        }
        this.scheduleRender();
    }

    // Parmak / fare bırakıldığında ya da tarayıcı hareketi kestiğinde o ana kadar çizilen korunur.
    onPointerEnd(event: PointerEvent): void {
        if (event.pointerId !== this.activePointerId) return;
        this.activePointerId = null;
        this.lastPoint = null;

        const shape = this.drawing;
        this.drawing = null;
        if (shape && this.isShapeLargeEnough(shape)) this.commit([...this.shapes, shape]);

        if (this.eraseStart) {
            if (this.shapes !== this.eraseStart) {
                this.undoStack.push(this.eraseStart);
                this.redoStack = [];
            }
            this.eraseStart = null;
        }
        this.scheduleRender();
    }

    undo(): void {
        if (!this.undoStack.length || this.activePointerId !== null) return;
        const previous = this.undoStack.pop()!;
        this.redoStack.push(this.shapes);
        this.shapes = previous;
        this.scheduleRender();
    }

    redo(): void {
        if (!this.redoStack.length || this.activePointerId !== null) return;
        const next = this.redoStack.pop()!;
        this.undoStack.push(this.shapes);
        this.shapes = next;
        this.scheduleRender();
    }

    // Geri Al ile geri alınabildiği için onay sormaz.
    clearShapes(): void {
        if (!this.shapes.length || this.activePointerId !== null) return;
        this.commit([]);
        this.scheduleRender();
    }

    async save(): Promise<void> {
        if (this.busy || !this.loaded) return;
        // Değişiklik yoksa (ya da Geri Al ile başa dönüldüyse) dosya yeniden yazılmaz.
        if (this.shapes === this.initialShapes) {
            this.cancelled.emit();
            return;
        }
        if (!this.shapes.length) {
            this.saved.emit({ file: this.source, shapes: [] });
            return;
        }

        this.busy = true;
        this.saveError = '';
        try {
            const canvas = this.canvasRef.nativeElement;
            const file = await renderAnnotatedImage(this.imageRef.nativeElement, canvas, this.shapes, this.source);
            this.saved.emit({ file, shapes: this.shapes });
        } catch {
            this.saveError = t('Çizimli resim kaydedilemedi; tekrar deneyin.');
        } finally {
            this.busy = false;
        }
    }

    @HostListener('document:keydown.escape')
    cancel(): void {
        if (!this.busy) this.cancelled.emit();
    }

    private extendGesture(point: AnnotationPoint): void {
        if (this.eraseStart) {
            this.eraseAlong(this.lastPoint ?? point, point);
        } else if (this.drawing) {
            const points = this.drawing.points;
            if (this.drawing.tool === 'pen' || this.drawing.tool === 'highlighter') {
                const last = points[points.length - 1];
                if (Math.hypot(point.x - last.x, point.y - last.y) >= this.pointerScale) points.push(point);
            } else {
                points[1] = point;
            }
        }
        this.lastPoint = point;
    }

    // Hızlı silgi hareketinde iki ölçüm arasında kalan ince çizgiler de silinsin diye aradaki noktalar da denenir.
    private eraseAlong(from: AnnotationPoint, to: AnnotationPoint): void {
        const step = ERASER_TOLERANCE * this.pointerScale;
        const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / step));
        for (let i = 1; i <= steps; i++) {
            this.eraseAt({ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps });
        }
    }

    private eraseAt(point: AnnotationPoint): void {
        const tolerance = ERASER_TOLERANCE * this.pointerScale;
        let index = findAnnotationShapeAt(this.shapes, point, tolerance);
        while (index >= 0) {
            this.shapes = this.shapes.filter((_, i) => i !== index);
            index = findAnnotationShapeAt(this.shapes, point, tolerance);
        }
    }

    private isShapeLargeEnough(shape: AnnotationShape): boolean {
        if (shape.tool === 'pen' || shape.tool === 'highlighter') return true;
        const [from, to] = shape.points;
        const minSize = MIN_SHAPE_SIZE * this.pointerScale;
        return Math.abs(to.x - from.x) >= minSize || Math.abs(to.y - from.y) >= minSize;
    }

    private commit(next: AnnotationShape[]): void {
        this.undoStack.push(this.shapes);
        this.redoStack = [];
        this.shapes = next;
    }

    // Ekrandaki noktayı resim pikseline çevirir; resmin dışına taşan hareket kenara yapıştırılır.
    private toImagePoint(event: PointerEvent): AnnotationPoint {
        const canvas = this.canvasRef.nativeElement;
        const rect = canvas.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / (rect.width || 1)) * canvas.width;
        const y = ((event.clientY - rect.top) / (rect.height || 1)) * canvas.height;
        return { x: Math.min(Math.max(x, 0), canvas.width), y: Math.min(Math.max(y, 0), canvas.height) };
    }

    private scheduleRender(): void {
        if (this.frame) return;
        this.frame = requestAnimationFrame(() => {
            this.frame = 0;
            this.render();
        });
    }

    private render(): void {
        const canvas = this.canvasRef.nativeElement;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawAnnotationShapes(ctx, this.drawing ? [...this.shapes, this.drawing] : this.shapes);
    }
}
