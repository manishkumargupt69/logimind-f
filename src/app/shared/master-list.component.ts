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
       (close)="onColumnSettingsClose()">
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
          (columnMoved)="onColumnMoved($event)"
            (columnResized)="onColumnResized($event)"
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
private isColumnSettingsOpen: boolean = false;
private isApplyingSettings = false;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private geoService: GeoServiceService
  ) {}




private mapToDto(settings: ColumnSetting[]): ColumnSettingDto[] {
  const columnState = this.gridApi?.getColumnState?.() || [];

const dto = columnState.map((state, index) => {
  const match = settings.find(s => s.field === state.colId);
  return {
    field: state.colId,
    headerName: match?.headerName || state.colId,
    hide: state.hide ?? false,
    filter: true,
    sortable: true,
    directValue: null,
    order: match?.order ?? index,
    width: this.gridApi.getColumn(state.colId)?.getActualWidth() ?? null
  };
});


 console.log('📤 Saving DTO to API:', dto); 

  return dto;
}

private finishInit() {
  this.isSettingsLoaded = true;
  this.cdr.detectChanges();

  if (this.gridApi && !this.hasAppliedSavedSettings) {
    this.applySettingsToGrid(this.columnSettings);
    this.hasAppliedSavedSettings = true;
  }
}

ngOnInit() {console.log('ColumnDefs:', this.columnDefs);

  this.loadTableSettings();
}




