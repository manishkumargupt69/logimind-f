import { Component, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
import { Popover, PopoverModule } from 'primeng/popover';   // ← NEW
import { Subject, debounceTime } from 'rxjs';                // ← NEW
import { UtilityService } from '@/layout/service/utility.service';
import { UploadService } from '../../upload.service';

@Component({
  selector: 'app-excel-data',
  standalone: true,
  imports: [
    CommonModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    FormsModule,
    DialogModule,
    TooltipModule,
    PopoverModule,
  ],
  templateUrl: './excel-data.component.html',
  styleUrl: './excel-data.component.scss'
})
export class ExcelDataComponent implements OnInit {

  tableData: any[] = [];
  tableColumns: any[] = [];
  globalFilterFields: string[] = [];

  isSubmitting = false;
  tempId = '';
  totalRecords = 0;
  successCount = 0;
  errorCount = 0;

  showErrorDialog = false;
  errorRows: any[] = [];
  currentErrorIndex = 0;
  isDialogEditing = false;
  isDialogSaving = false;
  dialogEditBuffer: any = {};
  @ViewChild('filterPopover') filterPopover!: Popover;

  columnFilters: Record<string, string> = {};
  sortLevels: { key: string; dir: 'asc' | 'desc' }[] = [];
  activeFilterCol: string | null = null;

  private pendingFilters = new Map<string, string>();
  private filterSubject = new Subject<{ key: string; value: string }>();

  constructor(
    private router: Router,
    private uploadService: UploadService,
    private utilityService: UtilityService
  ) {
    const nav = this.router.getCurrentNavigation();
    const state = nav?.extras?.state;
    const rawData = state?.['rawData'] || [];
    this.tempId = state?.['tempId'] || '';
    this.totalRecords = state?.['totalRecords'] || 0;
    this.successCount = state?.['successCount'] || 0;
    this.errorCount = state?.['errorCount'] || 0;
    this.parseTableData(rawData);
  }

  ngOnInit(): void {
    this.filterSubject.pipe(debounceTime(150)).subscribe(({ key, value }) => {
      if (!value.trim()) {
        delete this.columnFilters[key];
      } else {
        this.columnFilters[key] = value;
      }
      this.columnFilters = { ...this.columnFilters }; // new ref → triggers CD
    });
  }

  // ── NEW: filtered + sorted view of tableData (used in template instead of tableData) ──
  get processedTableData(): any[] {
    let rows = [...this.tableData];

    for (const col of this.tableColumns) {
      const term = (this.columnFilters[col.field] ?? '').trim().toLowerCase();
      if (!term) continue;
      rows = rows.filter(r => String(r[col.field] ?? '').toLowerCase().includes(term));
    }

    if (this.sortLevels.length) {
      rows.sort((a, b) => {
        for (const level of this.sortLevels) {
          const av = String(a[level.key] ?? '').toLowerCase();
          const bv = String(b[level.key] ?? '').toLowerCase();
          if (av < bv) return level.dir === 'asc' ? -1 : 1;
          if (av > bv) return level.dir === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }

    return rows;
  }

  get hasActiveFilters(): boolean {
    return Object.values(this.columnFilters).some(v => !!v?.trim());
  }
  get hasActiveSort(): boolean {
    return this.sortLevels.length > 0;
  }

  onFilterIconClick(colKey: string, event: Event): void {
    event.stopPropagation();
    this.activeFilterCol = colKey;
    this.filterPopover.toggle(event);
    setTimeout(() => {
      (document.querySelector('.ed-popup-input') as HTMLInputElement | null)?.focus();
    }, 60);
  }

  getActiveColHeader(): string {
    return this.tableColumns.find(c => c.field === this.activeFilterCol)?.header ?? '';
  }

  getPendingFilterValue(colKey: string | null): string {
    if (!colKey) return '';
    return this.pendingFilters.get(colKey) ?? this.columnFilters[colKey] ?? '';
  }

  getFilterValue(colKey: string): string {
    return this.columnFilters[colKey] ?? '';
  }

  onFilterTyped(colKey: string | null, value: string): void {
    if (!colKey) return;
    this.pendingFilters.set(colKey, value);
    this.filterSubject.next({ key: colKey, value });
  }

  clearFilter(colKey: string | null): void {
    if (!colKey) return;
    this.pendingFilters.delete(colKey);
    delete this.columnFilters[colKey];
    this.columnFilters = { ...this.columnFilters };
  }

  clearAllFilters(): void {
    this.pendingFilters.clear();
    this.columnFilters = {};
  }

  isFiltered(colKey: string): boolean {
    return !!this.columnFilters[colKey]?.trim();
  }

  toggleSort(colKey: string, event: Event): void {
    event.stopPropagation();
    const idx = this.sortLevels.findIndex(l => l.key === colKey);
    if (idx === -1) {
      this.sortLevels = [...this.sortLevels, { key: colKey, dir: 'asc' }];
    } else if (this.sortLevels[idx].dir === 'asc') {
      this.sortLevels = this.sortLevels.map((l, i) => i === idx ? { ...l, dir: 'desc' as const } : l);
    } else {
      this.sortLevels = this.sortLevels.filter((_, i) => i !== idx);
    }
  }

  clearAllSorts(): void {
    this.sortLevels = [];
  }

  getSortDir(colKey: string): 'asc' | 'desc' | null {
    return this.sortLevels.find(l => l.key === colKey)?.dir ?? null;
  }

  getSortIconClass(colKey: string): string {
    const dir = this.getSortDir(colKey);
    if (!dir) return 'pi pi-sort-alt';
    return dir === 'asc' ? 'pi pi-sort-amount-up text-blue-600' : 'pi pi-sort-amount-down text-blue-600';
  }

  private capitalizeFirst(text: string): string {
    if (!text) return text;
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  parseTableData(rawData: any[]): void {
    if (!rawData.length) return;
    const allKeys = Object.keys(rawData[0].data);
    const filteredKeys = allKeys.filter(key => !key.endsWith('Id'));

    this.tableColumns = filteredKeys.map(key => ({ field: key, header: this.capitalizeFirst(key) }));
    this.globalFilterFields = [...this.tableColumns.map(c => c.field), 'errorMessage'];

    const allRows = rawData.map(item => {
      const filteredData: any = {};
      filteredKeys.forEach(key => { filteredData[key] = item.data[key]; });
      return { ...filteredData, errorMessage: item.errorMessage, rowIndex: item.rowIndex };
    });

    this.tableData = [
      ...allRows.filter(r => r.errorMessage),
      ...allRows.filter(r => !r.errorMessage)
    ];
    this.errorRows = this.tableData.filter(r => r.errorMessage);
  }

  // ── CHANGED: ab tableIndex nahi, seedha row object accept karta hai
  // (kyunki processedTableData filter/sort/paginate hone ke baad positional index match nahi karega) ──
  openErrorDialog(row: any, startInEditMode = false): void {
    const idx = this.errorRows.findIndex(r => r.rowIndex === row.rowIndex);
    this.currentErrorIndex = idx >= 0 ? idx : 0;
    this.isDialogEditing = false;
    this.isDialogSaving = false;
    if (startInEditMode) this.startDialogEdit();
    this.showErrorDialog = true;
  }

  onDelete(row: any): void {
    const payload = { rowIndexes: [row.rowIndex] };
    this.uploadService.deleteTempData(this.tempId, payload).subscribe({
      next: (res: any) => {
        this.tableData = this.tableData.filter(r => r.rowIndex !== row.rowIndex);
        this.errorRows = this.tableData.filter(r => r.errorMessage);
        this.totalRecords = Math.max(0, this.totalRecords - 1);
        this.errorCount = Math.max(0, this.errorCount - 1);
        this.utilityService.showSuccess(res?.message);
      },
      error: (err: any) => this.utilityService.showError(err?.error?.message)
    });
  }

  private syncRowUpdate(rowIndex: number, updatedRow: any): void {
    const tIdx = this.tableData.findIndex(r => r.rowIndex === rowIndex);
    if (tIdx !== -1) {
      this.tableData[tIdx] = { ...updatedRow };
    }
    this.errorRows = this.tableData.filter(r => r.errorMessage);
    this.errorCount = this.errorRows.length;
    this.successCount = this.tableData.filter(r => !r.errorMessage).length;
  }

  startDialogEdit(): void {
    const row = this.errorRows[this.currentErrorIndex];
    // copy only the data fields (exclude meta)
    const { errorMessage, rowIndex, ...dataFields } = row;
    this.dialogEditBuffer = { ...dataFields };
    this.isDialogEditing = true;
  }

  cancelDialogEdit(): void {
    this.dialogEditBuffer = {};
    this.isDialogEditing = false;
  }

  onDialogSave(): void {
    const row = this.errorRows[this.currentErrorIndex];
    const { errorMessage, rowIndex, ..._ } = row;

    const payload = {
      rows: [{ rowIndex, data: { ...this.dialogEditBuffer } }]
    };

    this.isDialogSaving = true;

    this.uploadService.updateTempData(payload, this.tempId).subscribe({
      next: (res: any) => {
        this.isDialogSaving = false;
        const result = res?.data?.results?.[0];

        if (result?.status === 'error') {
          // API still returns error — update errorMessage in both arrays
          this.utilityService.showError(result?.error || res?.message);
          this.syncRowUpdate(rowIndex, {
            ...this.dialogEditBuffer,
            errorMessage: result?.error || row.errorMessage,
            rowIndex
          });
          this.isDialogEditing = false;
          this.dialogEditBuffer = {};
          return;
        }

        // Success — error is fixed, remove from errorRows
        this.utilityService.showSuccess(res?.message);
        this.syncRowUpdate(rowIndex, {
          ...this.dialogEditBuffer,
          errorMessage: null, // cleared
          rowIndex
        });

        this.isDialogEditing = false;
        this.dialogEditBuffer = {};

        // if no more error rows, close dialog
        if (this.errorRows.length === 0) {
          this.showErrorDialog = false;
          return;
        }

        // stay in dialog, adjust index if needed
        if (this.currentErrorIndex >= this.errorRows.length) {
          this.currentErrorIndex = this.errorRows.length - 1;
        }
      },
      error: (err: any) => {
        this.isDialogSaving = false;
        this.utilityService.showError(err?.error?.message);
      }
    });
  }

  // ── Delete inside dialog ──────────────────────────────────
  onDialogDelete(): void {
    const row = this.errorRows[this.currentErrorIndex];
    const payload = { rowIndexes: [row.rowIndex] };

    this.isDialogSaving = true;

    this.uploadService.deleteTempData(this.tempId, payload).subscribe({
      next: (res: any) => {
        this.isDialogSaving = false;
        this.utilityService.showSuccess(res?.message);

        // remove from tableData and errorRows
        this.tableData = this.tableData.filter(r => r.rowIndex !== row.rowIndex);
        this.errorRows = this.tableData.filter(r => r.errorMessage);
        this.totalRecords = Math.max(0, this.totalRecords - 1);
        this.errorCount = Math.max(0, this.errorCount - 1);

        if (this.errorRows.length === 0) {
          this.showErrorDialog = false;
          return;
        }

        if (this.currentErrorIndex >= this.errorRows.length) {
          this.currentErrorIndex = this.errorRows.length - 1;
        }
      },
      error: (err: any) => {
        this.isDialogSaving = false;
        this.utilityService.showError(err?.error?.message);
      }
    });
  }

  // ── Prev / Next ───────────────────────────────────────────
  prevError(): void {
    if (this.isDialogEditing) this.cancelDialogEdit();
    if (this.currentErrorIndex > 0) this.currentErrorIndex--;
  }

  nextError(): void {
    if (this.isDialogEditing) this.cancelDialogEdit();
    if (this.currentErrorIndex < this.errorRows.length - 1) this.currentErrorIndex++;
  }

  onDialogHide(): void {
    this.isDialogEditing = false;
    this.isDialogSaving = false;
    this.dialogEditBuffer = {};
  }

}