import { Component, Input, OnChanges } from '@angular/core';
import { splitLinks } from '@/app/utils/text-links';
import { splitMentions } from '@/app/utils/request-mention.utils';
import { TranslatePipe } from '@core/i18n/translate.pipe';

interface LinkedTextPart {
    text: string;
    href: string | null;
    mention: boolean;
}

const NO_HANDLES: ReadonlySet<string> = new Set<string>();

/**
 * Düz metni bağlantılarıyla gösterir: metindeki web adresleri yeni sekmede açılan bağlantı olur; anma adları verilirse
 * talepte anılabilecek kişilerin @adı vurgulanır. Metin parça parça basılır ([innerHTML] yok). Satır sonlarını korumak
 * (white-space) ve uzun adresi kırmak (overflow-wrap) kapsayan öğenin işidir:
 *
 *   <div class="td-msg-body"><app-linked-text [text]="msg.message" [mentionHandles]="mentionHandles" /></div>
 */
@Component({
    selector: 'app-linked-text',
    imports: [TranslatePipe],
    templateUrl: './linked-text.html',
    styleUrl: './linked-text.scss',
})
export class LinkedText implements OnChanges {
    @Input({ required: true }) text: string | null | undefined = '';
    /** Vurgulanacak @anma adları (normalleşmiş); verilmezse anma vurgulanmaz. */
    @Input() mentionHandles: ReadonlySet<string> = NO_HANDLES;

    parts: LinkedTextPart[] = [];

    // Adres önce ayrılır: adresin içindeki "@" (site.com/@kullanici) anma sayılmaz
    ngOnChanges(): void {
        this.parts = splitLinks(this.text ?? '').flatMap<LinkedTextPart>(part => part.href
            ? [{ text: part.text, href: part.href, mention: false }]
            : splitMentions(part.text, this.mentionHandles).map(piece => ({ text: piece.text, href: null, mention: piece.mention })));
    }
}