ngOnChanges(changes: SimpleChanges) {
  if (changes['tableKey'] && !changes['tableKey'].firstChange) {
        console.log('tableKey changed, reloading settings for:', this.tableKey);

    this.settingId = null;
    this.hasAppliedSavedSettings = false;
    this.isSettingsLoaded = false;
    this.loadTableSettings();
  }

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

  // Do NOT add event listeners here to avoid update API call on initial load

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
  onColumnMoved(event: any) {
  console.log('📦 Column moved event fired');

  if (this.isColumnSettingsOpen || this.isApplyingSettings) {
    console.log('⏸️ Skipping save: settings dialog is open or settings are being applied');
    return;
  }

  this.saveColumnSettingsRemote();
}

onColumnResized(event: any) {
  if (event.finished && !this.isColumnSettingsOpen && !this.isApplyingSettings) {
    console.log('📏 Column resized');
    this.saveColumnSettingsRemote();
  }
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
  this.isColumnSettingsOpen = true; 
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
onColumnSettingsClose() {
  this.showColumnSettings = false;
  this.isColumnSettingsOpen = false; 
}

applyColumnSettings(updatedSettings: ColumnSetting[]) {
  this.showColumnSettings = false;
  this.isColumnSettingsOpen = false; 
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
  if (this.isColumnSettingsOpen) {
    console.log('Skipping save because settings are being applied');
  return;
}
  if (!this.gridApi || !this.tableKey) return;

  const columnState = this.gridApi.getColumnState();

  const newSettings: ColumnSetting[] = columnState.map((state, index) => {
    const colDef = this.columnDefs.find(c => c.field === state.colId);
    return {
      field: state.colId,
      headerName: colDef?.headerName || state.colId,
      visible: !state.hide,
      order: index,
      width: state.width ?? null
    };
    
  });
console.log('📝 Saving column settings including width:', newSettings);

  // 🔍 Compare with previous settings
const hasAnyDiff = newSettings.some((newSetting, index) => {
  const old = this.columnSettings[index];
  return (
    old.field !== newSetting.field ||
    old.visible !== newSetting.visible ||
    old.order !== newSetting.order ||
    old.width !== newSetting.width
  );
});

if (!hasAnyDiff) {
  console.log('🛑 No changes in column settings');
  return;
}

  
  // ✅ Changes detected — update
  this.columnSettings = newSettings;
  this.cdr.detectChanges();
  this.saveSettingsToRemote(newSettings);
}


private saveSettingsToRemote(settings: ColumnSetting[]) {
  const dtoSettings = this.mapToDto(settings);

  const payload: TableSettingDto = {
    tableName: this.tableKey,
    settings: dtoSettings
  };

  if (!this.settingId) {
    // If no settingId, create new setting
    this.geoService.createTableSetting(payload).subscribe({
      next: (res:any) => {
        console.log('✅ New settings created remotely');
        // Save the new ID returned from API so you can update later
        this.settingId = res.data.id; 
      },
      error: (err:any) => {
        console.error('❌ Failed to create settings remotely', err);
      }
    });
  } else {
    // Otherwise update existing setting
    this.geoService.updateTableSettings(this.settingId, payload).subscribe({
      next: () => {
        console.log('✅ Settings saved remotely');
      },
      error: (err) => {
      }
    });
  }
}
resetSettings() {
  this.settingId = null;  // Clear the ID so next save will create new
  this.columnSettings = this.columnDefs.map(col => ({
    field: col.field || '',
    headerName: col.headerName || col.field || '',
    visible: true
  }));
  this.applySettingsToGrid(this.columnSettings);
}

applySettingsToGrid(settings: ColumnSetting[]) {
  console.log('🔧 Applying settings:', settings);
    this.isApplyingSettings = true;
  const sortedSettings = [...settings].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const columnState = sortedSettings.map(setting => ({
    colId: setting.field,
    hide: !setting.visible,
    width: setting.width ?? undefined, 
    order: setting.order ?? 0           
  }));
const orderedDefs = [...this.columnDefs].sort((a, b) => {
  const aOrder = settings.find(s => s.field === a.field)?.order ?? 0;
  const bOrder = settings.find(s => s.field === b.field)?.order ?? 0;
  return aOrder - bOrder;
});

this.columnDefs = [...orderedDefs];  // ✅ Important

  this.gridApi.applyColumnState({
    state: columnState,
    applyOrder: true
  });

  setTimeout(() => {
    const widthUpdates = settings
      .filter(s => s.width != null)
      .map(s => ({ key: s.field, newWidth: s.width! }));

    console.log('📐 Applying delayed widths:', widthUpdates);
    this.gridApi.setColumnWidths(widthUpdates);
        this.isApplyingSettings = false;

  }, 100); 
  const updatedDefs = this.columnDefs.map(col => {
    const match = settings.find(s => s.field === col.field);
    return {
      ...col,
      headerName: match?.headerName || col.headerName
    };
  });

  this.columnDefs = [...updatedDefs];
  this.columnSettings = settings;
  this.cdr.detectChanges();

  this.gridApi.refreshHeader();
  this.gridApi.refreshCells({ force: true });
}


loadTableSettings() {
  if (!this.tableKey) return;

  this.settingId = null;
  this.hasAppliedSavedSettings = false;
  this.isSettingsLoaded = false;

  this.geoService.getTableSettings(this.tableKey).subscribe({
    next: (res) => {
      const allSettings = res?.data?.data || [];

      const settingForCurrentTable = allSettings[0];

      if (settingForCurrentTable) {
        console.log(`🧩 Found saved settings for ${this.tableKey}`, settingForCurrentTable);
        this.settingId = settingForCurrentTable.id;

        this.columnSettings = settingForCurrentTable.settings.map((s: any) => ({
          field: s.field,
          headerName: s.headerName || s.field,
          visible: s.hide === false,
          order: s.order ?? null,
            width: s.width ?? null 
        }));

        this.finishInit();
      } else {
        console.log(`⚠️ No saved settings found for ${this.tableKey}, creating default settings`);

        this.columnSettings = this.columnDefs.map((col, index) => ({
          field: col.field || '',
          headerName: col.headerName || col.field || '',
          visible: true,
          order: index 
        }));

        const payload = {
          tableName: this.tableKey,
          settings: this.mapToDto(this.columnSettings),
        };

        this.geoService.createTableSetting(payload).subscribe({
          next: (res) => {
            console.log(`✅ Default settings created for ${this.tableKey}`, res);
            this.settingId = res?.data?.id;
            this.finishInit();
          },
          error: (err) => {
            console.error(`❌ Failed to create default setting for ${this.tableKey}`, err);
            this.finishInit();
          },
        });
      }
    },
    error: (err) => {
      console.error(`❌ Failed to load settings for ${this.tableKey}`, err);
      this.finishInit();
    },
  });
}





}


