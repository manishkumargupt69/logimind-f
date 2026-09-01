import {
  Component, Input, TemplateRef, inject, OnChanges, OnInit, AfterViewInit,
  SimpleChanges, ChangeDetectionStrategy, ViewChild,
  ElementRef, DestroyRef, NgZone, signal, computed
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime } from 'rxjs';
import { TranslationService } from '@/core/i18n/translation.service';
import { TooltipModule } from 'primeng/tooltip';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { Popover, PopoverModule } from 'primeng/popover';
import { PaginatorModule } from 'primeng/paginator';

/** Column definition — pass an array to [columns]. */
export interface SortableFilterColumn {
  key: string;
  header: string;
  /** Custom display-string resolver. Falls back to String(row[key]). */
  getValue?: (row: any) => string;
  sortable?: boolean;
  filterable?: boolean;
  minWidth?: string;
  align?: 'left' | 'center' | 'right';
  /**
   * Controls cell text-wrapping. Defaults to true (wrap at word boundaries
   * and commas). Set false to keep the cell on one line (nowrap).
   */
  wrap?: boolean;
}

interface SortLevel { key: string; dir: 'asc' | 'desc'; }

/** Shape of each row emitted by processedData. */
export interface ProcessedRow {
  row: any;
  originalIndex: number;
  displayValues: string[];
}

/**
 * Generic reusable table with:
 * - Popup-based per-column filter with 150ms debounce (responsive typing)
 * - Multi-level Excel-style sorting
 * - Angular Signals + computed for zero-waste CD (only recalculates when state changes)
 * - Pre-computed display-value matrix: O(1) lookups during filter/sort/render
 *   (getValue() called once per row per column when data arrives, never again)
 *
 * Note: signals are exposed as plain TypeScript getters so the template type-checker
 * sees concrete types (boolean, ProcessedRow[], string|null) rather than Signal<T>.
 * Angular's reactive context still tracks the underlying signal reads correctly.
 */
