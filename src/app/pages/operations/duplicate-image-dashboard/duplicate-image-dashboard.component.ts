import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { combineLatest } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DropdownModule } from 'primeng/dropdown';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import {
  DuplicateDashboardFilter,
  DuplicateDashboardUser,
  DuplicateSelection,
  DuplicateViewMode,
  FolderDuplicateGroup,
  OpsFolderEmbeddingRecord,
  SelectOption,
  UserFolderDuplicateGroup
} from './duplicate-image-dashboard.models';
import { DuplicateImageDashboardDataService } from './duplicate-image-dashboard-data.service';
import { DuplicateImageDashboardAnalyticsService } from './duplicate-image-dashboard-analytics.service';

@Component({
  selector: 'app-duplicate-image-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, CardModule, DropdownModule, TableModule, TagModule, ButtonModule],
  templateUrl: './duplicate-image-dashboard.component.html',
  styleUrl: './duplicate-image-dashboard.component.scss'
})
export class DuplicateImageDashboardComponent implements OnInit {
  private readonly dataService = inject(DuplicateImageDashboardDataService);
  private readonly analyticsService = inject(DuplicateImageDashboardAnalyticsService);

  readonly viewModeOptions: { label: string; value: DuplicateViewMode }[] = [
    { label: 'Overall Folder View', value: 'folder' },
    { label: 'User + Folder View', value: 'user-folder' }
  ];

  readonly sourceOptions: SelectOption[] = [
    { label: 'All Sources', value: 'ALL' },
    { label: 'GCS', value: 'GCS' },
    { label: 'AWS', value: 'AWS' }
  ];

  userOptions: SelectOption[] = [];
  folderOptions: SelectOption[] = [];

  viewMode: DuplicateViewMode = 'folder';
  selectedUserId: string | null = null;
  selectedFolderName: string | null = null;
  selectedSource: 'ALL' | 'GCS' | 'AWS' = 'ALL';

  users: DuplicateDashboardUser[] = [];
  allRecords: OpsFolderEmbeddingRecord[] = [];
  filteredRecords: OpsFolderEmbeddingRecord[] = [];

  folderGroups: FolderDuplicateGroup[] = [];
  userFolderGroups: UserFolderDuplicateGroup[] = [];

  detailRows: OpsFolderEmbeddingRecord[] = [];
  activeSelection: DuplicateSelection | null = null;

  isLoading = true;
  isDetailLoading = false;

  ngOnInit(): void {
    combineLatest([
      this.dataService.getUsers(),
      this.dataService.getFolders(),
      this.dataService.getEmbeddings()
    ]).subscribe({
      next: ([users, folders, records]) => {
        this.users = users;
        this.userOptions = users.map((item) => ({ label: item.name, value: item.id }));
        this.folderOptions = folders.map((item) => ({ label: item, value: item }));
        this.allRecords = records;
        this.rebuildDashboard();
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  onFilterChanged(): void {
    this.rebuildDashboard();
  }

  clearFilters(): void {
    this.selectedUserId = null;
    this.selectedFolderName = null;
    this.selectedSource = 'ALL';
    this.rebuildDashboard();
  }

  selectFolderGroup(group: FolderDuplicateGroup): void {
    this.activeSelection = {
      folderName: group.folderName,
      duplicateCount: group.duplicateCount
    };

    this.loadDetails();
  }

  selectUserFolderGroup(userGroup: UserFolderDuplicateGroup, folderGroup: FolderDuplicateGroup): void {
    this.activeSelection = {
      userId: userGroup.userId,
      userName: userGroup.userName,
      folderName: folderGroup.folderName,
      duplicateCount: folderGroup.duplicateCount
    };

    this.loadDetails();
  }

  get totalDuplicateCount(): number {
    if (this.viewMode === 'folder') {
      return this.folderGroups.reduce((acc, item) => acc + item.duplicateCount, 0);
    }

    return this.userFolderGroups.reduce((acc, item) => acc + item.totalDuplicateCount, 0);
  }

  get duplicateClusterCount(): number {
    if (this.viewMode === 'folder') {
      return this.folderGroups.reduce((acc, item) => acc + item.duplicateHashCount, 0);
    }

    return this.userFolderGroups
      .flatMap((item) => item.folders)
      .reduce((acc, item) => acc + item.duplicateHashCount, 0);
  }

  trackFolder(_index: number, item: FolderDuplicateGroup): string {
    return item.folderName;
  }

  trackUser(_index: number, item: UserFolderDuplicateGroup): string {
    return item.userId;
  }

  resolveUserDisplay(userId: string): string {
    const user = this.users.find((item) => item.id === userId);
    if (!user) {
      return userId;
    }

    return `${user.name} (${user.id})`;
  }

  private rebuildDashboard(): void {
    const filter: DuplicateDashboardFilter = {
      clientId: 1001,
      userId: this.selectedUserId,
      folderName: this.selectedFolderName,
      source: this.selectedSource
    };

    this.filteredRecords = this.analyticsService.applyFilters(this.allRecords, filter);
    this.folderGroups = this.analyticsService.buildFolderGroups(this.filteredRecords);
    this.userFolderGroups = this.analyticsService.buildUserFolderGroups(this.filteredRecords, this.users);

    this.activeSelection = null;
    this.detailRows = [];
  }

  private loadDetails(): void {
    if (!this.activeSelection) {
      this.detailRows = [];
      return;
    }

    this.isDetailLoading = true;

    // This is intentionally isolated so it can be replaced by a dedicated detail API call later.
    this.detailRows = this.analyticsService.buildDetails(this.filteredRecords, this.activeSelection);

    this.isDetailLoading = false;
  }
}
