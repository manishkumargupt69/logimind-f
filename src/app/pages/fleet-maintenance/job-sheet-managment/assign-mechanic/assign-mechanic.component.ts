import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TabViewModule } from 'primeng/tabview';
import { forkJoin } from 'rxjs';
import { MasterListComponent } from '@/shared/master-list.component';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { LazyMultiselectDropdownComponent } from '@/shared/lazy-multiselect-dropdown/lazy-multiselect-dropdown.component';
import { ApiClientService } from '@/core/api/api-client.service';
import { UtilityService } from '@/layout/service/utility.service';
import { JOB_SHEET_WORK_ITEMS_ENDPOINTS, MASTER_MECHANIC, ITEM_WORK_SUB_GROUP, ITEM_SEARCH_ENDPOINTS } from '@/apiEndPoint';
import type { ColDef } from 'ag-grid-community';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';

@Component({
  selector: 'app-assign-mechanic',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TabViewModule,
    MasterListComponent,
    LazyDropdownComponent,
    LazyMultiselectDropdownComponent,
    primeNgModules
  ],
  templateUrl: './assign-mechanic.component.html',
  styleUrl: './assign-mechanic.component.scss'
})
export class AssignMechanicComponent implements OnInit {
  private apiClient = inject(ApiClientService);
  private utilityService = inject(UtilityService);
  private cdr = inject(ChangeDetectorRef);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  // Tab State
  activeTabIndex = 0;
  get activeTab(): 'assign' | 'reassign' {
    return this.activeTabIndex === 1 ? 'reassign' : 'assign';
  }

  get actionButtonLabel(): string {
    return this.activeTab === 'reassign'
      ? this.t('buttons.reassignMechanic', 'Reassign Mechanic')
      : this.t('buttons.assignMechanic', 'Assign Mechanic');
  }

  get actionButtonIcon(): string {
    return this.activeTab === 'reassign' ? 'pi pi-user-edit' : 'pi pi-user-plus';
  }

  get dialogHeaderLabel(): string {
    return this.activeTab === 'reassign'
      ? this.t('dialogs.reassignMechanic', 'Reassign Mechanic')
      : this.t('dialogs.assignMechanic', 'Assign Mechanic');
  }

  // Tab-Specific Work Item Selections
  selectedAssignWorkItemId: string | null = null;
  selectedAssignWorkItemFullData: any = null;

  selectedReassignWorkItemId: string | null = null;
  selectedReassignWorkItemFullData: any = null;

  get selectedWorkItemId(): string | null {
    return this.activeTab === 'reassign' ? this.selectedReassignWorkItemId : this.selectedAssignWorkItemId;
  }

  get selectedWorkItemFullData(): any {
    return this.activeTab === 'reassign' ? this.selectedReassignWorkItemFullData : this.selectedAssignWorkItemFullData;
  }

  // Work Item Dropdown Config for Assign Tab (Tab 1)
  assignWorkItemConfig = {
    endpoint: JOB_SHEET_WORK_ITEMS_ENDPOINTS.LIST,
    payload: {
      limit: 100, sortBy: 'createdAt', sortOrder: 'desc', select: {}
    },
    optionLabel: 'workItem.itemName',
    optionValue: 'workItemId',
    labelField: 'workItem.itemName',
    placeholder: 'Select Work Item'
  };

  // Work Item Dropdown Config for Reassign Tab (Tab 2)
  reassignWorkItemConfig = {
    endpoint: ITEM_SEARCH_ENDPOINTS.GET_ALL,
    payload: {
      page: 1,
      limit: 10,
      sortBy: 'nameCode',
      sortOrder: 'asc',
      select: {
        id: true,
        nameCode: true,
        itemName: true,
        itemCode: true,
        workSubGroupId: true
      },
      filters: {
        workSubGroupId: {
          not: null
        }
      }
    },
    optionLabel: 'nameCode',
    optionValue: 'id',
    labelField: 'nameCode',
    placeholder: 'Select Work Item'
  };

  // Common Grid Settings
  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  // State
  rowData: any[] = [];
  totalItems = 0;
  lastPayload: any = { page: 1, limit: 100, sortBy: 'createdAt', sortOrder: 'desc' };
  selectedJobSheets: any[] = [];

  columnDefs: (ColDef & { isDate?: boolean; isDateTime?: boolean })[] = [];

  // Mechanic Assignment & Reassignment Dialog
  showMechanicDialog = false;

  // Assign Tab State (Multi)
  selectedMechanicIds: any[] = [];
  selectedMechanicsFullData: any[] = [];

  // Reassign Tab State (Single)
  selectedMechanicId: string | null = null;
  selectedMechanicFullData: any = null;

  reassignReason = '';

  mechanicDropdownConfig = {
    endpoint: MASTER_MECHANIC.GET_ALL,
    optionLabel: 'name',
    optionValue: 'id',
    labelField: 'name',
  };

