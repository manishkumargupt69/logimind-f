import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { InputTextModule } from 'primeng/inputtext';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { TextareaModule } from 'primeng/textarea';
import { DatePickerModule } from 'primeng/datepicker';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { CheckboxModule } from 'primeng/checkbox';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { primeNgModules } from '@/importPrimeNg';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { HubManagementService } from '../../hub.service';
import { of, Subject, Subscription } from 'rxjs';
import { catchError, debounceTime, delay, distinctUntilChanged, finalize, map, switchMap, takeUntil } from 'rxjs/operators';
import { AdminService } from '@/pages/masterData/admin/admin.service';
import { ScannerService } from '@/core/services/scanner.service';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { LazyMultiselectDropdownComponent } from '@/shared/lazy-multiselect-dropdown/lazy-multiselect-dropdown.component';
import { SimpleDocumentUploadComponent } from '@/shared/components/simple-document-upload/simple-document-upload.component';
import { FileUploadConfig, UploadedFile } from '@/shared/components/file-upload';
import { LOCATION_ENDPOINTS, QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';

export interface FreightGhuRow {
  id: string;
  gcId: string;
  docNumber: string;
  packageNumber: string;
  branchName: string;
  nextLocationName: string;
  totalWeight: number;
  totalVolume: number;
  quantity: number;
  ghuSrNo: string;
  ghuName: string;
  status: string;
  damaged: boolean;
  gcNumber: string;
  transactionId?: string;
  isConsolidated?: boolean;
  isScanned?: boolean;
  damageRemarks?: string;
  labelSerialId?: string;
  ghuid?: string;
  serialNo?: string;
  gcTotalPackages?: number;
  gcTotalWeight?: number;
  gcTotalVolume?: number;
  weightUom?: string;
  volumeUom?: string;
  depsCount?: number;
}

export interface DamageDialogData {
  damageRemark: string;
  damageType: string;
  damageSeverity: string;
  incidentDateTime?: Date | null;
}

@Component({
  selector: 'app-freight-consolidate',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TableModule,
    DropdownModule,
    MultiSelectModule,
    ButtonModule,
    InputTextModule,
    DialogModule,
    TextareaModule,
    DatePickerModule,
    TooltipModule,
    TagModule,
    CheckboxModule,
    ConfirmDialogModule,
    SortableFilterTableComponent,
    LazyDropdownComponent,
    LazyMultiselectDropdownComponent,
    SimpleDocumentUploadComponent,
    primeNgModules
  ],
  providers: [ConfirmationService],
  templateUrl: './freight-consolidate.component.html',
  styleUrls: ['./freight-consolidate.component.scss']
})
export class FreightConsolidateComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private hubService = inject(HubManagementService);
  private adminService = inject(AdminService);
  private utilityService = inject(UtilityService);
  private translationService = inject(TranslationService);
  private scannerService = inject(ScannerService);
  private cdr = inject(ChangeDetectorRef);
  private confirmationService = inject(ConfirmationService);

  readonly t = this.translationService.translate.bind(this.translationService);
  quickCodeUrl = QUICK_CODE_ENDPOINTS.GET_ALL;

  consolidateForm!: FormGroup;

  readonly locationEndpoint = LOCATION_ENDPOINTS.GET_ALL;
  readonly branchPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc'
  };
  selectedBranchData: any = null;

  onBranchSelect(option: any): void {
    this.selectedBranchData = option || null;
    const branchId = option?.id || '';
    this.consolidateForm.patchValue({ branchId });
    if (option) {
      this.branchOptions = [option];
    }
  }

  private loadInitialBranch(branchId: string): void {
    if (!branchId) return;
    this.adminService.getLocation({ page: 1, limit: 10, filters: { id: branchId } }).subscribe({
      next: (res: any) => {
        const match = res?.data?.data?.[0];
        if (match) {
          this.selectedBranchData = match;
          this.branchOptions = [match];
        }
      },
      error: (err: any) => {
        console.error('Branch load error:', err);
      }
    });
  }

  branchOptions: any[] = [];
  nextLocationOptions: any[] = [];

  hasSearched = false;
  isSearching = false;
  isRefreshing = false;
  isScanning = false;
  isSaving = false;
  layoutMode: 'side' | 'list' = 'side';

  toggleLayoutMode(): void {
    this.layoutMode = this.layoutMode === 'side' ? 'list' : 'side';
  }

  eligibleItems: FreightGhuRow[] = [];
  filteredEligibleItems: FreightGhuRow[] = [];
  selectedEligibleItems: FreightGhuRow[] = [];

  scannedItems: FreightGhuRow[] = [];
  selectedScannedItem: FreightGhuRow | null = null;
  selectedScannedItems: FreightGhuRow[] = [];

  private destroy$ = new Subject<void>();
  private branchTypeahead$ = new Subject<string>();
  private nextLocationTypeahead$ = new Subject<string>();

  // Scanner state (similar to trip-transhipment)
  isScanningActive = signal<boolean>(false);
  scannerStatus = signal<'Stopped' | 'Ready' | 'Processing'>('Stopped');
  lastScannedGhu = signal<string | null>(null);
  scannerBuffer = signal<string>('');
  isScannerAttached = signal<boolean>(false);

  private scanQueue: string[] = [];
  private isProcessingScan = false;
  private scannerSubscription: Subscription | null = null;
  private bufferSubscription: Subscription | null = null;
  private deviceAttachedSubscription: Subscription | null = null;

  // Table columns for SortableFilterTable
  tableColumnsEligible: SortableFilterColumn[] = [
    { key: 'select', header: '', sortable: false, filterable: false, width: '40px', minWidth: '40px', type: 'checkbox', showHeaderCheckbox: true, align: 'center' },
    { key: 'gcNumber', header: 'CN Number', sortable: true, filterable: true, minWidth: '120px' },
    { key: 'ghuSrNo', header: 'GHU Label Serial', sortable: true, filterable: true, minWidth: '130px' },
    { key: 'ghuName', header: 'GHU Name', sortable: true, filterable: true, minWidth: '140px' },
    { key: 'quantity', header: 'Qty', sortable: true, filterable: false, width: '65px', minWidth: '55px', align: 'right' },
    {
      key: 'totalVolume',
      header: 'Vol',
      sortable: true,
      filterable: false,
      width: '85px',
      minWidth: '70px',
      align: 'right',
      getValue: (row: FreightGhuRow) => {
        if (row?.totalVolume == null) return '';
        const num = Number(row.totalVolume);
        const formatted = isNaN(num) ? String(row.totalVolume) : num.toFixed(2);
        return row.volumeUom ? `${formatted} ${row.volumeUom}` : formatted;
      }
    },
    {
      key: 'totalWeight',
      header: 'Wt',
      sortable: true,
      filterable: false,
      width: '85px',
      minWidth: '70px',
      align: 'right',
      getValue: (row: FreightGhuRow) => {
        if (row?.totalWeight == null) return '';
        const num = Number(row.totalWeight);
        const formatted = isNaN(num) ? String(row.totalWeight) : num.toFixed(2);
        return row.weightUom ? `${formatted} ${row.weightUom}` : formatted;
      }
    },
    { key: 'nextLocationName', header: 'Next Location', sortable: true, filterable: true, minWidth: '130px' },
    { key: 'status', header: 'Status', sortable: true, filterable: true, width: '90px', minWidth: '80px', align: 'center' }
  ];

  tableColumnsScanned: SortableFilterColumn[] = [
    { key: 'select', header: '', sortable: false, filterable: false, width: '40px', minWidth: '40px', type: 'checkbox', showHeaderCheckbox: true, align: 'center' },
    { key: 'action', header: 'Action', sortable: false, filterable: false, width: '70px', minWidth: '65px', align: 'center' },
    { key: 'gcNumber', header: 'CN Number', sortable: true, filterable: true, minWidth: '120px' },
    { key: 'ghuSrNo', header: 'GHU Label Serial', sortable: true, filterable: true, minWidth: '130px' },
    { key: 'ghuName', header: 'GHU Name', sortable: true, filterable: true, minWidth: '140px' },
    { key: 'quantity', header: 'Qty', sortable: true, filterable: false, width: '65px', minWidth: '55px', align: 'right' },
    {
      key: 'totalVolume',
      header: 'Vol',
      sortable: true,
      filterable: false,
      width: '85px',
      minWidth: '70px',
      align: 'right',
      getValue: (row: FreightGhuRow) => {
        if (row?.totalVolume == null) return '';
        const num = Number(row.totalVolume);
        const formatted = isNaN(num) ? String(row.totalVolume) : num.toFixed(2);
        return row.volumeUom ? `${formatted} ${row.volumeUom}` : formatted;
      }
    },
    {
      key: 'totalWeight',
      header: 'Wt',
      sortable: true,
      filterable: false,
      width: '85px',
      minWidth: '70px',
      align: 'right',
      getValue: (row: FreightGhuRow) => {
        if (row?.totalWeight == null) return '';
        const num = Number(row.totalWeight);
        const formatted = isNaN(num) ? String(row.totalWeight) : num.toFixed(2);
        return row.weightUom ? `${formatted} ${row.weightUom}` : formatted;
      }
    },
    { key: 'nextLocationName', header: 'Next Location', sortable: true, filterable: true, minWidth: '130px' },
    { key: 'status', header: 'Status', sortable: true, filterable: true, width: '90px', minWidth: '80px', align: 'center' }
  ];

  eligibleHeaderChecked = false;
  isScannedHeaderChecked = false;

  // DEPS Dialog State (Incident creation matching hub-loading / trip execution)
  showDepsDialog = signal<boolean>(false);
  selectedGhuForDamage = signal<string>('');
  isGhuFieldDisabled = signal<boolean>(true);
  selectedCnForDamage = signal<string>('');
  selectedCnIdForDamage = signal<string>('');
  depsType = signal<'Damage' | 'Pilferage'>('Damage');
  depsImages = signal<UploadedFile[]>([]);
  maxDate = new Date();
  loadingGhuHistory = signal<boolean>(false);
  ghuHistoryList = signal<any[]>([]);
  activeHistoryImage = signal<string | null>(null);
  isMarkingDamage = false;

  damageDialogData: DamageDialogData = {
    damageRemark: '',
    damageType: '',
    damageSeverity: '',
    incidentDateTime: new Date()
  };

  depsSeverityPayload = { filters: { codeType: 'DEPSDamageSeverity' } };
  depsTypePayload = computed(() => ({
    filters: { codeType: this.depsType() === 'Damage' ? 'DEPSDamageType' : 'DEPSPilferageType' }
  }));

  imageUploadConfig: FileUploadConfig = {
    maxFileSize: 5,
    allowedFileTypes: ['.jpg', '.jpeg', '.png'],
    multipleFiles: true,
    showPreview: true
  };

  get canMarkDamage(): boolean {
    return Boolean(this.selectedScannedItem) && !this.isMarkingDamage;
  }

  private cnRootSummaryMap = new Map<string, { totalPackages: number; totalWeight: number; totalVolume: number }>();

  private calculateUniqueCnSummary(rows: FreightGhuRow[]): { totalPackages: number; totalWeight: number; totalVolume: number } {
    if (!rows || rows.length === 0) {
      return { totalPackages: 0, totalWeight: 0, totalVolume: 0 };
    }

    const seenCnKeys = new Set<string>();
    let totalPackages = 0;
    let totalWeight = 0;
    let totalVolume = 0;

    for (const row of rows) {
      const rawKey = (row.gcNumber || row.docNumber || row.gcId || '').toString().trim();
      if (!rawKey) continue;
      const lookupKey = rawKey.toLowerCase();
      if (seenCnKeys.has(lookupKey)) continue;
      seenCnKeys.add(lookupKey);

      // Root level unique CN totalVolume and totalWeight from gcs array
      const rootCn = this.cnRootSummaryMap.get(rawKey) ||
                     this.cnRootSummaryMap.get(lookupKey) ||
                     (row.gcId ? (this.cnRootSummaryMap.get(row.gcId) || this.cnRootSummaryMap.get(row.gcId.toLowerCase())) : null);

      if (rootCn) {
        totalPackages += rootCn.totalPackages;
        totalWeight += rootCn.totalWeight;
        totalVolume += rootCn.totalVolume;
      } else {
        const cnPkgs = (row.gcTotalPackages !== undefined && row.gcTotalPackages !== null && row.gcTotalPackages > 0)
          ? Number(row.gcTotalPackages)
          : Number(row.quantity || 1);
        const cnWt = (row.gcTotalWeight !== undefined && row.gcTotalWeight !== null)
          ? Number(row.gcTotalWeight)
          : Number(row.totalWeight || 0);
        const cnVol = (row.gcTotalVolume !== undefined && row.gcTotalVolume !== null)
          ? Number(row.gcTotalVolume)
          : Number(row.totalVolume || 0);

        totalPackages += cnPkgs;
        totalWeight += cnWt;
        totalVolume += cnVol;
      }
    }

    return {
      totalPackages,
      totalWeight: Number(totalWeight.toFixed(2)),
      totalVolume: Number(totalVolume.toFixed(2))
    };
  }

  get eligibleSummary(): { totalPackages: number; totalWeight: number; totalVolume: number } {
    return this.calculateUniqueCnSummary(this.filteredEligibleItems);
  }

  get eligibleTotalPackages(): number {
    return this.eligibleSummary.totalPackages;
  }

  get eligibleTotalWeight(): number {
    return this.eligibleSummary.totalWeight;
  }

  get eligibleTotalVolume(): number {
    return this.eligibleSummary.totalVolume;
  }

  get scannedSummary(): { totalPackages: number; totalWeight: number; totalVolume: number } {
    return this.calculateUniqueCnSummary(this.scannedItems);
  }

  get consolidateTotalPackages(): number {
    return this.scannedSummary.totalPackages;
  }

  get consolidateTotalWeight(): number {
    return this.scannedSummary.totalWeight;
  }

  get consolidateTotalVolume(): number {
    return this.scannedSummary.totalVolume;
  }

  ngOnInit(): void {
    const storedBranchId = localStorage.getItem('selectBranchId') || '';

    this.consolidateForm = this.fb.group({
      branchId: [storedBranchId || '', Validators.required],
      nextLocationIds: [[], Validators.required],
      scanInput: ['']
    });

    this.initTypeahead();

    if (storedBranchId) {
      this.loadInitialBranch(storedBranchId);
    }
    this.loadNextLocations();

    this.consolidateForm.get('scanInput')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((value: string) => {
        this.filterEligible(value || '');
      });

    // Scanner subscriptions matching trip-transhipment
    this.scannerSubscription = this.scannerService.getScanObservable().subscribe(data => {
      if (data && this.isScanningActive()) {
        this.handleScan(data);
      }
    });

    this.bufferSubscription = this.scannerService.getBufferObservable().subscribe(buf => {
      this.scannerBuffer.set(buf);
      this.cdr.markForCheck();
    });

    this.deviceAttachedSubscription = this.scannerService.getDeviceAttachedObservable().subscribe(attached => {
      this.isScannerAttached.set(attached);
      if (!attached && this.isScanningActive()) {
        this.isScanningActive.set(false);
        this.scannerStatus.set('Stopped');
        this.cdr.markForCheck();
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.scannerSubscription) {
      this.scannerSubscription.unsubscribe();
    }
    if (this.bufferSubscription) {
      this.bufferSubscription.unsubscribe();
    }
    if (this.deviceAttachedSubscription) {
      this.deviceAttachedSubscription.unsubscribe();
    }
    this.scannerService.stop();
  }

  // --- Scanner Control (trip-transhipment style) ---
  async toggleScanner(): Promise<void> {
    if (this.isScanningActive()) {
      this.scannerService.stop();
      this.isScanningActive.set(false);
      this.scannerStatus.set('Stopped');
      this.cdr.markForCheck();

      if (this.isScannerAttached()) {
        this.confirmationService.confirm({
          key: 'consolidateConfirm',
          message: this.t('dialogs.confirmDisconnectScanner', 'Do you also want to disconnect the scanner device?'),
          header: this.t('dialogs.disconnectScanner', 'Disconnect Scanner'),
          icon: 'pi pi-exclamation-triangle',
          accept: async () => {
            await this.scannerService.disconnectScanner();
            this.cdr.markForCheck();
          }
        });
      }
    } else {
      if (!this.isScannerAttached()) {
        const granted = await this.scannerService.requestScannerPermission();
        if (!granted) {
          this.utilityService.showWarn(this.t('errorMessages.scannerNotConnected', 'Scanner is not connected. Please connect a scanner first.'));
          return;
        }
      }
      this.scannerService.start();
      this.isScanningActive.set(true);
      this.scannerStatus.set('Ready');
      this.cdr.markForCheck();
    }
  }

  private handleScan(serial: string): void {
    if (!serial) return;
    this.scanQueue.push(serial.trim());
    if (!this.isProcessingScan) {
      this.processNextScan();
    }
  }

  private async processNextScan(): Promise<void> {
    if (this.scanQueue.length === 0) {
      this.isProcessingScan = false;
      this.scannerStatus.set('Ready');
      this.cdr.markForCheck();
      return;
    }

    this.isProcessingScan = true;
    this.scannerStatus.set('Processing');
    this.cdr.markForCheck();

    const input = this.scanQueue.shift();
    if (input) {
      this.lastScannedGhu.set(input);
      this.consolidateForm.get('scanInput')?.setValue(input);
      this.onScan();
    }

    await new Promise(resolve => setTimeout(resolve, 300));
    this.processNextScan();
  }

  onBranchTypeahead(searchText: string): void {
    this.branchTypeahead$.next(searchText || '');
  }

  onNextLocationTypeahead(searchText: string): void {
    this.nextLocationTypeahead$.next(searchText || '');
  }

  onClearFilters(): void {
    const storedBranchId = localStorage.getItem('selectBranchId') || '';
    this.consolidateForm.reset({
      branchId: storedBranchId || '',
      nextLocationIds: [],
      scanInput: ''
    });

    this.cnRootSummaryMap.clear();
    this.hasSearched = false;
    this.eligibleItems = [];
    this.filteredEligibleItems = [];
    this.selectedEligibleItems = [];
    this.scannedItems = [];
    this.selectedScannedItem = null;
    this.selectedScannedItems = [];
    this.eligibleHeaderChecked = false;
    this.isScannedHeaderChecked = false;
    this.lastScannedGhu.set(null);
  }

  onSearch(): void {
    if (this.isSearching) return;

    const branchId = (this.consolidateForm.get('branchId')?.value as string) || '';
    const nextLocationIds = this.getSelectedNextLocationIds();

    if (!branchId || nextLocationIds.length === 0) {
      this.consolidateForm.get('branchId')?.markAsTouched();
      this.consolidateForm.get('nextLocationIds')?.markAsTouched();
      this.utilityService.showWarn('Location (Branch) and Next Location are mandatory to search.');
      return;
    }

    this.hasSearched = true;
    this.selectedEligibleItems = [];
    this.selectedScannedItem = null;
    this.eligibleHeaderChecked = false;
    this.isScannedHeaderChecked = false;

    this.refreshBranchGcsLists({ mode: 'search', clearScanInput: true });
  }

  onScan(): void {
    const branchId = (this.consolidateForm.get('branchId')?.value as string) || '';
    const nextLocationIds = this.getSelectedNextLocationIds();
    if (!this.hasSearched || !branchId || nextLocationIds.length === 0) {
      this.utilityService.showWarn('Please search with Location (Branch) and Next Location before scanning.');
      return;
    }

    let scanTargets: FreightGhuRow[] = [];

    if (this.selectedEligibleItems.length > 0) {
      scanTargets = [...this.selectedEligibleItems];
    } else {
      const scanValue = (this.consolidateForm.get('scanInput')?.value || '').trim().toLowerCase();
      if (scanValue) {
        const ghuMatch = this.eligibleItems.find(row => {
          const serial = (row.packageNumber || row.serialNo || row.ghuSrNo || '').toString().trim().toLowerCase();
          return serial && serial !== '-' && serial === scanValue;
        });

        if (ghuMatch) {
          scanTargets = [ghuMatch];
        } else {
          const gcMatches = this.eligibleItems.filter(row => {
            const gcNumber = (row.gcNumber || row.docNumber || '').toString().toLowerCase();
            return gcNumber === scanValue;
          });
          if (gcMatches.length) scanTargets = [...gcMatches];
        }
      }
    }

    if (scanTargets.length === 0) {
      const scanVal = (this.consolidateForm.get('scanInput')?.value || '').trim();
      if (scanVal) {
        const alreadyScanned = this.scannedItems.some(row => {
          const serial = (row.packageNumber || row.serialNo || row.ghuSrNo || '').toString().trim().toLowerCase();
          const gcNumber = (row.gcNumber || row.docNumber || '').toString().toLowerCase();
          const matchesSerial = Boolean(serial && serial !== '-' && serial === scanVal.toLowerCase());
          const matchesGc = Boolean(gcNumber && gcNumber === scanVal.toLowerCase());
          return matchesSerial || matchesGc;
        });
        if (alreadyScanned) {
          this.utilityService.showWarn(`Item ${scanVal} is already scanned.`);
        } else {
          this.utilityService.showWarn(`Item ${scanVal} not found in eligible list.`);
        }
      }
      return;
    }

    if (this.isScanning) return;

    this.isScanning = true;

    const payload = {
      scanPurpose: 'consolidation',
      items: scanTargets.map(row => {
        const rawSerial = (row.packageNumber || row.serialNo || row.ghuSrNo || '').toString().trim();
        const serial = rawSerial && rawSerial !== '-' ? rawSerial : '';
        const cnNo = (row.gcNumber || row.docNumber || '').toString().trim();
        return {
          docNumber: cnNo,
          packageNumber: serial
        };
      })
    };

    this.hubService.scanHubReceipt(payload).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message || 'GHU(s) scanned successfully.');
        this.selectedEligibleItems = [];
        this.selectedScannedItem = null;
        this.eligibleHeaderChecked = false;
        this.isScannedHeaderChecked = false;
        this.consolidateForm.get('scanInput')?.setValue('');
        this.filterEligible('');
        this.isScanning = false;
        this.refreshBranchGcsLists({ mode: 'refresh', clearScanInput: true });
      },
      error: (err: any) => {
        this.isScanning = false;
        console.error('Consolidate scan error:', err);
        this.utilityService.showError(err?.error?.message || 'Failed to scan GHU(s).');
      }
    });
  }

  // --- Selection helpers for SortableFilterTable ---
  toggleAllEligible(checked: boolean): void {
    this.eligibleHeaderChecked = checked;
    if (checked) {
      this.selectedEligibleItems = [...this.filteredEligibleItems];
    } else {
      this.selectedEligibleItems = [];
    }
  }

  isEligibleSelected(row: FreightGhuRow): boolean {
    return this.selectedEligibleItems.some(r => r.id === row.id);
  }

  toggleEligibleRow(row: FreightGhuRow): void {
    const idx = this.selectedEligibleItems.findIndex(r => r.id === row.id);
    if (idx >= 0) {
      this.selectedEligibleItems = this.selectedEligibleItems.filter(r => r.id !== row.id);
    } else {
      this.selectedEligibleItems = [...this.selectedEligibleItems, row];
    }
    this.eligibleHeaderChecked =
      this.selectedEligibleItems.length === this.filteredEligibleItems.length && this.filteredEligibleItems.length > 0;
  }

  toggleAllScanned(checked: boolean): void {
    this.isScannedHeaderChecked = checked;
    if (checked) {
      this.selectedScannedItems = [...this.scannedItems];
    } else {
      this.selectedScannedItems = [];
    }
    this.selectedScannedItem = this.selectedScannedItems[0] || null;
  }

  isScannedSelected(row: FreightGhuRow): boolean {
    return this.selectedScannedItems.some(r => r.id === row.id);
  }

  toggleScannedRow(row: FreightGhuRow): void {
    const idx = this.selectedScannedItems.findIndex(r => r.id === row.id);
    if (idx >= 0) {
      this.selectedScannedItems = this.selectedScannedItems.filter(r => r.id !== row.id);
    } else {
      this.selectedScannedItems = [...this.selectedScannedItems, row];
    }
    this.selectedScannedItem = this.selectedScannedItems[0] || null;
    this.isScannedHeaderChecked = this.scannedItems.length > 0 && this.selectedScannedItems.length === this.scannedItems.length;
  }

  onUndoScanned(targetRow?: FreightGhuRow, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }

    let itemsToUndo: FreightGhuRow[] = [];
    if (targetRow) {
      itemsToUndo = [targetRow];
    } else if (this.selectedScannedItems.length > 0) {
      itemsToUndo = [...this.selectedScannedItems];
    } else if (this.selectedScannedItem) {
      itemsToUndo = [this.selectedScannedItem];
    }

    if (itemsToUndo.length === 0) {
      this.utilityService.showWarn(this.t('errorMessages.selectItemsToUndo', 'Please select at least one scanned item to undo.'));
      return;
    }

    const undoIds = new Set(itemsToUndo.map(i => i.id));

    // Dummy API simulation (ready to be bound to backend undo API endpoint)
    of({ success: true, message: 'Scan undone successfully.' })
      .pipe(delay(150), takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.scannedItems = this.scannedItems.filter(item => !undoIds.has(item.id));
          const restored = itemsToUndo.map(item => ({ ...item, isScanned: false, status: 'Pending' }));
          this.eligibleItems = [...restored, ...this.eligibleItems];
          this.filterEligible(this.consolidateForm?.get('scanInput')?.value || '');

          this.selectedScannedItems = this.selectedScannedItems.filter(item => !undoIds.has(item.id));
          if (this.selectedScannedItem && undoIds.has(this.selectedScannedItem.id)) {
            this.selectedScannedItem = this.selectedScannedItems[0] || null;
          }
          this.isScannedHeaderChecked = false;

          this.utilityService.showSuccess(res?.message || this.t('info.scanUndoneSuccessfully', 'Scan undone successfully.'));
          this.cdr.markForCheck();
        },
        error: (err: any) => {
          this.utilityService.showError(err?.message || 'Failed to undo scan.');
        }
      });
  }

  // --- DEPS Dialog Implementation (same as hub-loading / trip execution) ---
  isGhuNumberBlank(ghu?: string | null): boolean {
    if (ghu === null || ghu === undefined) return true;
    const trimmed = String(ghu).trim();
    return trimmed === '' || trimmed === '-' || trimmed.toLowerCase() === 'unknown' || trimmed.toLowerCase() === 'null';
  }

  openDepsDialog(row: FreightGhuRow, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.updateMaxDate();
    const rawGhu = row.ghuSrNo || row.packageNumber || '';
    const isBlank = this.isGhuNumberBlank(rawGhu);
    const cleanGhu = isBlank ? '' : String(rawGhu).trim();
    this.selectedGhuForDamage.set(cleanGhu);
    this.isGhuFieldDisabled.set(!isBlank);
    this.selectedCnForDamage.set(row.docNumber || row.gcNumber || '');
    this.selectedCnIdForDamage.set(row.gcId || row.id || '');
    this.depsType.set('Damage');
    this.depsRemarkReset();
    this.depsImages.set([]);
    this.showDepsDialog.set(true);
    this.fetchGhuDepsHistory(cleanGhu || null, this.selectedCnIdForDamage());
    this.cdr.markForCheck();
  }

  onOpenDepsForSelected(): void {
    if (!this.selectedScannedItem) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectConsignmentForDeps', 'Please select a scanned item to mark DEPS.')
      );
      return;
    }
    this.openDepsDialog(this.selectedScannedItem);
  }

  updateMaxDate(): void {
    this.maxDate = new Date();
  }

  private depsRemarkReset(): void {
    this.damageDialogData = {
      damageRemark: '',
      damageType: '',
      damageSeverity: '',
      incidentDateTime: this.maxDate
    };
  }

  onDepsTypeChange(newType: 'Damage' | 'Pilferage'): void {
    this.depsType.set(newType);
    this.damageDialogData.damageType = '';
    this.damageDialogData.damageSeverity = '';
    this.cdr.markForCheck();
  }

  onDepsImagesChange(files: UploadedFile[]): void {
    this.depsImages.set([...files]);
    this.cdr.markForCheck();
  }

  closeDamageDialog(): void {
    this.showDepsDialog.set(false);
    this.selectedGhuForDamage.set('');
    this.selectedCnForDamage.set('');
    this.selectedCnIdForDamage.set('');
    this.depsImages.set([]);
    this.isGhuFieldDisabled.set(true);
    this.depsRemarkReset();
    this.cdr.markForCheck();
  }

  fetchGhuDepsHistory(ghu: string | null, cnId: string): void {
    this.loadingGhuHistory.set(true);
    this.ghuHistoryList.set([]);
    this.cdr.markForCheck();

    const payload = ghu ? { ghuSerialNo: ghu } : {};

    this.hubService.getGhuDepsHistory(cnId, payload).pipe(
      finalize(() => {
        this.loadingGhuHistory.set(false);
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (res: any) => {
        const data = res?.data?.data || res?.data || res || [];
        const rawList = Array.isArray(data) ? data : (data && typeof data === 'object' ? [data] : []);
        const flattenedList: any[] = [];
        rawList.forEach(item => {
          if (!item) return;
          const incidents = Array.isArray(item.incidents) ? item.incidents : [];
          incidents.forEach((inc: any) => {
            if (!inc) return;
            flattenedList.push({
              caseId: item.id,
              depsCaseNumber: item.depsCaseNumber,
              createdAt: item.createdAt || inc.createdAt || inc.incidentDateTime,
              totalClaimAmount: item.totalClaimAmount,
              incidentId: inc.id,
              depsIncidentNumber: inc.depsIncidentNumber,
              incidentLocation: inc.incidentLocation,
              incidentEvent: inc.incidentEvent,
              incidentDateTime: inc.incidentDateTime,
              incidentReportingDateTime: inc.incidentReportingDateTime,
              damageType: inc.damageType,
              damageSeverity: inc.damageSeverity,
              damageRemark: inc.damageRemark,
              depsType: inc.depsType,
              images: Array.isArray(inc.photosVideos)
                ? inc.photosVideos.map((img: any) => img.signedUrl || img.url)
                : (Array.isArray(inc.images) ? inc.images : [])
            });
          });
        });
        this.ghuHistoryList.set(flattenedList);
      },
      error: (err: any) => {
        console.error('Fetch GHU history error:', err);
      }
    });
  }

  confirmDepsSubmit(): void {
    const cnNumber = this.selectedCnForDamage();
    const ghu = this.selectedGhuForDamage()?.trim();
    const type = this.depsType();

    if (this.isGhuNumberBlank(ghu)) {
      this.utilityService.showWarn(
        this.t('errorMessages.ghuNumberRequired', 'GHU Number is required to save DEPS case.')
      );
      return;
    }
    if (!cnNumber) return;

    if (
      !this.damageDialogData.damageRemark ||
      !this.damageDialogData.damageType ||
      !this.damageDialogData.damageSeverity ||
      !this.damageDialogData.incidentDateTime
    ) {
      this.utilityService.showWarn(
        this.t('errorMessages.requiredValidation', 'Please fill all required fields.')
      );
      return;
    }

    if (this.depsImages().length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.depsImageRequired', 'Please upload at least one document.')
      );
      return;
    }

    const payloadData = {
      cnId: this.selectedCnIdForDamage() || '',
      damagePurpose: 'consolidation',
      docNumber: cnNumber,
      packageNumber: ghu,
      damageRemark: this.damageDialogData.damageRemark,
      damageType: this.damageDialogData.damageType,
      damageSeverity: this.damageDialogData.damageSeverity,
      incidentDateTime: this.damageDialogData.incidentDateTime
        ? new Date(this.damageDialogData.incidentDateTime).toISOString()
        : null,
      depsType: type
    };

    this.isMarkingDamage = true;
    this.cdr.markForCheck();

    const formData = new FormData();
    formData.append('data', JSON.stringify(payloadData));

    this.depsImages().forEach(file => {
      if (file.originalFile instanceof File) {
        formData.append('files', file.originalFile, file.name);
      }
    });

    this.hubService.markGhuDeps(formData).pipe(
      finalize(() => {
        this.isMarkingDamage = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(
          res?.message || this.t('info.depsMarkedSuccessfully', 'Case marked successfully.')
        );
        this.closeDamageDialog();

        // Update damage state in lists
        const updateRow = (r: FreightGhuRow) => {
          if (
            (r.gcNumber === cnNumber || r.docNumber === cnNumber) &&
            (r.ghuSrNo === ghu || r.packageNumber === ghu)
          ) {
            r.damaged = true;
            r.status = 'Damage';
            r.depsCount = (r.depsCount || 0) + 1;
          }
        };

        this.scannedItems.forEach(updateRow);
        this.eligibleItems.forEach(updateRow);
        this.filteredEligibleItems.forEach(updateRow);
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        console.error('Mark DEPS error:', err);
        this.utilityService.showError(
          err?.error?.message || this.t('errorMessages.depsMarkFailed', 'Failed to mark case.')
        );
      }
    });
  }

  onConsolidate(): void {
    if (this.isSaving) return;

    if (this.consolidateForm.invalid) {
      this.consolidateForm.markAllAsTouched();
      this.utilityService.showWarn('Please fill mandatory filters.');
      return;
    }

    if (this.scannedItems.length === 0) {
      this.utilityService.showWarn('Please scan at least one GHU to consolidate.');
      return;
    }

    const branchId = (this.consolidateForm.get('branchId')?.value as string) || '';
    const nextLocationIds = this.getSelectedNextLocationIds();

    const nextLocationKeySet = new Set<string>();
    this.scannedItems.forEach((row) => {
      const raw = (row.nextLocationName || '').toString().trim();
      const key = raw && raw !== '-' ? raw : 'UNKNOWN';
      nextLocationKeySet.add(key);
    });

    if (nextLocationKeySet.size !== 1) {
      const values = Array.from(nextLocationKeySet).filter(v => v !== 'UNKNOWN');
      const display = values.length ? values.join(', ') : 'Unknown';
      this.utilityService.showWarn(`All scanned items must have the same Next Location. Found: ${display}.`);
      return;
    }

    const onlyNextLocationName = Array.from(nextLocationKeySet)[0];
    if (onlyNextLocationName === 'UNKNOWN') {
      this.utilityService.showWarn('Next Location is missing for scanned items. Please re-search and try again.');
      return;
    }

    const destinationFromOptions =
      (this.nextLocationOptions || []).find((o: any) => (o?.nameCode || '').toString().trim().toLowerCase() === onlyNextLocationName.toLowerCase())
      || (this.nextLocationOptions || []).find((o: any) => (o?.name || '').toString().trim().toLowerCase() === onlyNextLocationName.toLowerCase());

    const destination = (destinationFromOptions?.id || nextLocationIds[0] || '').toString();
    if (!destination) {
      this.utilityService.showWarn('Destination is mandatory to consolidate.');
      return;
    }

    const payload: any = {
      branchId,
      fcDate: new Date().toISOString(),
      fcNumber: '',
      outputGHUType: 'FC',
      outputGHUNumber: '',
      destination,
      details: this.scannedItems.map(i => {
        const serial = (i.packageNumber || i.ghuSrNo || i.serialNo || '').toString().trim();
        const cnNo = (i.gcNumber || i.docNumber || '').toString().trim();
        return {
          docNumber: (serial || cnNo || '').toString(),
          cnNumber: cnNo,
          packageNumber: serial,
          serialNo: serial,
          inputType: serial ? 'GHU' : 'CN',
          weight: Number(Number(i.totalWeight ?? 0).toFixed(2)),
          volume: Number(Number(i.totalVolume ?? 0).toFixed(2)),
          origin: branchId,
          destination
        };
      })
    };

    this.isSaving = true;

    this.hubService.createFcaConsolidation(payload)
      .pipe(
        finalize(() => (this.isSaving = false)),
        catchError((err: any) => {
          console.error('Consolidate save error:', err);
          this.utilityService.showError(err?.error?.message || 'Failed to consolidate.');
          return of(null);
        })
      )
      .subscribe((res: any) => {
        if (!res) return;
        const fcNumber = res?.data?.fcNumber || res?.data?.fcaNumber || res?.fcNumber || res?.fcaNumber || '';
        this.utilityService.showSuccess(fcNumber ? `Consolidated successfully. FC: ${fcNumber}` : 'Consolidated successfully.');
        this.onClearFilters();
      });
  }

  private initTypeahead(): void {
    this.branchTypeahead$
      .pipe(
        debounceTime(300),
        map(v => (v || '').trim()),
        distinctUntilChanged(),
        switchMap((term) => this.fetchBranchOptions(term).pipe(catchError(() => of([])))),
        takeUntil(this.destroy$)
      )
      .subscribe((options) => {
        if (options && options.length) {
          this.branchOptions = options;
        } else {
          this.loadBranchOptions();
        }
      });

    this.nextLocationTypeahead$
      .pipe(
        debounceTime(300),
        map(v => (v || '').trim()),
        distinctUntilChanged(),
        switchMap((term) => this.fetchNextLocationOptions(term).pipe(catchError(() => of([])))),
        takeUntil(this.destroy$)
      )
      .subscribe((options) => {
        if (options && options.length) {
          const selectedIds = this.getSelectedNextLocationIds();
          const preserved = (this.nextLocationOptions || []).filter((o: any) => selectedIds.includes(o.id));
          const merged = new Map<string, any>();
          [...preserved, ...options].forEach(o => merged.set(o.id, o));
          this.nextLocationOptions = Array.from(merged.values());
        } else {
          this.loadNextLocations();
        }
      });
  }

  private loadBranchOptions(branchId?: string): void {
    const selectedBranchId = (branchId || (this.consolidateForm.get('branchId')?.value as string) || '').toString();

    const payload: any = {
      page: 1,
      limit: 1000,
      sortBy: 'nameCode',
      sortOrder: 'asc',

    };

    this.adminService.getLocation(payload).subscribe({
      next: (res: any) => {
        this.branchOptions = res?.data?.data || [];
        if (selectedBranchId && !this.consolidateForm.get('branchId')?.value) {
          const match = this.branchOptions.find((b: any) => b?.id === selectedBranchId);
          if (match?.id) {
            this.consolidateForm.patchValue({ branchId: match.id });
          }
        }
      },
      error: (err: any) => {
        console.error('Branch load error:', err);
        this.utilityService.showError(err?.error?.message || 'Failed to load branch.');
      }
    });
  }

  private loadNextLocations(): void {
    this.adminService.getLocation({ page: 1, limit: 1000, sortBy: 'nameCode', sortOrder: 'asc' }).subscribe({
      next: (res: any) => {
        this.nextLocationOptions = res?.data?.data || [];
      },
      error: (err: any) => {
        console.error('Next location load error:', err);
        this.utilityService.showError(err?.error?.message || 'Failed to load locations.');
      }
    });
  }

  private fetchBranchOptions(term: string) {
    const search = (term || '').trim();
    if (!search || search.length < 2) {
      return of([]);
    }
    const payload: any = {
      page: 1,
      limit: 50,
      sortBy: 'nameCode',
      sortOrder: 'asc',
      search: { name: search }
    };
    return this.adminService.getLocation(payload).pipe(map((res: any) => res?.data?.data || []));
  }

  private fetchNextLocationOptions(term: string) {
    const search = (term || '').trim();
    if (!search || search.length < 2) {
      return of([]);
    }
    const payload: any = {
      page: 1,
      limit: 50,
      sortBy: 'nameCode',
      sortOrder: 'asc',
      search: { name: search }
    };
    return this.adminService.getLocation(payload).pipe(map((res: any) => res?.data?.data || []));
  }

  getSelectedNextLocationIds(): string[] {
    const raw = this.consolidateForm.get('nextLocationIds')?.value;
    if (!raw) return [];
    const list = Array.isArray(raw) ? raw : [raw];
    return list.map(item => typeof item === 'object' && item !== null ? (item.id || item.value) : item).filter(Boolean);
  }

  private filterEligible(term: string): void {
    const t = (term || '').toString().trim().toLowerCase();
    if (!t) {
      this.filteredEligibleItems = [...this.eligibleItems];
      return;
    }

    this.filteredEligibleItems = this.eligibleItems.filter((r) => {
      const haystack = `${r.gcNumber} ${r.docNumber} ${r.ghuSrNo} ${r.packageNumber} ${r.serialNo || ''} ${r.ghuName} ${r.nextLocationName}`.toLowerCase();
      return haystack.includes(t);
    });
  }

  private refreshBranchGcsLists(options: { mode: 'search' | 'refresh'; clearScanInput?: boolean }): void {
    if (!this.hasSearched) return;
    if (options.mode === 'search' && this.isSearching) return;
    if (options.mode === 'refresh' && (this.isRefreshing || this.isSearching)) return;

    const payload = this.buildBranchGcsPayload();
    if (!payload) return;

    if (options.clearScanInput) {
      this.consolidateForm.get('scanInput')?.setValue('', { emitEvent: true });
    }

    if (options.mode === 'search') {
      this.isSearching = true;
    } else {
      this.isRefreshing = true;
    }

    this.hubService
      .getFreightConsolidateBranchGcs(payload)
      .pipe(
        finalize(() => {
          if (options.mode === 'search') {
            this.isSearching = false;
          } else {
            this.isRefreshing = false;
          }
        })
      )
      .subscribe({
        next: (res: any) => {
          const mapped = this.mapBranchGcsResponseToEligibleAndScanned(res);
          this.eligibleItems = mapped.eligible.filter(r => !r.isConsolidated);
          this.scannedItems = mapped.scanned.filter(r => !r.isConsolidated);

          const scanText = (this.consolidateForm.get('scanInput')?.value || '').toString();
          this.filterEligible(scanText);
        },
        error: (err: any) => {
          console.error('Consolidate search error:', err);
          this.utilityService.showError(err?.error?.message || 'Failed to load eligible GHUs.');
          this.eligibleItems = [];
          this.filteredEligibleItems = [];
          this.scannedItems = [];
          this.selectedEligibleItems = [];
          this.selectedScannedItem = null;
        }
      });
  }

  private buildBranchGcsPayload(extra?: any): any | null {
    const branchId = (this.consolidateForm.get('branchId')?.value as string) || '';
    if (!branchId) return null;

    const nextLocationIds = this.getSelectedNextLocationIds();
    if (nextLocationIds.length === 0) return null;

    return {
      branchId,
      nextLocationId: nextLocationIds[0],
      nextLocationIds,
      ...(extra || {})
    };
  }

  private mapBranchGcsResponseToEligibleAndScanned(res: any): { eligible: FreightGhuRow[]; scanned: FreightGhuRow[] } {
    const selectedBranchId = (this.consolidateForm.get('branchId')?.value as string) || '';
    const selectedBranch = (this.branchOptions || []).find((b: any) => b?.id === selectedBranchId) || this.selectedBranchData;
    const branchName =
      selectedBranch?.nameCode
      || selectedBranch?.branch?.nameCode
      || selectedBranch?.branchName
      || selectedBranch?.branch?.branchName
      || '-';

    this.cnRootSummaryMap.clear();

    const responseData = res?.data || res;
    let gcs: any[] = [];
    if (Array.isArray(responseData?.gcs)) {
      gcs = responseData.gcs;
    } else if (Array.isArray(responseData?.data?.gcs)) {
      gcs = responseData.data.gcs;
    } else if (Array.isArray(responseData?.data)) {
      gcs = responseData.data;
    } else if (Array.isArray(responseData)) {
      gcs = responseData;
    } else if (responseData && typeof responseData === 'object' && Array.isArray(responseData?.records)) {
      gcs = responseData.records;
    } else if (responseData && typeof responseData === 'object' && (responseData?.gcId || responseData?.gcNumber || responseData?.cnNumber || responseData?.details)) {
      gcs = [responseData];
    }

    if (gcs.length === 0) {
      const fallbackRows = this.mapGenericResponseToRows(res);
      return { eligible: fallbackRows, scanned: [] };
    }

    const allRows: FreightGhuRow[] = [];

    gcs.forEach((gc: any) => {
      const gcId = (gc?.gcId || gc?.cnId || gc?.id || gc?._id || '') as string;
      const gcNumber = (gc?.cnNumber || gc?.gcNumber || gc?.docNumber || gc?.cnNo || gc?.gcNo || gc?.docNo || gc?.number || '') as string;
      const nextLocationName =
        (gc?.nextLocationName || gc?.nextLocationCode || gc?.nextLocation?.nameCode || gc?.nextLocation?.name || '-') as string;

      // Extract root level unique CN totalVolume and totalWeight from gcs array
      const gcTotalPackages = Number(gc?.totalPackages ?? gc?.total_packages ?? gc?.packages ?? gc?.totalPackage ?? gc?.packageCount ?? gc?.quantity ?? 0);
      const gcTotalWeight = Number(Number(gc?.totalWeight ?? gc?.total_weight ?? gc?.weight ?? gc?.totalWt ?? gc?.wt ?? gc?.grossWeight ?? gc?.actualWeight ?? 0).toFixed(2));
      const gcTotalVolume = Number(Number(gc?.totalVolume ?? gc?.total_volume ?? gc?.volume ?? gc?.totalVol ?? gc?.vol ?? gc?.cft ?? 0).toFixed(2));
      const gcWeightUom = (gc?.weightUom || gc?.totalWeightUom || gc?.weightUnit || '').toString().trim();
      const gcVolumeUom = (gc?.volumeUom || gc?.totalVolumeUom || gc?.volumeUnit || '').toString().trim();

      const rootEntry = {
        totalPackages: gcTotalPackages,
        totalWeight: gcTotalWeight,
        totalVolume: gcTotalVolume
      };

      if (gcNumber) {
        this.cnRootSummaryMap.set(gcNumber, rootEntry);
        this.cnRootSummaryMap.set(gcNumber.toLowerCase(), rootEntry);
      }
      if (gcId) {
        this.cnRootSummaryMap.set(gcId, rootEntry);
        this.cnRootSummaryMap.set(gcId.toLowerCase(), rootEntry);
      }

      const details = Array.isArray(gc?.details) ? gc.details : [];
      if (details.length === 0) return;

      details.forEach((d: any) => {
        const labelSerials = Array.isArray(d?.labelSerials) ? d.labelSerials : [];

        // At row level take from details array:
        const rowQuantity = Number(d?.quantity ?? 0);
        const rowTotalWeight = Number(Number(d?.totalWeight ?? d?.weight ?? 0).toFixed(2));
        const rowTotalVolume = Number(Number(d?.totalVolume ?? d?.volume ?? 0).toFixed(2));
        const ghuName = (d?.ghuName || '') as string;

        const rowDetailWeightUom = (
          d?.weightUom ||
          d?.totalWeightUom ||
          d?.weightUnit ||
          d?.weightUOM ||
          gcWeightUom
        ).toString().trim();

        const rowDetailVolumeUom = (
          d?.volumeUom ||
          d?.totalVolumeUom ||
          d?.volumeUnit ||
          d?.volUom ||
          d?.volumeUOM ||
          gcVolumeUom
        ).toString().trim();

        if (labelSerials.length > 0) {
          labelSerials.forEach((ls: any) => {
            const rawSerial = (ls?.serialNo || ls?.packageNumber || '').toString().trim();
            const serialNumber = rawSerial || '-';
            // Scan true data will go in scanned from ghu label serial
            const isScanned = Boolean(ls?.scan);
            const depsCount = Number(ls?.depsCount ?? 0);
            const damaged = Boolean(ls?.damage !== undefined ? ls.damage : (depsCount > 0));
            const isConsolidated = Boolean(ls?.isConsolidated ?? d?.isConsolidated ?? gc?.isConsolidated ?? false);
            const lsWeightUom = (ls?.weightUom || ls?.totalWeightUom || ls?.weightUnit || rowDetailWeightUom).toString().trim();
            const lsVolumeUom = (ls?.volumeUom || ls?.totalVolumeUom || ls?.volumeUnit || rowDetailVolumeUom).toString().trim();

            allRows.push({
              id: (ls?.id || `${gcId || gcNumber}-${d?.id || d?.ghuid || ''}-${rawSerial || Math.random()}` || '') as string,
              transactionId: (ls?.id || d?.id || '') as string,
              gcId: gcId || '',
              docNumber: gcNumber || '',
              gcNumber: gcNumber || '',
              packageNumber: rawSerial,
              branchName: branchName || '-',
              nextLocationName: nextLocationName || '-',
              totalWeight: rowTotalWeight,
              totalVolume: rowTotalVolume,
              quantity: rowQuantity,
              ghuSrNo: serialNumber,
              ghuName: ghuName,
              status: damaged ? 'Damage' : (isScanned ? 'Scanned' : 'Eligible'),
              damaged,
              isScanned,
              isConsolidated,
              labelSerialId: (ls?.id || '') as string,
              ghuid: (ls?.ghuid || d?.ghuid || '') as string,
              serialNo: rawSerial,
              gcTotalPackages,
              gcTotalWeight,
              gcTotalVolume,
              weightUom: lsWeightUom,
              volumeUom: lsVolumeUom,
              depsCount
            });
          });
        } else {
          // Strict: No label serial means show just dash '-', do not use ghuCode or any default
          const isScanned = Boolean(d?.scan);
          const damaged = Boolean(d?.damage ?? gc?.damage ?? false);
          const isConsolidated = Boolean(d?.isConsolidated ?? gc?.isConsolidated ?? false);
          const depsCount = Number(d?.depsCount ?? gc?.depsCount ?? 0);

          allRows.push({
            id: (d?.id || `${gcId || gcNumber}-${d?.ghuid || ''}`) as string,
            transactionId: (d?.id || '') as string,
            gcId: gcId || '',
            docNumber: gcNumber || '',
            gcNumber: gcNumber || '',
            packageNumber: '',
            branchName: branchName || '-',
            nextLocationName: nextLocationName || '-',
            totalWeight: rowTotalWeight,
            totalVolume: rowTotalVolume,
            quantity: rowQuantity,
            ghuSrNo: '-',
            ghuName: ghuName,
            status: damaged ? 'Damage' : (isScanned ? 'Scanned' : 'Eligible'),
            damaged,
            isScanned,
            isConsolidated,
            ghuid: (d?.ghuid || '') as string,
            serialNo: '',
            gcTotalPackages,
            gcTotalWeight,
            gcTotalVolume,
            weightUom: rowDetailWeightUom,
            volumeUom: rowDetailVolumeUom,
            depsCount
          });
        }
      });
    });

    return {
      eligible: allRows.filter(r => !r.isScanned),
      scanned: allRows.filter(r => !!r.isScanned)
    };
  }

  private mapGenericResponseToRows(res: any): FreightGhuRow[] {
    const list = (res?.data?.data || res?.data || res || []) as any[];
    if (!Array.isArray(list)) return [];

    const rows: FreightGhuRow[] = [];
    list.forEach((item: any) => {
      const docNumber = (item?.cnNumber || item?.docNumber || item?.gcNumber || item?.docNo || item?.number || '').toString();
      const gcId = (item?.gcId || item?.cnId || item?.id || item?._id || '').toString();
      const branchName = item?.branch?.nameCode || item?.bookingBranch?.nameCode || item?.branchName || '-';
      const nextLocationName = item?.nextLocation?.nameCode || item?.deliveryBranch?.nameCode || item?.nextLocationName || '-';
      const gcTotalPackages = Number(item?.totalPackages ?? item?.packages ?? 0);
      const gcTotalWeight = Number(Number(item?.totalWeight ?? item?.weight ?? 0).toFixed(2));
      const gcTotalVolume = Number(Number(item?.totalVolume ?? item?.volume ?? 0).toFixed(2));
      const itemWeightUom = (item?.weightUom || item?.totalWeightUom || item?.weightUnit || '').toString().trim();
      const itemVolumeUom = (item?.volumeUom || item?.totalVolumeUom || item?.volumeUnit || '').toString().trim();

      const rootEntry = {
        totalPackages: gcTotalPackages,
        totalWeight: gcTotalWeight,
        totalVolume: gcTotalVolume
      };
      if (docNumber) {
        this.cnRootSummaryMap.set(docNumber, rootEntry);
        this.cnRootSummaryMap.set(docNumber.toLowerCase(), rootEntry);
      }
      if (gcId) {
        this.cnRootSummaryMap.set(gcId, rootEntry);
        this.cnRootSummaryMap.set(gcId.toLowerCase(), rootEntry);
      }

      const details = Array.isArray(item?.details) ? item.details : null;
      if (details && details.length > 0) {
        details.forEach((d: any) => {
          const rowQuantity = Number(d?.quantity ?? 0);
          const rowTotalWeight = Number(Number(d?.totalWeight ?? d?.weight ?? 0).toFixed(2));
          const rowTotalVolume = Number(Number(d?.totalVolume ?? d?.volume ?? 0).toFixed(2));
          const ghuName = (d?.ghuName || '') as string;
          const detailWeightUom = (d?.weightUom || d?.totalWeightUom || d?.weightUnit || d?.weightUOM || itemWeightUom).toString().trim();
          const detailVolumeUom = (d?.volumeUom || d?.totalVolumeUom || d?.volumeUnit || d?.volUom || d?.volumeUOM || itemVolumeUom).toString().trim();
          const labelSerials = Array.isArray(d?.labelSerials) ? d.labelSerials : [];
          if (labelSerials.length > 0) {
            labelSerials.forEach((ls: any) => {
              const rawSerial = (ls?.serialNo || ls?.packageNumber || '').toString().trim();
              const serialNumber = rawSerial || '-';
              const isScanned = Boolean(ls?.scan);
              const depsCount = Number(ls?.depsCount ?? 0);
              const damaged = Boolean(ls?.damage !== undefined ? ls.damage : (depsCount > 0));
              const isConsolidated = Boolean(ls?.isConsolidated ?? d?.isConsolidated ?? item?.isConsolidated ?? false);
              const lsWeightUom = (ls?.weightUom || ls?.totalWeightUom || ls?.weightUnit || detailWeightUom).toString().trim();
              const lsVolumeUom = (ls?.volumeUom || ls?.totalVolumeUom || ls?.volumeUnit || detailVolumeUom).toString().trim();
              rows.push({
                id: (ls?.id || `${item?.gcId || item?.id || docNumber}-${d?.id || ''}-${rawSerial || Math.random()}` || '') as string,
                transactionId: (ls?.id || d?.id || '') as string,
                gcId: item?.gcId || item?.id || '',
                docNumber: (docNumber || '').toString(),
                gcNumber: (docNumber || '').toString(),
                packageNumber: rawSerial,
                branchName: branchName || '-',
                nextLocationName: nextLocationName || '-',
                totalWeight: rowTotalWeight,
                totalVolume: rowTotalVolume,
                quantity: rowQuantity,
                ghuSrNo: serialNumber,
                ghuName: ghuName,
                status: damaged ? 'Damage' : (isScanned ? 'Scanned' : 'Eligible'),
                damaged,
                isScanned,
                isConsolidated,
                labelSerialId: (ls?.id || '') as string,
                ghuid: (ls?.ghuid || d?.ghuid || '') as string,
                serialNo: rawSerial,
                gcTotalPackages,
                gcTotalWeight,
                gcTotalVolume,
                weightUom: lsWeightUom,
                volumeUom: lsVolumeUom,
                depsCount
              });
            });
          } else {
            // Strict: No label serial means show just dash '-', do not use ghuCode or any default
            const isScanned = Boolean(d?.scan);
            const damaged = Boolean(d?.damage ?? item?.damage ?? false);
            const isConsolidated = Boolean(d?.isConsolidated ?? item?.isConsolidated ?? false);
            const depsCount = Number(d?.depsCount ?? item?.depsCount ?? 0);
            rows.push({
              id: (d?.id || `${item?.gcId || item?.id || docNumber}-${d?.ghuid || ''}` || '') as string,
              transactionId: (d?.id || '') as string,
              gcId: item?.gcId || item?.id || '',
              docNumber: (docNumber || '').toString(),
              gcNumber: (docNumber || '').toString(),
              packageNumber: '',
              branchName: branchName || '-',
              nextLocationName: nextLocationName || '-',
              totalWeight: rowTotalWeight,
              totalVolume: rowTotalVolume,
              quantity: rowQuantity,
              ghuSrNo: '-',
              ghuName: ghuName,
              status: damaged ? 'Damage' : (isScanned ? 'Scanned' : 'Eligible'),
              damaged,
              isScanned,
              isConsolidated,
              ghuid: (d?.ghuid || '') as string,
              serialNo: '',
              gcTotalPackages,
              gcTotalWeight,
              gcTotalVolume,
              weightUom: detailWeightUom,
              volumeUom: detailVolumeUom,
              depsCount
            });
          }
        });
        return;
      }

      const transactions = Array.isArray(item?.transactions) ? item.transactions : null;
      if (transactions && transactions.length > 0) {
        transactions.forEach((tx: any) => {
          const damaged = Boolean(tx?.damage ?? item?.damage ?? false);
          const isConsolidated = Boolean(tx?.isConsolidated ?? item?.isConsolidated ?? false);
          const txWeightUom = (tx?.weightUom || tx?.totalWeightUom || tx?.weightUnit || itemWeightUom).toString().trim();
          const txVolumeUom = (tx?.volumeUom || tx?.totalVolumeUom || tx?.volumeUnit || itemVolumeUom).toString().trim();
          const depsCount = Number(tx?.depsCount ?? item?.depsCount ?? 0);
          rows.push({
            id: tx?.id || item?.id || `${item?.id || docNumber}-${tx?.packageNumber || ''}`,
            transactionId: tx?.id || '',
            gcId: item?.gcId || item?.id || '',
            docNumber: (tx?.docNumber || docNumber || '').toString(),
            gcNumber: (tx?.docNumber || docNumber || '').toString(),
            packageNumber: tx?.packageNumber || item?.packageNumber || '',
            branchName: branchName || '-',
            nextLocationName: nextLocationName || '-',
            totalWeight: Number(Number(tx?.weight ?? item?.weight ?? 0).toFixed(2)),
            totalVolume: Number(Number(tx?.volume ?? item?.volume ?? 0).toFixed(2)),
            quantity: Number(tx?.quantity ?? item?.quantity ?? 0),
            ghuSrNo: tx?.packageNumber || item?.packageNumber || '',
            ghuName: tx?.ghuName || item?.ghuName || '',
            status: damaged ? 'Damage' : (item?.status?.codeValue || tx?.activityType || item?.gcStatus?.codeValue || item?.status || ''),
            damaged,
            isConsolidated,
            gcTotalPackages,
            gcTotalWeight,
            gcTotalVolume,
            weightUom: txWeightUom,
            volumeUom: txVolumeUom,
            depsCount
          });
        });
      } else {
        const damaged = Boolean(item?.damage ?? false);
        const isConsolidated = Boolean(item?.isConsolidated ?? false);
        const depsCount = Number(item?.depsCount ?? 0);
        rows.push({
          id: item?.id || docNumber || '',
          gcId: item?.gcId || item?.id || '',
          docNumber: docNumber || '',
          gcNumber: docNumber || '',
          packageNumber: item?.packageNumber || '',
          branchName: branchName || '-',
          nextLocationName: nextLocationName || '-',
          totalWeight: Number(Number(item?.weight ?? 0).toFixed(2)),
          totalVolume: Number(Number(item?.volume ?? 0).toFixed(2)),
          quantity: Number(item?.quantity ?? 0),
          ghuSrNo: item?.packageNumber || '',
          ghuName: item?.ghuName || '',
          status: damaged ? 'Damage' : (item?.status?.codeValue || item?.gcStatus?.codeValue || item?.status || ''),
          damaged,
          isConsolidated,
          gcTotalPackages,
          gcTotalWeight,
          gcTotalVolume,
          weightUom: itemWeightUom,
          volumeUom: itemVolumeUom,
          depsCount
        });
      }
    });

    return rows;
  }
}
