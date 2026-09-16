import { TranslationService } from '@/core/i18n/translation.service';
import { Component, ViewEncapsulation, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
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
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { CommonModule } from '@angular/common';
import { ContractFormComponent } from '@/pages/masterData/creditControl/customer-contract/customer-contract/contract-form/contract-form.component';
import { MasterFormComponent } from '@/shared/master-form.component';
import { GsrnFormComponent } from '../gsrn/gsrn-form/gsrn-form.component';
import { JobSheetFormComponent } from '@/pages/fleet-maintenance/job-sheet-managment/job-sheet-form/job-sheet-form.component';
import { TableModule } from 'primeng/table';
import { JobSheetFormService } from '@/pages/fleet-maintenance/job-sheet-managment/job-sheet-form.service';
import { OrmFormComponent } from '@/pages/fleet-maintenance/orm/orm-form/orm-form.component';
import { TripViewDialogComponent } from '@/pages/masterData/fleet/trip/trip-view-dialog/trip-view-dialog.component';
import { TripAdvanceRequestFormComponent } from '@/pages/operations/Fleet-operations/Trip-Advance-Request/trip-advance-request-form/trip-advance-request-form.component';
import { RepairOrderFormComponent } from '@/pages/fleet-maintenance/tyre-fleet-managment/repair-order-management/repair-order-form/repair-order-form.component';
import { TripExpensesFormComponent } from '@/pages/operations/Fleet-operations/trip-expenses/trip-expenses-form/trip-expenses-form.component';
import { GatePassFormComponent } from '@/pages/fleet-maintenance/tyre-fleet-managment/gate-pass/gate-pass-form/gate-pass-form.component';
import { OrderBillFormComponent } from '@/pages/fleet-maintenance/tyre-fleet-managment/order-bill-form/order-bill-form.component';
import { PRFormComponent } from '../purchaserequisition/p-rform/p-rform.component';
import { PoFormComponent } from '../po/po-form/po-form.component';
import { MaterialRequestFormComponent } from '../material-request/material-request-form/material-request-form.component';
import { SessionContextService } from '@/core/session/session-context.service';

@Component({
  selector: 'app-approval',
  standalone: true,
  providers: [ConfirmationService],
  imports: [
    MasterListComponent,
    ConfirmDialogModule,
    DialogModule,
    ButtonModule,
    CommonModule,
    ContractFormComponent,
    MasterFormComponent,
    FormsModule,
    InputTextModule,
    InputNumberModule,
    GsrnFormComponent,
    JobSheetFormComponent,
    OrmFormComponent,
    TripViewDialogComponent,
    TripAdvanceRequestFormComponent,
    RepairOrderFormComponent,
    TripExpensesFormComponent,
    GatePassFormComponent,
    OrderBillFormComponent,
    PRFormComponent,
    PoFormComponent,
    MaterialRequestFormComponent,
    TableModule],
  templateUrl: './approval.component.html',
  styleUrl: './approval.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ApprovalComponent implements OnInit, OnDestroy {

  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private process_Service = inject(ProcurementService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private formEvents = inject(MasterFormEventsService);
  private roleManagementService = inject(RoleManagementService);
  private route = inject(ActivatedRoute);
  private jobSheetService = inject(JobSheetFormService);
  private sessionContext = inject(SessionContextService, { optional: true });
  private destroy$ = new Subject<void>();

  showAddApproval = true;
  showRejectApproval = true;
  selectedRow: any = null;
  selectedHyperlinkRow: any = null;
  openHyperlinkDialog = false;
  fromPage = '';
  masterType = '';
  returnUrl = this.router.url;
  showRemarksDialog = false;
  remarks = '';
  approvalAmount: number | null = null;
  maxApprovalAmount: number = 0;
  dialogType: 'approve' | 'reject' = 'approve';
  private selectedId = '';

  showTripViewDialog = false;
  tripViewId = '';

  showJobSheetApprovalDialog = false;
  loadingJobSheetDetails = false;
  jobSheetMaterials: any[] = [];
  isJobSheetMaterialsInvalid = false;
  currentJobSheetRow: any = null;

  // Raise PR modal state
  showRaisePrModal = false;
  prPrefillDate: Date = new Date();
  prPrefillBranchId: string | null = null;
  prPrefillBranchOption: { id: string; nameCode: string } | null = null;
  prPrefillItemGroupId: string | null = null;
  prPrefillItemGroupOption: { id: string; nameCode: string } | null = null;
  prPrefillDetails: any[] = [];

  // Table & Data Properties
  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };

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

  exportFn = (payload: any) => {
    const finalPayload = { ...this.buildPayload(payload), tableName: 'APPROVAL' };
    return this.process_Service.getApprovalList(finalPayload);
  };

  // ── Computed permission ────────────────────────────────────────────
  get enableApproval() {
    const selected = this.selectedRow;
    if (Array.isArray(selected)) {
      return (
        selected.length === 1 &&
        selected[0]?.status?.toUpperCase() !== 'REJECTED' &&
        selected[0]?.status?.toUpperCase() !== 'APPROVED'
      );
    } else if (selected) {
      return (
        selected.status?.toUpperCase() !== 'APPROVED' &&
        selected.status?.toUpperCase() !== 'REJECTED'
      );
    }
    return false;
  }

  ngOnInit(): void {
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

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ── Selection ──────────────────────────────────────────────────────
  onSelectionChange(selected: any) {
    this.selectedRow = selected;
  }

  onHyperLinkClicked(row: any) {
    this.selectedHyperlinkRow = structuredClone(row);
    if (this.selectedHyperlinkRow.id) {
      this.fromPage = row.documentType?.codeValue || '';

      let documentId = '';
      this.masterType = '';

      switch (this.fromPage?.toLowerCase()) {
        case 'contract':
          documentId = this.selectedHyperlinkRow.contractId;
          this.masterType = 'Contract';
          break;

        case 'po':
          documentId = this.selectedHyperlinkRow.poId || this.selectedHyperlinkRow.purchaseOrderId || this.selectedHyperlinkRow.documentId || this.selectedHyperlinkRow.id;
          this.masterType = 'po';
          break;

        case 'pr':
          documentId = this.selectedHyperlinkRow.prId || this.selectedHyperlinkRow.purchaseRequisitionId || this.selectedHyperlinkRow.requisitionId || this.selectedHyperlinkRow.documentId || this.selectedHyperlinkRow.id;
          this.masterType = 'PR';
          break;

        case 'rfq':
          documentId = this.selectedHyperlinkRow.rfqId;
          this.masterType = 'rfq';
          break;

        case 'vendor':
          documentId = this.selectedHyperlinkRow.vendorId;
          this.masterType = 'vendor';
          break;

        case 'gsrn':
          documentId = this.selectedHyperlinkRow.gsrnId;
          this.masterType = 'GSRN';
          break;

        case 'orm':
          documentId = this.selectedHyperlinkRow.ormId;
          this.masterType = 'orm';
          break;

        case 'trip advance request':
        case 'trip advance requestst':
          documentId = this.selectedHyperlinkRow.tripAdvanceRequestId || this.selectedHyperlinkRow.id;
          this.masterType = 'tripAdvance';
          break;

        case 'trip': {
          const tripDocId = this.selectedHyperlinkRow.tripId;
          if (!tripDocId) {
            return this.utilityService.showInfo(`No valid Trip Id found.`);
          }
          this.tripViewId = tripDocId;
          this.showTripViewDialog = true;
          return;
        }

        case 'trip expense request':
          documentId = this.selectedHyperlinkRow.tripExpenseId || this.selectedHyperlinkRow.id;
          this.masterType = 'tripExpense';
          break;

        case 'jobsheet':
          documentId = this.selectedHyperlinkRow.jobSheetId;
          // this.masterType = 'jobsheet';
          break;

        case 'materialrequest':
        case 'material request':
        case 'material_request':
        case 'mr':
          documentId = this.selectedHyperlinkRow.materialRequestId || this.selectedHyperlinkRow.mrId || this.selectedHyperlinkRow.documentId || this.selectedHyperlinkRow.id;
          this.masterType = 'MaterialRequest';
          break;

        case 'repair order':
        case 'repairorder':
          documentId = this.selectedHyperlinkRow.repairOrderId || this.selectedHyperlinkRow.id;
          this.masterType = 'repairOrder';
          break;

        case 'gatepass':
        case 'gate pass':
        case 'gate_pass':
          documentId = this.selectedHyperlinkRow.gatePassId || this.selectedHyperlinkRow.gatepassId || this.selectedHyperlinkRow.id;
          this.masterType = 'gatePass';
          break;

        case 'tyreorder':
        case 'tyre order':
        case 'tyre_order':
        case 'orderbill':
        case 'order bill':
          documentId = this.selectedHyperlinkRow.orderTyreId || this.selectedHyperlinkRow.tyreOrderId || this.selectedHyperlinkRow.orderBillId || this.selectedHyperlinkRow.tyreOrderBillId || this.selectedHyperlinkRow.orderId || this.selectedHyperlinkRow.id;
          this.masterType = 'tyreOrder';
          break;

        default:
          documentId = '';
          this.masterType = '';
      }

      this.selectedHyperlinkRow = {
        ...this.selectedHyperlinkRow,
        id: documentId || ''
      };

      if (!this.selectedHyperlinkRow.id) {
        return this.utilityService.showInfo(
          `No valid Document Id found for ${this.fromPage}.`
        );
      }

      this.openHyperlinkDialog = true;
    }
  }

  closeDialog(): void {
    this.openHyperlinkDialog = false;
    this.masterType = '';
    this.selectedHyperlinkRow = null;
  }

  closeTripViewDialog(): void {
    this.showTripViewDialog = false;
    this.tripViewId = '';
  }

  onAddApproval() {
    let id = '';
    let row: any = null;

    if (Array.isArray(this.selectedRow)) {
      if (this.selectedRow.length !== 1) {
        this.utilityService.showWarn(
          this.t('errorMessages.selectRowToApprove', 'Please select exactly one row to approve.')
        );
        return;
      }
      row = this.selectedRow[0];
      id = row?.id;
    } else {
      row = this.selectedRow;
      id = row?.id;
    }

    if (!id) {
      this.utilityService.showWarn(
        this.t('errorMessages.noRowSelection', 'No row selected for approval.')
      );
      return;
    }

    this.selectedId = id;

    const docTypeCode = row?.documentType?.codeValue || '';
    if (this.isJobSheetDoc(row)) {
      const jobSheetId = row?.jobSheetId;
      if (!jobSheetId) {
        this.utilityService.showError('No valid Job Sheet ID found for approval.');
        return;
      }
      this.dialogType = 'approve';
      this.showJobSheetApprovalDialog = true;
      this.loadingJobSheetDetails = true;
      this.jobSheetMaterials = [];
      this.isJobSheetMaterialsInvalid = false;
      this.remarks = '';
      this.currentJobSheetRow = row;

      const payload = {
        select: {
          "locationId": true,
          "locationName": true,
          materialRequirements: {
            where: {
              status: 'Pending'
            },
            include: {
              itemGroup: {
                select: {
                  id: true,
                  itemGroupName: true,
                  nameCode: true
                }
              },
              itemSubGroup: {
                select: {
                  id: true,
                  nameCode: true
                }
              },
              item: {
                select: {
                  nameCode: true,
                  itemName: true,
                  id: true
                }
              }
            },
            orderBy: {
              lineNo: 'asc'
            }
          }
        }
      };

      this.jobSheetService.getJobSheetDetail(jobSheetId, payload).subscribe({
        next: (response) => {
          this.loadingJobSheetDetails = false;
          const detail = response?.data?.data || response?.data || response || {};
          // Merge location from the detail response so openRaisePrModal can read it
          if (detail.locationId) {
            this.currentJobSheetRow = {
              ...this.currentJobSheetRow,
              locationId: detail.locationId,
              locationName: detail.locationName ?? this.currentJobSheetRow?.locationName ?? null
            };
          }
          const materialsList = detail?.materialRequirements || detail?.materials || [];
          this.jobSheetMaterials = materialsList.map((m: any) => {
            const itemName = m.itemName || m.item?.nameCode || m.item?.itemName || 'Unknown Item';
            const requiredQty = m.requiredQty ?? 0;
            const availableQty = m.availableQty ?? m.stockQty ?? 0;
            const approvedQty = m.approvedQty || requiredQty;

            return {
              id: m.id,
              itemName,
              requiredQty,
              availableQty,
              approvedQty,
              // Preserve full nested data for PR prefill
              itemGroupId: m.itemGroupId ?? null,
              itemGroup: m.itemGroup ?? null,
              itemSubGroupId: m.itemSubGroupId ?? null,
              itemSubGroup: m.itemSubGroup ?? null,
              itemId: m.itemId ?? null,
              item: m.item ?? null,
              uom: m.uom ?? m.item?.uom ?? null
            };
          });
          this.validateJobSheetMaterials();
        },
        error: (err) => {
          this.loadingJobSheetDetails = false;
          this.showJobSheetApprovalDialog = false;
          this.utilityService.showError('Failed to fetch Job Sheet details.');
        }
      });
    } else if (this.isMaterialRequestDoc(row)) {
      const materialRequestId = row?.materialRequestId || row?.mrId || row?.documentId || row?.id;
      if (!materialRequestId) {
        this.utilityService.showError('No valid Material Request ID found for approval.');
        return;
      }
      this.dialogType = 'approve';
      this.showJobSheetApprovalDialog = true;
      this.loadingJobSheetDetails = true;
      this.jobSheetMaterials = [];
      this.isJobSheetMaterialsInvalid = false;
      this.remarks = '';
      this.currentJobSheetRow = row;

      const payload = {
        include: {
          department: { select: { id: true, nameCode: true, name: true } },
          store: { select: { id: true, storeName: true } },
          itemGroup: { select: { id: true, nameCode: true, itemGroupName: true } },
          materialRequestDetails: {
            include: {
              itemSubGroup: { select: { id: true, nameCode: true, itemSubGroupName: true } },
              item: { select: { id: true, nameCode: true, itemCode: true, uom: true, itemName: true, itemDescription: true } }
            }
          }
        }
      };

      this.process_Service.detailMaterialRequest(materialRequestId, payload).subscribe({
        next: (response) => {
          const detail = response?.data?.data || response?.data || response || {};
          const locationId = detail.branchId || detail.locationId || detail.store?.locationId || this.currentJobSheetRow?.locationId || this.sessionContext?.branchId() || null;
          const locationName = detail.store?.storeName || detail.locationName || this.currentJobSheetRow?.locationName || null;
          const storeId = detail.storeId || detail.store?.id || null;

          if (locationId) {
            this.currentJobSheetRow = {
              ...this.currentJobSheetRow,
              locationId,
              locationName
            };
          }
          if (detail.itemGroupId || detail.itemGroup) {
            this.currentJobSheetRow = {
              ...this.currentJobSheetRow,
              itemGroupId: detail.itemGroupId || detail.itemGroup?.id,
              itemGroup: detail.itemGroup
            };
          }
          const materialsList = detail?.materialRequestDetails || detail?.materials || detail?.details || [];

          if (!materialsList || materialsList.length === 0) {
            this.loadingJobSheetDetails = false;
            this.jobSheetMaterials = [];
            this.validateJobSheetMaterials();
            return;
          }

          const itemsToQuery = materialsList
            .filter((m: any) => Boolean(m.itemId))
            .map((m: any) => ({
              itemId: m.itemId,
              stockStatusId: m.stockStatusId,
              inventoryStatusId: m.inventoryStatusId
            }));

          if (itemsToQuery.length === 0) {
            this.loadingJobSheetDetails = false;
            this.jobSheetMaterials = materialsList.map((m: any) => ({
              id: m.id,
              itemName: m.itemName || m.item?.nameCode || m.item?.itemName || 'Unknown Item',
              requiredQty: m.requestedQty ?? m.requiredQty ?? 0,
              availableQty: m.availableQty ?? m.stockQty ?? 0,
              approvedQty: m.approvedQty || (m.requestedQty ?? m.requiredQty ?? 0),
              itemGroupId: m.itemGroupId ?? detail.itemGroupId ?? null,
              itemGroup: m.itemGroup ?? detail.itemGroup ?? null,
              itemSubGroupId: m.itemSubGroupId ?? null,
              itemSubGroup: m.itemSubGroup ?? null,
              itemId: m.itemId ?? null,
              item: m.item ?? null,
              uom: m.uom ?? m.item?.uom ?? null
            }));
            this.validateJobSheetMaterials();
            return;
          }

          this.process_Service.getCombinedOnHandQty({
            locationId,
            storeId,
            items: itemsToQuery
          }).subscribe({
            next: (res: any) => {
              this.loadingJobSheetDetails = false;
              const dataArray = Array.isArray(res?.data?.data)
                ? res.data.data
                : Array.isArray(res?.data)
                ? res.data
                : Array.isArray(res)
                ? res
                : [];

              this.jobSheetMaterials = materialsList.map((m: any) => {
                const itemRecords = dataArray.filter((rec: any) => {
                  const recItemId = rec.itemId || rec.item?.id;
                  const matchesItem = recItemId === m.itemId;
                  const matchesStockStatus = !m.stockStatusId || !rec.stockStatusId || rec.stockStatusId === m.stockStatusId;
                  const matchesInvStatus = !m.inventoryStatusId || !rec.inventoryStatusId || rec.inventoryStatusId === m.inventoryStatusId;
                  return matchesItem && matchesStockStatus && matchesInvStatus;
                });

                let availableQty = 0;
                if (itemRecords.length > 0) {
                  availableQty = itemRecords.reduce((acc: number, item: any) => {
                    const q = item?.stockQty ?? item?.availableQty ?? item?.stockQuantity ?? 0;
                    return acc + (Number(q) || 0);
                  }, 0);
                } else if (m.availableQty !== undefined && m.availableQty !== null) {
                  availableQty = Number(m.availableQty) || 0;
                }

                const itemName = m.itemName || m.item?.nameCode || m.item?.itemName || 'Unknown Item';
                const requiredQty = m.requestedQty ?? m.requiredQty ?? 0;
                const approvedQty = m.approvedQty || requiredQty;

                return {
                  id: m.id,
                  itemName,
                  requiredQty,
                  availableQty,
                  approvedQty,
                  itemGroupId: m.itemGroupId ?? detail.itemGroupId ?? null,
                  itemGroup: m.itemGroup ?? detail.itemGroup ?? null,
                  itemSubGroupId: m.itemSubGroupId ?? null,
                  itemSubGroup: m.itemSubGroup ?? null,
                  itemId: m.itemId ?? null,
                  item: m.item ?? null,
                  uom: m.uom ?? m.item?.uom ?? null
                };
              });
              this.validateJobSheetMaterials();
            },
            error: () => {
              this.loadingJobSheetDetails = false;
              this.jobSheetMaterials = materialsList.map((m: any) => {
                const itemName = m.itemName || m.item?.nameCode || m.item?.itemName || 'Unknown Item';
                const requiredQty = m.requestedQty ?? m.requiredQty ?? 0;
                const availableQty = m.availableQty ?? m.stockQty ?? 0;
                const approvedQty = m.approvedQty || requiredQty;

                return {
                  id: m.id,
                  itemName,
                  requiredQty,
                  availableQty,
                  approvedQty,
                  itemGroupId: m.itemGroupId ?? detail.itemGroupId ?? null,
                  itemGroup: m.itemGroup ?? detail.itemGroup ?? null,
                  itemSubGroupId: m.itemSubGroupId ?? null,
                  itemSubGroup: m.itemSubGroup ?? null,
                  itemId: m.itemId ?? null,
                  item: m.item ?? null,
                  uom: m.uom ?? m.item?.uom ?? null
                };
              });
              this.validateJobSheetMaterials();
            }
          });
        },
        error: (err) => {
          this.loadingJobSheetDetails = false;
          this.showJobSheetApprovalDialog = false;
          this.utilityService.showError('Failed to fetch Material Request details.');
        }
      });
    } else {
      this.maxApprovalAmount = Number(row?.amount) || 0;
      this.approvalAmount = this.maxApprovalAmount;
      this.dialogType = 'approve';
      this.showRemarksDialog = true;
    }
  }

  onRejectApproval() {
    let id = '';
    let row: any = null;

    if (Array.isArray(this.selectedRow)) {
      if (this.selectedRow.length !== 1) {
        this.utilityService.showWarn(
          this.t('errorMessages.rejectApproval', 'Please select exactly one row to reject.')
        );
        return;
      }
      row = this.selectedRow[0];
      id = row?.id;
    } else {
      row = this.selectedRow;
      id = row?.id;
    }

    if (!id) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectRowToReject', 'No row selected for reject.')
      );
      return;
    }

    this.selectedId = id;
    this.approvalAmount = null;
    this.maxApprovalAmount = 0;
    this.dialogType = 'reject';
    this.showRemarksDialog = true;
  }

  submitRemarks() {
    if (!this.remarks || this.remarks.trim() === '') {
      this.utilityService.showWarn(
        this.t('errorMessages.remarksRequired', 'Remarks are mandatory.')
      );
      return;
    }

    if (this.dialogType === 'approve') {
      if (this.isApprovalAmountInvalid()) {
        this.utilityService.showWarn(
          this.t('errorMessages.approvalAmountRequired', 'Approval amount is mandatory.')
        );
        return;
      }
      if (this.isApprovalAmountExceeded()) {
        this.utilityService.showWarn(
          this.t('errorMessages.approvalAmountExceeded', 'Approval amount cannot exceed original amount.')
        );
        return;
      }
    }

    const row = Array.isArray(this.selectedRow) ? this.selectedRow[0] : this.selectedRow;
    const docTypeCode = row?.documentType?.codeValue || '';

    const payload: any = {
      remarks: this.remarks
    };

    if (this.isJobSheetDoc(row) || this.isMaterialRequestDoc(row)) {
      payload.materialApprovals = [];
    } else {
      payload.approvedAmount = this.dialogType === 'approve' ? this.approvalAmount : 0;
    }

    if (this.dialogType === 'approve') {
      this.process_Service.approveById(this.selectedId, payload).subscribe({
        next: (response) => {
          if (response?.status === 'error') {
            this.utilityService.showError(response?.message || 'Approval failed.');
          } else {
            this.utilityService.showSuccess(response?.message || 'Approved successfully.');
            this.getData(this.lastPayload);
          }
          this.closeRemarksDialog();
        },
        error: (err) => {
          this.closeRemarksDialog();
        }
      });
    } else {
      this.process_Service.rejectById(this.selectedId, payload).subscribe({
        next: (response) => {
          if (response?.status === 'error') {
            this.utilityService.showError(response?.message);
          } else {
            this.utilityService.showSuccess(response?.message || 'Rejected successfully.');
            this.getData(this.lastPayload);
          }
          this.closeRemarksDialog();
        },
        error: (err) => {
          this.utilityService.showError(err?.error?.message);
          this.closeRemarksDialog();
        }
      });
    }
  }

  closeRemarksDialog() {
    this.showRemarksDialog = false;
    this.remarks = '';
    this.approvalAmount = null;
    this.maxApprovalAmount = 0;
    this.selectedId = '';
  }

  validateJobSheetMaterials() {
    this.isJobSheetMaterialsInvalid = false;
    for (const material of this.jobSheetMaterials) {
      if (
        material.approvedQty === null ||
        material.approvedQty === undefined ||
        Number.isNaN(Number(material.approvedQty)) ||
        material.approvedQty < 0 ||
        material.approvedQty > material.requiredQty
      ) {
        this.isJobSheetMaterialsInvalid = true;
        break;
      }
    }
  }

  isJobSheetSubmitDisabled(): boolean {
    if (this.loadingJobSheetDetails) return true;
    if (!this.remarks || this.remarks.trim() === '') return true;
    return this.isJobSheetMaterialsInvalid;
  }

  submitJobSheetApproval() {
    if (!this.remarks || this.remarks.trim() === '') {
      this.utilityService.showWarn(
        this.t('errorMessages.remarksRequired', 'Remarks are mandatory.')
      );
      return;
    }

    if (this.isJobSheetMaterialsInvalid) {
      this.utilityService.showWarn(
        this.t('errorMessages.invalidQuantities', 'Please correct the approved quantities.')
      );
      return;
    }

    const payload = {
      remarks: this.remarks,
      materialApprovals: this.jobSheetMaterials.map(m => ({
        id: m.id,
        approvedQty: m.approvedQty
      }))
    };

    this.process_Service.approveById(this.selectedId, payload).subscribe({
      next: (response) => {
        if (response?.status === 'error') {
          this.utilityService.showError(response?.message || 'Approval failed.');
        } else {
          this.utilityService.showSuccess(response?.message || 'Approved successfully.');
          this.getData(this.lastPayload);
        }
        this.closeJobSheetApprovalDialog();
      },
      error: (err) => {
        this.closeJobSheetApprovalDialog();
      }
    });
  }

  closeJobSheetApprovalDialog() {
    this.showJobSheetApprovalDialog = false;
    this.jobSheetMaterials = [];
    this.isJobSheetMaterialsInvalid = false;
    this.remarks = '';
    this.selectedId = '';
    this.currentJobSheetRow = null;
  }

  openRaisePrModal(material: any): void {
    const row = this.currentJobSheetRow;
    const today = new Date();
    this.prPrefillDate = today;

    // Branch (location) from job sheet or material request
    const locationId = row?.locationId ?? this.sessionContext?.branchId() ?? null;
    const locationName = row?.locationName ?? null;
    if (locationId) {
      this.prPrefillBranchId = locationId;
      this.prPrefillBranchOption = locationName ? { id: locationId, nameCode: locationName } : null;
    } else {
      this.prPrefillBranchId = null;
      this.prPrefillBranchOption = null;
    }

    // Item Group from the clicked material or row
    if (material?.itemGroupId && (material?.itemGroup?.nameCode || material?.itemGroup?.itemGroupName)) {
      this.prPrefillItemGroupId = material.itemGroupId;
      this.prPrefillItemGroupOption = { id: material.itemGroupId, nameCode: material.itemGroup.nameCode || material.itemGroup.itemGroupName };
    } else if (row?.itemGroupId && (row?.itemGroup?.nameCode || row?.itemGroupName)) {
      this.prPrefillItemGroupId = row.itemGroupId;
      this.prPrefillItemGroupOption = { id: row.itemGroupId, nameCode: row.itemGroup?.nameCode || row.itemGroupName };
    } else {
      this.prPrefillItemGroupId = null;
      this.prPrefillItemGroupOption = null;
    }

    // Pre-build one detail row from the clicked material
    if (material?.itemSubGroupId && material?.itemId) {
      this.prPrefillDetails = [{
        itemSubGroupId: material.itemSubGroupId,
        itemId: material.itemId,
        itemCode: material.item?.itemCode ?? null,
        uom: material.item?.uom ?? material.uom ?? null,
        preferredVendorId: material.item?.preferredVendorId ?? null,
        qty: material.requiredQty ?? null,
        estimatedCost: null,
        itemSubGroup: material.itemSubGroup
          ? { id: material.itemSubGroup.id, nameCode: material.itemSubGroup.nameCode }
          : null,
        item: material.item
          ? { id: material.item.id, nameCode: material.item.nameCode, itemCode: material.item.itemCode, uom: material.item.uom, preferredVendorId: material.item.preferredVendorId }
          : null
      }];
    } else {
      this.prPrefillDetails = [];
    }

    this.showRaisePrModal = true;
  }

  closeRaisePrModal(): void {
    this.showRaisePrModal = false;
    this.prPrefillBranchId = null;
    this.prPrefillBranchOption = null;
    this.prPrefillItemGroupId = null;
    this.prPrefillItemGroupOption = null;
    this.prPrefillDetails = [];
  }

  getDialogHeader(): string {
    return this.dialogType === 'approve' ? 'Approval Remarks' : 'Rejection Remarks';
  }

  getMaterialApprovalDialogHeader(): string {
    const docName = this.currentJobSheetRow?.documentName ? ` - ${this.currentJobSheetRow.documentName}` : '';
    if (this.isMaterialRequestDoc(this.currentJobSheetRow)) {
      return this.t('dialogs.materialRequestApproval', 'Material Request Approval') + docName;
    }
    return this.t('dialogs.jobSheetApproval', 'Job Sheet Approval') + docName;
  }

  getLoadingDetailsMessage(): string {
    if (this.isMaterialRequestDoc(this.currentJobSheetRow)) {
      return this.t('info.loadingMaterialRequestDetails', 'Loading material request details...');
    }
    return this.t('info.loadingDetails', 'Loading job sheet details...');
  }

  getEmptyMaterialsMessage(): string {
    if (this.isMaterialRequestDoc(this.currentJobSheetRow)) {
      return this.t('info.noMaterialsInRequest', 'No materials found for this material request.');
    }
    return this.t('info.noMaterialsRequired', 'No materials required for this job sheet.');
  }

  isMaterialRequestType(type: string): boolean {
    const cleaned = (type || '').toLowerCase().replace(/[\s_-]/g, '');
    return cleaned === 'materialrequest' || cleaned === 'mr';
  }

  isMaterialRequestDoc(row: any): boolean {
    const code = (row?.documentType?.codeValue || this.fromPage || '').toLowerCase().replace(/[\s_-]/g, '');
    return code === 'materialrequest' || code === 'mr';
  }

  isJobSheetDoc(row: any): boolean {
    const code = (row?.documentType?.codeValue || this.fromPage || '').toLowerCase().replace(/[\s_-]/g, '');
    return code === 'jobsheet';
  }

  isApprovalAmountInvalid(): boolean {
    if (this.dialogType === 'reject') return false;
    return (
      this.approvalAmount === null ||
      this.approvalAmount === undefined ||
      Number.isNaN(Number(this.approvalAmount))
    );
  }

  isApprovalAmountExceeded(): boolean {
    if (this.dialogType === 'reject') return false;
    if (this.approvalAmount === null || this.approvalAmount === undefined) return false;
    return Number(this.approvalAmount) > this.maxApprovalAmount;
  }

  isSubmitDisabled(): boolean {
    if (!this.remarks || this.remarks.trim() === '') return true;
    if (this.dialogType === 'approve') {
      if (this.isApprovalAmountInvalid()) return true;
      if (this.isApprovalAmountExceeded()) return true;
    }
    return false;
  }

  // ── Data & permissions ─────────────────────────────────────────────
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
    this.lastPayload = { ...this.lastPayload, ...payload };
    const apiPayload = this.buildPayload();

    this.process_Service.getApprovalList(apiPayload).subscribe({
      next: (response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      },
      error: () => {
        this.utilityService.showError('Error fetching approval data.');
      }
    });
  }

  private buildPayload(extra: any = {}): any {
    const baseFilters = {
      ...(this.lastPayload.filters || {}),
      status: 'Pending',
      'role.roleId': { in: [this.role?.roleId] }
    };
    const extraFilters = extra.filters || {};

    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      ...(this.lastPayload.sortBy ? { sortBy: this.lastPayload.sortBy } : {}),
      ...(this.lastPayload.sortOrder ? { sortOrder: this.lastPayload.sortOrder } : {}),
      filters: {
        ...baseFilters,
        ...extraFilters
      },
      include: {
        department: { select: { nameCode: true } },
        documentType: { select: { codeValue: true } },
        role: {
          include: {
            role: { select: { nameCode: true } }
          }
        }
      },
      ...extra
    };
  }
}



