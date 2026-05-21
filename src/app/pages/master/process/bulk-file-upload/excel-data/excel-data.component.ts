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

constructor(
  private router: Router, 
  private processService: ProcessService,
private utilityService: UtilityService) {
  const nav = this.router.getCurrentNavigation();
  const state = nav?.extras?.state;
  const rawData = state?.['rawData'] || [];
  this.tempId = state?.['tempId'] || '';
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
      errorMessage: item.errorMessage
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
    this.editingRowIndex = null;
    this.editingRowBackup = null;
  }

  onCancel(index: number): void {
    this.tableData[index] = { ...this.editingRowBackup };
    this.editingRowIndex = null;
    this.editingRowBackup = null;
  }

  onDelete(index: number): void {
    this.tableData.splice(index, 1);
  }

  onSubmit(): void {
    this.isSubmitting = true;
    const payload = {
      data: this.tableData.map(row => {
        const { errorMessage, ...rest } = row;
        return rest;
      })
    };
    this.processService.uploadData(payload, this.tempId).subscribe({
      next: (response: any) => {
        this.isSubmitting = false;
        this.utilityService.showSuccess(response?.message);
        this.router.navigate(['/master/process/bulk-file-upload']);
      },
      error: (err: any) => {
        this.isSubmitting = false;
      }
    });
  }
}