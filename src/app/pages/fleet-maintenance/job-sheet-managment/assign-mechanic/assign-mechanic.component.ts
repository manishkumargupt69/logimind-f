import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MasterListComponent } from '@/shared/master-list.component';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { ApiClientService } from '@/core/api/api-client.service';
import { UtilityService } from '@/layout/service/utility.service';
import { JOB_SHEET_WORK_ITEMS_ENDPOINTS, MASTER_MECHANIC } from '@/apiEndPoint';
import { environment } from 'src/environment/environment';
import type { ColDef } from 'ag-grid-community';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';

@Component({
  selector: 'app-assign-mechanic',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MasterListComponent,
    LazyDropdownComponent,
    primeNgModules
  ],
  templateUrl: './assign-mechanic.component.html',
  styleUrl: './assign-mechanic.component.scss'
})
export class AssignMechanicComponent implements OnInit {
  private apiClient = inject(ApiClientService);
  private utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  // Work Item Selection
  selectedWorkItemId: string | null = null;
  selectedWorkItemFullData: any = null;
  workItemConfig = {
    endpoint: `${environment.baseUrls.api}${JOB_SHEET_WORK_ITEMS_ENDPOINTS.LIST}`,
    payload: { sortBy: 'createdAt', sortOrder: 'desc', select: {} },
    optionLabel: 'workItem.itemName',
    optionValue: 'workItemId',
    labelField: 'workItem.itemName',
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
  lastPayload: any = { page: 1, limit: 10, sortBy: 'createdAt', sortOrder: 'desc' };
  selectedJobSheets: any[] = [];

  columnDefs: (ColDef & { isDate?: boolean; isDateTime?: boolean })[] = [];

  // Mechanic Assignment Dialog
  showMechanicDialog = false;
  selectedMechanicId: string | null = null;
  selectedMechanicFullData: any = null;
  assignedMechanicsList: any[] = [];

  mechanicDropdownConfig = {
    endpoint: `${environment.baseUrls.api}${MASTER_MECHANIC.GET_ALL}`,
    optionLabel: 'name',
    optionValue: 'id',
    labelField: 'name',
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
            skillLevel: { select: { codeValue: true } }
          }
        }
      },
      filters: {}
    };

    if (this.selectedWorkItemFullData?.workSubGroup?.id) {
      payload.filters["skillMatrix.workSubGroupId"] = this.selectedWorkItemFullData.workSubGroup.id;
    }

    return payload;
  }

  ngOnInit(): void {
    this.columnDefs = [
      { field: 'jobSheet.jobSheetNumber', headerName: this.t('label.jobSheetNumber', 'Job Sheet No.'), sortable: true, filter: true, checkboxSelection: true, headerCheckboxSelection: true },
      { field: 'jobSheet.vehicleNumber', headerName: this.t('label.vehicleNumber', 'Vehicle No.'), sortable: true, filter: true },
      { field: 'workItem.itemName', headerName: this.t('label.workItem', 'Work Item'), sortable: true, filter: true },
      { field: 'lastJobDate', headerName: this.t('label.lastJobDate', 'Last Job Date'), sortable: true, filter: true, isDate: true },
      { field: 'lastJobKmRun', headerName: this.t('label.lastJobKmRun', 'Last Job KM'), sortable: true, filter: true },
      { field: 'dueKm', headerName: this.t('label.dueKm', 'Due KM'), sortable: true, filter: true },
      { field: 'overdueKm', headerName: this.t('label.overdueKm', 'Overdue KM'), sortable: true, filter: true }
    ];
  }

  onWorkItemChange(item: any): void {
    this.selectedWorkItemFullData = item;
    this.selectedWorkItemId = item ? item.workItemId : null;
    if (this.selectedWorkItemId) {
      this.lastPayload.page = 1;
      this.getJobSheets();
    } else {
      this.rowData = [];
      this.totalItems = 0;
      this.selectedJobSheets = [];
    }
  }

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    if (this.selectedWorkItemId) {
      this.getJobSheets();
    }
  }

  getJobSheets(): void {
    const payload = {
      ...this.lastPayload,
      workItemId: this.selectedWorkItemId,
    };

    this.apiClient.post(JOB_SHEET_WORK_ITEMS_ENDPOINTS.JOB_SHEETS, payload).subscribe({
      next: (res: any) => {
        this.rowData = res?.data?.data || [];
        this.totalItems = res?.data?.totalRecords || res?.data?.total || 0;
      },
      error: () => {
        this.utilityService.showError('Failed to load Job Sheets');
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
    this.selectedMechanicId = null;
    this.selectedMechanicFullData = null;
    this.assignedMechanicsList = [];
    this.showMechanicDialog = true;
  }

  onLocalMechanicSelect(mechanic: any): void {
    this.selectedMechanicFullData = mechanic;
    this.selectedMechanicId = mechanic ? mechanic.id : null;
  }

  addMechanicToLocalList(): void {
    if (!this.selectedMechanicId || !this.selectedMechanicFullData) return;

    const alreadyAdded = this.assignedMechanicsList.some(m => m.id === this.selectedMechanicId);
    if (alreadyAdded) {
      this.selectedMechanicId = null;
      this.selectedMechanicFullData = null;
      return;
    }

    this.assignedMechanicsList.push(this.selectedMechanicFullData);
    this.selectedMechanicId = null;
    this.selectedMechanicFullData = null;
  }

  removeMechanicFromLocalList(index: number): void {
    this.assignedMechanicsList.splice(index, 1);
  }

  assignMechanic(): void {
    if (!this.assignedMechanicsList || !this.assignedMechanicsList.length) {
      this.utilityService.showError(this.t('errorMessages.assignAtLeastOneMechanic', 'Please assign at least one Mechanic'));
      return;
    }

    // Construct payload
    const jobSheetIds = this.selectedJobSheets.map(js => js.jobSheetId || js.jobSheet?.id || js.id); // use jobSheetId as primary key from row data
    const mechanics: any[] = [];

    jobSheetIds.forEach(jobSheetId => {
      this.assignedMechanicsList.forEach(m => {
        mechanics.push({
          jobSheetId: jobSheetId,
          mechanicId: m.id,
          name: m.name,
          email: m.email || '',
          phone: m.phone || '',
          mechanicType: m.mechanicType?.codeValue || 'Own',
          workSubGroupId: this.selectedWorkItemFullData?.workSubGroup?.id || m.skillMatrix?.[0]?.workSubGroupId || null,
          workSubGroupName: this.selectedWorkItemFullData?.workSubGroup?.itemWorkSubGroup?.codeValue || 
                            this.selectedWorkItemFullData?.workSubGroup?.description || 
                            m.skillMatrix?.[0]?.workSubGroup?.itemWorkSubGroup?.codeValue || null,
          workItemId: this.selectedWorkItemId
        });
      });
    });

    const payload = {
      jobSheetIds,
      mechanics
    };

    this.apiClient.post(JOB_SHEET_WORK_ITEMS_ENDPOINTS.ASSIGN_MECHANIC, payload).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(this.t('info.mechanicAssignedSuccess', 'Mechanic assigned successfully'));
        this.showMechanicDialog = false;
        this.getJobSheets(); // Refresh the list
        this.selectedJobSheets = [];
      },
      error: () => {
        this.utilityService.showError(this.t('info.mechanicAssignedError', 'Failed to assign Mechanic'));
      }
    });
  }
}
