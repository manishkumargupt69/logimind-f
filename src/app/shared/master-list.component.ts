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
private isInitialColumnApply = true;
private hasAppliedSavedSettings = false;

  constructor(private http: HttpClient, private cdr: ChangeDetectorRef, private geoService: GeoServiceService
  ) { }

ngOnInit() {
  
  if (!this.tableKey) return;

  this.geoService.getOrSaveTableSettings({ tableName: this.tableKey }).subscribe({
    next: (res) => {
      const settings = res?.data?.data?.[0]?.settings || [];

      console.log('📥 Loaded settings from backend:', settings);
      console.log('📦 Default columnDefs:', this.columnDefs);

      if (!settings.length) {
        this.columnSettings = this.columnDefs.map(col => ({
          field: col.field || '',
          headerName: col.headerName || col.field || '',
          visible: true
        }));

        this.saveSettingsToRemote(this.columnSettings);
      } else {
        this.columnSettings = settings.map((s: ColumnSettingDto) => ({
          field: s.field,
          headerName: s.headerName || s.field,
          visible: s.hasOwnProperty('hide') ? !s.hide : true
        }));
      }

      this.isSettingsLoaded = true;
      this.cdr.detectChanges();

      // ✅ Prevent double-apply
      if (!this.hasAppliedSavedSettings && this.gridApi && this.columnSettings.length) {
        this.applySettingsToGrid(this.columnSettings);
        this.hasAppliedSavedSettings = true;
      }
    },

    error: (err) => {
      console.error('❌ Failed to fetch settings:', err);

      this.columnSettings = this.columnDefs.map(col => ({
        field: col.field || '',
        headerName: col.headerName || col.field || '',
        visible: true
      }));

      this.isSettingsLoaded = true;
      this.cdr.detectChanges();

      if (!this.hasAppliedSavedSettings && this.gridApi && this.columnSettings.length) {
        this.applySettingsToGrid(this.columnSettings);
        this.hasAppliedSavedSettings = true;
      }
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

    if (this.isSettingsLoaded && this.columnSettings.length) {
      this.applySettingsToGrid(this.columnSettings);
    }
  }






  private getColumnStateKey(): string {
    return `column_state_${this.tableKey}`;
  }

  private saveColumnState() {
    if (!this.gridApi || !this.tableKey) return;

    const columnState = this.gridApi.getColumnState();
    localStorage.setItem(this.getColumnStateKey(), JSON.stringify(columnState));
  }

  private restoreColumnPreferences() {
    // if (!this.tableKey || !this.columnDefs?.length) return;

    // const savedPrefsRaw = localStorage.getItem(`column_prefs_${this.tableKey}`);
    // if (savedPrefsRaw) {
    //   try {
    //     const savedPrefs: ColumnSetting[] = JSON.parse(savedPrefsRaw);
    //     this.columnSettings = savedPrefs;

    //     // Apply header renames
    //     const updatedDefs = this.columnDefs.map(col => {
    //       const match = savedPrefs.find(p => p.field === col.field);
    //       return {
    //         ...col,
    //         headerName: match?.headerName || col.headerName
    //       };
    //     });

    //     this.columnDefs = [...updatedDefs];

    //     // If grid is already ready, apply visibility
    //     if (this.gridApi) {
    //       savedPrefs.forEach(pref => {
    //         this.gridApi.setColumnsVisible([pref.field], pref.visible);
    //       });
    //     }

    //     this.cdr.detectChanges();
    //   } catch (e) {
    //     console.warn('Error restoring column preferences', e);
    //   }
    // }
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

    // Apply visibility to grid
    updatedSettings.forEach(setting => {
      this.gridApi.setColumnsVisible([setting.field], setting.visible);
    });

    // Update header names in columnDefs
    const updatedDefs = this.columnDefs.map(col => {
      const match = updatedSettings.find(s => s.field === col.field);
      return {
        ...col,
        headerName: match ? match.headerName : col.headerName
      };
    });

    this.columnDefs = [...updatedDefs];
    this.columnSettings = updatedSettings;
    this.cdr.detectChanges();

    // Save remotely on apply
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
  const dtoSettings = this.mapToDto(settings);
  console.log('📤 Saving settings to backend:', dtoSettings);

  this.geoService.getOrSaveTableSettings({
    tableName: this.tableKey,
    settings: dtoSettings
  }).subscribe({
    next: () => {
      console.log('✅ Settings saved remotely');

      // <<< Add your verification fetch here >>>
      this.geoService.getOrSaveTableSettings({ tableName: this.tableKey }).subscribe(res => {
        console.log('💾 Immediately fetched settings after save:', res?.data?.data?.[0]?.settings);
      });

    },
    error: (err) => console.error('❌ Failed to save settings remotely', err)
  });
}



applySettingsToGrid(settings: ColumnSetting[]) {
  console.log('➡️ BEFORE apply - columnDefs:', this.columnDefs.map(c => c.headerName));
  // ... existing logic ...
  console.log('✅ AFTER apply - columnDefs:', this.columnDefs.map(c => c.headerName));
}





private mapToDto(settings: ColumnSetting[]): ColumnSettingDto[] {
  return settings.map(s => ({
    field: s.field,
    headerName: s.headerName,
    hide: !s.visible,
    filter: false,      // or s.filter ?? false if available
    sortable: false,    // or s.sortable ?? false
directValue: null
  }));
}


}

