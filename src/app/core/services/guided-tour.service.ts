import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import {
    GUIDED_TOURS,
    GUIDED_TOUR_AFTER_CLICK_WAIT_MS,
    GUIDED_TOUR_TARGET_WAIT_MS,
    GuidedTour,
    GuidedTourId,
    GuidedTourStep,
} from '@/app/utils/guided-tours';

/** Ekranda gösterilen tur adımı (components/guided-tour çizer). */
export interface GuidedTourView {
    tourTitle: string;
    step: GuidedTourStep;
    target: HTMLElement;
    /** Gösterilen adımın sırası (1'den başlar). */
    number: number;
    /** Toplam adım; sonraki adımlar henüz açılmamış bir ekrandaysa (form açılmadan) bilinmez: null. */
    total: number | null;
    canPrev: boolean;
    isLast: boolean;
}

const TARGET_POLL_MS = 100;

// Yardım turlarını yürütür ("Talep Nasıl Açılır?"): adımın hedefini sayfada bulur, gelmesini bekler, isteğe bağlı
// adımın hedefi yoksa atlar. Tur tanımları utils/guided-tours.ts'tedir; ekranı components/guided-tour çizer
// (hedef kaybolursa, örn. form kapanınca, turu o kapatır). Sayfadan çıkılınca tur kapanır.
@Injectable({ providedIn: 'root' })
export class GuidedTourService {
    private readonly router = inject(Router);
    private readonly document = inject(DOCUMENT);

    /** Tur açık mı (sonraki adımın hedefi beklenirken de açık; ekran karartılı kalır). */
    readonly running = signal(false);
    /** Gösterilen adım; hedef beklenirken null. */
    readonly view = signal<GuidedTourView | null>(null);

    private tour: GuidedTour | null = null;
    /** Gösterilen adımların tur içindeki sırası; Geri bununla döner. */
    private path: number[] = [];
    /** Her başlatma / kapatmada artar; eski beklemeler sonuç yazmaz. */
    private runId = 0;
    private navigationSubscription: Subscription | null = null;
    private removeTargetClick: (() => void) | null = null;

    async start(id: GuidedTourId): Promise<void> {
        this.end();
        const run = this.runId;
        const tour = GUIDED_TOURS[id];
        this.tour = tour;
        this.running.set(true);

        if (!this.isTourPage(this.router.url)) {
            const navigated = await this.router.navigateByUrl(tour.route).catch(() => false);
            if (run !== this.runId) return;
            if (!navigated) {
                this.end();
                return;
            }
        }

        this.navigationSubscription = this.router.events
            .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
            .subscribe(event => {
                if (!this.isTourPage(event.urlAfterRedirects)) this.end();
            });

        await this.showFrom(0, run, false);
    }

    next(): void {
        const view = this.view();
        if (!this.tour || !view) return;
        if (view.isLast) {
            this.end();
            return;
        }

        const index = this.path[this.path.length - 1];
        if (view.step.clickOnNext) {
            // Dinleyici önce kaldırılır: düğmeye tur adına tıklanınca adım iki kez ilerlemesin
            this.clearTargetClick();
            view.target.click();
        }
        void this.showFrom(index + 1, this.runId, !!view.step.clickOnNext);
    }

    prev(): void {
        const view = this.view();
        if (!this.tour || !view?.canPrev) return;

        this.clearTargetClick();
        this.path.pop();
        while (this.path.length) {
            const index = this.path[this.path.length - 1];
            const target = this.findTarget(this.tour.steps[index]);
            if (target) {
                this.show(index, target);
                return;
            }
            this.path.pop();
        }
        this.end();
    }

    end(): void {
        this.runId++;
        this.clearTargetClick();
        this.navigationSubscription?.unsubscribe();
        this.navigationSubscription = null;
        this.tour = null;
        this.path = [];
        this.view.set(null);
        this.running.set(false);
    }

    // start: aranacak ilk adım. afterClick: önceki adım bir şey açtı (form); önce kalan adımlardan birinin
    // hedefi gelene kadar beklenir, yoksa açılmamış formun isteğe bağlı alanları yanlışlıkla atlanırdı.
    private async showFrom(start: number, run: number, afterClick: boolean): Promise<void> {
        const tour = this.tour;
        if (!tour) return;
        this.view.set(null);

        const remaining = tour.steps.slice(start);
        if (afterClick) {
            await this.waitFor(() => remaining.some(step => !!this.findTarget(step)), GUIDED_TOUR_AFTER_CLICK_WAIT_MS, run);
            if (run !== this.runId) return;
        }

        for (let index = start; index < tour.steps.length; index++) {
            const step = tour.steps[index];
            const target = step.optional
                ? this.findTarget(step)
                : await this.waitFor(() => this.findTarget(step), GUIDED_TOUR_TARGET_WAIT_MS, run);
            if (run !== this.runId) return;

            if (target) {
                this.path.push(index);
                this.show(index, target);
                return;
            }
            // Zorunlu adımın hedefi gelmediyse (form kapandı, sayfa açılamadı) tur bitirilir; dolaşmaz
            if (!step.optional) break;
        }
        this.end();
    }

    private show(index: number, target: HTMLElement): void {
        const tour = this.tour;
        if (!tour) return;
        const step = tour.steps[index];
        const later = tour.steps.slice(index + 1).filter(item => !item.optional || !!this.findTarget(item)).length;
        const number = this.path.length;
        const previousIndex = this.path.length > 1 ? this.path[this.path.length - 2] : -1;

        this.clearTargetClick();
        this.view.set({
            tourTitle: tour.title,
            step,
            target,
            number,
            total: step.clickOnNext ? null : number + later,
            canPrev: previousIndex >= 0 && !tour.steps[previousIndex].clickOnNext,
            isLast: later === 0,
        });

        // Kullanıcı düğmeye kendisi tıklarsa da (İleri yerine) tur sonraki adıma geçer
        if (step.clickOnNext) {
            const onClick = (): void => {
                this.clearTargetClick();
                void this.showFrom(index + 1, this.runId, true);
            };
            target.addEventListener('click', onClick);
            this.removeTargetClick = () => target.removeEventListener('click', onClick);
        }
    }

    private findTarget(step: GuidedTourStep): HTMLElement | null {
        const element = this.document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
        return element && element.getClientRects().length > 0 ? element : null;
    }

    private async waitFor<T>(probe: () => T | null | false, timeoutMs: number, run: number): Promise<T | null> {
        const deadline = Date.now() + timeoutMs;
        for (;;) {
            if (run !== this.runId) return null;
            const result = probe();
            if (result) return result;
            if (Date.now() >= deadline) return null;
            await new Promise<void>(resolve => setTimeout(resolve, TARGET_POLL_MS));
        }
    }

    private isTourPage(url: string): boolean {
        return !!this.tour && url.split(/[?#]/)[0] === this.tour.route;
    }

    private clearTargetClick(): void {
        this.removeTargetClick?.();
        this.removeTargetClick = null;
    }
}