@Component({
  selector: 'app-sortable-filter-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, TooltipModule, ButtonModule, InputTextModule, PopoverModule, PaginatorModule],
  templateUrl: './sortable-filter-table.component.html',
  styleUrl: './sortable-filter-table.component.scss'
})
export class SortableFilterTableComponent implements OnChanges, OnInit, AfterViewInit {
  private readonly translationService = inject(TranslationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngZone = inject(NgZone);
  readonly t = this.translationService.translate.bind(this.translationService);

  @Input({ required: true }) data: any[] = [];
  @Input({ required: true }) columns: SortableFilterColumn[] = [];
  @Input() actionTemplate: TemplateRef<{ $implicit: any; origIdx: number; isLast?: boolean; isFirst?: boolean; rowIndex?: number }> | null = null;
  @Input() actionHeader: string = '';
  @Input() cellTemplates: { [key: string]: TemplateRef<any> } = {};
  @Input() emptyMessage: string = '';
  /** Rows visible before scroll kicks in when paginator is false. Default: 10. */
  @Input() rowsVisible = 10;
  /** Controls visibility of Excel download button. Default: false. Set [download]="true" to enable. */
  @Input() download = false;
  @Input() exportFileName = 'export-data';

  /** Controls local pagination. Default: false (scrolling mode). Set [isPagination]="true" or [paginator]="true" to enable pagination. */
  @Input() paginator = false;
  @Input() isPagination = false;
  /** Initial rows per page when paginator is enabled. Default: 10. */
  @Input() rows = 10;
  /** Options for rows per page dropdown. Default: [10, 20, 50, 100]. */
  @Input() rowsPerPageOptions: number[] = [10, 20, 50, 100];

  get isPaginator(): boolean {
    return this.paginator || this.isPagination;
  }

  /**
   * When true, the action column (rightmost) is pinned to the right edge
   * of the scroll container — it stays visible as data columns scroll left.
   * Has no effect when `actionTemplate` is null.
   */
  @Input() frozenActionColumn = false;

  @ViewChild('filterPopover') filterPopover!: Popover;
  @ViewChild('scrollContainer', { read: ElementRef }) private scrollContainer?: ElementRef;

  // ── Private signals ─────────────────────────────────────────────────────────
  private readonly _data = signal<any[]>([]);
  private readonly _columns = signal<SortableFilterColumn[]>([]);
  /**
   * Pre-computed display matrix: [rowIdx][colIdx] = display string.
   * Built once in ngOnChanges. Filter/sort/render all use O(1) array lookups.
   */
  private readonly _displayMatrix = signal<string[][]>([]);
  private readonly _colKeyToIdx = signal<Map<string, number>>(new Map());

  private readonly _columnFilters = signal<Record<string, string>>({});
  private readonly _sortLevels = signal<SortLevel[]>([]);
  private readonly _activeFilterCol = signal<string | null>(null);

  private readonly _first = signal<number>(0);
  private readonly _rows = signal<number>(10);

  // ── Private computed (not exposed directly to template) ─────────────────────
  private readonly _hasActiveFilters = computed(() =>
    Object.values(this._columnFilters()).some(v => !!(v?.trim()))
  );

  private readonly _hasActiveSort = computed(() => this._sortLevels().length > 0);

  /**
   * Recalculates ONLY when _columnFilters, _sortLevels, or data signals change.
   * Uses the pre-computed display matrix for O(1) per-cell lookups.
   */
  private readonly _processedRows = computed<ProcessedRow[]>(() => {
    const data = this._data();
    const matrix = this._displayMatrix();
    const cols = this._columns();
    const filters = this._columnFilters();
    const levels = this._sortLevels();
    const colKeyToIdx = this._colKeyToIdx();

    let indices = Array.from({ length: data.length }, (_, i) => i);

    // Apply per-column contains filter
    for (const col of cols) {
      const term = (filters[col.key] ?? '').trim().toLowerCase();
      if (!term) continue;
      const ci = colKeyToIdx.get(col.key);
      if (ci === undefined) continue;
      indices = indices.filter(i => (matrix[i]?.[ci] ?? '').toLowerCase().includes(term));
    }

    // Apply multi-level sort
    if (levels.length > 0) {
      indices.sort((ia, ib) => {
        for (const level of levels) {
          const ci = colKeyToIdx.get(level.key);
          if (ci === undefined) continue;
          const av = (matrix[ia]?.[ci] ?? '').toLowerCase();
          const bv = (matrix[ib]?.[ci] ?? '').toLowerCase();
          if (av < bv) return level.dir === 'asc' ? -1 : 1;
          if (av > bv) return level.dir === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }

    return indices.map(i => ({ row: data[i], originalIndex: i, displayValues: matrix[i] ?? [] }));
  });

  private readonly _paginatedRows = computed<ProcessedRow[]>(() => {
    const rows = this._processedRows();
    if (!this.isPaginator) return rows;
    const pageSize = this._rows();
    let first = this._first();

    if (first >= rows.length && rows.length > 0) {
      first = Math.max(0, Math.floor((rows.length - 1) / pageSize) * pageSize);
      setTimeout(() => this._first.set(first), 0);
    }

    return rows.slice(first, first + pageSize);
  });

  // ── Public getters — template reads these, Angular tracks underlying signals ──
  get hasActiveFilters(): boolean { return this._hasActiveFilters(); }
  get hasActiveSort(): boolean { return this._hasActiveSort(); }
  get processedData(): ProcessedRow[] { return this._processedRows(); }
  get displayedRows(): ProcessedRow[] { return this._paginatedRows(); }
  get activeFilterCol(): string | null { return this._activeFilterCol(); }
  get first(): number { return this._first(); }
  get currentRows(): number { return this._rows(); }

  // ── Debounce for filter input ──────────────────────────────────────────────
  private readonly _filterSubject = new Subject<{ key: string; value: string }>();
  /**
   * Pending (typed-but-not-yet-committed) filter values.
   * Kept separate from _columnFilters so the popup input shows the current
   * typed value even while the 150ms debounce timer is still running.
   */
  private readonly _pendingFilters = new Map<string, string>();

  ngOnInit(): void {
    this._rows.set(this.rows);
    this._filterSubject.pipe(
      debounceTime(150),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(({ key, value }) => {
      this._first.set(0);
      this._columnFilters.update(filters => {
        if (!value.trim()) {
          const next = { ...filters };
          delete next[key];
          return next;
        }
        return { ...filters, [key]: value };
      });
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['rows'] && changes['rows'].currentValue) {
      this._rows.set(changes['rows'].currentValue);
    }
    if (changes['data'] || changes['columns']) {
      this._first.set(0);
      const data = Array.isArray(this.data) ? this.data : [];
      const cols = Array.isArray(this.columns) ? this.columns : [];
      const colKeyToIdx = new Map<string, number>(cols.map((c, i) => [c.key, i]));
      const matrix = data.map(row => cols.map(col => this.rawDisplayValue(col, row)));
      this._colKeyToIdx.set(colKeyToIdx);
      this._displayMatrix.set(matrix);
      this._data.set(data);
      this._columns.set(cols);
      // Re-apply scroll height after Angular renders the new rows
      this.ngZone.runOutsideAngular(() =>
        requestAnimationFrame(() => this.applyScrollHeight())
      );
    }
  }

  ngAfterViewInit(): void {
    this.ngZone.runOutsideAngular(() =>
      requestAnimationFrame(() => this.applyScrollHeight())
    );
  }

  /**
   * Measures the actual rendered row + header height and sets max-height
   * on the scroll container so exactly rowsVisible rows are visible when paginator is false.
   */
  private applyScrollHeight(): void {
    if (!this.scrollContainer || this.paginator) return;
    const el = this.scrollContainer.nativeElement as HTMLElement;
    const thead = el.querySelector('thead') as HTMLElement | null;
    const firstRow = el.querySelector('tbody tr') as HTMLElement | null;
    if (!thead) return;
    const headH = thead.getBoundingClientRect().height;
    const rowH = firstRow ? firstRow.getBoundingClientRect().height : 28;
    el.style.maxHeight = `${Math.ceil(headH + rowH * this.rowsVisible)}px`;
  }

  trackByOrigIdx(_: number, pr: ProcessedRow): number { return pr.originalIndex; }

  onPageChange(event: any): void {
    this._first.set(event.first ?? 0);
    if (event.rows !== undefined && event.rows !== this._rows()) {
      this._rows.set(event.rows);
    }
  }

  // ── Filter API ─────────────────────────────────────────────────────────────
  onFilterIconClick(colKey: string, event: Event): void {
    event.stopPropagation();
    this._activeFilterCol.set(colKey);
    this.filterPopover.toggle(event);
    setTimeout(() => {
      (document.querySelector('.sft-popup-input') as HTMLInputElement | null)?.focus();
    }, 60);
  }

  getActiveColHeader(): string {
    return this._columns().find(c => c.key === this._activeFilterCol())?.header ?? '';
  }

  getPendingFilterValue(colKey: string | null): string {
    if (!colKey) return '';
    return this._pendingFilters.get(colKey) ?? this._columnFilters()[colKey] ?? '';
  }

  getFilterValue(colKey: string): string {
    return this._columnFilters()[colKey] ?? '';
  }

  onFilterTyped(colKey: string | null, value: string): void {
    if (!colKey) return;
    this._pendingFilters.set(colKey, value);
    this._filterSubject.next({ key: colKey, value });
  }

  clearFilter(colKey: string | null): void {
    if (!colKey) return;
    this._pendingFilters.delete(colKey);
    this._first.set(0);
    this._columnFilters.update(filters => {
      const next = { ...filters };
      delete next[colKey];
      return next;
    });
  }

  clearAllFilters(): void {
    this._pendingFilters.clear();
    this._first.set(0);
    this._columnFilters.set({});
  }

  isFiltered(colKey: string): boolean {
    return !!(this._columnFilters()[colKey]?.trim());
  }

  // ── Sort API ───────────────────────────────────────────────────────────────
  toggleSort(colKey: string, event: Event): void {
    event.stopPropagation();
    this._sortLevels.update(levels => {
      const idx = levels.findIndex(l => l.key === colKey);
      if (idx === -1) return [...levels, { key: colKey, dir: 'asc' }];
      if (levels[idx].dir === 'asc') return levels.map((l, i) => i === idx ? { ...l, dir: 'desc' as const } : l);
      return levels.filter((_, i) => i !== idx);
    });
  }

  clearAllSorts(): void { this._sortLevels.set([]); }

  getSortDir(colKey: string): 'asc' | 'desc' | null {
    return this._sortLevels().find(l => l.key === colKey)?.dir ?? null;
  }

  getSortIconClass(colKey: string): string {
    const dir = this.getSortDir(colKey);
    if (!dir) return 'pi pi-sort-alt sft-icon--neutral';
    return dir === 'asc' ? 'pi pi-sort-amount-up sft-icon--active' : 'pi pi-sort-amount-down sft-icon--active';
  }

  getSortTooltip(col: SortableFilterColumn): string {
    const dir = this.getSortDir(col.key);
    if (!dir) return `Sort by ${col.header}`;
    return `Sorted ${dir} - click to ${dir === 'asc' ? 'sort descending' : 'remove sort'}`;
  }

  // ── Misc ────────────────────────────────────────────────────────────────────
  private rawDisplayValue(col: SortableFilterColumn, row: any): string {
    if (col.getValue) { try { return col.getValue(row) ?? ''; } catch { return ''; } }
    const v = (row && typeof row.get === 'function') ? row.get(col.key)?.value : row?.[col.key];
    return (v != null && typeof v !== 'object') ? String(v) : '';
  }

  getEmptyColspan(): number {
    return (this.columns?.length ?? 0) + (this.actionTemplate ? 1 : 0);
  }

  async exportToExcel(): Promise<void> {
    try {
      const rows = this.processedData;
      if (!rows || rows.length === 0) return;

      const excelModule: any = await import('exceljs');
      const WorkbookClass = excelModule.Workbook || excelModule.default?.Workbook || (excelModule.default as any);
      if (!WorkbookClass) {
        console.error('ExcelJS Workbook class could not be loaded.');
        return;
      }

      const workbook = new WorkbookClass();
      const worksheet = workbook.addWorksheet('Data');

      const headers = this.columns.map(c => c.header);
      const headerRow = worksheet.addRow(headers);

      headerRow.eachCell((cell: any) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF1565C0' }
        };
      });

      rows.forEach(pr => {
        worksheet.addRow(pr.displayValues);
      });

      this.columns.forEach((col, idx) => {
        const maxLen = Math.max(
          (col.header || '').length,
          ...rows.map(pr => (pr.displayValues[idx] || '').length)
        );
        worksheet.getColumn(idx + 1).width = Math.min(Math.max(maxLen + 4, 12), 40);
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${this.exportFileName || 'export-data'}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export Excel file:', err);
    }
  }
}
