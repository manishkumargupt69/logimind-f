import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MasterListComponent } from '@/shared/master-list.component';
import { TranslationService } from '@/core/i18n/translation.service';
import { JobSheetFormService } from '../job-sheet-form.service';
import { UtilityService } from '@/layout/service/utility.service';
import type { ColDef } from 'ag-grid-community';

@Component({
  selector: 'app-last-work-item-list',
  standalone: true,
  imports: [
    CommonModule,
    MasterListComponent
  ],
  templateUrl: './last-work-item-list.component.html',
  styleUrl: './last-work-item-list.component.scss'
})
export class LastWorkItemListComponent implements OnInit {
  private readonly jobSheetService = inject(JobSheetFormService);
  private readonly translationService = inject(TranslationService);
  private readonly utilityService = inject(UtilityService);

  readonly t = this.translationService.translate.bind(this.translationService);
  readonly tableKey = 'LAST-WORK-ITEM-LIST';

  rowData: any[] = [];
  totalItems = 0;
  lastPayload: any = {
    page: 1,
    limit: 10,
    search: '',
    sortBy: 'currentDate',
    sortOrder: 'desc'
  };

  columnDefs: ColDef[] = [];

  ngOnInit(): void {
    this.initColumns();
    this.getData(this.lastPayload);
  }

  private initColumns(): void {
    this.columnDefs = [
      {
        headerName: this.t('label.vehicleNumber', 'Vehicle Number'),
        field: 'vehicleNumber',
        valueGetter: (params: any) =>
          params.data?.vehicleNumber ||
          params.data?.vehicle?.vehicleNumber ||
          params.data?.jobSheet?.vehicleNumber ||
          params.data?.jobSheet?.vehicle?.vehicleNumber ||
          '-',
        sortable: true,
        filter: true,
        flex: 1
      },
      {
        headerName: this.t('label.jobSheetNo', 'Job Sheet No'),
        field: 'jobSheet.jobSheetNumber',
        valueGetter: (params: any) =>
          params.data?.jobSheet?.jobSheetNumber ||
          params.data?.jobSheetNumber ||
          '-',
        sortable: true,
        filter: true,
        flex: 1
      },
      {
        headerName: this.t('label.workItem', 'Work Item'),
        field: 'workItem.itemName',
        valueGetter: (params: any) =>
          params.data?.workItem?.itemName ||
          params.data?.workItem?.nameCode ||
          params.data?.workItemName ||
          params.data?.itemName ||
          '-',
        sortable: true,
        filter: true,
        flex: 1
      },
      {
        headerName: this.t('label.historyDate', 'Date'),
        field: 'currentDate',
        sortable: true,
        filter: true,
        flex: 1
      },
      {
        headerName: this.t('label.kmReading', 'KM Reading'),
        field: 'kmReading',
        sortable: true,
        filter: true,
        flex: 1
      },
      {
        headerName: this.t('label.workshopType', 'Workshop Type'),
        field: 'workShopType',
        sortable: true,
        filter: true,
        flex: 1
      },
      {
        headerName: this.t('label.nextServiceKm', 'Next Service KM'),
        field: 'nextServiceKm',
        sortable: true,
        filter: true,
        flex: 1
      },
      {
        headerName: this.t('label.remarks', 'Remarks'),
        field: 'remarks',
        sortable: true,
        filter: true,
        flex: 2
      }
    ];
  }

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  private formatSearchPayload(search: any): { name: string } | undefined {
    if (!search) return undefined;
    const searchVal = typeof search === 'object' && search !== null && 'name' in search
      ? search.name
      : search;
    if (typeof searchVal === 'string' && searchVal.trim().length > 0) {
      return { name: searchVal.trim() };
    }
    if (searchVal && typeof searchVal !== 'string') {
      return { name: String(searchVal) };
    }
    return undefined;
  }

  exportFn = (payload: any) => {
    const requestPayload: any = {
      page: 1,
      limit: 1000,
      sortBy: payload?.sortBy || 'currentDate',
      sortOrder: payload?.sortOrder || 'desc',
      include: {
        jobSheet: {
          select: {
            jobSheetNumber: true
          }
        },
        workItem: {
          select: {
            itemName: true
          }
        }
      }
    };

    const searchObj = this.formatSearchPayload(payload?.search);
    if (searchObj) {
      requestPayload.search = searchObj;
    }

    if (payload?.filters && Object.keys(payload.filters).length > 0) {
      requestPayload.filters = payload.filters;
    }

    return this.jobSheetService.searchWorkItems(requestPayload);
  };

  getData(payload: any): void {
    const requestPayload: any = {
      page: payload?.page || 1,
      limit: payload?.limit || 10,
      sortBy: payload?.sortBy || 'currentDate',
      sortOrder: payload?.sortOrder || 'desc',
      include: {
        jobSheet: {
          select: {
            jobSheetNumber: true
          }
        },
        workItem: {
          select: {
            itemName: true
          }
        }
      }
    };

    const searchObj = this.formatSearchPayload(payload?.search);
    if (searchObj) {
      requestPayload.search = searchObj;
    }

    if (payload?.filters && Object.keys(payload.filters).length > 0) {
      requestPayload.filters = payload.filters;
    }

    this.jobSheetService.searchWorkItems(requestPayload).subscribe({
      next: (response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.total || response?.data?.totalRecords || 0;
      },
      error: () => {
        this.utilityService.showError(this.t('errorMessages.failedToLoadData', 'Failed to load last work items data'));
      }
    });
  }
}
