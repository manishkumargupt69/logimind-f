import { Component, inject, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import { Table, TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { PaginatorModule } from 'primeng/paginator';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService } from 'primeng/api';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { InfiniteScrollModule } from 'ngx-infinite-scroll';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { GeoServiceService } from '../geo-service.service';

@Component({
  selector: 'app-region-list',
  standalone: true,
  imports: [
    TableModule,
    ButtonModule,
    PaginatorModule,
    InfiniteScrollModule,
    TooltipModule,
    ConfirmDialogModule,
    CommonModule,
    FormsModule
  ],
  providers: [ConfirmationService],
  templateUrl: './region.component.html',
  styleUrls: ['./region.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class RegionListComponent {
  private confirmationService = inject(ConfirmationService);
  utilityService = inject(UtilityService);
  geoService = inject(GeoServiceService);
  router = inject(Router);

  region: any[] = [];
  page = 0;
  pageSize = 10;
  loading = false;
  hasMore = true;
  sortBy: string = 'createdAt';
  sortOrder: 'asc' | 'desc' = 'desc';

  columnFilters: { [key: string]: string } = {};
  showColumnFilters: { [key: string]: boolean } = {};
  debounceTimers: { [key: string]: any } = {};

  tableHeight = '400px';

  selectedRow: any = null;


  ngOnInit() {
    this.setTableHeight();
    window.addEventListener('resize', this.setTableHeight.bind(this));
    this.loadMore();
  }

  onGlobalFilter(table: Table, event: Event) {
  const input = (event.target as HTMLInputElement).value;
  table.filterGlobal(input, 'contains');
}

clearFilters(table: Table) {
  table.clear();
}


  ngOnDestroy() {
    window.removeEventListener('resize', this.setTableHeight.bind(this));
  }

  setTableHeight() {
    const offset = 250; // Adjust based on your layout
    this.tableHeight = `${window.innerHeight - offset}px`;
  }

  toggleFilterInput(column: string) {
    this.showColumnFilters[column] = !this.showColumnFilters[column];
  }

  onColumnFilterChange(column: string) {
    if (this.debounceTimers[column]) {
      clearTimeout(this.debounceTimers[column]);
    }
    this.debounceTimers[column] = setTimeout(() => {
      const value = this.columnFilters[column] || '';
      if (value.length === 0 || value.length >= 3) {
        this.page = 0;
        this.region = [];
        this.hasMore = true;
        this.loadMore();
      }
      // If length 1 or 2, do nothing (no API call)
    }, 500);
  }

  loadMore() {
    if (this.loading || !this.hasMore) return;

    this.loading = true;

    const search: { [key: string]: string } = {};
    Object.keys(this.columnFilters).forEach(key => {
      const value = this.columnFilters[key] || '';
      if (value.length >= 3 || value.length === 0) {
        search[key] = value;
      }
    });

    const payload: any = {
      page: this.page + 1,
      limit: this.pageSize,
      sortBy: this.sortBy,
      sortOrder: this.sortOrder
    };

    if (
      Object.values(search).some(val => val.length >= 3) ||
      Object.values(search).some(val => val.length === 0)
    ) {
      payload.search = search;
    }

    this.geoService.getRegions(payload).subscribe({
      next: (response) => {
        const newEntries = response?.data?.data || [];
        console.log("Fetched page:", this.page + 1, "Count:", newEntries.length);

        if (newEntries.length > 0) {
          this.region = [...this.region, ...newEntries];
          this.page++;

          if (newEntries.length < this.pageSize) {
            this.hasMore = false;
          }
        } else {
          this.hasMore = false;
        }

        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  changeSort(field: string) {
    if (this.sortBy === field) {
      this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = field;
      this.sortOrder = 'asc';
    }
    this.page = 0;
    this.region = [];
    this.hasMore = true;
    this.loadMore();
  }

  getData() {
    this.geoService.getRegions({}).subscribe(
      response => {
        console.log(response);
        if (response) {
          this.region = response.data.data;
        }
      },
      error => {
        console.log(error);
      }
    );
  }

  addData() {
    this.router.navigate(['/region-form']);
  }

  editData(): void {
    if (this.selectedRow) {
      const selectedId = this.selectedRow.id;
      this.router.navigate(['/region-form'], { queryParams: { id: selectedId } });
    } else {
      alert('Please select a row to edit.');
    }
  }

  confirmDelete(id: string): void {
    if (!id) {
      this.utilityService.openSnackBar('Please select a row to delete.');
      return;
    }
    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this country?',
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      closable: true,
      accept: () => {
        this.deleteData(id);
      },
      reject: () => {
        console.log('Delete action was rejected.');
      }
    });
  }

  deleteData(id: string) {
    this.geoService.deleteRegion(id).subscribe(
      response => {
        console.log(response);
        if (response) {
          this.getData();
        }
      },
      error => {
        console.log(error);
      }
    );
  }

  selectRow(row: any) {
    this.selectedRow = row;
    console.log(row);
  }
}
