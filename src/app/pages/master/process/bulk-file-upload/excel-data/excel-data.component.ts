import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { ProcessService } from '../../process.service';
import { UtilityService } from '@/layout/service/utility.service';

@Component({
  selector: 'app-excel-data',
  standalone: true,
  imports: [CommonModule, TableModule, ButtonModule, InputTextModule, FormsModule],
  templateUrl: './excel-data.component.html',
  styleUrl: './excel-data.component.scss'
})
export class ExcelDataComponent implements OnInit {

  tableData: any[] = [];
  tableColumns: any[] = [];
  editingRowIndex: number | null = null;
  editingRowBackup: any = null;
  isSubmitting: boolean = false;
  tempId: string = '';
  totalRecords: number = 0;
  successCount: number = 0;
  errorCount: number = 0;

  constructor(
    private router: Router,
    private processService: ProcessService,
    private utilityService: UtilityService) {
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

    this.tableColumns = Object.keys(rawData[0].data).map(key => ({
      field: key,
      header: key
    }));

    const allRows = rawData.map(item => ({
      ...item.data,
      errorMessage: item.errorMessage,
      rowIndex: item.rowIndex
    }));
    // Errors rows should come first, followed by valid rows
    this.tableData = [
      ...allRows.filter(row => row.errorMessage),
      ...allRows.filter(row => !row.errorMessage)
    ];
  }

  onEdit(index: number): void {
    this.editingRowBackup = { ...this.tableData[index] };
    this.editingRowIndex = index;
  }

  onSave(index: number): void {
    const row = this.tableData[index];
    const { errorMessage, rowIndex, ...data } = row;
    const payload = {
      rows: [{ rowIndex, data }]
    };
    this.processService.updateTempData(payload, this.tempId).subscribe({
      next: (res: any) => {
        const result = res?.data?.results?.[0];
        if (result?.status === 'error') {
          this.utilityService.showError(result?.error || res?.message);
          this.tableData[index] = { ...this.editingRowBackup };
          this.editingRowIndex = null;
          this.editingRowBackup = null;
          return;
        }

        this.utilityService.showSuccess(res?.message);
        this.editingRowIndex = null;
        this.editingRowBackup = null;
      },
      error: (err: any) => {
        this.tableData[index] = { ...this.editingRowBackup };
        this.editingRowIndex = null;
        this.editingRowBackup = null;
        this.utilityService.showError(err?.error?.message);
      }
    });
  }

  onCancel(index: number): void {
    this.tableData[index] = { ...this.editingRowBackup };
    this.editingRowIndex = null;
    this.editingRowBackup = null;
  }

  onDelete(index: number): void {
    const row = this.tableData[index];
    const rowIndex = row.rowIndex;
    const payload = {
      rowIndexes: [rowIndex]
    };

    this.processService.deleteTempData(this.tempId, payload).subscribe({
      next: (res: any) => {
        this.tableData.splice(index, 1);
        this.utilityService.showSuccess(res?.message);
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message);
      }
    });
  }

}