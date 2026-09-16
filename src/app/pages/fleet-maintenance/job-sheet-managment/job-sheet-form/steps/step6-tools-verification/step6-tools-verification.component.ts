import {
  Component, Input, Output, EventEmitter,
  ChangeDetectionStrategy, ChangeDetectorRef, TemplateRef,
  ViewChild, AfterViewInit, OnChanges, SimpleChanges, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { JobSheetFacadeService } from '../../job-sheet-facade.service';
import { JobSheetFormStore } from '../../job-sheet-form.store';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import type { JobSheetToolPayload } from '../../job-sheet.interfaces';

export interface VehicleToolItem {
  id: string;
  itemCode?: string;
  itemName?: string;
  nameCode?: string;
  uom?: string;
  partModel?: string | null;
}

export interface VehicleToolItemGroup {
  id: string;
  itemGroupCode?: string;
  itemGroupName?: string;
  nameCode?: string;
}

export interface VehicleToolItemSubGroup {
  id: string;
  itemSubGroupCode?: string;
  itemSubGroupName?: string;
  nameCode?: string;
}

export interface VehicleToolMaterialRequest {
  id: string;
  mrNumber?: string;
}

export interface VehicleTool {
  id: string;
  vehicleId: string;
  itemId: string;
  itemGroupId: string;
  itemSubGroupId: string;
  serialNo?: string | null;
  quantity?: number;
  uom?: string;
  materialRequestId?: string | null;
  mrDetailId?: string | null;
  issuedDate?: string;
  status?: string;
  remarks?: string | null;
  clientId?: number;
  companyId?: string;
  createdBy?: string;
  createdById?: string;
  createdByRole?: string;
  createdAt?: string;
  updateBy?: string | null;
  updateAt?: string | null;
  item?: VehicleToolItem;
  itemGroup?: VehicleToolItemGroup;
  itemSubGroup?: VehicleToolItemSubGroup;
  materialRequest?: VehicleToolMaterialRequest | null;
  verifications?: any[];
  verificationHistories?: any[];
  isVerified?: boolean;
  verificationStatus?: string;
  verifiedAt?: string | null;
  // Legacy / fallback fields
  toolName?: string;
  toolCode?: string;
  toolNumber?: string;
  serialNumber?: string;
  toolType?: string;
  toolCategory?: string;
  issuedQty?: number;
  issuedBy?: string;
  issuedByName?: string;
  itemName?: string;
  itemCode?: string;
  itemGroupName?: string;
  itemSubGroupName?: string;
}

@Component({
  selector: 'app-step6-tools-verification',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, primeNgModules, SortableFilterTableComponent],
  templateUrl: './step6-tools-verification.component.html',
  styleUrl: './step6-tools-verification.component.scss'
})
export class Step6ToolsVerificationComponent implements AfterViewInit, OnChanges {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly utilityService = inject(UtilityService);
  private readonly facade = inject(JobSheetFacadeService);
  private readonly store = inject(JobSheetFormStore, { optional: true });
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  @Input() toolsList: VehicleTool[] = [];
  @Input() toolsLoading = false;
  @Input() isReadOnly = false;
  @Input() jobSheetId?: string | null;
  @Input() vehicleId?: string | null;

  @Output() resyncTools = new EventEmitter<void>();
  @Output() toolsMapped = new EventEmitter<JobSheetToolPayload[]>();
  @Output() toolVerified = new EventEmitter<VehicleTool>();

  @ViewChild('itemNameCol') itemNameCol!: TemplateRef<any>;
  @ViewChild('serialNoCol') serialNoCol!: TemplateRef<any>;
  @ViewChild('itemSubGroupCol') itemSubGroupCol!: TemplateRef<any>;
  @ViewChild('statusCol') statusCol!: TemplateRef<any>;
  @ViewChild('actionCol') actionCol!: TemplateRef<any>;

  cellTemplates: Record<string, TemplateRef<any>> = {};

  // Verification dialog state
  verificationDialogVisible = false;
  currentToolIndex = 0;
  selectedVerificationStatus = 'Present';
  isVerifying = false;

  readonly verificationStatusOptions = [
    { label: this.t('label.present', 'Present'), value: 'Present' },
    { label: this.t('label.missing', 'Missing'), value: 'Missing' },
    { label: this.t('label.damaged', 'Damaged'), value: 'Damaged' },
    { label: this.t('label.replaced', 'Replaced'), value: 'Replaced' }
  ];

  readonly tableColumns: SortableFilterColumn[] = [
    {
      key: 'itemName',
      header: this.t('label.toolName', 'Item Name'),
      minWidth: '16rem',
      getValue: (row: VehicleTool) => row.item?.nameCode || row.item?.itemName || row.toolName || row.itemName || ''
    },
    {
      key: 'serialNo',
      header: this.t('label.serialNo', 'Serial No.'),
      minWidth: '12rem',
      getValue: (row: VehicleTool) => row.serialNo || row.serialNumber || ''
    },
    {
      key: 'itemSubGroup',
      header: this.t('label.itemSubGroup', 'Item Sub Group'),
      minWidth: '14rem',
      getValue: (row: VehicleTool) => row.itemSubGroup?.itemSubGroupName || row.itemSubGroup?.nameCode || ''
    },
    {
      key: 'status',
      header: this.t('label.status', 'Status'),
      minWidth: '10rem',
      getValue: (row: VehicleTool) => row.verificationStatus || (row.isVerified ? 'Verified' : 'Pending')
    }
  ];

  get currentTool(): VehicleTool | null {
    if (!this.toolsList || this.toolsList.length === 0) return null;
    return this.toolsList[this.currentToolIndex] || null;
  }

