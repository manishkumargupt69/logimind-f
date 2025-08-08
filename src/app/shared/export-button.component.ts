import { Component, Input, Output, EventEmitter, ElementRef, ViewChild, HostListener } from '@angular/core';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { CommonModule } from '@angular/common';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { GeoServiceService } from '@/pages/master/geo-location/geo-service.service';
import { Observable } from 'rxjs';
import { Environment } from 'ag-grid-community';
import { environment } from 'src/environment/environment';
@Component({
  selector: 'app-export-buttons',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="export-wrapper">
      <!-- Export Limit Dropdown Button -->
      <button class="dropdown-toggle" (click)="toggleLimitDropdown()" #toggleBtn>
        Export Limit: {{ selectedLabel }}
      </button>

      <!-- Export Limit Dropdown (opens upwards) -->
      <ul
        class="dropdown-menu dropdown-up"
        *ngIf="limitDropdownOpen"
        [ngStyle]="{ left: dropdownLeft + 'px', top: dropdownTop + 'px' }"
      >
        <li *ngFor="let opt of options" (click)="selectLimit(opt)">
          {{ opt.label }}
        </li>
      </ul>

      <!-- Download Dropdown Button with Icon -->
      <div class="download-dropdown" #downloadBtnWrapper>
     <button class="export-btn" (click)="toggleDownloadDropdown()">
  Download
  <svg
    class="icon"
    width="12"
    height="12"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <!-- Arrow pointing UP -->
    <polyline points="6 15 12 9 18 15" />
  </svg>
</button>

        <!-- Download Dropdown Menu (opens upwards) -->
        <ul
          class="dropdown-menu dropdown-up"
          *ngIf="downloadDropdownOpen"
          [ngStyle]="{ left: downloadLeft + 'px', top: downloadTop + 'px' }"
        >
          <li (click)="exportExcel()">Export as Excel</li>
          <li (click)="exportCsv()">Export as CSV</li>
          <li (click)="exportPDF()">Export as PDF</li>
        </ul>
      </div>
    </div>
  `,
  styles: [`
    .export-wrapper {
      display: flex;
      align-items: center;
      gap: 10px;
      position: relative;
      font-family: Arial, sans-serif;
    }

    /* Export Limit Button */
    .dropdown-toggle {
      padding: 6px 12px;
      font-size: 14px;
      border-radius: 4px;
      border: 1px solid #ccc;
      background: white;
      cursor: pointer;
      z-index: 1000;
      user-select: none;
    }

    /* Download Button with Icon */
    .export-btn {
      padding: 6px 14px;
      font-size: 14px;
      cursor: pointer;
      background-color: #007bff;
      border: none;
      border-radius: 4px;
      color: white;
      display: flex;
      align-items: center;
      gap: 6px;
      user-select: none;
    }

    .export-btn:hover {
      background-color: #0056b3;
    }

    .icon {
      stroke: white;
      transition: transform 0.3s ease;
    }

    /* Rotate icon when dropdown is open */
    .download-dropdown.open .icon {
      transform: rotate(180deg);
    }

    /* Dropdown menus */
    .dropdown-menu {
      position: fixed;
      z-index: 9999;
      list-style: none;
      background: white;
      border: 1px solid #ccc;
      border-radius: 6px;
      padding: 0;
      margin: 0;
      width: 160px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      font-size: 14px;
      color: #333;
      user-select: none;
    }

    /* This class makes dropdown open upwards */
    .dropdown-up {
      /* no bottom because we control via top positioning */
      /* We position using top manually calculated in TS */
    }

    .dropdown-menu li {
      padding: 10px 14px;
      cursor: pointer;
      transition: background-color 0.2s ease, color 0.2s ease;
    }

    .dropdown-menu li:hover {
      background-color: #007bff;
      color: white;
    }

    /* Download dropdown wrapper */
    .download-dropdown {
      position: relative;
      /* will update positioning from TS */
    }
  `]
})
export class ExportButtonsComponent {
  @Input() rowData: any[] = [];
  
  @Input() columnDefs: any[] = [];
  @Output() limitChange = new EventEmitter<number | 'all'>();

  @ViewChild('toggleBtn', { static: false }) toggleBtn!: ElementRef;
  @ViewChild('downloadBtnWrapper', { static: false }) downloadBtnWrapper!: ElementRef;
@Input() exportFn!: (payload: any) => Observable<any>;
@Input() sortBy: string = '';
@Input() sortOrder: string = '';
@Input() filters: any = {};
@Input() search: string = '';
@Input() page: number = 1;
@Input() limit: number = 10;

  limitDropdownOpen = false;
  downloadDropdownOpen = false;

  dropdownTop = 0;
  dropdownLeft = 0;

  downloadTop = 0;
  downloadLeft = 0;

  selectedLimit: number | 'all' = 10;
  selectedLabel = '10';

  options = [
    { label: '10', value: 10 },
    { label: '30', value: 30 },
    { label: '50', value: 50 },
    { label: 'All', value: 'all' as const }
  ];

  toggleLimitDropdown() {
    this.limitDropdownOpen = !this.limitDropdownOpen;
    this.downloadDropdownOpen = false;

    if (this.limitDropdownOpen && this.toggleBtn) {
      const rect = this.toggleBtn.nativeElement.getBoundingClientRect();

      // Open upwards by positioning dropdown above the button
      this.dropdownLeft = rect.left;
      this.dropdownTop = rect.top - (this.options.length * 36 + 8); // 36px per item + padding
    }
  }

  toggleDownloadDropdown() {
    this.downloadDropdownOpen = !this.downloadDropdownOpen;
    this.limitDropdownOpen = false;

    if (this.downloadDropdownOpen && this.downloadBtnWrapper) {
      const rect = this.downloadBtnWrapper.nativeElement.getBoundingClientRect();

      // Open upwards by positioning dropdown above the button
      const dropdownHeight = 3 * 36 + 8; // 3 items * 36px height + padding

      this.downloadLeft = rect.left;
      this.downloadTop = rect.top - dropdownHeight;
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement;

    if (
      !this.toggleBtn?.nativeElement.contains(target) &&
      !target.closest('.download-dropdown') &&
      !target.classList.contains('dropdown-toggle') &&
      !target.classList.contains('export-btn')
    ) {
      this.limitDropdownOpen = false;
      this.downloadDropdownOpen = false;
    }
  }

  selectLimit(opt: { label: string, value: number | 'all' }) {
    this.selectedLimit = opt.value;
    this.selectedLabel = opt.label;
    this.limitChange.emit(opt.value);
    this.limitDropdownOpen = false;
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
    this.downloadDropdownOpen = false;
  }

exportExcel() {
  const rawPayload = {
    page: 1,
    limit: this.selectedLimit === 'all' ? 10000 : this.selectedLimit,
    filters: this.filters,
    sortBy: this.sortBy,
    sortOrder: this.sortOrder,
    search: this.search,
    Excel: true
  };

  // Remove empty values from the payload
  const cleanedPayload = Object.fromEntries(
    Object.entries(rawPayload).filter(([key, value]) => {
      if (value === '' || value === null || value === undefined) return false;
      if (typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0) return false;
      return true;
    })
  );

  this.exportFn(cleanedPayload).subscribe({
    next: (response) => {
      const fileUrl = environment.baseUrl + response.data.url;
      const link = document.createElement('a');
      link.href = fileUrl;
      link.download = '';
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    },
    error: (err) => {
      console.error('Export failed', err);
      alert('Export failed: ' + (err?.error?.message || 'Unknown error'));
    }
  });
}

  exportPDF() {
    const data = this.getLimitedData();
    // const doc = new jsPDF();
const doc = new jsPDF('landscape');

    const headers = [this.columnDefs.map(col => col.headerName || col.field)];
    const rows = data.map(row =>
      this.columnDefs.map(col => (row[col.field] !== undefined ? row[col.field] : ''))
    );

    autoTable(doc, {
      head: headers,
      body: rows,
      styles: { fontSize: 8 },
      margin: { top: 10 },
    });

    doc.save('exported-data.pdf');
    this.downloadDropdownOpen = false;
  }



// exportPDF() {
//   const data = this.getLimitedData();
//   const doc = new jsPDF();

//   const chunkSize = 5; // number of columns per chunk
//   let lastY = 10; // initial vertical offset

//   for (let i = 0; i < this.columnDefs.length; i += chunkSize) {
//     const colsChunk = this.columnDefs.slice(i, i + chunkSize);
//     const headersChunk = [colsChunk.map(col => col.headerName || col.field)];
//     const rowsChunk = data.map(row =>
//       colsChunk.map(col => (row[col.field] !== undefined ? row[col.field] : ''))
//     );

//     autoTable(doc, {
//       head: headersChunk,
//       body: rowsChunk,
//       startY: lastY,
//       styles: { fontSize: 8, overflow: 'ellipsize' },
//       headStyles: { overflow: 'ellipsize' },
//       tableWidth: 'auto',
//       pageBreak: 'auto',
//       didDrawPage: (dataArg) => {
//         if (dataArg.cursor && dataArg.cursor.y) {
//           lastY = dataArg.cursor.y + 10; // add some padding
//         }
//       },
//     });
//   }

//   doc.save('exported-data.pdf');
//   this.downloadDropdownOpen = false;
// }


}
