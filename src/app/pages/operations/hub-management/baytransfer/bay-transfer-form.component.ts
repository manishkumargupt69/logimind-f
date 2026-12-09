import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, Observable } from 'rxjs';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { DividerModule } from 'primeng/divider';
import { CheckboxModule } from 'primeng/checkbox';

import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { LazyMultiselectDropdownComponent } from '@/shared/lazy-multiselect-dropdown/lazy-multiselect-dropdown.component';
import {
  SortableFilterTableComponent,
  SortableFilterColumn,
} from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { TranslationService } from '@/core/i18n/translation.service';
import { SESSION_KEYS, SessionContextService } from '@/core/session/session-context.service';
import { UtilityService } from '@/layout/service/utility.service';
import { HubManagementService } from '../hub.service';
import {
  BAY_MASTER_ENDPOINT,
  HUB_INVENTORY_ENDPOINTS,
} from '@/apiEndPoint';

export interface TransferGhuItem {
  id: string;
  cnId: string;
  gcNumber: string;
  ghuName: string;
  ghuDescription: string;
  quantity: number;
  weight: number;
  goodsValue: number;
  selected: boolean;
}

export interface BayTransferPrefillData {
  toBayId?: string | null;
  remarks?: string;
  items: Partial<TransferGhuItem>[];
}

