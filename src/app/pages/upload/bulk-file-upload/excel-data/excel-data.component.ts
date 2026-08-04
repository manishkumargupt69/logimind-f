import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
import { UtilityService } from '@/layout/service/utility.service';
import { UploadService } from '../../upload.service';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';

@Component({
  selector: 'app-excel-data',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    InputTextModule,
    FormsModule,
    DialogModule,
    TooltipModule,
    SortableFilterTableComponent,
  ],
  templateUrl: './excel-data.component.html',
  styleUrl: './excel-data.component.scss'
})
export class ExcelDataComponent implements OnInit {

  tableData: any[] = [];
  filteredTableData: any[] = [];
  selectedFilter: 'ALL' | 'SUCCESS' | 'ERROR' = 'ALL';
  tableColumns: SortableFilterColumn[] = [];
  dataColumns: { field: string; header: string }[] = [];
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

  ngOnInit(): void {}

  private capitalizeFirst(text: string): string {
    if (!text) return text;
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  parseTableData(rawData: any[]): void {
    if (!rawData.length) return;
    const allKeys = Object.keys(rawData[0].data);
    const filteredKeys = allKeys.filter(key => !key.endsWith('Id'));

    this.dataColumns = filteredKeys.map(key => ({ field: key, header: this.capitalizeFirst(key) }));
    this.globalFilterFields = [...this.dataColumns.map(c => c.field), 'errorMessage'];

    const dynamicCols: SortableFilterColumn[] = filteredKeys.map(key => ({
      key: key,
      header: this.capitalizeFirst(key),
      minWidth: '90px'
    }));

    this.tableColumns = [
      ...dynamicCols,
      {
        key: 'status',
        header: 'Status',
        minWidth: '90px',
        getValue: (row: any) => row.errorMessage ? 'Failed' : 'Success'
      },
      {
        key: 'errorMessage',
        header: 'Error Message',
        minWidth: '110px',
        getValue: (row: any) => row.errorMessage || '-'
      }
    ];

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
    this.totalRecords = this.totalRecords || this.tableData.length;
    this.errorCount = this.errorRows.length;
    this.successCount = Math.max(0, this.totalRecords - this.errorCount);
    this.updateFilteredData();
  }

  get exportFileName(): string {
    if (this.selectedFilter === 'SUCCESS') return 'excel-upload-valid-data';
    if (this.selectedFilter === 'ERROR') return 'excel-upload-error-data';
    return 'excel-upload-all-data';
  }

  setFilter(filter: 'ALL' | 'SUCCESS' | 'ERROR'): void {
    this.selectedFilter = filter;
    this.updateFilteredData();
  }

  updateFilteredData(): void {
    if (this.selectedFilter === 'SUCCESS') {
      this.filteredTableData = this.tableData.filter(r => !r.errorMessage);
    } else if (this.selectedFilter === 'ERROR') {
      this.filteredTableData = this.tableData.filter(r => !!r.errorMessage);
    } else {
      this.filteredTableData = [...this.tableData];
    }
  }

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
        this.successCount = Math.max(0, this.totalRecords - this.errorCount);
        this.updateFilteredData();
        this.utilityService.showSuccess(res?.message);
      },
      error: (err: any) => this.utilityService.showError(err?.error?.message)
    });
  }

  private syncRowUpdate(rowIndex: number, updatedRow: any): void {
    const tIdx = this.tableData.findIndex(r => r.rowIndex === rowIndex);
    if (tIdx !== -1) {
      this.tableData[tIdx] = { ...updatedRow };
      this.tableData = [...this.tableData]; // update reference to trigger signal in child table
    }
    this.errorRows = this.tableData.filter(r => r.errorMessage);
    this.errorCount = this.errorRows.length;
    this.successCount = this.tableData.filter(r => !r.errorMessage).length;
    this.updateFilteredData();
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
        this.successCount = Math.max(0, this.totalRecords - this.errorCount);
        this.updateFilteredData();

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