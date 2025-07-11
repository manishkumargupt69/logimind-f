import { Component, Input, Output, EventEmitter, ElementRef, ViewChild, HostListener } from '@angular/core';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { CommonModule } from '@angular/common'; 

@Component({
  selector: 'app-export-buttons',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="export-wrapper">
      <button class="dropdown-toggle" (click)="toggleDropdown()" #toggleBtn>
        Export Limit: {{ selectedLabel }}
      </button>
      <ul
        class="dropdown-menu"
        *ngIf="dropdownOpen"
        [ngStyle]="{ top: dropdownTop + 'px', left: dropdownLeft + 'px' }"
      >
        <li *ngFor="let opt of options" (click)="selectLimit(opt)">
          {{ opt.label }}
        </li>
      </ul>

      <button class="export-btn" (click)="exportCsv()">Export CSV</button>
      <button class="export-btn" (click)="exportExcel()">Export Excel</button>
    </div>
  `,
  styles: [`
    .export-wrapper {
      display: flex;
      align-items: center;
      gap: 10px;
      position: relative;
    }

    .dropdown-toggle {
      padding: 6px 12px;
      font-size: 14px;
      border-radius: 4px;
      border: 1px solid #ccc;
      background: white;
      cursor: pointer;
      z-index: 1000;
    }

    .dropdown-menu {
      position: fixed;
      z-index: 9999;
      list-style: none;
      background: white;
      border: 1px solid #ccc;
      border-radius: 4px;
      padding: 0;
      margin: 0;
      width: 120px;
      box-shadow: 0px 4px 8px rgba(0, 0, 0, 0.15);
    }

    .dropdown-menu li {
      padding: 8px 10px;
      cursor: pointer;
    }

    .dropdown-menu li:hover {
      background-color: #f0f0f0;
    }

    .export-btn {
      padding: 6px 14px;
      font-size: 14px;
      cursor: pointer;
      background-color: #007bff;
      border: none;
      border-radius: 4px;
      color: white;
    }

    .export-btn:hover {
      background-color: #0056b3;
    }
  `]
})
export class ExportButtonsComponent {
  @Input() rowData: any[] = [];
  @Input() columnDefs: any[] = [];
  @Output() limitChange = new EventEmitter<number | 'all'>();

  @ViewChild('toggleBtn', { static: false }) toggleBtn!: ElementRef;

  dropdownOpen = false;
  dropdownTop = 0;
  dropdownLeft = 0;

  selectedLimit: number | 'all' = 10;
  selectedLabel = '10';

  options = [
    { label: '10', value: 10 },
    { label: '30', value: 30 },
    { label: '50', value: 50 },
    { label: 'All', value: 'all' as const }
  ];

  toggleDropdown() {
    this.dropdownOpen = !this.dropdownOpen;

    if (this.dropdownOpen && this.toggleBtn) {
      const rect = this.toggleBtn.nativeElement.getBoundingClientRect();
      this.dropdownLeft = rect.left;
      this.dropdownTop = rect.top - (this.options.length * 32 + 8); // height of dropdown above button
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!this.toggleBtn?.nativeElement.contains(target)) {
      this.dropdownOpen = false;
    }
  }

  selectLimit(opt: { label: string, value: number | 'all' }) {
    this.selectedLimit = opt.value;
    this.selectedLabel = opt.label;
    this.limitChange.emit(opt.value);
    this.dropdownOpen = false;
  }

  private getLimitedData() {
    if (this.selectedLimit === 'all') return this.rowData;
    return this.rowData.slice(0, this.selectedLimit);
  }

  exportCsv() {
    const data = this.getLimitedData();
    const headers = this.columnDefs.map(col => col.headerName || col.field || '');
    const rows = data.map(row =>
      this.columnDefs.map(col => {
        const val = row[col.field];
        const escaped = (val !== undefined && val !== null) ? String(val).replace(/"/g, '""') : '';
        return `"${escaped}"`;
      }).join(',')
    );
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, 'exported-data.csv');
  }

  exportExcel() {
    const data = this.getLimitedData();
    const worksheetData = data.map(row => {
      const obj: any = {};
      this.columnDefs.forEach(col => {
        const key = col.headerName || col.field;
        obj[key] = row[col.field];
      });
      return obj;
    });

    const worksheet = XLSX.utils.json_to_sheet(worksheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    saveAs(new Blob([wbout], { type: 'application/octet-stream' }), 'exported-data.xlsx');
  }
}
