import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActionToolbarComponent } from './action-toolbar.component';
import { GlobalSearchComponent } from './global-search.component';
import { PaginationComponent } from './pagination/pagination.component';
import { environment } from 'src/environment/environment';
import { AgGridModule } from 'ag-grid-angular';
import { themeQuartz, SortChangedEvent } from 'ag-grid-community';
import { GridApi } from 'ag-grid-community';


import type { RowSelectionOptions } from 'ag-grid-community';
import { ModuleRegistry } from 'ag-grid-community';
ModuleRegistry.registerModules([]);

@Component({
  selector: 'app-master-list',
  standalone: true,
  imports: [AgGridModule, ActionToolbarComponent, GlobalSearchComponent, PaginationComponent],
  template: `
    <div style="margin-bottom: 16px; display: flex; align-items: center; justify-content: space-between; width: 100%;">
      <app-action-toolbar
        [enableAdd]="true"
        [enableView]="true"
        [enableEdit]="selectedRow"
        [enableDelete]="selectedRow"
        (add)="add.emit()"
        (view)="emitPayload()"
        (edit)="edit.emit(selectedRow)"
        (delete)="delete.emit(selectedRow)">
      </app-action-toolbar>
      <app-global-search (search)="onSearch($event)"></app-global-search>
    </div>

    <div style="width: 100%; height: 500px;" >
      <ag-grid-angular style="width: 100%; height: 500px;"
        [theme]="theme"
        
        [rowData]="rowData"
        [columnDefs]="columnDefs"
        [defaultColDef]="defaultColDef"
        [gridOptions]="gridOptions"
        [rowSelection]="rowSelection"
        pagination="false"
        (rowClicked)="onRowClicked($event)"
        (selectionChanged)="onSelectionChanged($event)"
        (sortChanged)="onSortChanged($event)">
          (filterChanged)="onFilterChanged($event)">
      </ag-grid-angular>
    </div>

    <div style="margin-top: 16px; display: flex; justify-content: center;">
      <app-pagination
        [totalItems]="totalItems"
        [itemsPerPage]="limit"
        [currentPage]="page"
        (pageChange)="goToPage($event)">
      </app-pagination>
    </div>
  `
})
export class MasterListComponent implements OnInit, OnChanges {
  theme = themeQuartz.withParams({ accentColor: 'blue' });

  @Input() rowData: any[] = [];
  @Input() totalItems: any;
  @Input() columnDefs: any[] = [];
  @Input() defaultColDef: any = {};
  @Input() gridOptions: any;
  @Input() rowSelection: any;
  @Input() page: number = 1;
  @Input() limit: number = 10;

  @Output() edit = new EventEmitter<any>();
  @Output() delete = new EventEmitter<any>();
  @Output() add = new EventEmitter<void>();
  @Output() payloadChange = new EventEmitter<any>();

  // Internal state
  searchString: string = '';
  selectedRow: any = null;
  private sortModel: any;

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

  emitPayload() {
    const payload: any = {
      search: this.searchString,
      page: this.page,
      limit: this.limit,
    };

    if (this.sortModel) {
      payload.sortBy = this.sortModel.colId;
      payload.sortOrder = this.sortModel.sort;
    }

    this.payloadChange.emit(payload);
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
    this.selectedRow = selectedRows.length ? selectedRows[0] : null;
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



}
