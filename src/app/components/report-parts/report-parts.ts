import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReportPagerState, ReportSortState } from '@/app/utils/report-table';
import {
    completionPercent,
    formatDuration,
    formatPercent,
    formatRating,
    RequestMetrics,
    withinTargetPercent,
} from '@/app/utils/request-reports';

// Rapor sayfalarının ortak parçaları. Görünüm src/assets/scss/pages/_reports.scss (.rp-*) ve _support.scss'tedir (.sa-*).

/** Dönemin özet şeridi: açılan, tamamlanan, açık, iptal, çözüm süresi, hedef süre uyumu, memnuniyet. Sayfa ek kart
 *  verecekse içerik olarak (<div class="sa-kpi">) şeridin sonuna eklenir. */
@Component({
    selector: 'app-report-summary',
    templateUrl: './report-summary.html',
})
export class ReportSummary {
    @Input({ required: true }) metrics!: RequestMetrics;

    readonly formatDuration = formatDuration;
    readonly formatPercent = formatPercent;
    readonly formatRating = formatRating;

    get completion(): number | null {
        return completionPercent(this.metrics);
    }

    get withinTarget(): number | null {
        return withinTargetPercent(this.metrics);
    }
}

/** Yükleniyor / hata / boş sonuç / sınıra takılan dönem bilgisi */
@Component({
    selector: 'app-report-status',
    templateUrl: './report-status.html',
})
export class ReportStatus {
    @Input() loading = false;
    @Input() loaded = false;
    @Input() loadError = false;
    @Input() count = 0;
    @Input() totalCount = 0;
    @Output() retry = new EventEmitter<void>();
}

/** Tablonun altındaki kayıt sayısı ve sayfa düğmeleri */
@Component({
    selector: 'app-report-pager',
    templateUrl: './report-pager.html',
})
export class ReportPager {
    @Input({ required: true }) table!: ReportPagerState;
}

/** Sıralanabilen kolon başlığı: <th appReportSort="opened" [table]="table">Açılan</th> */
@Component({
    selector: 'th[appReportSort]',
    template: `
        <button type="button" class="rp-sort" (click)="table.sortBy(appReportSort)">
            <ng-content /><i [class]="table.sortIcon(appReportSort)" aria-hidden="true"></i>
        </button>
    `,
    host: { scope: 'col', '[attr.aria-sort]': 'table.ariaSort(appReportSort)' },
})
export class ReportSortHeader {
    @Input({ required: true }) appReportSort!: string;
    @Input({ required: true }) table!: ReportSortState;
}

export interface MatrixAxisItem {
    key: string;
    label: string;
    // Başlığın ipucu (ör. "09:00 - 10:00"); yoksa label
    title?: string;
    // Satır adı bağlantı olacaksa (ör. şirket detayı)
    link?: unknown[] | null;
    muted?: boolean;
}

/** Isı tablosu: satır × kolon sayıları, satır / kolon toplamları ve tek renkli 5 kademeli ton skalası.
 *  compact: hücreye sayı yazılmaz (gün × saat haritası); değer ipucunda ve ekran okuyucu metnindedir. */
@Component({
    selector: 'app-report-matrix',
    imports: [RouterLink],
    templateUrl: './report-matrix.html',
})
export class ReportMatrix implements OnChanges {
    @Input() rowHeader = '';
    @Input() caption = '';
    @Input() rows: MatrixAxisItem[] = [];
    @Input() columns: MatrixAxisItem[] = [];
    @Input() values: number[][] = [];
    @Input() compact = false;

    readonly legendLevels = [1, 2, 3, 4, 5];
    levels: number[][] = [];
    rowTotals: number[] = [];
    columnTotals: number[] = [];
    grandTotal = 0;

    ngOnChanges(): void {
        const valueAt = (row: number, column: number) => this.values[row]?.[column] ?? 0;
        const max = Math.max(0, ...this.rows.flatMap((_, row) => this.columns.map((__, column) => valueAt(row, column))));

        this.levels = this.rows.map((_, row) =>
            this.columns.map((__, column) => {
                const value = valueAt(row, column);
                return value > 0 && max > 0 ? Math.max(1, Math.ceil((value / max) * 5)) : 0;
            }),
        );
        this.rowTotals = this.rows.map((_, row) => this.columns.reduce((sum, __, column) => sum + valueAt(row, column), 0));
        this.columnTotals = this.columns.map((_, column) => this.rows.reduce((sum, __, row) => sum + valueAt(row, column), 0));
        this.grandTotal = this.rowTotals.reduce((sum, value) => sum + value, 0);
    }

    value(row: number, column: number): number {
        return this.values[row]?.[column] ?? 0;
    }

    cellTitle(row: MatrixAxisItem, column: MatrixAxisItem, value: number): string {
        return `${row.label} · ${column.title || column.label}: ${value} talep`;
    }
}