  mechanicResponseTransform = (res: any) => {
    const data = res?.data?.data || [];
    const targetSubGroupId = this.selectedWorkItemFullData?.workSubGroupId ||
      this.selectedWorkItemFullData?.workSubGroup?.id ||
      this.selectedWorkItemFullData?.itemWorkGroupMasterId;

    return data.map((item: any) => {
      const matchSkill = (item.skillMatrix || []).find((s: any) =>
        (targetSubGroupId && (
          s.workSubGroupId === targetSubGroupId ||
          s.workSubGroup?.itemWorkSubGroupId === targetSubGroupId ||
          s.workSubGroup?.id === targetSubGroupId
        ))
      ) || item.skillMatrix?.[0];

      const skillLevel = matchSkill?.skillLevel?.codeValue || (typeof matchSkill?.skillLevel === 'string' ? matchSkill?.skillLevel : '') || '';
      const baseName = item.name || item.nameCode || 'Unknown';
      const displayName = skillLevel ? `${baseName} (${skillLevel})` : baseName;

      return {
        ...item,
        name: displayName,
        rawName: baseName,
        skillLevel: skillLevel,
        fromDate: matchSkill?.fromDate || null,
        toDate: matchSkill?.toDate || null
      };
    });
  };

  get mechanicDropdownPayload(): any {
    const payload: any = {
      sortBy: "createdAt",
      sortOrder: "desc",
      include: {
        mechanicType: { select: { codeValue: true } },
        skillMatrix: {
          select: {
            workSubGroupId: true,
            workSubGroup: {
              select: {
                itemWorkSubGroupId: true,
                itemWorkSubGroup: { select: { codeValue: true } }
              }
            },
            skillLevel: { select: { codeValue: true } },
            "fromDate": true,
            "toDate": true
          }
        }
      },
      filters: {}
    };

    const targetSubGroupId = this.selectedWorkItemFullData?.workSubGroupId ||
      this.selectedWorkItemFullData?.workSubGroup?.id ||
      this.selectedWorkItemFullData?.itemWorkGroupMasterId;

    if (targetSubGroupId) {
      payload.filters["skillMatrix.workSubGroupId"] = targetSubGroupId;
    }

    return payload;
  }

  ngOnInit(): void {
  }

  onTabChange(event: any): void {
    const index = typeof event === 'number' ? event : (event?.index ?? 0);
    this.activeTabIndex = index;
    this.selectedJobSheets = [];
    this.lastPayload.page = 1;
    this.cdr.markForCheck();
    if (this.selectedWorkItemId) {
      this.getJobSheets();
    } else {
      this.rowData = [];
      this.totalItems = 0;
    }
  }

