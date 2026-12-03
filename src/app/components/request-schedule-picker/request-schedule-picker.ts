import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RequestSchedule, scheduleDateRange, scheduleError } from '@/app/utils/request-schedule';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Yeni talep formunda, günlük talep hakkı dolan müşterinin talebin destek ekibine iletileceği tarih ve saati seçtiği alan.
// Seçim [(schedule)] ile taşınır, geçerliliğe çağıran scheduleError ile bakar.
@Component({
    selector: 'app-request-schedule-picker',
    imports: [FormsModule, TranslatePipe],
    template: `
        <div class="warning-note mb-3" role="alert">
            <i class="fa-regular fa-calendar"></i>
            <span>{{ 'Bugünkü talep hakkınız doldu ({limit} talep). Talebinizi ileri bir tarihe girebilirsiniz; seçtiğiniz tarihte destek ekibine iletilir.' | t: { limit: limit } }}</span>
        </div>
        <div class="row g-2">
            <div class="col-12 col-sm-7 col-lg-12 col-xxl-7">
                <label class="form-label" for="createScheduleDate">{{ 'İletileceği Tarih' | t }}</label>
                <input id="createScheduleDate" type="date" class="form-control" [min]="range.min" [max]="range.max" [disabled]="disabled"
                       [class.is-invalid]="!!error" [ngModel]="schedule.date" (ngModelChange)="change({ date: $event })" />
            </div>
            <div class="col-12 col-sm-5 col-lg-12 col-xxl-5">
                <label class="form-label" for="createScheduleTime">{{ 'Saat' | t }}</label>
                <input id="createScheduleTime" type="time" class="form-control" [disabled]="disabled"
                       [class.is-invalid]="!!error" [ngModel]="schedule.time" (ngModelChange)="change({ time: $event })" />
            </div>
        </div>
        @if (error) {
            <div class="invalid-feedback d-block">{{ error }}</div>
        }
    `,
})
export class RequestSchedulePicker {
    @Input({ required: true }) schedule!: RequestSchedule;
    @Input() limit: number | null = null;
    @Input() disabled = false;
    @Output() scheduleChange = new EventEmitter<RequestSchedule>();

    readonly range = scheduleDateRange();

    get error(): string {
        return scheduleError(this.schedule);
    }

    change(part: Partial<RequestSchedule>): void {
        this.scheduleChange.emit({ ...this.schedule, ...part });
    }
}
