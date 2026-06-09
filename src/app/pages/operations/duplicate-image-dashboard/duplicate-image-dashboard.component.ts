import { TranslationService } from '@/core/i18n/translation.service';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DropdownModule } from 'primeng/dropdown';
import { TagModule } from 'primeng/tag';
import { InputSwitchModule } from 'primeng/inputswitch';
import { TableModule } from 'primeng/table';
import type { ColDef, GridOptions } from 'ag-grid-community';
import {
  DuplicateDashboardUser,
  DuplicateDetailListRequest,
  DuplicateDetailListResponse,
  DuplicateSelection,
  DuplicateSummaryResponse,
  DuplicateSummaryTableRow,
  SelectOption,
  UserFolderDuplicateGroup
} from './duplicate-image-dashboard.models';
import { DuplicateImageDashboardDataService } from '@/pages/operations/duplicate-image-dashboard/duplicate-image-dashboard-data.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { CommonFunctionService } from '@/shared/services/common-function.service';

@Component({
  selector: 'app-duplicate-image-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    DropdownModule,
    TagModule,
    ButtonModule,
    InputSwitchModule,
    TableModule,
    MasterListComponent
  ],
  templateUrl: './duplicate-image-dashboard.component.html',
  styleUrl: './duplicate-image-dashboard.component.scss'
})

export class DuplicateImageDashboardComponent {
readonly translationService = inject(TranslationService);
readonly t = this.translationService.translate.bind(this.translationService);
  private readonly dataService: DuplicateImageDashboardDataService = inject(DuplicateImageDashboardDataService);
  private readonly commonFunctionService: CommonFunctionService = inject(CommonFunctionService);

  readonly sourceOptions: SelectOption[] = [
    { label: 'All Sources', value: 'ALL' },
    { label: 'GCS', value: 'GCS' },
    { label: 'AWS', value: 'AWS' }
  ];

