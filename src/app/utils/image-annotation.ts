import { t } from '@core/i18n/translate';
import { getAttachmentExtension } from './file-security';

// Ekli resmin üzerine çizim: kalem, fosforlu kalem, dikdörtgen, ok ve silgi. Çizimler resmin piksel koordinatlarında
// saklanır; düzenlerken resmin üstündeki saydam tuvale, kaydedince resimle birlikte tek dosyaya çizilir (iki yerde
// aynı fonksiyon çizdiği için kaydedilen resim ekranda görülenle aynıdır). Pencere: components/image-annotator.

export type AnnotationShapeTool = 'pen' | 'highlighter' | 'rect' | 'arrow';
export type AnnotationTool = AnnotationShapeTool | 'eraser';

export interface AnnotationPoint {
    x: number;
    y: number;
}

export interface AnnotationShape {
    tool: AnnotationShapeTool;
    color: string;
    // Çizgi kalınlığı (resim pikseli)
    width: number;
    // Kalemde çizilen tüm noktalar; dikdörtgen ve okta başlangıç ve bitiş noktası
    points: AnnotationPoint[];
}

export interface AnnotatedImage {
    file: File;
    shapes: AnnotationShape[];
}

// GIF hareketli olabileceği (çizince tek kareye iner) için listede yoktur.
const ANNOTATABLE_TYPES: Record<string, string> = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.bmp': 'image/bmp',
};
// Tarayıcının kaydedebildiği türler; BMP PNG olarak kaydedilir. Tarayıcı istenen türü kaydedemezse (Safari'de WEBP)
// PNG verir; dosyanın uzantısı tarayıcının verdiği türe göre yazılır.
const OUTPUT_EXTENSIONS: Record<string, string> = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/webp': '.webp',
};
const OUTPUT_QUALITY = 0.92;

// iPhone Safari'de tuvalin alanı 16,7 milyon pikseli geçemez; daha büyük resim kaydedilirken bu sınıra küçültülür.
const MAX_CANVAS_PIXELS = 16_000_000;
const MAX_CANVAS_SIDE = 8192;

const HIGHLIGHTER_ALPHA = 0.4;

export function isAnnotatableImage(file: File): boolean {
    return getAttachmentExtension(file.name) in ANNOTATABLE_TYPES;
}

