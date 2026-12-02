import { Directive, inject, input } from '@angular/core';
import { GuidedTourService } from '@core/services/guided-tour.service';
import { GuidedTourId } from '@/app/utils/guided-tours';

// Tıklanınca yardım turunu başlatan düğme: <button type="button" class="btn ..." appGuidedTourStart="new-request">.
// Düğmenin görünümü sayfada kalır (Bootstrap / başlık sınıfları doğrudan düğmeye uygulanır).
@Directive({
    selector: '[appGuidedTourStart]',
    host: { '(click)': 'start()' },
})
export class GuidedTourStart {
    readonly appGuidedTourStart = input.required<GuidedTourId>();

    private readonly tours = inject(GuidedTourService);

    start(): void {
        void this.tours.start(this.appGuidedTourStart());
    }
}
