import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges, ChangeDetectorRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActionToolbarComponent } from './action-toolbar.component';
import { GlobalSearchComponent } from './global-search.component';
import { PaginationComponent } from './pagination/pagination.component';
import { AgGridModule } from 'ag-grid-angular';
import { themeQuartz } from 'ag-grid-community';
import type { GridApi, ColDef, ColumnState } from 'ag-grid-community';
import { CommonModule, NgIf } from '@angular/common';
import { ExportButtonsComponent } from './export-button.component';
import { ColumnSettingsComponent, ColumnSetting } from './ColumnSetting.component';
import { GeoServiceService } from '@/pages/master/geo-location/geo-service.service';
import { ColumnSettingDto } from '@/pages/master/geo-location/geo-service.service';
import { TableSettingDto } from '@/pages/master/geo-location/geo-service.service';

import type { RowSelectionOptions } from 'ag-grid-community';
import { ModuleRegistry } from 'ag-grid-community';
ModuleRegistry.registerModules([]);

@Component({
  selector: 'app-master-list',
  standalone: true,
  imports: [
    AgGridModule,
    ActionToolbarComponent,
    GlobalSearchComponent,
    PaginationComponent,
    ColumnSettingsComponent,
    CommonModule,
    ExportButtonsComponent,
    NgIf
  ],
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
        (customize)="openColumnSettings()"
        (delete)="delete.emit(selectedRow)">
      </app-action-toolbar>
      <app-global-search *ngIf="showGlobalSearch" (search)="onSearch($event)"></app-global-search>
      <app-column-settings
        [visible]="showColumnSettings"
        [columnSettings]="columnSettings"
        [tableName]="tableKey"
        (save)="applyColumnSettings($event)"
        (close)="showColumnSettings = false">
      </app-column-settings>
    </div>
    <div style="width: 100%; height: 400px; overflow: visible; position: relative;">
      <ag-grid-angular
          *ngIf="isSettingsLoaded"

          style="width: 100%; height: 100%;"
          [ngClass]="theme.className"
          [ngStyle]="theme.style"
          [rowData]="rowData"
          [columnDefs]="columnDefs"
          [defaultColDef]="defaultColDef"
          [gridOptions]="gridOptions"
          [rowSelection]="rowSelection"
          [pagination]="false"
          (rowClicked)="onRowClicked($event)"
          (selectionChanged)="onSelectionChanged($event)"
          (sortChanged)="onSortChanged($event)"
          (gridReady)="onGridReady($event)"
          (filterChanged)="onFilterChanged($event)">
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

  @Input() tableKey!: string;
  @Input() rowData: any[] = [];
  @Input() totalItems: any;
  @Input() columnDefs: ColDef[] = [];
  @Input() defaultColDef: ColDef = {};
  @Input() gridOptions: any;
  @Input() rowSelection: 'single' | 'multiple' | undefined = 'single';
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

  searchString: string = '';
  selectedRow: any = null;
  private sortModel: any;
  private lastFilterModel: any = {};
  private gridApi!: GridApi;
  showColumnSettings = false;
  columnSettings: ColumnSetting[] = [];
  isSettingsLoaded: boolean = false;
  private settingId: string | null = null;
  private hasAppliedSavedSettings = false;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private geoService: GeoServiceService
  ) {}

ngOnInit() {
  if (!this.tableKey) return;

  this.geoService.getTableSettings(this.tableKey).subscribe({
    next: (res) => {
      const responseData = res?.data?.data?.[0];
      const settings = responseData?.settings || [];
      this.settingId = responseData?.id || null;

      if (!settings.length) {
        // No saved settings: default all visible
        this.columnSettings = this.columnDefs.map(col => ({
          field: col.field || '',
          headerName: col.headerName || col.field || '',
          visible: true
        }));

        this.saveSettingsToRemote(this.columnSettings);
      } else {
        // Map saved settings (note: saved `hide` means hidden, so visible = !hide)
        this.columnSettings = settings.map((s: ColumnSettingDto) => ({
          field: s.field,
          headerName: s.headerName || s.field,
          visible: s.hide === false
        }));
      }

      this.isSettingsLoaded = true;
      this.cdr.detectChanges();

      if (this.gridApi && !this.hasAppliedSavedSettings) {
        this.applySettingsToGrid(this.columnSettings);
        
        this.hasAppliedSavedSettings = true;
      }
    },
    error: (err) => {
      console.error('❌ Failed to load settings:', err);
    }
  });
}


  ngOnChanges(changes: SimpleChanges) {
    if (changes['page']) {
      this.page = changes['page'].currentValue;
    }
    if (changes['limit']) {
      this.limit = changes['limit'].currentValue;
    }

    if (
      changes['columnDefs'] &&
      this.columnDefs?.length &&
      this.isSettingsLoaded &&
      !this.hasAppliedSavedSettings
    ) {
      this.applySettingsToGrid(this.columnSettings);
      this.hasAppliedSavedSettings = true;
    }
  }

onGridReady(params: any) {
  this.gridApi = params.api;

  this.gridApi.addEventListener('columnMoved', this.saveColumnSettingsRemote.bind(this));
  this.gridApi.addEventListener('columnResized', this.saveColumnSettingsRemote.bind(this));
  this.gridApi.addEventListener('columnVisible', this.saveColumnSettingsRemote.bind(this));

  if (this.isSettingsLoaded && this.columnSettings.length && !this.hasAppliedSavedSettings) {
    this.applySettingsToGrid(this.columnSettings);
    this.hasAppliedSavedSettings = true;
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
      if (f.operator) {
        const conditions = f.conditions.map((cond: any) => {
          if (cond.type === 'blank') return { blank: true };
          if (cond.type === 'notBlank') return { blank: false };
          return { [cond.type]: cond.filter };
        });
        parsed[field] = { mode: f.operator.toUpperCase(), conditions };
      } else {
        if (f.type === 'blank') parsed[field] = { blank: true };
        else if (f.type === 'notBlank') parsed[field] = { blank: false };
        else parsed[field] = { [f.type]: f.filter };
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
    this.sortModel = sortedColumns.length
      ? { colId: sortedColumns[0].colId, sort: sortedColumns[0].sort }
      : null;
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
    this.emitPayload();
  }

  openColumnSettings() {
    if (!this.gridApi) return;

    const columnState = this.gridApi.getColumnState();

    this.columnSettings = this.columnDefs.map(col => {
      const state = columnState.find(s => s.colId === col.field);
      return {
        field: col.field || '',
        headerName: col.headerName || col.field || '',
        visible: state ? !state.hide : true
      };
    });

    this.showColumnSettings = true;
  }

applyColumnSettings(updatedSettings: ColumnSetting[]) {
  console.log('🟢 applyColumnSettings called with:', updatedSettings);

  this.showColumnSettings = false;

  updatedSettings.forEach(setting => {
    this.gridApi.setColumnsVisible([setting.field], setting.visible);
  });

  const updatedDefs = this.columnDefs.map(col => {
    const match = updatedSettings.find(s => s.field === col.field);
    return {
      ...col,
      headerName: match ? match.headerName : col.headerName,
      hide: match ? !match.visible : col.hide
    };
  });

  this.columnDefs = [...updatedDefs];
  this.columnSettings = updatedSettings;
  this.cdr.detectChanges();

  this.gridApi.refreshHeader();
  this.gridApi.refreshCells({ force: true });

  this.saveSettingsToRemote(updatedSettings);
}


  private saveColumnSettingsRemote() {
    if (!this.gridApi || !this.tableKey) return;

    const columnState = this.gridApi.getColumnState();

    const settings: ColumnSetting[] = columnState.map(state => {
      const colDef = this.columnDefs.find(c => c.field === state.colId);
      return {
        field: state.colId,
        headerName: colDef?.headerName || state.colId,
        visible: !state.hide
      };
    });

    this.columnSettings = settings;
    this.cdr.detectChanges();

    this.saveSettingsToRemote(settings);
  }

  private saveSettingsToRemote(settings: ColumnSetting[]) {
    if (!this.settingId) {
      console.warn('⚠️ Cannot save: setting ID is missing');
      return;
    }

    const dtoSettings = this.mapToDto(settings);

    const payload: TableSettingDto = {
      tableName: this.tableKey,
      settings: dtoSettings
    };

    this.geoService.updateTableSettings(this.settingId, payload).subscribe({
      next: () => {
        console.log('✅ Settings saved remotely');
      },
      error: (err) => {
        console.error('❌ Failed to save settings remotely', err);
      }
    });
  }

applySettingsToGrid(settings: ColumnSetting[]) {
  console.log('🔧 Applying settings:', settings);

  // Set visibility live with API for each column
  settings.forEach(setting => {
    if (setting.field) {
      console.log(`-- setColumnsVisible: field=${setting.field}, visible=${setting.visible}`);
this.gridApi.setColumnsVisible([setting.field], setting.visible);
    }
  });

  // Update header names only, do NOT update hide here!
  const updatedDefs = this.columnDefs.map(col => {
    const match = settings.find(s => s.field === col.field);
    return {
      ...col,
      headerName: match?.headerName || col.headerName,
      // Do not set 'hide' property here
    };
  });

  this.columnDefs = [...updatedDefs];
  this.columnSettings = settings;
  this.cdr.detectChanges();
}



  private mapToDto(settings: ColumnSetting[]): ColumnSettingDto[] {
    return settings.map(setting => ({
      field: setting.field,
      headerName: setting.headerName,
      hide: !setting.visible,
      filter: true,
      sortable: true,
      directValue: null
    }));
  }
}


