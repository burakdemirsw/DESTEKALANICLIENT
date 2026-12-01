import { Injectable, NgZone, inject, signal } from '@angular/core';

// Kaydırma (scroll) bilerek yok: yeni mesaj gelince sayfanın kendiliğinden kayması kullanıcı hareketi sayılmasın.
// Kullanıcının kaydırması tekerlek / dokunma / tuş olaylarıyla zaten yakalanır.
const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart', 'touchmove'] as const;

// Kullanıcının ekranda hareketsiz kaldığını izler (fare, klavye, dokunma). Ana yerleşimdeki ekran koruyucu kullanır.
// Olaylar Angular dışında dinlenir; her fare hareketi sayfayı yeniden çizdirmez.
@Injectable({ providedIn: 'root' })
export class IdleService {
  private readonly zone = inject(NgZone);
  private readonly idleState = signal(false);

  /** Süre boyunca hiç hareket olmadıysa true; ilk harekette yeniden false olur. */
  readonly isIdle = this.idleState.asReadonly();

  private timer: ReturnType<typeof setTimeout> | null = null;
  private timeoutMs = 0;
  private lastActivity = 0;
  private lastX: number | null = null;
  private lastY: number | null = null;
  private running = false;

  start(timeoutMs: number): void {
    if (this.running) return;
    this.running = true;
    this.timeoutMs = timeoutMs;
    this.lastActivity = Date.now();
    this.zone.runOutsideAngular(() => {
      for (const name of ACTIVITY_EVENTS) {
        window.addEventListener(name, this.onActivity, { capture: true, passive: true });
      }
      this.arm(timeoutMs);
    });
  }

  stop(): void {
    if (!this.running) return;
    this.running = false;
    for (const name of ACTIVITY_EVENTS) {
      window.removeEventListener(name, this.onActivity, { capture: true });
    }
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.lastX = this.lastY = null;
    this.idleState.set(false);
  }

  private readonly onActivity = (event: Event): void => {
    // Tarayıcı, imlecin altındaki içerik değişince fare oynamadan da mousemove üretir; konum aynıysa hareket sayılmaz
    if (event.type === 'mousemove') {
      const { clientX, clientY } = event as MouseEvent;
      if (clientX === this.lastX && clientY === this.lastY) return;
      const firstPosition = this.lastX === null;
      this.lastX = clientX;
      this.lastY = clientY;
      // Fare hiç oynatılmadıysa konum bilinmez; ekran koruyucu açılırken gelen ilk olay yalnız konumu öğretir
      if (firstPosition && this.idleState()) return;
    }
    this.lastActivity = Date.now();
    if (this.idleState()) {
      this.zone.run(() => this.idleState.set(false));
      this.arm(this.timeoutMs);
    }
  };

  // Her harekette zamanlayıcı yeniden kurulmaz: süre dolunca son hareketten bu yana geçen süreye bakılır
  private arm(delay: number): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      const remaining = this.timeoutMs - (Date.now() - this.lastActivity);
      if (remaining > 0) {
        this.arm(remaining);
        return;
      }
      this.zone.run(() => this.idleState.set(true));
    }, delay);
  }
}
