import { MasterListComponent, MasterListEditConfig } from '@/shared/master-list.component';
import { Component, inject, OnInit } from '@angular/core';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ActivatedRoute, Router } from '@angular/router';
import { FleetMaintenanceService } from '../fleet-maintenance.service';
import { ConfirmationService, MessageService } from 'primeng/api';
import { UtilityService } from '@/layout/service/utility.service';
import type { ColDef } from 'ag-grid-community';
import { JobSheetFormService } from './job-sheet-form.service';
import { forkJoin } from 'rxjs';
import { JOB_SHEET_MANAGMENT_ENDPOINTS } from '@/apiEndPoint';
import { ApprovalHistoryConfig } from '@/shared/services/approval-history.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';

@Component({
  selector: 'app-job-sheet-managment',
  standalone: true,
  imports: [MasterListComponent, ConfirmDialogModule, CommonModule, FormsModule, primeNgModules],
  providers: [ConfirmationService, MessageService],
  templateUrl: './job-sheet-managment.component.html',
  styleUrl: './job-sheet-managment.component.scss'
})
export class JobSheetManagmentComponent implements OnInit {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private jobSheetService = inject(JobSheetFormService);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  printConfig = {
    endPoint: JOB_SHEET_MANAGMENT_ENDPOINTS.GET_DETAIL,
    print: true
  }

  readonly tableKey = 'JOB-SHEET';

  readonly editConfig: MasterListEditConfig = {
    apiEndpoint: JOB_SHEET_MANAGMENT_ENDPOINTS.UPDATE,
    httpMethod: 'PUT'
  };

  readonly approvalHistoryConfig: ApprovalHistoryConfig = {
    endpoint: `${JOB_SHEET_MANAGMENT_ENDPOINTS.GET_DETAIL}/:id`,
    payload: { select: { approvals: true } },
    idResolver: (row: any) => row?.id,
  };

  selectedRow: any = null;

  // Operationally Close Modal State
  showCloseDialog = false;
  selectedJobSheetForClose: any = null;
  materials: any[] = [];
  loadingMaterials = false;
  submittingClose = false;

  rowData: any[] = [];
  totalItems = 0;
  lastPayload: any = {
    page: 1, limit: 10, search: '', sortBy: '', sortOrder: '',
    include: {
      status: {
        "select": {
          "codeValue": true,
        }
      }
    }
  };

  columnDefs: (ColDef & { isDate?: boolean; isDateTime?: boolean })[] = []

  ngOnInit(): void {
    this.getData(this.lastPayload);
  }

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  getData(payload: any): void {
    const finalPayload = {
      page: payload.page,
      limit: payload.limit,
      sortBy: payload.sortBy || 'createdAt',
      sortOrder: payload.sortOrder || 'desc',
      search: payload.search,
      filters: payload.filters || undefined,
      include: {
        status: {
          "select": {
            "codeValue": true,
          }
        }
      }
    };

    this.jobSheetService.getJobSheet(finalPayload).subscribe({
      next: (response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      },
      error: () => {
        this.utilityService.showError('Failed to load Job sheet data');
      }
    });
  }

  onAddAction(): void {
    this.router.navigate(['/fleet-maintenance/job-sheet/job-sheet-form'], {
      info: {
        initialValue: {},
        returnUrl: this.router.url
      }
    } as any);
  }

  onEditAction(item: any): void {
    if (!item) return;
    const selected = Array.isArray(item) ? item[0] : item;
    if (!selected || !selected.id) return;
    const statusObj = selected.status;
    let statusStr = '';
    if (typeof statusObj === 'string') statusStr = statusObj;
    else if (statusObj?.codeValue) statusStr = statusObj.codeValue;
    else if (statusObj?.nameCode) statusStr = statusObj.nameCode;
    else if (statusObj?.name) statusStr = statusObj.name;
    else if (selected.statusName) statusStr = selected.statusName;
    else if (selected.approvalStatus) statusStr = selected.approvalStatus;
    statusStr = statusStr.toString().trim().toLowerCase();

    const isEditable = !statusStr || statusStr === 'draft' || statusStr === 'rejected';

    this.router.navigate(['/fleet-maintenance/job-sheet/job-sheet-form'], {
      info: {
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: !isEditable
      }
    } as any);
  }

