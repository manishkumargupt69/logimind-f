import { Component, ViewEncapsulation, inject, OnDestroy, OnInit, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { Subject } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { ProcurementService } from '../procurement.service';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import {ContractFormComponent} from '../../master/party/customer-contract/contract-form/contract-form.component';
import {MasterFormComponent} from '@/shared/master-form.component';

@Component({
  selector: 'app-approval',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule, DialogModule, ButtonModule, CommonModule, ContractFormComponent,MasterFormComponent],
  templateUrl: './approval.component.html',
  styleUrl: './approval.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ApprovalComponent implements OnInit, OnDestroy {

  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private process_Service = inject(ProcurementService);

  private formEvents = inject(MasterFormEventsService);
  private roleManagementService = inject(RoleManagementService);
  private route = inject(ActivatedRoute);
  private destroy$ = new Subject<void>();

  showAddApproval = true;
  showRejectApproval = true;
  selectedRow: any = null;
  openHyperlinkDialog = false;
  fromPage = '';
  masterType='';
  returnUrl = this.router.url;

  get enableApproval() {
    const selected = this.selectedRow;
    if (Array.isArray(selected)) {
      return selected.length === 1 && selected[0]?.status?.toUpperCase() !== 'REJECTED' && selected[0]?.status?.toUpperCase() !== 'APPROVED';
    } else if (selected) {
      return selected.status?.toUpperCase() !== 'APPROVED' && selected.status?.toUpperCase() !== 'REJECTED';
    }
    return false;
  }
  // Called when row selection changes in master-list
  onSelectionChange(selected: any) {
    this.selectedRow = selected;
  }

  onHyperLinkClicked(row: any) {
    this.selectedRow = row;
    this.openHyperlinkDialog = true;
    if(row.id) {
      this.fromPage=row.documentType?.codeValue || '';
      if(this.fromPage==='CONTRACT'){
        this.masterType='CONTRACT';
      }else if(this.fromPage==='PO'){
        this.selectedRow = {...this.selectedRow, id: this.selectedRow.poId};
        this.masterType='po';
      }else if(this.fromPage==='PR'){
        this.selectedRow = {...this.selectedRow, id: this.selectedRow.prId};
        this.masterType='PR';
      }else if(this.fromPage==='RFQ'){
        this.selectedRow = {...this.selectedRow, id: this.selectedRow.rfqId};
        this.masterType='rfq';
      }else if(this.fromPage==='VENDOR'){
        this.selectedRow = {...this.selectedRow, id: this.selectedRow.vendorId};
        this.masterType='vendor';
      }
    }

  }

  closeDialog(): void {
    this.openHyperlinkDialog = false;
    this.selectedRow = null;
  }

  onAddApproval() {
    let id = '';
    if (Array.isArray(this.selectedRow)) {
      if (this.selectedRow.length !== 1) {
        this.utilityService.openSnackBar('Please select exactly one row to approve.');
        return;
      }
      id = this.selectedRow[0]?.id;
    } else {
      id = this.selectedRow?.id;
    }
    if (!id) {
      this.utilityService.openSnackBar('No row selected for approval.');
      return;
    }
    this.process_Service.approveById(id).subscribe({
      next: (response) => {
        if (response?.status === 'error') {
          this.utilityService.openSnackBar(response?.message || 'Approval failed.');
        } else {
          this.utilityService.openSnackBar(response?.message || 'Approved successfully.');
          this.getData(this.lastPayload);
        }
      },
      error: (err) => {
        const msg = err?.error?.message || 'Approval failed.';
        this.utilityService.openSnackBar(msg);
      }
    });
  }
  onRejectApproval() {
    let id = '';
    if (Array.isArray(this.selectedRow)) {
      if (this.selectedRow.length !== 1) {
        this.utilityService.openSnackBar('Please select exactly one row to reject.');
        return;
      }
      id = this.selectedRow[0]?.id;
    } else {
      id = this.selectedRow?.id;
    }
    if (!id) {
      this.utilityService.openSnackBar('No row selected for reject.');
      return;
    }
    this.process_Service.rejectById(id).subscribe({
      next: (response) => {
        if (response?.status === 'error') {
          this.utilityService.openSnackBar(response?.message);
        } else {
          this.utilityService.openSnackBar(response?.message);
          this.getData(this.lastPayload);
        }
      },
      error: (err) => {
        const msg = err?.error?.message;
        this.utilityService.openSnackBar(msg);
      }
    });
  }

  // Table & Data Properties
  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 15, search: '', sortBy: '', sortOrder: '' };

  // Permission & UI Controls
  showView = false;
  showAdd = false;
  showEdit = false;
  showDelete = false;
  role: any;
  moduleName = '';
  componentName = '';
  columnDefs: any[] = [];

  defaultColDef = {
    resizable: true,
    editable: false,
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

  exportFn = (payload: any) => this.process_Service.getApprovalList(payload);

  ngOnInit(): void {
    // Get module/component context (for role-based permissions)
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
    });
    this.role = JSON.parse(localStorage.getItem('selectedRole') || '{}');
    this.getData(this.lastPayload);
    this.setToolbarPermissions();
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(
      this.moduleName,
      this.componentName
    );
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
  }

  getData(payload: any) {
    payload.filters = payload.filters || {};
    payload.filters.status = 'Pending';
    payload.filters["role.roleId"] = {
      in: [this.role?.roleId]
    };
    const apiPayload = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {}),
      include: {
        department: true,
        documentType: true,
        role: {
          include: {
            role: true
          }
        }
      }
    };

    this.process_Service.getApprovalList(apiPayload).subscribe({
      next: (response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      },
      error: () => {
        this.utilityService.openSnackBar('Error fetching approval data.');
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
