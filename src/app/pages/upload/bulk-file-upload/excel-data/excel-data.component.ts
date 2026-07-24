import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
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

  // ── dialog state ──────────────────────────────────────────
  showErrorDialog = false;
  errorRows: any[] = [];          // only rows with errorMessage
  currentErrorIndex = 0;          // pointer inside errorRows[]

  isDialogEditing = false;        // edit mode toggle
  isDialogSaving = false;         // API call in progress
  dialogEditBuffer: any = {};     // copy of row being edited inside dialog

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

  ngOnInit(): void { }

  parseTableData(rawData: any[]): void {
    if (!rawData.length) return;

    const allKeys = Object.keys(rawData[0].data);
    const filteredKeys = allKeys.filter(key => !key.endsWith('Id'));

    this.tableColumns = filteredKeys.map(key => ({
      field: key,
      header: key
    }));

    this.globalFilterFields = [
      ...this.tableColumns.map(c => c.field),
      'errorMessage'
    ];

    const allRows = rawData.map(item => {
      const filteredData: any = {};
      filteredKeys.forEach(key => {
        filteredData[key] = item.data[key];
      });
      return {
        ...filteredData,
        errorMessage: item.errorMessage,
        rowIndex: item.rowIndex
      };
    });

    // error rows first, then valid
    this.tableData = [
      ...allRows.filter(r => r.errorMessage),
      ...allRows.filter(r => !r.errorMessage)
    ];

    this.errorRows = this.tableData.filter(r => r.errorMessage);
  }

  // ── Open dialog ───────────────────────────────────────────
  // tableIndex = index in tableData[]
  // startInEditMode = true when pencil icon clicked from table
  openErrorDialog(tableIndex: number, startInEditMode = false): void {
    const row = this.tableData[tableIndex];
    const idx = this.errorRows.findIndex(r => r.rowIndex === row.rowIndex);
    this.currentErrorIndex = idx >= 0 ? idx : 0;
    this.isDialogEditing = false;
    this.isDialogSaving = false;

    if (startInEditMode) {
      this.startDialogEdit();
    }

    this.showErrorDialog = true;
  }

  // ── Edit inside dialog ────────────────────────────────────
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

  // ── Delete from table row directly ───────────────────────
  onDelete(index: number): void {
    const row = this.tableData[index];
    const payload = { rowIndexes: [row.rowIndex] };

    this.uploadService.deleteTempData(this.tempId, payload).subscribe({
      next: (res: any) => {
        this.tableData.splice(index, 1);
        this.errorRows = this.tableData.filter(r => r.errorMessage);
        this.totalRecords = Math.max(0, this.totalRecords - 1);
        this.errorCount = Math.max(0, this.errorCount - 1);
        this.utilityService.showSuccess(res?.message);
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message);
      }
    });
  }

  // ── Helper: sync a row update into both tableData & errorRows ──
  private syncRowUpdate(rowIndex: number, updatedRow: any): void {
    const tIdx = this.tableData.findIndex(r => r.rowIndex === rowIndex);
    if (tIdx !== -1) {
      this.tableData[tIdx] = { ...updatedRow };
    }
    // rebuild errorRows from tableData
    this.errorRows = this.tableData.filter(r => r.errorMessage);
    this.errorCount = this.errorRows.length;
    this.successCount = this.tableData.filter(r => !r.errorMessage).length;
  }
}