// Resmin çizim tuvalindeki boyutu: büyük resimler en-boy oranı korunarak küçültülür.
export function annotationCanvasSize(width: number, height: number): { width: number; height: number } {
    const scale = Math.min(1, Math.sqrt(MAX_CANVAS_PIXELS / (width * height)), MAX_CANVAS_SIDE / Math.max(width, height));
    return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function drawAnnotationShapes(ctx: CanvasRenderingContext2D, shapes: readonly AnnotationShape[]): void {
    for (const shape of shapes) {
        ctx.save();
        ctx.strokeStyle = shape.color;
        ctx.fillStyle = shape.color;
        ctx.lineWidth = shape.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        SHAPE_DRAWERS[shape.tool](ctx, shape);
        ctx.restore();
    }
}

const SHAPE_DRAWERS: Record<AnnotationShapeTool, (ctx: CanvasRenderingContext2D, shape: AnnotationShape) => void> = {
    pen: drawFreehand,
    highlighter: (ctx, shape) => {
        ctx.globalAlpha = HIGHLIGHTER_ALPHA;
        ctx.lineCap = 'square';
        drawFreehand(ctx, shape);
    },
    rect: (ctx, { points: [from, to] }) => {
        ctx.strokeRect(Math.min(from.x, to.x), Math.min(from.y, to.y), Math.abs(to.x - from.x), Math.abs(to.y - from.y));
    },
    arrow: drawArrow,
};

// Noktalar ara noktalardan geçen eğriyle birleştirilir (titrek el çizgisi yumuşar). Tek dokunuş nokta olarak çizilir.
function drawFreehand(ctx: CanvasRenderingContext2D, { points, width }: AnnotationShape): void {
    const [first] = points;
    if (points.length === 1) {
        ctx.beginPath();
        if (ctx.lineCap === 'square') {
            ctx.rect(first.x - width / 2, first.y - width / 2, width, width);
        } else {
            ctx.arc(first.x, first.y, width / 2, 0, Math.PI * 2);
        }
        ctx.fill();
        return;
    }

    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < points.length - 1; i++) {
        const point = points[i];
        const next = points[i + 1];
        ctx.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
}

function arrowHeadLength(width: number): number {
    return Math.max(width * 4, 12);
}

// Gövde ucun tabanında biter ki yuvarlak çizgi ucu sivri ucun dışına taşmasın.
function drawArrow(ctx: CanvasRenderingContext2D, { points: [from, to], width }: AnnotationShape): void {
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const head = Math.min(arrowHeadLength(width), length);
    const spread = Math.PI / 7;
    const base = { x: to.x - Math.cos(angle) * head * 0.8, y: to.y - Math.sin(angle) * head * 0.8 };

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(base.x, base.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(to.x, to.y);
    ctx.lineTo(to.x - Math.cos(angle - spread) * head, to.y - Math.sin(angle - spread) * head);
    ctx.lineTo(to.x - Math.cos(angle + spread) * head, to.y - Math.sin(angle + spread) * head);
    ctx.closePath();
    ctx.fill();
}

// Silgi: noktaya değen en üstteki çizimin sırası (yoksa -1). Silgi çizimi bütün olarak siler.
export function findAnnotationShapeAt(shapes: readonly AnnotationShape[], point: AnnotationPoint, tolerance: number): number {
    for (let i = shapes.length - 1; i >= 0; i--) {
        if (distanceToShape(shapes[i], point) <= shapes[i].width / 2 + tolerance) return i;
    }
    return -1;
}

function distanceToShape(shape: AnnotationShape, point: AnnotationPoint): number {
    const { points } = shape;
    if (shape.tool === 'rect') {
        const [from, to] = points;
        const corners = [from, { x: to.x, y: from.y }, to, { x: from.x, y: to.y }];
        return Math.min(...corners.map((corner, i) => distanceToSegment(point, corner, corners[(i + 1) % 4])));
    }
    if (shape.tool === 'arrow') {
        // Okun sivri ucu gövdeden kalın olduğu için uca yakın dokunuş da ok sayılır.
        const [from, to] = points;
        return Math.min(distanceToSegment(point, from, to), Math.hypot(point.x - to.x, point.y - to.y) - arrowHeadLength(shape.width) / 2);
    }
    if (points.length === 1) return Math.hypot(point.x - points[0].x, point.y - points[0].y);

    let min = Infinity;
    for (let i = 1; i < points.length; i++) {
        min = Math.min(min, distanceToSegment(point, points[i - 1], points[i]));
    }
    return min;
}

function distanceToSegment(point: AnnotationPoint, a: AnnotationPoint, b: AnnotationPoint): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared)) : 0;
    return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy));
}

// Resmi çizimleriyle birlikte yeni dosyaya yazar. Dosyanın adı korunur; türü korunamıyorsa (BMP) uzantısı değişir.
export async function renderAnnotatedImage(
    image: CanvasImageSource,
    size: { width: number; height: number },
    shapes: readonly AnnotationShape[],
    source: File,
): Promise<File> {
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error(t('Tarayıcı resmi kaydedemedi.'));

    ctx.drawImage(image, 0, 0, size.width, size.height);
    drawAnnotationShapes(ctx, shapes);

    const requestedType = ANNOTATABLE_TYPES[getAttachmentExtension(source.name)] ?? 'image/png';
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, requestedType, OUTPUT_QUALITY));
    if (!blob) throw new Error(t('Tarayıcı resmi kaydedemedi.'));

    const extension = OUTPUT_EXTENSIONS[blob.type] ?? '.png';
    const dot = source.name.lastIndexOf('.');
    const baseName = dot > 0 ? source.name.slice(0, dot) : source.name;
    return new File([blob], baseName + extension, { type: blob.type || 'image/png', lastModified: Date.now() });
}
