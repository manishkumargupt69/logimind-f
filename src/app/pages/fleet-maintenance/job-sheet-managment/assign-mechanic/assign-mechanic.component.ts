import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MasterListComponent } from '@/shared/master-list.component';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { ApiClientService } from '@/core/api/api-client.service';
import { UtilityService } from '@/layout/service/utility.service';
import { JOB_SHEET_WORK_ITEMS_ENDPOINTS, MASTER_MECHANIC } from '@/apiEndPoint';
import { environment } from 'src/environment/environment';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import type { ColDef } from 'ag-grid-community';
import { TableModule } from 'primeng/table';

@Component({
  selector: 'app-assign-mechanic',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MasterListComponent,
    LazyDropdownComponent,
    DialogModule,
    ButtonModule,
    TableModule
  ],
  templateUrl: './assign-mechanic.component.html',
  styleUrl: './assign-mechanic.component.scss'
})
export class AssignMechanicComponent implements OnInit {
  private apiClient = inject(ApiClientService);
  private utilityService = inject(UtilityService);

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

  columnDefs: (ColDef & { isDate?: boolean; isDateTime?: boolean })[] = [
    { field: 'jobSheet.jobSheetNumber', headerName: 'Job Sheet No.', sortable: true, filter: true },
    { field: 'jobSheet.vehicleNumber', headerName: 'Vehicle No.', sortable: true, filter: true },
    { field: 'workItem.itemName', headerName: 'Work Item', sortable: true, filter: true },
    { field: 'lastJobDate', headerName: 'Last Job Date', sortable: true, filter: true, isDate: true },
    { field: 'lastJobKmRun', headerName: 'Last Job KM', sortable: true, filter: true },
    { field: 'dueKm', headerName: 'Due KM', sortable: true, filter: true },
    { field: 'overdueKm', headerName: 'Overdue KM', sortable: true, filter: true }
  ];

  // Mechanic Assignment Dialog
  showMechanicDialog = false;
  mechanicsList: any[] = [];
  selectedMechanics: any[] = [];

  ngOnInit(): void { }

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
      // select: { id: true, jobSheetNumber: true, vehicle: true, status: true, createdAt: true }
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

  onSelectionChange(selected: any[]): void {
    this.selectedJobSheets = selected;
  }

  openAssignDialog(): void {
    if (!this.selectedJobSheets || !this.selectedJobSheets.length) {
      this.utilityService.showError('Please select at least one Job Sheet');
      return;
    }
    this.selectedMechanics = [];
    this.fetchMechanics();
  }

  fetchMechanics(): void {
    const payload = {
      page: 1,
      limit: 100,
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
      filters: {} as any
    };

    if (this.selectedWorkItemFullData?.workSubGroup?.id) {
      payload.filters["skillMatrix.workSubGroupId"] = this.selectedWorkItemFullData.workSubGroup.id;
    }

    this.apiClient.post(MASTER_MECHANIC.GET_ALL, payload).subscribe({
      next: (res: any) => {
        this.mechanicsList = res?.data?.data || [];
        this.showMechanicDialog = true;
      },
      error: () => {
        this.utilityService.showError('Failed to load Mechanics');
      }
    });
  }

  assignMechanic(): void {
    if (!this.selectedMechanics || !this.selectedMechanics.length) {
      this.utilityService.showError('Please select at least one Mechanic');
      return;
    }

    // Construct payload
    const jobSheetIds = this.selectedJobSheets.map(js => js.id || js.jobSheetId || js.jobSheet?.id); // jobSheets api returns jobSheet objects
    const mechanics = this.selectedMechanics.map(m => ({
      mechanicId: m.id,
      mechanicType: m.mechanicType?.codeValue || 'Internal',
      name: m.name,
      workSubGroupId: m.skillMatrix?.[0]?.workSubGroupId || null,
      workItemId: this.selectedWorkItemId
    }));

    const payload = {
      jobSheetIds,
      mechanics
    };

    this.apiClient.post(JOB_SHEET_WORK_ITEMS_ENDPOINTS.ASSIGN_MECHANIC, payload).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess('Mechanic assigned successfully');
        this.showMechanicDialog = false;
        this.getJobSheets(); // Refresh the list
        this.selectedJobSheets = [];
      },
      error: () => {
        this.utilityService.showError('Failed to assign Mechanic');
      }
    });
  }
}
