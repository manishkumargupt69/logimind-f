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
import { JOB_SHEET_WORK_ITEMS_ENDPOINTS, MASTER_MECHANIC, ITEM_WORK_SUB_GROUP, ITEM_SEARCH_ENDPOINTS, JOB_SHEET_MANAGMENT_ENDPOINTS } from '@/apiEndPoint';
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

  // Add Mechanic Dialog State
  showAddMechanicDialog = false;
  selectedAddJobSheetId: string | null = null;
  selectedAddJobSheetAssignmentId: string | null = null;
  selectedAddJobSheetData: any = null;
  selectedAddMechanicIds: any[] = [];
  selectedAddMechanicsFullData: any[] = [];
  addMechanicReason = '';

  jobSheetDropdownConfig = {
    endpoint: JOB_SHEET_MANAGMENT_ENDPOINTS.GET_ALL,
    optionLabel: 'displayName',
    optionValue: 'id',
    labelField: 'jobSheetNumber',
  };

  get jobSheetDropdownPayload(): any {
    const filters: any = {
      status: {
        codeValue: {
          not: "Operationally Closed"
        }
      }
    };

    const workItemId = this.selectedWorkItemId || this.selectedWorkItemFullData?.workItemId || this.selectedWorkItemFullData?.id;
    if (workItemId) {
      filters.preventiveMaintenances = {
        some: {
          workItemId: workItemId
        }
      };
    }

    return {
      sortBy: 'jobSheetNumber',
      sortOrder: 'asc',
      filters,
      select: {
        jobSheetNumber: true,
        id: true,
        status: { select: { codeValue: true } },
        vehicle: { select: { vehicleNumber: true } }
      }
    };
  }

  jobSheetResponseTransform = (res: any) => {
    const data = res?.data?.data || res?.data || [];
    return data.map((item: any) => {
      const vehicleNum = item.vehicle?.vehicleNumber || item.vehicleNumber;
      const vehicleSuffix = vehicleNum ? ` (${vehicleNum})` : '';
      const num = item.jobSheetNumber || item.id;
      return {
        ...item,
        displayName: `${num}${vehicleSuffix}`
      };
    });
  };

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

  get selectedWorkItemDisplayName(): string {
    if (!this.selectedWorkItemFullData) {
      return this.selectedWorkItemId || '';
    }
    const data = this.selectedWorkItemFullData;
    return data.nameCode || data.itemName || data.workItem?.itemName || data.itemCode || this.selectedWorkItemId || '';
  }

  openAddMechanicDialog(row?: any): void {
    if (!this.selectedWorkItemId) {
      this.utilityService.showError(this.t('errorMessages.selectWorkItemFirst', 'Please select a Work Item first'));
      return;
    }

    const targetRow = row || (this.selectedJobSheets && this.selectedJobSheets.length ? this.selectedJobSheets[0] : null);
    if (targetRow) {
      const jsId = targetRow.jobSheetId || targetRow.jobSheet?.id || targetRow.id;
      const jsNumber = targetRow.jobSheet?.jobSheetNumber || targetRow.jobSheetNumber || 'Job Sheet';
      const vehicle = targetRow.jobSheet?.vehicleNumber ? ` (${targetRow.jobSheet.vehicleNumber})` : '';
      this.selectedAddJobSheetId = jsId;
      this.selectedAddJobSheetAssignmentId = targetRow.assignmentId || targetRow.id || targetRow.jobSheetMechanicId || targetRow.jobSheetId;
      this.selectedAddJobSheetData = {
        ...targetRow,
        id: jsId,
        jobSheetNumber: jsNumber,
        displayName: `${jsNumber}${vehicle}`,
        assignmentId: this.selectedAddJobSheetAssignmentId
      };
    } else {
      this.selectedAddJobSheetId = null;
      this.selectedAddJobSheetAssignmentId = null;
      this.selectedAddJobSheetData = null;
    }

    this.selectedAddMechanicIds = [];
    this.selectedAddMechanicsFullData = [];
    this.addMechanicReason = '';
    this.showAddMechanicDialog = true;
    this.cdr.markForCheck();
  }

  onAddJobSheetSelect(jobSheetData: any): void {
    this.selectedAddJobSheetData = jobSheetData;
    this.selectedAddJobSheetId = jobSheetData ? (jobSheetData.id || jobSheetData.jobSheetId) : null;
    this.selectedAddJobSheetAssignmentId = jobSheetData ? (jobSheetData.assignmentId || jobSheetData.jobSheetMechanicId || jobSheetData.id) : null;
    this.cdr.markForCheck();
  }

  onAddMechanicSelect(mechanicData: any): void {
    this.selectedAddMechanicsFullData = Array.isArray(mechanicData) ? mechanicData : (mechanicData ? [mechanicData] : []);
    this.selectedAddMechanicIds = this.selectedAddMechanicsFullData.map((m: any) => m.id);
    this.cdr.markForCheck();
  }

  addMechanic(): void {
    const jobSheetId = this.selectedAddJobSheetId || this.selectedAddJobSheetData?.id || this.selectedAddJobSheetData?.jobSheetId;
    if (!jobSheetId && !this.selectedAddJobSheetAssignmentId) {
      this.utilityService.showError(this.t('errorMessages.selectJobSheet', 'Please select a Job Sheet'));
      return;
    }

    if (!this.selectedAddMechanicIds || !this.selectedAddMechanicIds.length || !this.selectedAddMechanicsFullData.length) {
      this.utilityService.showError(this.t('errorMessages.selectMechanicToAdd', 'Please select a mechanic to add'));
      return;
    }

    const matchedRow = (this.rowData || []).find((r: any) =>
      (r.jobSheetId === jobSheetId) || (r.jobSheet?.id === jobSheetId) || (r.id === jobSheetId)
    );
    const assignmentId = matchedRow?.assignmentId ||
      matchedRow?.id ||
      matchedRow?.jobSheetMechanicId ||
      this.selectedAddJobSheetAssignmentId ||
      this.selectedAddJobSheetData?.assignmentId ||
      this.selectedAddJobSheetData?.jobSheetMechanicId ||
      this.selectedAddJobSheetData?.id ||
      jobSheetId;

    const requests = this.selectedAddMechanicsFullData.map(mechanic => {
      const targetWorkSubGroupId = matchedRow?.workSubGroupId ||
        matchedRow?.workSubGroup?.id ||
        this.selectedAddJobSheetData?.workSubGroupId ||
        this.selectedAddJobSheetData?.workSubGroup?.id ||
        this.selectedWorkItemFullData?.workSubGroupId ||
        this.selectedWorkItemFullData?.workSubGroup?.id ||
        mechanic.skillMatrix?.[0]?.workSubGroupId || null;

      const payload = {
        assignmentId: assignmentId,
        newMechanic: {
          mechanicId: mechanic.id,
          mechanicType: mechanic.mechanicType?.codeValue || 'Internal',
          name: mechanic.rawName || mechanic.name || '',
          email: mechanic.email || '',
          phone: mechanic.phone || '',
          workSubGroupId: targetWorkSubGroupId
        },
        reason: this.addMechanicReason || '',
        isAdd: true,
        isMechanicAdd: true
      };

      return this.apiClient.post(JOB_SHEET_WORK_ITEMS_ENDPOINTS.REASSIGN_MECHANIC, payload);
    });

    forkJoin(requests).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('info.mechanicAddedSuccess', 'Mechanic added successfully'));
        this.showAddMechanicDialog = false;
        this.getJobSheets();
        this.selectedJobSheets = [];
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message || this.t('info.mechanicAddedError', 'Failed to add Mechanic'));
        this.cdr.markForCheck();
      }
    });
  }
}