  readonly detailTableKey = 'DUPLICATE-IMAGE-DASHBOARD';
  readonly detailColumnDefs: ColDef[] = [];
  readonly detailDefaultColDef: ColDef = {
    resizable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 120
  };
  readonly detailGridOptions: GridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: false,
      headerCheckbox: false
    }
  };

  selectedUserId: string | null = null;
  selectedFolderName: string | null = null;
  selectedSource: 'ALL' | 'GCS' | 'AWS' = 'ALL';
  useDummyData = false;

  users: DuplicateDashboardUser[] = [];
  userOptions: SelectOption[] = [];
  folderOptions: SelectOption[] = [];

  userFolderGroups: UserFolderDuplicateGroup[] = [];
  private allUserFolderGroups: UserFolderDuplicateGroup[] = [];
  summaryTableRows: DuplicateSummaryTableRow[] = [];
  totalDuplicateCount = 0;

  detailRowData: any[] = [];
  detailTotalItems = 0;
  detailLastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  activeSelection: DuplicateSelection | null = null;

  isLoading = true;
  isDetailCollapsed = false;
  isDetailLoading = false;
  private clientId: number | null = null;

  ngOnInit(): void {
    this.clientId = this.commonFunctionService.getCurrentUserClientId();
    if (this.clientId === null) {
      this.isLoading = false;
      return;
    }

    this.loadSummary();
  }

  onFilterChanged(): void {
    this.activeSelection = null;
    this.applyFilters();
  }

  clearFilters(): void {
    this.selectedUserId = null;
    this.selectedFolderName = null;
    this.selectedSource = 'ALL';
    this.activeSelection = null;
    this.applyFilters();
  }

  onDummyToggle(): void {
    this.activeSelection = null;
    this.detailRowData = [];
    this.detailTotalItems = 0;
    this.loadSummary();
  }

  selectRow(row: DuplicateSummaryTableRow): void {
    this.activeSelection = {
      userId: row.userId,
      userDisplay: row.userDisplay || row.userName || row.userId,
      folderName: row.folderName,
      duplicateCount: row.duplicateCount
    };
    this.resetDetailListAndLoad();
  }

  onDetailPayloadChange(payload: any): void {
    this.detailLastPayload = { ...this.detailLastPayload, ...payload };
    this.loadDetails();
  }

  exportFn = (payload: any): Observable<any> => {
    return this.dataService.postDetailList(this.buildDetailRequest(payload), this.useDummyData);
  };

  trackRow(_index: number, item: DuplicateSummaryTableRow): string {
    return item.userId ? `${item.userId}_${item.folderName}` : item.folderName;
  }

  private loadSummary(): void {
    if (this.clientId === null) {
      this.isLoading = false;
      return;
    }

    this.isLoading = true;

    const filterPayload = {
      clientId: this.clientId
    };

    this.dataService.postUserFolderSummary(filterPayload, this.useDummyData).subscribe({
      next: (response: DuplicateSummaryResponse<UserFolderDuplicateGroup>) => {
        this.allUserFolderGroups = response.data.rows;

        this.users = this.allUserFolderGroups.map((item) => ({ id: item.userId, name: item.userName }));
        this.userOptions = this.users.map((item) => ({ label: item.name, value: item.id }));
        this.folderOptions = this.allUserFolderGroups
          .flatMap((item) => item.folders.map((folder) => folder.folderName))
          .filter((value, index, arr) => arr.indexOf(value) === index)
          .map((item) => ({ label: item, value: item }));

        this.isLoading = false;
        this.applyFilters();
      },
      error: () => {
        this.allUserFolderGroups = [];
        this.userFolderGroups = [];
        this.summaryTableRows = [];
        this.totalDuplicateCount = 0;
        this.isLoading = false;
        this.detailRowData = [];
        this.detailTotalItems = 0;
      }
    });
  }

  private applyFilters(): void {
    let filtered = this.allUserFolderGroups;

    if (this.selectedUserId) {
      filtered = filtered.filter((g) => g.userId === this.selectedUserId);
    }

    if (this.selectedFolderName) {
      filtered = filtered
        .map((g) => ({ ...g, folders: g.folders.filter((f) => f.folderName === this.selectedFolderName) }))
        .filter((g) => g.folders.length > 0);
    }

    if (this.selectedSource !== 'ALL') {
      filtered = filtered
        .map((g) => ({ ...g, folders: g.folders.filter((f) => (f as any).source === this.selectedSource) }))
        .filter((g) => g.folders.length > 0);
    }

    this.userFolderGroups = filtered;

    this.summaryTableRows = filtered.flatMap((userGroup) =>
      userGroup.folders.map((folder, folderIndex): DuplicateSummaryTableRow => ({
        ...folder,
        userId: userGroup.userId,
        userName: userGroup.userName,
        userDisplay: userGroup.userDisplay,
        showUserCell: folderIndex === 0,
        userRowSpan: userGroup.folders.length
      }))
    );

    this.totalDuplicateCount = this.summaryTableRows.reduce(
      (sum, row) => sum + (row.duplicateCount || 0), 0
    );

    this.detailRowData = [];
    this.detailTotalItems = 0;
  }

  private resetDetailListAndLoad(): void {
    this.detailLastPayload = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
    this.loadDetails();
  }

  private loadDetails(): void {
    if (!this.activeSelection || this.clientId === null) {
      this.detailRowData = [];
      this.detailTotalItems = 0;
      return;
    }

    this.isDetailLoading = true;
    this.dataService.postDetailList(this.buildDetailRequest(), this.useDummyData).subscribe({
      next: (response: DuplicateDetailListResponse) => {
        this.detailRowData = response.data.data || [];
        this.detailTotalItems = response.data.totalRecords || 0;
        this.detailLastPayload = {
          ...this.detailLastPayload,
          page: response.data.currentPage || this.detailLastPayload.page
        };
        this.isDetailLoading = false;
      },
      error: () => {
        this.detailRowData = [];
        this.detailTotalItems = 0;
        this.isDetailLoading = false;
      }
    });
  }

  private buildDetailRequest(extra: any = {}): DuplicateDetailListRequest {
    const clientId = this.clientId as number;

    return {
      clientId,
      filters: {
        clientId,
        ...(this.selectedUserId ? { userId: this.selectedUserId } : {}),
        ...(this.selectedFolderName ? { folderName: this.selectedFolderName } : {}),
        source: this.selectedSource
      },
      selection: {
        folderName: this.activeSelection?.folderName || '',
        ...(this.activeSelection?.userId ? { userId: this.activeSelection.userId } : {}),
        ...(this.selectedUserId ? { filterUserId: this.selectedUserId } : {}),
        ...(this.selectedFolderName ? { filterFolderName: this.selectedFolderName } : {})

},
      page: extra.page || this.detailLastPayload.page || 1,
      limit: extra.limit || this.detailLastPayload.limit || 25,
      search: extra.search ?? this.detailLastPayload.search,
      sortBy: extra.sortBy || this.detailLastPayload.sortBy,
      sortOrder: extra.sortOrder || this.detailLastPayload.sortOrder || 'desc',
      ...(extra.Excel ? { format: 'Excel' } : {}),
      ...(extra.Csv ? { format: 'Csv' } : {}),
      ...(extra.Pdf ? { format: 'Pdf' } : {})

};
  }
}





