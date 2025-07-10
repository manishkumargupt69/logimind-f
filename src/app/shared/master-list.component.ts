import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActionToolbarComponent } from './action-toolbar.component';
import { GlobalSearchComponent } from './global-search.component';
import { PaginationComponent } from './pagination/pagination.component';
import { environment } from 'src/environment/environment';
import { AgGridModule } from 'ag-grid-angular';
import { themeQuartz, SortChangedEvent } from 'ag-grid-community';
import { GridApi } from 'ag-grid-community';
import { CommonModule, NgIf } from '@angular/common';
import { ExportButtonsComponent } from './export-button.component';



import type { RowSelectionOptions } from 'ag-grid-community';
import { ModuleRegistry } from 'ag-grid-community';
ModuleRegistry.registerModules([]);

@Component({
  selector: 'app-master-list',
  standalone: true,
  imports: [AgGridModule, ActionToolbarComponent, GlobalSearchComponent, PaginationComponent, CommonModule, ExportButtonsComponent,NgIf],
  template: `
    <div style="margin-bottom: 2px; display: flex; align-items: center; justify-content: space-between; width: 100%;">
      <app-action-toolbar
        *ngIf="showActionToolbar"
        [enableAdd]="true"
        [enableView]="true"
        [enableEdit]="selectedRow"
        [enableDelete]="selectedRow"
        (add)="add.emit()"
        (view)="emitPayload()"
        (edit)="edit.emit(selectedRow)"
        (delete)="delete.emit(selectedRow)">
      </app-action-toolbar>
      <app-global-search *ngIf="showGlobalSearch" (search)="onSearch($event)"></app-global-search>
 

   </div>
<div style="width: 100%; height: 400px; overflow: visible; position: relative;">
      <ag-grid-angular style="width: 100%; height: 500px;"
          [ngClass]="theme.className"
    [ngStyle]="theme.style"
    style="width: 100%; height: 100%;"
        [rowData]="rowData"
        [columnDefs]="columnDefs"
        [defaultColDef]="defaultColDef"
        [gridOptions]="gridOptions"
        [rowSelection]="rowSelection"
        pagination="false"
        (rowClicked)="onRowClicked($event)"
        (selectionChanged)="onSelectionChanged($event)"
        (sortChanged)="onSortChanged($event)"
       (filterChanged)="onFilterChanged($event)">
>
      </ag-grid-angular>
    </div>

    <div style="margin-bottom: 2px; display: flex; align-items: center; justify-content: space-between; width: 100%;">
<app-export-buttons
  *ngIf="showExportButtons"
  [rowData]="rowData"
  [columnDefs]="columnDefs"
  (limitChange)="onExportLimitChange($event)">
</app-export-buttons>
    <app-pagination
        *ngIf="showPagination"
        [totalItems]="totalItems"
        [itemsPerPage]="limit"
        [currentPage]="page"
        (pageChange)="goToPage($event)">
      </app-pagination>

    </div>
  `
})
export class MasterListComponent implements OnInit, OnChanges {
theme = themeQuartz.withParams({ accentColor: 'blue' }) as unknown as {
  className: string;
  style: { [key: string]: string };
};

  @Input() rowData: any[] = [];
  @Input() totalItems: any;
  @Input() columnDefs: any[] = [];
  @Input() defaultColDef: any = {};
  @Input() gridOptions: any;
  @Input() rowSelection: any;
  @Input() page: number = 1;
  @Input() limit: number = 10;
  @Input() showActionToolbar: boolean = true;
  @Input() showGlobalSearch: boolean = true;
  @Input() showExportButtons: boolean = true;
  @Input() showPagination: boolean = true;

  @Output() edit = new EventEmitter<any>();
  @Output() delete = new EventEmitter<any>();
  @Output() add = new EventEmitter<void>();
  @Output() payloadChange = new EventEmitter<any>();

  // Internal state
  searchString: string = '';
  selectedRow: any = null;
  private sortModel: any;
  private lastFilterModel: any = {};


  constructor(private http: HttpClient) {}

  ngOnInit() {}

  ngOnChanges(changes: SimpleChanges) {
    if (
      (changes['rowData'] && this.rowData) ||
      (changes['columnDefs'] && this.columnDefs && this.columnDefs.length) ||
      (changes['defaultColDef'] && this.defaultColDef)
    ) {
    }
    if (changes['page'] && changes['page'].currentValue !== undefined) {
      this.page = changes['page'].currentValue;
    }
    if (changes['limit'] && changes['limit'].currentValue !== undefined) {
      this.limit = changes['limit'].currentValue;
    }
  }

  emitPayload(filterModel: any = this.lastFilterModel) {  
    const payload: any = {
      search: this.searchString,
      page: this.page,
      limit: this.limit,
    };

    if (this.sortModel) {
      payload.sortBy = this.sortModel.colId;
      payload.sortOrder = this.sortModel.sort;
    }
      if (filterModel) {
    payload.filters = this.parseFilterModel(filterModel);
  }

    this.payloadChange.emit(payload);
  }
parseFilterModel(model: any): any {
  const parsed: any = {};

  for (const field in model) {
    const f = model[field];

    // Multiple conditions (AND/OR)
    if (f.operator) {
      const conditions = f.conditions.map((cond: any) => {
        if (cond.type === 'blank') return { blank: true };
        if (cond.type === 'notBlank') return { blank: false };
        return { [cond.type]: cond.filter };
      });

      parsed[field] = {
        mode: f.operator.toUpperCase(), // OR / AND
        conditions
      };
    } else {
      // Single condition
      if (f.type === 'blank') {
        parsed[field] = { blank: true };
      } else if (f.type === 'notBlank') {
        parsed[field] = { blank: false };
      } else {
        parsed[field] = { [f.type]: f.filter };
      }
    }
  }

  return parsed;
}


  onSearch(search: string) {
    this.searchString = search;
    this.page = 1;
    this.emitPayload();
  }

  onRowClicked(event: any) {
    this.selectedRow = event.data;
  }

  onSelectionChanged(event: any) {
    const api = event.api || event;
    const selectedRows = api.getSelectedRows();
    this.selectedRow = selectedRows.length ? selectedRows : null;
  }

  goToPage(newPage: number) {
    this.page = newPage;
    this.emitPayload();
  }

onSortChanged(event: any) {
  const sortedColumns = event.columns.filter((col: any) => col.sort);
  this.sortModel = sortedColumns.length ? { colId: sortedColumns[0].colId, sort: sortedColumns[0].sort } : null;
  this.page = 1;
  this.emitPayload();
}

onFilterChanged(event: any) {
  const filterModel = event.api.getFilterModel();
  this.lastFilterModel = filterModel;
  this.page = 1;
  this.emitPayload(filterModel);
}
onExportLimitChange(limit: number | 'all') {
  this.limit = limit === 'all' ? this.totalItems : limit;
  this.page = 1;
  this.emitPayload(); // this will trigger backend call
}


}