  onViewAction(item: any): void {
    if (!item) return;
    const selected = Array.isArray(item) ? item[0] : item;
    if (!selected || !selected.id) return;
    this.router.navigate(['/fleet-maintenance/job-sheet/job-sheet-form'], {
      info: {
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
      }
    } as any);
  }

  onDeleteAction(item: any): void {
    if (!item) return;
    const selected = Array.isArray(item) ? item : [item];
    const ids = selected.map(i => typeof i === 'string' ? i : i?.id).filter(Boolean);
    if (ids.length === 0) return;

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${ids.length} Job sheet record(s)?`,
      header: 'Confirm Deletion',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        const deleteRequests = ids.map(id => this.jobSheetService.deleteJobSheet(id));
        forkJoin(deleteRequests).subscribe({
          next: () => {
            this.utilityService.showSuccess('Job sheet deleted successfully');
            this.getData(this.lastPayload);
          },
          error: () => {
            this.utilityService.showError('Failed to delete job sheet');
          }
        });
      }
    });
  }

  get isSingleRowSelected(): boolean {
    if (!this.selectedRow) return false;
    if (Array.isArray(this.selectedRow)) return this.selectedRow.length === 1;
    return true;
  }

  onOperationallyClose(item: any): void {
    const selected = Array.isArray(item) ? item[0] : item;
    if (!selected || !selected.id) return;

    this.selectedJobSheetForClose = selected;
    this.showCloseDialog = true;
    this.loadingMaterials = true;
    this.materials = [];

    this.jobSheetService.getJobSheetDetail(selected.id).subscribe({
      next: (res: any) => {
        this.loadingMaterials = false;
        const detail = res?.data?.data || res?.data || res || {};
        const materialsList = detail.materialRequirements || detail.materials || [];
        this.materials = materialsList.map((m: any) => {
          let resolvedUomName = m.uomName || '';
          if (!resolvedUomName && m.uom) {
            resolvedUomName = typeof m.uom === 'object'
              ? (m.uom.codeValue || m.uom.id || '')
              : String(m.uom);
          }
          if (!resolvedUomName && m.item?.uom) {
            resolvedUomName = typeof m.item.uom === 'object'
              ? (m.item.uom.codeValue || m.item.uom.id || '')
              : String(m.item.uom);
          }

          const itemNameVal = m.itemName || m.item?.nameCode || m.item?.itemName || '';
          const itemCodeVal = m.itemCode || m.item?.itemCode || m.itemId || null;

          return {
            id: m.id,
            itemName: itemNameVal,
            itemCode: itemCodeVal,
            uomName: resolvedUomName,
            requiredQty: m.requiredQty ?? 0,
            issuedQty: m.issuedQty ?? 0,
            consumedQty: m.consumedQty ?? m.issuedQty ?? m.requiredQty ?? 0
          };
        });
      },
      error: () => {
        this.loadingMaterials = false;
        this.utilityService.showError(this.t('errorMessages.failedToLoadDetails', 'Failed to load details'));
      }
    });
  }

  submitOperationallyClose(): void {
    const invalidMat = this.materials.find(m => m.consumedQty === null || m.consumedQty === undefined || m.consumedQty < 0);
    if (invalidMat) {
      this.utilityService.showError(this.t('errorMessages.consumedQtyNonNegative', 'Consumed quantity must be greater than or equal to 0'));
      return;
    }

    const payload = {
      materials: this.materials.map(m => ({
        materialRequestId: m.id,
        consumedQty: m.consumedQty
      }))
    };

    const id = this.selectedJobSheetForClose.id;
    this.submittingClose = true;

    this.jobSheetService.closeJobSheet(id, payload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('info.jobSheetClosedOperationally', 'Job Sheet operationally closed successfully.'));
        this.showCloseDialog = false;
        this.submittingClose = false;
        this.getData(this.lastPayload);
      },
      error: () => {
        this.submittingClose = false;
        this.utilityService.showError(this.t('errorMessages.failedToCloseJobSheet', 'Failed to close Job Sheet.'));
      }
    });
  }

  onCloseDialogHide(): void {
    this.selectedJobSheetForClose = null;
    this.materials = [];
  }
}
