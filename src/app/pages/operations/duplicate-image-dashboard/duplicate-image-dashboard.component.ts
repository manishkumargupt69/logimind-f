import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DropdownModule } from 'primeng/dropdown';
import { TagModule } from 'primeng/tag';
import {
  DuplicateDashboardUser,
  DuplicateDetailListRequest,
  DuplicateDetailListResponse,
  DuplicateSelection,
  DuplicateSummaryResponse,
  DuplicateViewMode,
  FolderDuplicateGroup,
  SelectOption,
  UserFolderDuplicateGroup
} from './duplicate-image-dashboard.models';
import { DuplicateImageDashboardDataService } from '@/pages/operations/duplicate-image-dashboard/duplicate-image-dashboard-data.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { CommonFunctionService } from '@/shared/services/common-function.service';

@Component({
  selector: 'app-duplicate-image-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, CardModule, DropdownModule, TagModule, ButtonModule, MasterListComponent],
  templateUrl: './duplicate-image-dashboard.component.html',
  styleUrl: './duplicate-image-dashboard.component.scss'
})
export class DuplicateImageDashboardComponent implements OnInit {
  private readonly dataService: DuplicateImageDashboardDataService = inject(DuplicateImageDashboardDataService);
  private readonly commonFunctionService: CommonFunctionService = inject(CommonFunctionService);

  readonly viewModeOptions: { label: string; value: DuplicateViewMode }[] = [
    { label: 'Overall Folder View', value: 'folder' },
    { label: 'User + Folder View', value: 'user-folder' }
  ];

  readonly sourceOptions: SelectOption[] = [
    { label: 'All Sources', value: 'ALL' },
    { label: 'GCS', value: 'GCS' },
    { label: 'AWS', value: 'AWS' }
  ];

  readonly detailTableKey = 'DUPLICATE-IMAGE-DASHBOARD';
  readonly detailColumnDefs: any[] = [];
  readonly detailDefaultColDef: any = {
    resizable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 120
  };
  readonly detailGridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: false,
      headerCheckbox: false
    }
  };

  viewMode: DuplicateViewMode = 'folder';
  selectedUserId: string | null = null;
  selectedFolderName: string | null = null;
  selectedSource: 'ALL' | 'GCS' | 'AWS' = 'ALL';

  users: DuplicateDashboardUser[] = [];
  userOptions: SelectOption[] = [];
  folderOptions: SelectOption[] = [];

  folderGroups: FolderDuplicateGroup[] = [];
  userFolderGroups: UserFolderDuplicateGroup[] = [];
  totalDuplicateCount = 0;

  detailRowData: any[] = [];
  detailTotalItems = 0;
  detailLastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  activeSelection: DuplicateSelection | null = null;

  isLoading = true;
  isDetailLoading = false;
  private clientId: number | null = null;

  ngOnInit(): void {
    this.clientId = this.commonFunctionService.getCurrentUserClientId();
    if (this.clientId === null) {
      this.isLoading = false;
      return;
    }

    // Load only the active view mode summary on first paint.
    this.loadSummary();
  }

  onFilterChanged(): void {
    if (this.viewMode === 'folder') {
      this.selectedUserId = null;
    }
    this.loadSummary();
  }

  clearFilters(): void {
    this.selectedUserId = null;
    this.selectedFolderName = null;
    this.selectedSource = 'ALL';
    this.loadSummary();
  }

  selectFolderGroup(group: FolderDuplicateGroup): void {
    this.activeSelection = {
      folderName: group.folderName,
      duplicateCount: group.duplicateCount
    };
    this.resetDetailListAndLoad();
  }

  selectUserFolderGroup(userGroup: UserFolderDuplicateGroup, folderGroup: FolderDuplicateGroup): void {
    this.activeSelection = {
      userId: userGroup.userId,
      userDisplay: userGroup.userDisplay,
      folderName: folderGroup.folderName,
      duplicateCount: folderGroup.duplicateCount
    };
    this.resetDetailListAndLoad();
  }

  onDetailPayloadChange(payload: any): void {
    this.detailLastPayload = { ...this.detailLastPayload, ...payload };
    this.loadDetails();
  }

  exportFn = (payload: any): Observable<any> => {
    return this.dataService.postDetailList(this.buildDetailRequest(payload));
  };

  trackFolder(_index: number, item: FolderDuplicateGroup): string {
    return item.folderName;
  }

  trackUser(_index: number, item: UserFolderDuplicateGroup): string {
    return item.userId;
  }

  private loadSummary(): void {
    if (this.clientId === null) {
      this.isLoading = false;
      return;
    }

    this.isLoading = true;

    const filterPayload = {
      clientId: this.clientId,
      ...(this.selectedUserId ? { userId: this.selectedUserId } : {}),
      ...(this.selectedFolderName ? { folderName: this.selectedFolderName } : {}),
      source: this.selectedSource
    };

    if (this.viewMode === 'folder') {
      this.dataService.postFolderSummary(filterPayload).subscribe({
        next: (response: DuplicateSummaryResponse<FolderDuplicateGroup>) => {
          this.folderGroups = response.data.rows;
          this.userFolderGroups = [];
          this.folderOptions = response.data.rows.map((item) => ({ label: item.folderName, value: item.folderName }));
          this.totalDuplicateCount = response.data.totalDuplicateImages || 0;
          this.activeSelection = null;
          this.isLoading = false;
          this.loadDetails();
        },
        error: () => {
          this.folderGroups = [];
          this.userFolderGroups = [];
          this.totalDuplicateCount = 0;
          this.isLoading = false;
          this.loadDetails();
        }
      });
      return;
    }

    this.dataService.postUserFolderSummary(filterPayload).subscribe({
      next: (response: DuplicateSummaryResponse<UserFolderDuplicateGroup>) => {
        this.userFolderGroups = response.data.rows;
        this.folderGroups = [];
        this.users = response.data.rows.map((item) => ({ id: item.userId, name: item.userName }));
        this.userOptions = this.users.map((item) => ({ label: item.name, value: item.id }));
        this.folderOptions = response.data.rows
          .flatMap((item) => item.folders.map((folder) => folder.folderName))
          .filter((value, index, arr) => arr.indexOf(value) === index)
          .map((item) => ({ label: item, value: item }));
        this.totalDuplicateCount = response.data.totalDuplicateImages || 0;
        this.activeSelection = null;
        this.isLoading = false;
        this.loadDetails();
      },
      error: () => {
        this.folderGroups = [];
        this.userFolderGroups = [];
        this.totalDuplicateCount = 0;
        this.isLoading = false;
        this.loadDetails();
      }
    });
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
    this.dataService.postDetailList(this.buildDetailRequest()).subscribe({
      next: (response: DuplicateDetailListResponse) => {
        this.detailRowData = response.data.data || [];
        this.detailTotalItems = response.data.totalRecords || 0;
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
        ...(this.activeSelection?.userId ? { userId: this.activeSelection.userId } : {})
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
