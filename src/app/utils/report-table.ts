// Rapor tablolarının tarayıcıda arama, sıralama ve sayfalaması. Alan ve metot adları projenin datatable yapısıyla
// aynıdır (filterText, filteredItems, pagedItems, currentPage, pageSize = 10, onFilterChange, setPage,
// applyFilterAndPaging). Satırlar rapor her hesaplandığında setRows ile verilir.

export type ReportSortValue = number | string | null | undefined;

export interface ReportTableOptions<T> {
    // Aramanın baktığı metin (ör. şirket adı)
    searchText: (row: T) => string;
    // Sıralanabilen kolonlar: kolon anahtarı → değer. Boş değerler yöne bakılmadan sona gider.
    sorters: Record<string, (row: T) => ReportSortValue>;
    defaultSort: string;
}

// Sayfalama ve sıralama bileşenlerinin tablodan beklediği kısım (satır tipinden bağımsız)
export interface ReportPagerState {
    readonly filteredItems: readonly unknown[];
    readonly currentPage: number;
    readonly totalPages: number;
    readonly totalPagesArray: readonly number[];
    setPage(page: number): void;
}

export interface ReportSortState {
    sortBy(key: string): void;
    sortIcon(key: string): string;
    ariaSort(key: string): 'ascending' | 'descending' | null;
}

export class ReportTable<T> implements ReportPagerState, ReportSortState {
    filterText = '';
    filteredItems: T[] = [];
    pagedItems: T[] = [];
    currentPage = 1;
    pageSize = 10;
    totalPages = 1;
    totalPagesArray: number[] = [];
    sortKey: string;
    sortDescending = true;

    private rows: T[] = [];

    constructor(private readonly options: ReportTableOptions<T>) {
        this.sortKey = options.defaultSort;
    }

    setRows(rows: T[]): void {
        this.rows = rows;
        this.currentPage = 1;
        this.applyFilterAndPaging();
    }

    onFilterChange(): void {
        this.currentPage = 1;
        this.applyFilterAndPaging();
    }

    setPage(page: number): void {
        if (page < 1 || page > this.totalPages || page === this.currentPage) return;
        this.currentPage = page;
        this.applyFilterAndPaging();
    }

    // Aynı kolona yeniden tıklanınca yön değişir; yeni kolon büyükten küçüğe başlar
    sortBy(key: string): void {
        if (this.sortKey === key) {
            this.sortDescending = !this.sortDescending;
        } else {
            this.sortKey = key;
            this.sortDescending = true;
        }
        this.currentPage = 1;
        this.applyFilterAndPaging();
    }

    sortIcon(key: string): string {
        if (this.sortKey !== key) return 'fa-solid fa-sort';
        return this.sortDescending ? 'fa-solid fa-sort-down' : 'fa-solid fa-sort-up';
    }

    ariaSort(key: string): 'ascending' | 'descending' | null {
        if (this.sortKey !== key) return null;
        return this.sortDescending ? 'descending' : 'ascending';
    }

    applyFilterAndPaging(): void {
        const term = normalize(this.filterText);
        const filtered = term ? this.rows.filter(row => normalize(this.options.searchText(row)).includes(term)) : [...this.rows];

        const valueOf = this.options.sorters[this.sortKey];
        if (valueOf) {
            const direction = this.sortDescending ? -1 : 1;
            filtered.sort((left, right) => compareValues(valueOf(left), valueOf(right), direction));
        }

        this.filteredItems = filtered;
        this.totalPages = Math.max(1, Math.ceil(filtered.length / this.pageSize));
        if (this.currentPage > this.totalPages) this.currentPage = this.totalPages;

        const start = (this.currentPage - 1) * this.pageSize;
        this.pagedItems = filtered.slice(start, start + this.pageSize);
        this.totalPagesArray = pageWindow(this.currentPage, this.totalPages);
    }
}

function normalize(value: string): string {
    return value.trim().toLocaleLowerCase('tr');
}

function compareValues(left: ReportSortValue, right: ReportSortValue, direction: number): number {
    const leftEmpty = left === null || left === undefined || left === '';
    const rightEmpty = right === null || right === undefined || right === '';
    if (leftEmpty || rightEmpty) return leftEmpty === rightEmpty ? 0 : leftEmpty ? 1 : -1;
    if (typeof left === 'number' && typeof right === 'number') return (left - right) * direction;
    return String(left).localeCompare(String(right), 'tr') * direction;
}

// En çok 7 sayfa numarası; seçili sayfa ortada
function pageWindow(current: number, total: number, maxVisible = 7): number[] {
    let start = Math.max(1, current - Math.floor(maxVisible / 2));
    const end = Math.min(total, start + maxVisible - 1);
    start = Math.max(1, end - maxVisible + 1);
    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}