  onWorkItemChange(item: any): void {
    const extractedId = item ? (item.workItemId || item.id) : null;
    if (this.activeTab === 'reassign') {
      this.selectedReassignWorkItemFullData = item;
      this.selectedReassignWorkItemId = extractedId;
    } else {
      this.selectedAssignWorkItemFullData = item;
      this.selectedAssignWorkItemId = extractedId;
    }

    this.selectedJobSheets = [];
    if (extractedId) {
      this.lastPayload.page = 1;
      this.getJobSheets();
    } else {
      this.rowData = [];
      this.totalItems = 0;
    }
    this.cdr.markForCheck();
  }

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    if (this.selectedWorkItemId) {
      this.getJobSheets();
    }
  }

  getJobSheets(): void {
    const payload: any = {
      ...this.lastPayload,
      workItemId: this.selectedWorkItemId
    };

    if (this.activeTab === 'reassign') {
      payload.include = {
        mechanic: {
          select: {
            name: true,
            email: true,
            phone: true
          }
        },
        jobSheet: {
          select: {
            jobSheetNumber: true,
            locationName: true,
            vehicleNumber: true
          }
        },
        workItem: {
          select: {
            nameCode: true,
            itemName: true
          }
        },
        workSubGroup: {
          select: {
            itemWorkSubGroup: {
              select: {
                codeValue: true
              }
            }
          }
        }
      };
    }

    const endpoint = this.activeTab === 'reassign'
      ? JOB_SHEET_WORK_ITEMS_ENDPOINTS.JOB_SHEETS_REASSIGN_MECHANIC
      : JOB_SHEET_WORK_ITEMS_ENDPOINTS.JOB_SHEETS;

    this.apiClient.post(endpoint, payload).subscribe({
      next: (res: any) => {
        this.rowData = res?.data?.data || res?.data || [];
        this.totalItems = res?.data?.totalRecords || res?.data?.total || 0;
        this.cdr.markForCheck();
      },
      error: () => {
        this.utilityService.showError(this.t('errorMessages.failedToLoadJobSheets', 'Failed to load Job Sheets'));
        this.cdr.markForCheck();
      }
    });
  }

  onSelectionChange(selected: any): void {
    this.selectedJobSheets = Array.isArray(selected) ? selected : (selected ? [selected] : []);
  }

  openAssignDialog(): void {
    if (!this.selectedJobSheets || !this.selectedJobSheets.length) {
      this.utilityService.showError(this.t('errorMessages.selectAtLeastOneJobSheet', 'Please select at least one Job Sheet'));
      return;
    }

    // Reset selections based on tab
    this.selectedMechanicIds = [];
    this.selectedMechanicsFullData = [];
    this.selectedMechanicId = null;
    this.selectedMechanicFullData = null;
    this.reassignReason = '';
    this.showMechanicDialog = true;
  }

  onLocalMechanicSelect(mechanicData: any): void {
    if (this.activeTab === 'assign') {
      // Multi-select for Assign
      this.selectedMechanicsFullData = mechanicData || [];
      this.selectedMechanicIds = (mechanicData || []).map((m: any) => m.id);
    } else {
      // Single-select for Reassign
      this.selectedMechanicFullData = mechanicData;
      this.selectedMechanicId = mechanicData ? mechanicData.id : null;
    }
  }

  assignMechanic(): void {
    if (!this.selectedMechanicIds || !this.selectedMechanicIds.length || !this.selectedMechanicsFullData.length) {
      this.utilityService.showError(this.t('errorMessages.selectMechanicToAssign', 'Please select a mechanic to assign'));
      return;
    }

    if (!this.selectedJobSheets || !this.selectedJobSheets.length) {
      this.utilityService.showError(this.t('errorMessages.selectAtLeastOneJobSheet', 'Please select at least one Job Sheet'));
      return;
    }

    const jobSheetIds = this.selectedJobSheets.map(js => js.jobSheetId || js.jobSheet?.id || js.id);
    const mechanics = this.selectedMechanicsFullData.map(m => ({
      mechanicId: m.id,
      name: m.rawName || m.name || '',
      email: m.email || '',
      phone: m.phone || '',
      mechanicType: m.mechanicType?.codeValue || 'Own',
      workSubGroupId: this.selectedWorkItemFullData?.workSubGroupId ||
        this.selectedWorkItemFullData?.workSubGroup?.id ||
        m.skillMatrix?.[0]?.workSubGroupId || null,
      workSubGroupName: this.selectedWorkItemFullData?.workSubGroup?.itemWorkSubGroup?.codeValue ||
        this.selectedWorkItemFullData?.workSubGroup?.description ||
        m.skillMatrix?.[0]?.workSubGroup?.itemWorkSubGroup?.codeValue || null,
      workItemId: this.selectedWorkItemId
    }));

    const payload = {
      jobSheetIds,
      mechanics
    };

    this.apiClient.post(JOB_SHEET_WORK_ITEMS_ENDPOINTS.ASSIGN_MECHANIC, payload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('info.mechanicAssignedSuccess', 'Mechanic assigned successfully'));
        this.showMechanicDialog = false;
        this.getJobSheets();
        this.selectedJobSheets = [];
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message || this.t('info.mechanicAssignedError', 'Failed to assign Mechanic'));
      }
    });
  }

  reassignMechanic(): void {
    if (!this.selectedMechanicId || !this.selectedMechanicFullData) {
      this.utilityService.showError(this.t('errorMessages.selectMechanicToReassign', 'Please select a new mechanic to reassign'));
      return;
    }

    if (!this.selectedJobSheets || !this.selectedJobSheets.length) {
      this.utilityService.showError(this.t('errorMessages.selectAtLeastOneJobSheet', 'Please select at least one Job Sheet'));
      return;
    }

    const reassignRequests = this.selectedJobSheets.map(js => {
      const assignmentId = js.assignmentId || js.id || js.jobSheetMechanicId || js.jobSheetId;
      const payload = {
        assignmentId,
        newMechanic: {
          mechanicId: this.selectedMechanicFullData.id,
          mechanicType: this.selectedMechanicFullData.mechanicType?.codeValue || 'Internal',
          name: this.selectedMechanicFullData.rawName || this.selectedMechanicFullData.name || '',
          email: this.selectedMechanicFullData.email || '',
          phone: this.selectedMechanicFullData.phone || '',
          workSubGroupId: this.selectedWorkItemFullData?.workSubGroupId ||
            this.selectedWorkItemFullData?.workSubGroup?.id ||
            this.selectedMechanicFullData.skillMatrix?.[0]?.workSubGroupId || null
        },
        reason: this.reassignReason || ''
      };
      return this.apiClient.post(JOB_SHEET_WORK_ITEMS_ENDPOINTS.REASSIGN_MECHANIC, payload);
    });

    forkJoin(reassignRequests).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('info.mechanicReassignedSuccess', 'Mechanic reassigned successfully'));
        this.showMechanicDialog = false;
        this.getJobSheets();
        this.selectedJobSheets = [];
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message || this.t('info.mechanicReassignedError', 'Failed to reassign Mechanic'));
      }
    });
  }
}