  get resolvedJobSheetId(): string | null {
    if (this.jobSheetId) return this.jobSheetId;
    return this.store?.jobSheetId() || this.store?.initialValue()?.id || null;
  }

  get resolvedVehicleId(): string | null {
    if (this.vehicleId) return this.vehicleId;
    const raw = this.store?.jobSheetForm?.get('basic_info.vehicleId')?.value;
    const fromForm = raw && typeof raw === 'object' ? raw.value : raw;
    if (fromForm) return fromForm;
    return this.currentTool?.vehicleId || this.store?.initialValue()?.vehicleId || null;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['toolsList']) {
      this.toolsMapped.emit(this.getMappedTools());
      if (this.currentToolIndex >= this.toolsList.length) {
        this.currentToolIndex = Math.max(0, this.toolsList.length - 1);
      }
      this.syncFormWithCurrentTool();
    }
  }

  ngAfterViewInit(): void {
    this.cellTemplates = {
      itemName: this.itemNameCol,
      serialNo: this.serialNoCol,
      itemSubGroup: this.itemSubGroupCol,
      status: this.statusCol
    };
    this.cdr.markForCheck();
  }

  openVerificationDialog(tool: VehicleTool, index?: number): void {
    let idx = index !== undefined && index >= 0 ? index : -1;
    if (idx < 0) {
      idx = this.toolsList.findIndex(t => t === tool || (t.id && t.id === tool.id) || (t.itemId === tool.itemId && t.serialNo === tool.serialNo));
    }
    this.currentToolIndex = idx >= 0 ? idx : 0;
    this.syncFormWithCurrentTool();
    this.verificationDialogVisible = true;
    this.cdr.markForCheck();
  }

  closeVerificationDialog(): void {
    this.verificationDialogVisible = false;
    this.cdr.markForCheck();
  }

  private syncFormWithCurrentTool(): void {
    const tool = this.currentTool;
    if (!tool) return;
    this.selectedVerificationStatus = tool.verificationStatus || 'Present';
  }

  goToPreviousTool(): void {
    if (this.currentToolIndex > 0) {
      this.currentToolIndex--;
      this.syncFormWithCurrentTool();
      this.cdr.markForCheck();
    }
  }

  goToNextTool(): void {
    if (this.currentToolIndex < this.toolsList.length - 1) {
      this.currentToolIndex++;
      this.syncFormWithCurrentTool();
      this.cdr.markForCheck();
    }
  }

  verifyCurrentTool(): void {
    if (this.isReadOnly || this.isVerifying) return;
    const tool = this.currentTool;
    if (!tool) return;

    const jobSheetId = this.resolvedJobSheetId;
    const vehicleId = this.resolvedVehicleId;

    if (!jobSheetId || !vehicleId) {
      this.utilityService.showWarn(
        this.t('errorMessages.jobSheetOrVehicleMissingForVerification', 'Job Sheet ID and Vehicle ID are required for tool verification.')
      );
      return;
    }

    const itemId = tool.itemId || tool.item?.id || tool.id;
    if (!itemId) {
      this.utilityService.showWarn(this.t('errorMessages.itemIdRequired', 'Item ID is required for verification.'));
      return;
    }

    const payload = {
      jobSheetId,
      vehicleId,
      verifications: [
        {
          itemId,
          verificationStatus: this.selectedVerificationStatus
        }
      ]
    };

    this.isVerifying = true;
    this.cdr.markForCheck();

    this.facade.verifyTools(payload).subscribe({
      next: (res: any) => {
        this.isVerifying = false;
        tool.isVerified = true;
        tool.verificationStatus = this.selectedVerificationStatus;
        tool.verifiedAt = new Date().toISOString();

        this.utilityService.showSuccess(
          res?.message || this.t('info.toolVerifiedSuccess', 'Tool verified successfully.')
        );
        this.toolVerified.emit(tool);
        this.toolsMapped.emit(this.getMappedTools());

        if (this.currentToolIndex < this.toolsList.length - 1) {
          this.goToNextTool();
        } else {
          this.cdr.markForCheck();
        }
      },
      error: (err: any) => {
        this.isVerifying = false;
        this.utilityService.showError(
          err?.error?.message || this.t('errorMessages.failedToVerifyTool', 'Failed to verify tool.')
        );
        this.cdr.markForCheck();
      }
    });
  }

  getStatusSeverity(status: string | undefined): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    const s = (status || '').toLowerCase();
    if (s === 'present' || s === 'verified' || s === 'active') return 'success';
    if (s === 'missing') return 'danger';
    if (s === 'damaged') return 'warn';
    if (s === 'replaced') return 'info';
    return 'secondary';
  }

  mapToToolPayload(tool: VehicleTool): JobSheetToolPayload {
    return {
      id: tool.id,
      itemId: tool.itemId || tool.item?.id || '',
      itemSubGroupId: tool.itemSubGroupId || tool.itemSubGroup?.id || '',
      itemGroupId: tool.itemGroupId || tool.itemGroup?.id || '',
      serialNo: tool.serialNo ?? tool.serialNumber ?? null,
      isVerified: tool.isVerified !== undefined ? !!tool.isVerified : !!(tool.verificationStatus && tool.verificationStatus !== 'PENDING'),
      verificationStatus: tool.verificationStatus || (tool.isVerified ? 'Present' : 'PENDING'),
      verifiedAt: tool.verifiedAt || (tool.isVerified ? (tool.verifiedAt || new Date().toISOString()) : null)
    };
  }

  getMappedTools(): JobSheetToolPayload[] {
    return (this.toolsList || []).map(t => this.mapToToolPayload(t));
  }
}
