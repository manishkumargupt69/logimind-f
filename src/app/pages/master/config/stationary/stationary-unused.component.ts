import { Component, ViewEncapsulation, inject, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfigService } from '../config.service';
import { Subject, takeUntil } from 'rxjs';
import { ColDef } from 'ag-grid-community';

@Component({
  selector: 'app-stationary-unused',
  standalone: true,
  imports: [MasterListComponent],
  templateUrl: './stationary-unused.component.html',
  styleUrl: './stationary-unused.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class StationaryUnusedComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private config_Service = inject(ConfigService);
  private cdr = inject(ChangeDetectorRef);
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 50, search: '', sortBy: 'leafNumber', sortOrder: 'asc' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';
  columnDefs: ColDef[] = [];
  defaultColDef: ColDef = {
    resizable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150
  };

  gridOptions: any = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.config_Service.getUnusedStationaries(finalPayload);
  };

  buildPayload(extra: any = {}) {
    const payload: any = {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      sortBy: this.lastPayload.sortBy || 'leafNumber',
      sortOrder: this.lastPayload.sortOrder || 'asc',
      ...extra
    };

    if (this.lastPayload.search) {
      payload.search =
        typeof this.lastPayload.search === 'string'
          ? { leafNumber: this.lastPayload.search }
          : this.lastPayload.search;
    }
    if (extra?.search) {
      payload.search =
        typeof extra.search === 'string'
          ? { leafNumber: extra.search }
          : extra.search;
    }

    const filters = {
      ...(this.lastPayload.filters || {}),
      ...(extra?.filters || {})
    };
    if (Object.keys(filters).length > 0) {
      payload.filters = filters;
    }

    return payload;
  }

  ngOnInit(): void {
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }

      if (params['stationaryBookId']) {
        this.lastPayload.filters = {
          ...(this.lastPayload.filters || {}),
          stationaryBookId: params['stationaryBookId']
        };
      }
    });
    this.getData(this.lastPayload);
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  getData(payload: any) {
    this.config_Service
      .getUnusedStationaries(this.buildPayload())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.rowData = Array.isArray(response?.data?.data)
            ? response.data.data
            : Array.isArray(response?.data)
              ? response.data
              : [];
          this.totalItems = response?.data?.totalRecords ?? this.rowData.length;
          this.cdr.markForCheck();
        },
        error: () => {
          this.rowData = [];
          this.totalItems = 0;
          this.cdr.markForCheck();
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
