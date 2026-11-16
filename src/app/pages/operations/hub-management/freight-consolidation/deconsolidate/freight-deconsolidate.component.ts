import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { InputTextModule } from 'primeng/inputtext';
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
import { catchError, delay, distinctUntilChanged, finalize, map, takeUntil } from 'rxjs/operators';
import { AdminService } from '@/pages/masterData/admin/admin.service';
import { ScannerService } from '@/core/services/scanner.service';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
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
  isScanned?: boolean;
  isConsolidated?: boolean;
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
  selector: 'app-freight-deconsolidate',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TableModule,
    DropdownModule,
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
    SimpleDocumentUploadComponent,
    primeNgModules
  ],
  providers: [ConfirmationService],
  templateUrl: './freight-deconsolidate.component.html',
  styleUrls: ['./freight-deconsolidate.component.scss']
})
export class FreightDeconsolidateComponent implements OnInit, OnDestroy {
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

  deconsolidateForm!: FormGroup;

  readonly locationEndpoint = LOCATION_ENDPOINTS.GET_ALL;
  readonly branchPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc'
  };
  selectedBranchData: any = null;

  onBranchSelect(option: any): void {
    this.selectedBranchData = option || null;
    const branchId = option?.id || '';
    this.deconsolidateForm.patchValue({ branchId });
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
        console.error('Failed to load initial branch:', err);
      }
    });
  }

  branchOptions: any[] = [];
  fcOptions: any[] = [];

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

  // Scanner state (matching consolidate / trip-transhipment)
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

  // DEPS Dialog State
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

  // Short Items Warning Dialog State
  showShortWarningDialog = signal<boolean>(false);
  shortItemsList = signal<FreightGhuRow[]>([]);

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

  get canDeconsolidate(): boolean {
    return this.hasSearched && this.scannedItems.length > 0;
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

  get deconsolidateTotalPackages(): number {
    return this.scannedSummary.totalPackages;
  }

  get deconsolidateTotalWeight(): number {
    return this.scannedSummary.totalWeight;
  }

  get deconsolidateTotalVolume(): number {
    return this.scannedSummary.totalVolume;
  }

  get scannedTotalWeight(): number {
    return this.deconsolidateTotalWeight;
  }

  get scannedTotalVolume(): number {
    return this.deconsolidateTotalVolume;
  }

  get shortSummary(): { totalPackages: number; totalWeight: number; totalVolume: number } {
    return this.calculateUniqueCnSummary(this.shortItemsList());
  }

  get shortTotalPackages(): number {
    return this.shortSummary.totalPackages;
  }

  get shortTotalWeight(): number {
    return this.shortSummary.totalWeight;
  }

  get shortTotalVolume(): number {
    return this.shortSummary.totalVolume;
  }

  ngOnInit(): void {
    const storedBranchId = localStorage.getItem('selectBranchId') || '';

    this.deconsolidateForm = this.fb.group({
      branchId: [storedBranchId || '', Validators.required],
      fcaNumber: ['', Validators.required],
      scanInput: ['']
    });

    if (storedBranchId) {
      this.loadInitialBranch(storedBranchId);
    }
    this.loadFcOptions(storedBranchId || '');

    this.deconsolidateForm.get('scanInput')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((value: string) => {
        this.filterEligible(value || '');
      });

    this.deconsolidateForm.get('branchId')?.valueChanges
      .pipe(
        map((v) => (v || '').toString()),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe((branchId: string) => {
        this.onBranchChanged(branchId);
      });

    // Scanner subscriptions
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

  // --- Scanner Control ---
  async toggleScanner(): Promise<void> {
    if (this.isScanningActive()) {
      this.scannerService.stop();
      this.isScanningActive.set(false);
      this.scannerStatus.set('Stopped');
      this.cdr.markForCheck();

      if (this.isScannerAttached()) {
        this.confirmationService.confirm({
          key: 'deconsolidateConfirm',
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
      this.deconsolidateForm.get('scanInput')?.setValue(input);
      this.onScan();
    }

    await new Promise(resolve => setTimeout(resolve, 300));
    this.processNextScan();
  }

  onClearFilters(): void {
    const storedBranchId = localStorage.getItem('selectBranchId') || '';
    this.deconsolidateForm.reset({
      branchId: storedBranchId || '',
      fcaNumber: '',
      scanInput: ''
    });
    if (storedBranchId) {
      this.loadInitialBranch(storedBranchId);
      this.loadFcOptions(storedBranchId);
    } else {
      this.selectedBranchData = null;
      this.fcOptions = [];
    }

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
    this.showShortWarningDialog.set(false);
    this.shortItemsList.set([]);
  }

  onSearch(): void {
    if (this.isSearching) return;

    const branchId = (this.deconsolidateForm.get('branchId')?.value as string) || '';
    const fcId = (this.deconsolidateForm.get('fcaNumber')?.value as string) || '';

    if (!branchId || !fcId) {
      this.deconsolidateForm.get('branchId')?.markAsTouched();
      this.deconsolidateForm.get('fcaNumber')?.markAsTouched();
      this.utilityService.showWarn(
        this.t('errorMessages.branchAndFcMandatory', 'Location (Branch) and FC Number are mandatory to search.')
      );
      return;
    }

    this.hasSearched = true;
    this.selectedEligibleItems = [];
    this.selectedScannedItem = null;
    this.eligibleHeaderChecked = false;
    this.isScannedHeaderChecked = false;
    this.showShortWarningDialog.set(false);
    this.shortItemsList.set([]);

    this.refreshFcaItems({ mode: 'search', clearScanInput: true });
  }

  onScan(): void {
    const branchId = (this.deconsolidateForm.get('branchId')?.value as string) || '';
    const fcId = (this.deconsolidateForm.get('fcaNumber')?.value as string) || '';
    if (!this.hasSearched || !branchId || !fcId) {
      this.utilityService.showWarn('Please search with Location (Branch) and FC Number before scanning.');
      return;
    }

    let scanTargets: FreightGhuRow[] = [];

    if (this.selectedEligibleItems.length > 0) {
      scanTargets = [...this.selectedEligibleItems];
    } else {
      const scanValue = (this.deconsolidateForm.get('scanInput')?.value || '').trim().toLowerCase();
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
      const scanVal = (this.deconsolidateForm.get('scanInput')?.value || '').trim();
      if (!scanVal) {
        this.utilityService.showWarn(this.t('errorMessages.selectItemsToScan', 'Please select at least one eligible item or enter a GHU/CN number to scan.'));
        return;
      }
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
      scanPurpose: 'deconsolidation',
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
        this.deconsolidateForm.get('scanInput')?.setValue('');
        this.filterEligible('');
        this.isScanning = false;
        this.refreshFcaItems({ mode: 'refresh', clearScanInput: true });
      },
      error: (err: any) => {
        this.isScanning = false;
        console.error('Deconsolidate scan error:', err);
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
          this.filterEligible(this.deconsolidateForm?.get('scanInput')?.value || '');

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

  // --- DEPS Dialog Implementation ---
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
      damagePurpose: 'deconsolidation',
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
          err?.error?.message || this.t('errorMessages.failedToMarkDeps', 'Failed to mark case.')
        );
      }
    });
  }

  onDeconsolidate(): void {
    if (this.isSaving) return;

    if (this.deconsolidateForm.invalid) {
      this.deconsolidateForm.markAllAsTouched();
      this.utilityService.showWarn(
        this.t('errorMessages.fillMandatoryFilters', 'Please fill mandatory filters.')
      );
      return;
    }

    const branchId = (this.deconsolidateForm.get('branchId')?.value as string) || '';
    const fcNumber = this.getSelectedFcNumber();

    if (!this.canDeconsolidate) {
      if (!this.hasSearched) {
        this.utilityService.showWarn(
          this.t('errorMessages.searchFirst', 'Please search with Location (Branch) and FC Number first.')
        );
        return;
      }
      if (!this.scannedItems.length) {
        this.utilityService.showWarn(
          this.t('errorMessages.scanAtLeastOneGhu', 'Please scan at least one GHU to deconsolidate.')
        );
        return;
      }
      return;
    }

    if (!branchId || !fcNumber) {
      this.utilityService.showWarn(
        this.t('errorMessages.branchAndFcMandatory', 'Location (Branch) and FC Number are mandatory to deconsolidate.')
      );
      return;
    }

    // If there are unscanned items, show warning dialog with short items list
    if (this.eligibleItems.length > 0) {
      this.shortItemsList.set([...this.eligibleItems]);
      this.showShortWarningDialog.set(true);
      return;
    }

    this.executeDeconsolidate();
  }

  onConfirmProceedDeconsolidate(): void {
    this.showShortWarningDialog.set(false);
    this.executeDeconsolidate();
  }

  onCancelShortWarning(): void {
    this.showShortWarningDialog.set(false);
  }

  private executeDeconsolidate(): void {
    if (this.isSaving) return;

    const branchId = (this.deconsolidateForm.get('branchId')?.value as string) || '';
    const fcNumber = this.getSelectedFcNumber();

    if (!branchId || !fcNumber) {
      this.utilityService.showWarn(
        this.t('errorMessages.branchAndFcMandatory', 'Location (Branch) and FC Number are mandatory to deconsolidate.')
      );
      return;
    }

    const payload: any = {
      branchId,
      fcNumber,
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
          destination: (i.nextLocationName && i.nextLocationName !== '-') ? i.nextLocationName : ''
        };
      })
    };

    this.isSaving = true;

    this.hubService.deconsolidateFca(payload)
      .pipe(
        finalize(() => (this.isSaving = false)),
        catchError((err: any) => {
          console.error('Deconsolidate save error:', err);
          this.utilityService.showError(
            err?.error?.message || this.t('errorMessages.failedToDeconsolidate', 'Failed to deconsolidate.')
          );
          return of(null);
        })
      )
      .subscribe((res: any) => {
        if (!res) return;
        this.utilityService.showSuccess(
          res?.message || this.t('info.deconsolidatedSuccessfully', 'Deconsolidated successfully.')
        );
        this.onClearFilters();
      });
  }

  private loadBranchOptions(branchId?: string): void {
    const selectedBranchId = (branchId || (this.deconsolidateForm.get('branchId')?.value as string) || '').toString();

    const payload: any = {
      page: 1,
      limit: 1000,
      sortBy: 'nameCode',
      sortOrder: 'asc'
    };

    this.adminService.getLocation(payload).subscribe({
      next: (res: any) => {
        this.branchOptions = res?.data?.data || [];
        if (selectedBranchId && !this.deconsolidateForm.get('branchId')?.value) {
          const match = this.branchOptions.find((b: any) => b?.id === selectedBranchId);
          if (match?.id) {
            this.deconsolidateForm.patchValue({ branchId: match.id });
          }
        }
      },
      error: (err: any) => {
        console.error('Branch load error:', err);
        this.utilityService.showError(err?.error?.message || 'Failed to load branch.');
      }
    });
  }

  private getSelectedFcNumber(): string {
    const selectedId = ((this.deconsolidateForm.get('fcaNumber')?.value as string) || '').toString();
    if (!selectedId) return '';
    const match = (this.fcOptions || []).find((o: any) => (o?.id || '').toString() === selectedId);
    return (match?.fcNumber || match?.fcaNumber || match?.number || '').toString();
  }

  private onBranchChanged(branchId: string): void {
    const b = (branchId || '').toString();

    // Clear FC + previous results when branch changes to avoid mismatched deconsolidation.
    this.cnRootSummaryMap.clear();
    this.fcOptions = [];
    this.deconsolidateForm.patchValue({ fcaNumber: '' }, { emitEvent: false });
    this.hasSearched = false;
    this.eligibleItems = [];
    this.filteredEligibleItems = [];
    this.selectedEligibleItems = [];
    this.scannedItems = [];
    this.selectedScannedItem = null;
    this.eligibleHeaderChecked = false;
    this.isScannedHeaderChecked = false;

    this.loadFcOptions(b);
  }

  private loadFcOptions(branchId: string): void {
    const b = (branchId || '').toString().trim();
    if (!b) {
      this.fcOptions = [];
      return;
    }

    this.hubService.searchFcNumbers({ branchId: b })
      .pipe(
        takeUntil(this.destroy$),
        catchError((err: any) => {
          console.error('FC list load error:', err);
          this.utilityService.showError(err?.error?.message || 'Failed to load FC list.');
          return of([]);
        })
      )
      .subscribe((options: any[]) => {
        this.fcOptions = options || [];
      });
  }

  private filterEligible(term: string): void {
    const t = (term || '').toString().trim().toLowerCase();
    if (!t) {
      this.filteredEligibleItems = [...this.eligibleItems];
      return;
    }

    this.filteredEligibleItems = this.eligibleItems.filter((r) => {
      const haystack = `${r.gcNumber} ${r.docNumber} ${r.ghuSrNo} ${r.packageNumber} ${r.ghuName} ${r.nextLocationName}`.toLowerCase();
      return haystack.includes(t);
    });
  }

  private mapFcaResponseToEligibleAndScanned(res: any): { eligible: FreightGhuRow[]; scanned: FreightGhuRow[] } {
    const selectedBranchId = (this.deconsolidateForm.get('branchId')?.value as string) || '';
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
      return {
        eligible: fallbackRows.filter(r => !r.isScanned),
        scanned: fallbackRows.filter(r => !!r.isScanned)
      };
    }

    const allRows: FreightGhuRow[] = [];

    gcs.forEach((gc: any) => {
      const gcId = (gc?.gcId || gc?.cnId || gc?.id || gc?._id || '') as string;
      const gcNumber = (gc?.cnNumber || gc?.gcNumber || gc?.docNumber || gc?.cnNo || gc?.gcNo || gc?.docNo || gc?.number || '') as string;
      const nextLocationName =
        (gc?.nextLocationName || gc?.nextLocationCode || gc?.nextLocation?.nameCode || gc?.nextLocation?.name || gc?.destinationName || gc?.destination?.nameCode || '-') as string;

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
    const responseData = res?.data || res;
    const details = (responseData?.details || responseData?.data?.details || responseData?.records || responseData?.data || responseData) as any;
    const list = Array.isArray(details) ? details : (Array.isArray(responseData) ? responseData : []);
    if (!Array.isArray(list)) return [];

    const rows: FreightGhuRow[] = [];
    list.forEach((item: any) => {
      if (item && typeof item === 'object' && ('scan' in item || 'ghuNumber' in item || 'cnNumber' in item)) {
        const damaged = Boolean(item?.damage ?? false);
        const isScanned = Boolean(item?.scan ?? false);
        const cnNumber = (item?.cnNumber || item?.docNumber || item?.gcNumber || '').toString();
        const ghuNumber = (item?.ghuNumber || item?.packageNumber || item?.serialNo || '').toString();
        const originName = (item?.origin || item?.originName || item?.branchName || '-').toString();
        const destinationName = (item?.destination || item?.destinationName || item?.nextLocationName || '-').toString();
        const itemWeightUom = (item?.weightUom || item?.totalWeightUom || item?.weightUnit || '').toString().trim();
        const itemVolumeUom = (item?.volumeUom || item?.totalVolumeUom || item?.volumeUnit || '').toString().trim();
        const depsCount = Number(item?.depsCount ?? 0);

        const rootPackages = Number(item?.totalPackages ?? item?.quantity ?? 1);
        const rootWeight = Number(Number(item?.gcTotalWeight ?? item?.totalWeight ?? item?.weight ?? 0).toFixed(2));
        const rootVolume = Number(Number(item?.gcTotalVolume ?? item?.totalVolume ?? item?.volume ?? 0).toFixed(2));
        const rootEntry = { totalPackages: rootPackages, totalWeight: rootWeight, totalVolume: rootVolume };
        if (cnNumber) {
          this.cnRootSummaryMap.set(cnNumber, rootEntry);
          this.cnRootSummaryMap.set(cnNumber.toLowerCase(), rootEntry);
        }
        const gcId = (item?.gcId || item?.cnId || item?.id || '').toString();
        if (gcId) {
          this.cnRootSummaryMap.set(gcId, rootEntry);
          this.cnRootSummaryMap.set(gcId.toLowerCase(), rootEntry);
        }

        rows.push({
          id: (item?.id || `${cnNumber}-${ghuNumber}` || '').toString(),
          transactionId: (item?.id || '').toString(),
          gcId: gcId,
          docNumber: cnNumber,
          gcNumber: cnNumber,
          packageNumber: ghuNumber,
          branchName: originName || '-',
          nextLocationName: destinationName || '-',
          totalWeight: Number(Number(item?.totalWeight ?? item?.weight ?? 0).toFixed(2)),
          totalVolume: Number(Number(item?.totalVolume ?? item?.volume ?? 0).toFixed(2)),
          quantity: Number(item?.quantity ?? 1),
          ghuSrNo: ghuNumber || '-',
          ghuName: (item?.ghuName || '').toString(),
          status: isScanned ? (damaged ? 'Damage' : 'Scanned') : (damaged ? 'Damage' : 'Eligible'),
          damaged,
          isScanned,
          weightUom: itemWeightUom,
          volumeUom: itemVolumeUom,
          depsCount,
          serialNo: ghuNumber,
          gcTotalPackages: rootPackages,
          gcTotalWeight: rootWeight,
          gcTotalVolume: rootVolume
        });
        return;
      }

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
            const isScanned = Boolean(d?.scan);
            const damaged = Boolean(d?.damage ?? item?.damage ?? false);
            const isConsolidated = Boolean(d?.isConsolidated ?? item?.isConsolidated ?? false);
            const depsCount = Number(d?.depsCount ?? item?.depsCount ?? 0);
            rows.push({
              id: (d?.id || `${item?.gcId || item?.id || docNumber}-${d?.ghuid || ''}`) as string,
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
          const isScanned = Boolean(tx?.scan);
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
            status: damaged ? 'Damage' : (isScanned ? 'Scanned' : 'Eligible'),
            damaged,
            isScanned,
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
        const isScanned = Boolean(item?.scan);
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
          status: damaged ? 'Damage' : (isScanned ? 'Scanned' : 'Eligible'),
          damaged,
          isScanned,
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

  private refreshFcaItems(options: { mode: 'search' | 'refresh'; clearScanInput?: boolean }): void {
    if (!this.hasSearched) return;
    if (options.mode === 'search' && this.isSearching) return;
    if (options.mode === 'refresh' && (this.isRefreshing || this.isSearching)) return;

    const branchId = (this.deconsolidateForm.get('branchId')?.value as string) || '';
    const fcId = (this.deconsolidateForm.get('fcaNumber')?.value as string) || '';
    if (!branchId || !fcId) return;

    if (options.clearScanInput) {
      this.deconsolidateForm.get('scanInput')?.setValue('', { emitEvent: true });
    }

    if (options.mode === 'search') {
      this.isSearching = true;
    } else {
      this.isRefreshing = true;
    }

    this.hubService.getFcaDetails(fcId)
      .pipe(
        finalize(() => {
          if (options.mode === 'search') {
            this.isSearching = false;
          } else {
            this.isRefreshing = false;
          }
        }),
        catchError((err: any) => {
          console.error('Deconsolidate load error:', err);
          this.utilityService.showError(err?.error?.message || 'Failed to load FCA items.');
          return of(null);
        })
      )
      .subscribe((res: any) => {
        if (!res) {
          this.eligibleItems = [];
          this.filteredEligibleItems = [];
          this.scannedItems = [];
          this.selectedEligibleItems = [];
          this.selectedScannedItem = null;
          return;
        }

        const mapped = this.mapFcaResponseToEligibleAndScanned(res);
        this.eligibleItems = mapped.eligible;
        this.scannedItems = mapped.scanned;

        const scanText = (this.deconsolidateForm.get('scanInput')?.value || '').toString();
        this.filterEligible(scanText);
        this.cdr.markForCheck();
      });
  }
}
