import { Component, EventEmitter, Input, Output } from '@angular/core';
import { UserRequestMentionCandidate } from '@/app/core/models/user-request/user-request-mention.models';

/**
 * Yanıt kutusunda "@" yazılınca açılan kişi önerileri. Konumlandırılmış (position: relative) bir kabın içine, yazı
 * alanının yanına konur; liste alanın üstünde açılır. Klavye (ok tuşları, Enter / Tab, Esc) sayfadadır; liste yalnız
 * gösterir ve tıklanan kişiyi bildirir. Öğeye basılınca yazı alanı odağını kaybetmez.
 *
 *   <app-mention-suggestions [items]="mentionSuggestions" [activeIndex]="mentionActiveIndex"
 *                            (picked)="pickMention($event)" />
 */
@Component({
    selector: 'app-mention-suggestions',
    templateUrl: './mention-suggestions.html',
    styleUrl: './mention-suggestions.scss',
})
export class MentionSuggestions {
    @Input({ required: true }) items: UserRequestMentionCandidate[] = [];
    @Input() activeIndex = 0;
    @Output() picked = new EventEmitter<UserRequestMentionCandidate>();

    initial(name: string): string {
        return (name || '?').trim().charAt(0).toLocaleUpperCase('tr-TR') || '?';
    }
}