@Component({
  selector: 'app-bay-transfer-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ConfirmDialogModule,
    ButtonModule,
    InputTextModule,
    TooltipModule,
    DividerModule,
    CheckboxModule,
    LazyDropdownComponent,
    LazyMultiselectDropdownComponent,
    SortableFilterTableComponent,
  ],
  providers: [ConfirmationService],
  templateUrl: './bay-transfer-form.component.html',
  styleUrl: './bay-transfer-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BayTransferFormComponent implements OnInit, OnChanges {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private hubService = inject(HubManagementService);
  private translationService = inject(TranslationService);
  private sessionCtx = inject(SessionContextService);
  private cdr = inject(ChangeDetectorRef);

  readonly t = this.translationService.translate.bind(this.translationService);

  @Input() isModal = false;
  @Input() prefillData: BayTransferPrefillData | null = null;
  @Output() transferSuccess = new EventEmitter<void>();
  @Output() cancelTransfer = new EventEmitter<void>();

  // Form (only toBayId and remarks in basic info header)
  bayTransferForm!: FormGroup;

  isReadOnly = false;
  isEditMode = false;
  isSubmitting = false;
  isSavingDraft = false;
  isLoadingDetail = false;
  transferId: string | null = null;
  returnUrl = '/operations/hub-management/bay-transfer';

  // Consignments (CN/GC) Multi-Select State
  selectedCnValues: string[] = [];
  selectedCnOptions: any[] = [];

  // GHU Items from selected CNs
  transferGhuList: TransferGhuItem[] = [];

  // Destination Bay selection
  selectedDestBayOption: any = null;

  // API Endpoints
  readonly endpoints = {
    bay: BAY_MASTER_ENDPOINT.GET_ALL,
    hubCnInv: HUB_INVENTORY_ENDPOINTS.GET_ALL, // 'hubCNInv/search-HubCNInv'
  };

  private get currentBranchId(): string {
    const signalBranchId = this.sessionCtx.branchId();
    if (signalBranchId) {
      return signalBranchId;
    }
    return typeof localStorage !== 'undefined'
      ? localStorage.getItem(SESSION_KEYS.BRANCH_ID) || ''
      : '';
  }

  // Payloads
  get destinationBayPayload(): Record<string, unknown> {
    const branchId = this.currentBranchId;
    return {
      sortOrder: 'asc',
      select: {
        id: true,
        bayNumber: true,
        branch: {
          select: {
            id: true,
            branchName: true,
            bayNumber: true,
          },
        },
        type: {
          select: {
            codeValue: true,
          },
        },
      },
      ...(branchId ? { filters: { branchId } } : {}),
      limit: 100,
    };
  }

  readonly cnSearchPayload = {
    page: 1,
    limit: 25,
    filters: {
      transactions: {
        some: {},
      },
    },
    include: {
      transactions: {
        where: {
          activityType: {
            in: ['shortage'],
          },
          bayNumber: {
            type: {
              codeValue: {
                in: ['shortage'],
                mode: 'insensitive',
              },
            },
          },
        },
        include: {
          bayNumber: {
            include: {
              type: true,
            },
          },
        },
      },
    },
  };

  // Table Columns
  readonly transferColumns: SortableFilterColumn[] = [
    {
      key: 'selected',
      header: '',
      width: '50px',
      type: 'checkbox',
      showHeaderCheckbox: true,
      align: 'center',
    },
    {
      key: 'gcNumber',
      header: this.t('label.consignmentNo', 'Consignment / CN#'),
      sortable: true,
      filterable: true,
      width: '160px',
    },
    {
      key: 'ghuName',
      header: this.t('label.ghuName', 'GHU Name / Code'),
      sortable: true,
      filterable: true,
      width: '200px',
    },
    {
      key: 'ghuDescription',
      header: this.t('label.description', 'Description'),
      sortable: true,
      filterable: true,
    },
    {
      key: 'quantity',
      header: this.t('label.quantity', 'Quantity'),
      sortable: true,
      width: '100px',
      align: 'right',
      getValue: (row: TransferGhuItem) => String(row.quantity ?? 1),
    },
    {
      key: 'weight',
      header: this.t('label.weightKg', 'Weight (kg)'),
      sortable: true,
      width: '120px',
      align: 'right',
      getValue: (row: TransferGhuItem) => `${row.weight ?? 0} kg`,
    },
    {
      key: 'goodsValue',
      header: this.t('label.goodsValue', 'Goods Value'),
      sortable: true,
      width: '120px',
      align: 'right',
      getValue: (row: TransferGhuItem) => `₹${row.goodsValue ?? 0}`,
    },
    {
      key: 'status',
      header: this.t('label.status', 'Status'),
      width: '110px',
      align: 'center',
    },
    {
      key: 'actions',
      header: this.t('label.action', 'Action'),
      width: '70px',
      align: 'center',
    },
  ];

  private formatBayLabel(bay: any): string {
    const bayNumber = bay?.bayNumber ?? bay?.branch?.bayNumber ?? '';
    const bayType = bay?.type?.codeValue ?? '';
    if (bayNumber && bayType) {
      return `${bayNumber} - ${bayType}`;
    }
    return bayNumber || bayType || '';
  }

  private formatBayOption(bay: any): any {
    if (!bay) {
      return null;
    }
    const bayNumber = bay?.bayNumber ?? bay?.branch?.bayNumber ?? '';
    return {
      ...bay,
      id: bay.id || bay.branch?.id || bay._id,
      bayNumber,
      bayLabel: this.formatBayLabel({ ...bay, bayNumber }),
    };
  }

  // Response Transforms
  bayResponseTransform = (res: any) => {
    const list = res?.data?.data || res?.data || res || [];
    const arr = Array.isArray(list) ? list : typeof list === 'object' ? [list] : [];
    return arr.map((bay: any) => this.formatBayOption(bay));
  };

  cnResponseTransform = (res: any): any[] => {
    const data = res?.data?.data ?? res?.data ?? res ?? [];
    const list = Array.isArray(data) ? data : data && typeof data === 'object' ? [data] : [];
    return list.map((item: any) => {
      const rawItems = Array.isArray(item.transactions)
        ? item.transactions
        : Array.isArray(item.shipmentDetails)
          ? item.shipmentDetails
          : [];

      return {
        id: item.id || item.gcId,
        gcId: item.gcId || item.id,
        gcNumber: item.docNumber || item.gcNumber || item.cnNumber || item.id,
        shipmentDetails: rawItems.map((s: any, idx: number) => {
          const bayLabel = s?.bayNumber?.bayNumber ? String(s.bayNumber.bayNumber) : '';
          const fallbackDescription = [bayLabel, s?.remarks || s?.activityType || '']
            .filter(Boolean)
            .join(' - ');

          return {
            id: s.id || `${item.id || item.gcId}-ghu-${idx}`,
            ghuName: String(s.packageNumber || s.ghuName || '').trim() || `GHU-${idx + 1}`,
            ghuDescription: s.ghuDescription ?? fallbackDescription,
            quantity: Number(s.quantity ?? 1),
            goodsValue: Number(s.goodsValue ?? 0),
            weight: Number(s.weight ?? 0),
          };
        }),
      };
    });
  };

  customCnSearchFilter = (searchTerm: string) => {
    const terms = String(searchTerm || '')
      .split(',')
      .map((term) => term.trim())
      .filter(Boolean);

    if (!terms.length) {
      return {};
    }

    return {
      OR: [
        ...terms.map((term) => ({
          docNumber: term,
          mode: 'insensitive',
        })),
        {
          transactions: {
            some: {
              packageNumber: {
                in: terms,
                mode: 'insensitive',
              },
            },
          },
        },
      ],
    };
  };

  cnClientFilterFn = (option: any, searchTerm: string): boolean => {
    const terms = String(searchTerm || '')
      .split(',')
      .map((term) => term.trim().toLowerCase())
      .filter(Boolean);

    if (!terms.length) {
      return true;
    }

    const gcNumber = String(option?.gcNumber || '').toLowerCase();
    const ghuNames = Array.isArray(option?.shipmentDetails)
      ? option.shipmentDetails.map((detail: any) => String(detail?.ghuName || '').toLowerCase())
      : [];

    return terms.some(
      (term) =>
        gcNumber.includes(term) ||
        ghuNames.some((ghuName: string) => ghuName.includes(term))
    );
  };

  private readonly navigationInfo: any;

  constructor() {
    const nav = this.router.getCurrentNavigation();
    this.navigationInfo =
      nav?.extras?.info ||
      (window.history.state?.info ?? window.history.state) ||
      {};
  }

  ngOnInit(): void {
    this.buildForm();
    if (this.isModal) {
      if (this.prefillData) {
        this.applyModalPrefill(this.prefillData);
      }
      return;
    }
    this.hydrateFromNavigation();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['prefillData'] && this.bayTransferForm) {
      this.applyModalPrefill(this.prefillData);
    }
  }

  private applyModalPrefill(data: BayTransferPrefillData | null): void {
    this.isSubmitting = false;
    this.isSavingDraft = false;
    this.selectedDestBayOption = null;
    this.bayTransferForm.reset({
      toBayId: null,
      remarks: '',
    });

    if (data && Array.isArray(data.items) && data.items.length > 0) {
      this.patchFormWithTransferDetail(data);
    } else {
      this.transferGhuList = [];
      this.selectedCnOptions = [];
      this.selectedCnValues = [];
    }
    this.cdr.markForCheck();
  }

  private buildForm(): void {
    this.bayTransferForm = this.fb.group({
      toBayId: [null, [Validators.required]],
      remarks: [''],
    });
  }

  private hydrateFromNavigation(): void {
    const info = this.navigationInfo || {};
    const initialValue = info['initialValue'] || {};
    const queryParamId = this.route.snapshot.queryParams['id'];
    const queryParamMode = this.route.snapshot.queryParams['mode'];

    this.isReadOnly = !!info['viewOnly'] || queryParamMode === 'view';
    this.isEditMode = queryParamMode === 'edit';
    const incomingReturnUrl = info['returnUrl'] || window.history.state?.info?.returnUrl;
    if (
      typeof incomingReturnUrl === 'string' &&
      incomingReturnUrl.startsWith('/operations/hub-management/bay-transfer')
    ) {
      this.returnUrl = incomingReturnUrl;
    } else {
      this.returnUrl = '/operations/hub-management/bay-transfer';
    }
    this.transferId = initialValue?.id || queryParamId || null;

    if (this.transferId) {
      this.loadTransferDetail(this.transferId, initialValue);
    } else if (initialValue && Object.keys(initialValue).length > 0) {
      this.patchFormWithTransferDetail(initialValue);
    }

    if (this.isReadOnly) {
      this.bayTransferForm.disable();
    }
  }

  private loadTransferDetail(id: string, fallbackData?: any): void {
    this.isLoadingDetail = true;
    this.hubService.getBaytransferDetail(id, {}).subscribe({
      next: (res: any) => {
        this.isLoadingDetail = false;
        const data = res?.data || fallbackData;
        if (data) {
          this.patchFormWithTransferDetail(data);
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoadingDetail = false;
        if (fallbackData && Object.keys(fallbackData).length > 0) {
          this.patchFormWithTransferDetail(fallbackData);
        }
        this.cdr.markForCheck();
      },
    });
  }

  private patchFormWithTransferDetail(data: any): void {
    if (!data) return;

    this.bayTransferForm.patchValue({
      toBayId: data.toBayId || data.destinationBayId,
      remarks: data.remarks || '',
    });

    if (data.toBay || data.destinationBay) {
      const bayData = data.toBay || data.destinationBay;
      this.selectedDestBayOption = this.formatBayOption(bayData);
    }

    if (data.items && Array.isArray(data.items)) {
      this.transferGhuList = data.items.map((it: any, idx: number) => ({
        id: it.id || it.ghuId || `ghu-${idx}`,
        cnId: it.cnId || it.consignmentId || '',
        gcNumber: it.gcNumber || it.consignmentNo || it.cnNumber || '',
        ghuName: it.ghuName || it.ghuCode || it.code || `GHU-${idx + 1}`,
        ghuDescription: it.ghuDescription || it.article || '',
        quantity: Number(it.quantity ?? 1),
        weight: Number(it.weight ?? 0),
        goodsValue: Number(it.goodsValue ?? 0),
        selected: it.selected !== false,
      }));

      // Populate selected CNs from items
      const uniqueCns = new Map<string, any>();
      this.transferGhuList.forEach((it) => {
        const cnKey = it.gcNumber || it.cnId;
        if (!cnKey) {
          return;
        }
        const detail = {
          id: it.id,
          ghuName: it.ghuName,
          ghuDescription: it.ghuDescription,
          quantity: it.quantity,
          weight: it.weight,
          goodsValue: it.goodsValue,
        };
        const existingCn = uniqueCns.get(cnKey);
        if (!existingCn) {
          uniqueCns.set(cnKey, {
            id: it.cnId || it.gcNumber,
            gcNumber: it.gcNumber || it.cnId,
            shipmentDetails: [detail],
          });
        } else {
          existingCn.shipmentDetails.push(detail);
        }
      });
      this.selectedCnOptions = Array.from(uniqueCns.values());
      this.selectedCnValues = this.selectedCnOptions.map((c) => c.id);
    }

    if (this.isReadOnly) {
      this.bayTransferForm.disable();
    }
  }

  // Dropdown Selection Handler
  onDestBaySelect(bay: any): void {
    this.selectedDestBayOption = bay;
    this.cdr.markForCheck();
  }

  // -------------------------------------------------------------
  // CN & GHU Multi-Selection Logic
  // -------------------------------------------------------------
  onCnOptionsSelected(options: any[]): void {
    this.selectedCnOptions = options || [];
    this.syncGhuItemsFromSelectedCns();
  }

  onCnValueChange(values: any[]): void {
    this.selectedCnValues = values || [];
    if (!this.selectedCnValues.length) {
      this.transferGhuList = [];
      this.cdr.markForCheck();
    }
  }

  syncGhuItemsFromSelectedCns(): void {
    const existingMap = new Map<string, TransferGhuItem>();
    this.transferGhuList.forEach((it) => {
      existingMap.set(it.id, it);
    });

    const newGhuList: TransferGhuItem[] = [];

    this.selectedCnOptions.forEach((cn: any) => {
      const cnId = cn.id;
      const gcNumber = cn.gcNumber || cn.cnNumber || cn.docNumber || cnId;
      const shipmentDetails = Array.isArray(cn.shipmentDetails) ? cn.shipmentDetails : [];

      shipmentDetails.forEach((ghu: any, idx: number) => {
        const ghuId = ghu.id || `${cnId}-ghu-${idx}`;
        const existing = existingMap.get(ghuId);

        if (existing) {
          newGhuList.push({
            ...existing,
            cnId,
            gcNumber,
          });
        } else {
          newGhuList.push({
            id: ghuId,
            cnId,
            gcNumber,
            ghuName: ghu.ghuName || `GHU-${idx + 1}`,
            ghuDescription: ghu.ghuDescription || '',
            quantity: Number(ghu.quantity ?? 1),
            weight: Number(ghu.weight ?? 0),
            goodsValue: Number(ghu.goodsValue ?? 0),
            selected: true,
          });
        }
      });
    });

    this.transferGhuList = newGhuList;
    this.cdr.markForCheck();
  }

  toggleSelectAllGhus(selected: boolean): void {
    if (this.isReadOnly) return;
    this.transferGhuList.forEach((it) => (it.selected = selected));
    this.cdr.markForCheck();
  }

  toggleSelectGhusForCn(gcNumber: string, selected: boolean): void {
    if (this.isReadOnly) return;
    this.transferGhuList.forEach((it) => {
      if (it.gcNumber === gcNumber) {
        it.selected = selected;
      }
    });
    this.cdr.markForCheck();
  }

  isAllGhusSelectedForCn(gcNumber: string): boolean {
    const items = this.transferGhuList.filter((it) => it.gcNumber === gcNumber);
    return items.length > 0 && items.every((it) => it.selected);
  }

  getSelectedGhuCountForCn(gcNumber: string): number {
    return this.transferGhuList.filter((it) => it.gcNumber === gcNumber && it.selected).length;
  }

  getTotalGhuCountForCn(gcNumber: string): number {
    return this.transferGhuList.filter((it) => it.gcNumber === gcNumber).length;
  }

  onGhuSelectionChange(): void {
    this.cdr.markForCheck();
  }

  removeGhuItem(index: number): void {
    if (this.isReadOnly) return;
    this.transferGhuList.splice(index, 1);
    this.cdr.markForCheck();
  }

  clearTransferTable(): void {
    if (this.isReadOnly) return;
    this.transferGhuList = [];
    this.selectedCnValues = [];
    this.selectedCnOptions = [];
    this.cdr.markForCheck();
  }

  get isAllGhusSelected(): boolean {
    return (
      this.transferGhuList.length > 0 &&
      this.transferGhuList.every((it) => it.selected)
    );
  }

  get selectedGhuItems(): TransferGhuItem[] {
    return this.transferGhuList.filter((item) => item.selected);
  }

  get totalSelectedWeight(): number {
    return this.selectedGhuItems.reduce(
      (sum, item) => sum + (Number(item.weight) || 0),
      0
    );
  }

  get totalSelectedQuantity(): number {
    return this.selectedGhuItems.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0),
      0
    );
  }

  get totalSelectedGoodsValue(): number {
    return this.selectedGhuItems.reduce(
      (sum, item) => sum + (Number(item.goodsValue) || 0),
      0
    );
  }

  extractGhuCode(item: TransferGhuItem): string {
    if (item.ghuName) {
      const match = item.ghuName.match(/\(([^)]+)\)/);
      if (match && match[1]) {
        return match[1].trim();
      }
      return item.ghuName.trim();
    }
    return item.id;
  }

  // -------------------------------------------------------------
  // Form Submission & Save (Draft / Submit)
  // -------------------------------------------------------------
  onSaveDraft(): void {
    if (this.bayTransferForm.invalid) {
      this.utilityService.showWarn(
        this.t('errorMessages.fillRequiredFields', 'Please fill all required fields.')
      );
      this.bayTransferForm.markAllAsTouched();
      return;
    }

    this.executeTransfer(this.bayTransferForm.getRawValue(), 'Draft');
  }

  onSubmitTransfer(): void {
    if (this.bayTransferForm.invalid) {
      this.utilityService.showWarn(
        this.t('errorMessages.fillRequiredFields', 'Please fill all required fields.')
      );
      this.bayTransferForm.markAllAsTouched();
      return;
    }

    if (this.selectedGhuItems.length === 0) {
      this.utilityService.showWarn(
        this.t(
          'errorMessages.selectAtLeastOneGhu',
          'Please select at least one GHU item to transfer.'
        )
      );
      return;
    }

    const formValue = this.bayTransferForm.getRawValue();
    const count = this.selectedGhuItems.length;
    const destCode =
      this.selectedDestBayOption?.bayNumber ||
      this.selectedDestBayOption?.branch?.bayNumber ||
      'Destination Bay';

    this.confirmationService.confirm({
      header: this.t('dialogs.confirmBayTransfer', 'Confirm Bay Transfer'),
      message: this.t(
        'dialogs.confirmBayTransferMsg',
        `Are you sure you want to submit and execute transfer of ${count} GHU item(s) to ${destCode}?`,
        { count, toBay: destCode }
      ),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.t('buttons.submit', 'Submit'),
      rejectLabel: this.t('buttons.cancel', 'Cancel'),
      accept: () => {
        this.executeTransfer(formValue, 'Submitted');
      },
    });
  }

  private executeTransfer(formValue: any, actionStatus: 'Draft' | 'Submitted'): void {
    if (actionStatus === 'Draft') {
      this.isSavingDraft = true;
    } else {
      this.isSubmitting = true;
    }
    this.cdr.markForCheck();

    const selectedItems = this.selectedGhuItems;

    // Group selected GHUs by Consignment (cnNumber)
    const ghuByCn = new Map<string, string[]>();
    selectedItems.forEach((item) => {
      const cn = item.gcNumber || item.cnId;
      const ghuCode = this.extractGhuCode(item);
      if (!ghuByCn.has(cn)) {
        ghuByCn.set(cn, []);
      }
      ghuByCn.get(cn)!.push(ghuCode);
    });

    // Payloads strictly matching the required API structure:
    // {
    //   "toBayId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    //   "ghuList": ["GHU001", "GHU002"],
    //   "cnNumber": "CN-2026-0001",
    //   "remarks": "Shifted to Staging Bay"
    // }
    const payloads = Array.from(ghuByCn.entries()).map(([cnNumber, ghuList]) => ({
      toBayId: formValue.toBayId,
      ghuList: ghuList,
      cnNumber: cnNumber,
      remarks: formValue.remarks || '',
    }));

    const requests$: Observable<any> =
      payloads.length === 1
        ? this.hubService.bayToBayTransfer(payloads[0])
        : forkJoin(payloads.map((p) => this.hubService.bayToBayTransfer(p)));

    requests$.subscribe({
      next: () => {
        this.isSavingDraft = false;
        this.isSubmitting = false;
        const msg =
          actionStatus === 'Draft'
            ? this.t('info.bayTransferSavedSuccess', 'Bay transfer saved successfully.')
            : this.t('info.bayTransferSuccess', 'Bay Transfer submitted and executed successfully.');
        this.utilityService.showSuccess(msg);
        if (this.isModal) {
          this.transferSuccess.emit();
        } else {
          this.navigateBack();
        }
      },
      error: (err: any) => {
        this.isSavingDraft = false;
        this.isSubmitting = false;
        this.cdr.markForCheck();
        const msg =
          err?.error?.message ||
          (actionStatus === 'Draft'
            ? this.t('errorMessages.errorSavingBayTransfer', 'Error saving Bay Transfer.')
            : this.t('errorMessages.errorExecutingBayTransfer', 'Error executing Bay Transfer.'));
        this.utilityService.showError(msg);
      },
    });
  }

  navigateBack(): void {
    const targetUrl =
      this.returnUrl &&
        typeof this.returnUrl === 'string' &&
        this.returnUrl.startsWith('/operations/hub-management/bay-transfer')
        ? this.returnUrl
        : '/operations/hub-management/bay-transfer';
    this.router.navigateByUrl(targetUrl);
  }

  onCancel(): void {
    if (this.isModal) {
      this.cancelTransfer.emit();
      return;
    }
    this.navigateBack();
  }
}
