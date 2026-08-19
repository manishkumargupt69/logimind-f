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
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { QuickFilterComponent, QuickFilterOption } from '@/shared/components/quick-filter/quick-filter.component';
import { ListStateService } from '@/shared/services/list-state.service';

interface InfoMechanic { index: number; name: string; workItem: string; status: string; startDate: string | Date | null; endDate: string | Date | null; }
interface InfoMaterial { index: number; itemName: string; issuedQty: number; consumedQty: number; approvedQty: number; status: string; }

@Component({
  selector: 'app-job-sheet-managment',
  standalone: true,
  imports: [MasterListComponent, ConfirmDialogModule, CommonModule, FormsModule, primeNgModules, SortableFilterTableComponent, QuickFilterComponent],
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
  private listStateService = inject(ListStateService);
  private translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private readonly FILTER_STATE_KEY = 'JOB-SHEET::status-filter';

  printConfig = {
    endPoint: JOB_SHEET_MANAGMENT_ENDPOINTS.GET_DETAIL,
    print: true
  };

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

  // ── Quick Filter State ─────────────────────────────────────────────────────
  activeStatusFilter: string | null = null;
  statusFilterOptions: QuickFilterOption[] = [{ label: 'All', value: null }];

  // ── Operationally Close Modal State ────────────────────────────────────────
  showCloseDialog = false;
  selectedJobSheetForClose: any = null;
  materials: any[] = [];
  loadingMaterials = false;
  submittingClose = false;

  // ── Cancel Job Sheet Modal State ───────────────────────────────────────────
  showCancelDialog = false;
  selectedJobSheetForCancel: any = null;
  cancelRemarks = '';
  cancelRemarksSubmitted = false;
  isCancellingJobSheet = false;

  // ── Job Sheet Info Dialog State ────────────────────────────────────────────
  showInfoDialog = false;
  loadingInfo = false;
  infoMechanicViewMode: 'table' | 'card' = 'table';

  infoJobSheet: {
    jobSheetNumber: string;
    vehicleNumber: string;
    mechanics: { name: string; workItem: string; status: string; startDate: string | Date | null; endDate: string | Date | null; }[];
    materials: { itemName: string; issuedQty: number; consumedQty: number; approvedQty: number; status: string }[];
  } | null = null;

  get mechanicTableColumns(): SortableFilterColumn[] {
    return [
      { key: 'index', header: '#', sortable: false, filterable: false, align: 'center', minWidth: '48px' },
      { key: 'name', header: this.t('label.mechanicName', 'Mechanic Name'), sortable: true, filterable: true },
      { key: 'workItem', header: this.t('label.assignedWorkItem', 'Assigned Work List / Work Item'), sortable: true, filterable: true },
      { key: 'status', header: this.t('label.workStatus', 'Work Status'), sortable: true, filterable: true, align: 'center' },
      { key: 'startDate', header: this.t('label.startDate', 'Start Date'), sortable: true, filterable: true, align: 'center' },
      { key: 'endDate', header: this.t('label.endDate', 'End Date'), sortable: true, filterable: true, align: 'center' },
    ];
  }

  get materialTableColumns(): SortableFilterColumn[] {
    return [
      { key: 'index', header: '#', sortable: false, filterable: false, align: 'center', minWidth: '48px' },
      { key: 'itemName', header: this.t('label.itemName', 'Item Name'), sortable: true, filterable: true },
      { key: 'issuedQty', header: this.t('label.issuedQty', 'Issued Qty'), sortable: true, filterable: false, align: 'center' },
      { key: 'consumedQty', header: this.t('label.consumedQty', 'Consumed Qty'), sortable: true, filterable: false, align: 'center' },
      { key: 'approvedQty', header: this.t('label.approvedQty', 'Approved Qty'), sortable: true, filterable: false, align: 'center' },
      { key: 'status', header: this.t('label.status', 'Status'), sortable: true, filterable: true, align: 'center' },
    ];
  }

  // ── Table State ────────────────────────────────────────────────────────────
  rowData: any[] = [];
  totalItems = 0;
  lastPayload: any = {
    page: 1, limit: 20, search: '', sortBy: '', sortOrder: '',
    include: {
      status: {
        "select": {
          "codeValue": true,
        }
      }
    }
  };

  columnDefs: (ColDef & { isDate?: boolean; isDateTime?: boolean })[] = [];

  ngOnInit(): void {
    const savedFilter = this.listStateService.getExtra(this.FILTER_STATE_KEY);
    if (savedFilter) {
      this.activeStatusFilter = savedFilter.activeStatusFilter ?? null;
      if (savedFilter.statusFilterOptions?.length > 1) {
        this.statusFilterOptions = savedFilter.statusFilterOptions;
      }
    }
    this.getData(this.lastPayload);
  }

  private buildFilterOptionsFromStatusSummary(byStatus: any[], totalCount: number): void {
    const allLabel = this.t('label.all', 'All');
    this.statusFilterOptions = [
      { label: `${allLabel} (${totalCount})`, value: null },
      ...byStatus.map((s: any) => ({
        label: `${s.statusName} (${s.count})`,
        value: s.statusId
      }))
    ];
  }

  onStatusFilterChange(statusId: string | null): void {
    this.activeStatusFilter = statusId;
    this.lastPayload = { ...this.lastPayload, page: 1 };
    this.listStateService.saveExtra(this.FILTER_STATE_KEY, {
      activeStatusFilter: statusId,
      statusFilterOptions: this.statusFilterOptions
    });
    this.getData(this.lastPayload);
  }

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  exportFn = (payload: any) => {
    const finalPayload = {
      ...payload,
      sortBy: payload.sortBy || 'createdAt',
      sortOrder: payload.sortOrder || 'desc',
      filters: {
        ...(payload.filters || {}),
        ...(this.activeStatusFilter ? { statusId: this.activeStatusFilter } : {})
      },
      include: {
        status: {
          select: {
            codeValue: true
          }
        }
      }
    };
    return this.jobSheetService.getJobSheet(finalPayload);
  };

  getData(payload: any): void {
    const finalPayload = {
      page: payload.page,
      limit: payload.limit,
      sortBy: payload.sortBy || 'createdAt',
      sortOrder: payload.sortOrder || 'desc',
      search: payload.search,
      filters: {
        ...(payload.filters || {}),
        ...(this.activeStatusFilter ? { statusId: this.activeStatusFilter } : {})
      },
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

        const byStatus = response?.data?.statusSummary?.byStatus || [];
        const totalCount = response?.data?.statusSummary?.total ?? response?.data?.statusSummary?.summary?.totalCount ?? response?.data?.totalRecords ?? 0;
        if (byStatus.length > 0 && (this.activeStatusFilter === null || this.statusFilterOptions.length <= 1)) {
          this.buildFilterOptionsFromStatusSummary(byStatus, totalCount);
          this.listStateService.saveExtra(this.FILTER_STATE_KEY, {
            activeStatusFilter: this.activeStatusFilter,
            statusFilterOptions: this.statusFilterOptions
          });
        }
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

    this.router.navigate(['/fleet-maintenance/job-sheet/job-sheet-form'], {
      info: {
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: false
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
    const ids = selected.map((i: any) => typeof i === 'string' ? i : i?.id).filter(Boolean);
    if (ids.length === 0) return;

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${ids.length} Job sheet record(s)?`,
      header: 'Confirm Deletion',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        const deleteRequests = ids.map((id: string) => this.jobSheetService.deleteJobSheet(id));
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

  // ── Job Sheet Info ─────────────────────────────────────────────────────────

  onJobSheetInfo(item: any): void {
    const selected = Array.isArray(item) ? item[0] : item;
    if (!selected || !selected.id) return;

    this.infoJobSheet = null;
    this.loadingInfo = true;
    this.infoMechanicViewMode = 'table';
    this.showInfoDialog = true;

    this.jobSheetService.getJobSheetDetail(selected.id).subscribe({
      next: (res: any) => {
        this.loadingInfo = false;
        const detail = res?.data?.data || res?.data || res || {};

        const vehicleNumber =
          detail.vehicle?.vehicleNumber ||
          detail.vehicleNumber ||
          selected.vehicle?.vehicleNumber ||
          selected.vehicleNumber ||
          '—';

        const rawMechanics: any[] = detail.mechanics || detail.jobSheetMechanics || detail.mechanicAssignments || [];
        const rawWorkItems: any[] = detail.jobSheetWorkItems || detail.workItems || detail.jobSheetWorkItem || [];

        let mechanics: { name: string; workItem: string; status: string; startDate: string | Date | null; endDate: string | Date | null; }[] = [];

        if (rawMechanics.length > 0) {
          mechanics = rawMechanics.map((m: any) => ({
            name:
              m.mechanic?.nameCode ||
              m.mechanic?.name ||
              m.nameCode ||
              m.name ||
              m.mechanicName ||
              '—',
            workItem:
              m.workItem?.itemName ||
              m.workItem?.nameCode ||
              m.workItem?.name ||
              m.workSubGroup?.itemWorkSubGroup?.codeValue ||
              m.workSubGroup?.codeValue ||
              m.workSubGroup?.description ||
              m.workSubGroupName ||
              m.workItemName ||
              m.itemName ||
              m.currentWorkItem ||
              '—',
            status: this.extractStatus(m),
            startDate: m.startDate || m.startedAt || m.startTime || m.startDateTime || null,
            endDate: m.endDate || m.endedAt || m.endTime || m.endDateTime || null,
          }));
        } else if (rawWorkItems.length > 0) {
          rawWorkItems.forEach((wi: any) => {
            const wiName =
              wi.workItem?.itemName ||
              wi.workItem?.nameCode ||
              wi.workSubGroup?.itemWorkSubGroup?.codeValue ||
              wi.workSubGroup?.codeValue ||
              wi.itemName ||
              wi.description ||
              '—';
            const wiMechanics: any[] = wi.mechanics || wi.assignedMechanics || (wi.mechanic ? [wi.mechanic] : []);
            wiMechanics.forEach((m: any) => {
              mechanics.push({
                name: m.mechanic?.nameCode || m.mechanic?.name || m.nameCode || m.name || m.mechanicName || '—',
                workItem: wiName,
                status: this.extractStatus(m, this.extractStatus(wi)),
                startDate: m.startDate || m.startedAt || wi.startDate || wi.startedAt || null,
                endDate: m.endDate || m.endedAt || wi.endDate || wi.endedAt || null,
              });
            });
          });
        }

        const rawMaterials: any[] = detail.materialRequirements || detail.materials || [];
        const mats = rawMaterials.map((m: any) => ({
          itemName: m.itemName || m.item?.nameCode || m.item?.itemName || m.itemCode || '—',
          issuedQty: m.issuedQty ?? 0,
          consumedQty: m.consumedQty ?? 0,
          approvedQty: m.approvedQty ?? m.requiredQty ?? 0,
          status: m.approvalStatus || m.status || '—',
        }));

        this.infoJobSheet = {
          jobSheetNumber: detail.jobSheetNumber || selected.jobSheetNumber || '—',
          vehicleNumber,
          mechanics,
          materials: mats,
        };
      },
      error: () => {
        this.loadingInfo = false;
        this.utilityService.showError(this.t('errorMessages.failedToLoadDetails', 'Failed to load details'));
        this.showInfoDialog = false;
      }
    });
  }

  extractStatus(m: any, defaultStatus = 'Pending'): string {
    if (!m) return defaultStatus;
    const s = m.status;
    if (typeof s === 'string' && s.trim()) return s.trim();
    if (s && typeof s === 'object') {
      if (s.codeValue) return s.codeValue;
      if (s.nameCode) return s.nameCode;
      if (s.name) return s.name;
      if (s.description) return s.description;
    }
    if (m.statusName) return m.statusName;
    if (m.workStatus) return m.workStatus;
    if (m.statusCode) return m.statusCode;
    return defaultStatus;
  }

  getMechanicStatusClass(status?: string): string {
    const norm = (status || '').toLowerCase().replace(/\s+/g, '');
    if (norm.includes('hold')) return 'js-status-badge--hold';
    if (norm.includes('start')) return 'js-status-badge--start';
    if (norm.includes('resume')) return 'js-status-badge--resume';
    if (norm.includes('end') || norm.includes('complet')) return 'js-status-badge--end';
    return 'js-status-badge--pending';
  }

  getMechanicStatusIcon(status?: string): string {
    const norm = (status || '').toLowerCase().replace(/\s+/g, '');
    if (norm.includes('hold')) return 'pi pi-pause-circle';
    if (norm.includes('start')) return 'pi pi-play-circle';
    if (norm.includes('resume')) return 'pi pi-refresh';
    if (norm.includes('end') || norm.includes('complet')) return 'pi pi-check-circle';
    return 'pi pi-clock';
  }

  get infoMechanicsForTable(): InfoMechanic[] {
    return (this.infoJobSheet?.mechanics || []).map((m, i) => ({ index: i + 1, ...m }));
  }

  get infoMaterialsForTable(): InfoMaterial[] {
    return (this.infoJobSheet?.materials || []).map((m, i) => ({ index: i + 1, ...m }));
  }

  onInfoDialogHide(): void {
    this.infoJobSheet = null;
  }

  // ── Operationally Close ────────────────────────────────────────────────────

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
      error: (err: any) => {
        this.submittingClose = false;
        const errMsg = err?.error?.message || err?.message || this.t('errorMessages.failedToCloseJobSheet', 'Failed to close Job Sheet.');
        this.utilityService.showError(errMsg);
      }
    });
  }

  onCloseDialogHide(): void {
    this.selectedJobSheetForClose = null;
    this.materials = [];
  }

  // ── Cancel Job Sheet ───────────────────────────────────────────────────────

  onCancelJobSheet(item: any): void {
    const selected = Array.isArray(item) ? item[0] : item;
    if (!selected || !selected.id) return;

    this.selectedJobSheetForCancel = selected;
    this.cancelRemarks = '';
    this.cancelRemarksSubmitted = false;
    this.showCancelDialog = true;
  }

  submitCancelJobSheet(): void {
    if (!this.cancelRemarks || !this.cancelRemarks.trim()) {
      this.cancelRemarksSubmitted = true;
      this.utilityService.showWarn(this.t('errorMessages.remarksRequired', 'Remarks are required for cancellation.'));
      return;
    }

    if (!this.selectedJobSheetForCancel?.id) return;

    const id = this.selectedJobSheetForCancel.id;
    this.isCancellingJobSheet = true;
    const payload = {
      remarks: this.cancelRemarks.trim()
    };

    this.jobSheetService.cancelJobSheet(id, payload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('info.jobSheetCancelled', 'Job Sheet cancelled successfully.'));
        this.showCancelDialog = false;
        this.isCancellingJobSheet = false;
        this.selectedJobSheetForCancel = null;
        this.cancelRemarks = '';
        this.cancelRemarksSubmitted = false;
        this.getData(this.lastPayload);
      },
      error: (err: any) => {
        this.isCancellingJobSheet = false;
        const errMsg = err?.error?.message || err?.message || this.t('errorMessages.failedToCancelJobSheet', 'Failed to cancel Job Sheet.');
        this.utilityService.showError(errMsg);
      }
    });
  }

  onCancelDialogHide(): void {
    this.selectedJobSheetForCancel = null;
    this.cancelRemarks = '';
    this.cancelRemarksSubmitted = false;
  }
}
