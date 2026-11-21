import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ListStateService } from '@/shared/services/list-state.service';
import { TripService } from '@/pages/masterData/fleet/trip/trip.service';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { DatePickerModule } from 'primeng/datepicker';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { TextareaModule } from 'primeng/textarea';
import { CheckboxModule } from 'primeng/checkbox';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { primeNgModules } from '@/importPrimeNg';
import { HubManagementService } from '../hub.service';
import { UtilityService } from '@/layout/service/utility.service';
import { Subject, Subscription } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { FleetService } from '@/pages/masterData/fleet/fleet.service';
import { AdminService } from '@/pages/masterData/admin/admin.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { ScannerService } from '@/core/services/scanner.service';
import { SimpleDocumentUploadComponent } from '@/shared/components/simple-document-upload/simple-document-upload.component';
import { FileUploadConfig, UploadedFile } from '@/shared/components/file-upload';
import { TranslationService } from '@/core/i18n/translation.service';
import { BAY_MASTER_ENDPOINT, LOCATION_ENDPOINTS, QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';
import { TransportJobPlanningComponent } from '@/pages/operations/transport-job-planning/transport-job-planning.component';
import { OperationsService } from '../../operations.service';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';

export interface HubConsignmentRow {
  id: string;
  cnId?: string;
  docNumber: string;
  docType: string;
  customerName: string;
  consignorName: string;
  consigneeName: string;
  sourceBranchName: string;
  destinationBranchName: string;
  totalPackages: number;
  totalWeight: number;
  totalVolume: number;
  branchNameCode: string;
  nextLocationNameCode: string;
  scan: boolean;
  damage: boolean;
  damageRemarks: string;
  transactions: any[];
  ghuNumber: string;
  // weight/volume aliases used by summary getters
  weight: number;
  volume: number;
  status: string;
  damaged?: boolean;
  packageNumber: string;
  selected?: boolean;
}

export interface DamageDialogData {
  damageRemark: string;
  damageType: string;
  damageSeverity: string;
  incidentDateTime: Date | null;
}

@Component({
  selector: 'app-hub-loading',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TableModule,
    DialogModule,
    DropdownModule,
    DatePickerModule,
    ButtonModule,
    InputTextModule,
    TextareaModule,
    CheckboxModule,
    TagModule,
    TooltipModule,
    ConfirmDialogModule,
    SimpleDocumentUploadComponent,
    LazyDropdownComponent,
    SortableFilterTableComponent,
    TransportJobPlanningComponent,
    primeNgModules
  ],
  providers: [ConfirmationService],
  templateUrl: './hub-loading.component.html',
  styleUrls: ['./hub-loading.component.scss']
})
export class HubLoadingComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private hubService = inject(HubManagementService);
  private fleetService = inject(FleetService);
  private adminService = inject(AdminService);
  private utilityService = inject(UtilityService);
  private scannerService = inject(ScannerService);
  private confirmationService = inject(ConfirmationService);
  private translationService = inject(TranslationService);
  private operationsService = inject(OperationsService);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private listStateService = inject(ListStateService);
  private tripService = inject(TripService);

  hubLoadingForm!: FormGroup;

  branchOptions: any[] = [];

  readonly LOCATION_ENDPOINTS = LOCATION_ENDPOINTS;
  BAY_MASTER_ENDPOINT = BAY_MASTER_ENDPOINT;
  quickCodeUrl = QUICK_CODE_ENDPOINTS.GET_ALL;

  readonly branchPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: {
      id: true,
      nameCode: true,
      branchName: true,
      branchCode: true
    }
  };

  private getInitialBranchData(): any {
    const storedBranchId = localStorage.getItem('selectBranchId') || '';
    const storedBranchCode = localStorage.getItem('selectedBranch') || '';

    if (!storedBranchId) {
      return null;
    }

    let matchedBranch: any = null;
    try {
      const loginInfo = JSON.parse(localStorage.getItem('loginInfo') || '{}');
      const userCompanies = loginInfo?.userData?.userCompany || [];
      const userBranches = userCompanies.flatMap((c: any) => c.userBranch || []);
      const foundUb = userBranches.find((ub: any) => ub?.branchId === storedBranchId || ub?.branch?.id === storedBranchId);
      if (foundUb?.branch) {
        matchedBranch = foundUb.branch;
      }
    } catch {
      matchedBranch = null;
    }

    const branchName = matchedBranch?.branchName || matchedBranch?.name || '';
    const branchCode = matchedBranch?.branchCode || matchedBranch?.code || storedBranchCode;
    const computedNameCode = matchedBranch?.nameCode ||
      (branchCode && branchName ? `${branchCode} - ${branchName}` : (branchName || branchCode || storedBranchCode));

    return {
      ...(matchedBranch || {}),
      id: storedBranchId,
      branchId: storedBranchId,
      branchName: branchName || storedBranchCode,
      branchCode: branchCode || storedBranchCode,
      nameCode: computedNameCode || storedBranchCode || storedBranchId,
      label: computedNameCode || storedBranchCode || storedBranchId,
      name: computedNameCode || storedBranchCode || storedBranchId
    };
  }

  branchResponseTransform = (res: any) => {
    const list = res?.data?.data || res?.data || [];
    return list.map((b: any) => {
      const nameCode = b.nameCode
        || (b.branchCode && b.branchName ? `${b.branchCode} - ${b.branchName}` : null)
        || b.branchName
        || b.branchCode
        || b.name
        || b.id;
      return {
        ...b,
        nameCode,
        label: nameCode,
        name: nameCode
      };
    });
  };

  selectedLocationBranchData: any = this.getInitialBranchData();
  selectedDestBranchData: any = null;
  selectedBayData: any = null;

  onLocationBranchSelect(option: any): void {
    this.selectedLocationBranchData = option || null;
    if (option && !this.branchOptions.some((b: any) => b.id === option.id)) {
      this.branchOptions.push(option);
    }
  }

  onDestBranchSelect(option: any): void {
    this.selectedDestBranchData = option || null;
    if (option && !this.branchOptions.some((b: any) => b.id === option.id)) {
      this.branchOptions.push(option);
    }
  }

  onBaySelect(option: any): void {
    this.selectedBayData = option || null;
  }

  get bayPayload(): any {
    const branchId = this.hubLoadingForm?.get('branchId')?.value;
    return {
      page: 1,
      limit: 25,
      select: {
        id: true,
        bayNumber: true,
        branch: {
          select: {
            id: true,
            branchCode: true,
            branchName: true,
            bayNumber: true
          }
        }
      },
      search: '',
      sortBy: '',
      sortOrder: '',
      filters: {
        ...(branchId ? { branchId } : {})
      }
    };
  }

  bayResponseTransform = (res: any) => {
    const list = res?.data?.data || res?.data || [];
    return list.map((b: any) => ({
      ...b,
      id: b.id,
      value: b.id,
      bayNumber: b.bayNumber ?? b.branch?.bayNumber ?? null,
      label: b.bayNumber ?? b.branch?.bayNumber ?? null
    }));
  };

  showTripPlanningPopup = false;
  tripPlanningJobs: any[] = [];
  tripPlanningFilters: any = null;
  isFetchingTripJobs = false;

  hasSearched = false;
  isSearching = false;
  isScanning = false;
  layoutMode: 'side' | 'list' = 'side';
  isMarkingDamage = false;
  isLoadingTrip = false;

  eligibleConsignments: (HubConsignmentRow & { selected?: boolean })[] = [];
  filteredEligibleConsignments: (HubConsignmentRow & { selected?: boolean })[] = [];
  selectedConsignments: (HubConsignmentRow & { selected?: boolean })[] = [];

  scannedConsignments: (HubConsignmentRow & { selected?: boolean })[] = [];
  selectedScannedConsignments: (HubConsignmentRow & { selected?: boolean })[] = [];
  selectedScannedConsignment: HubConsignmentRow | null = null;

  eligibleColumns: SortableFilterColumn[] = [];
  scannedColumns: SortableFilterColumn[] = [];

  // Scanner state
  isScanningActive = signal<boolean>(false);
  scannerStatus = signal<'Stopped' | 'Ready' | 'Processing'>('Stopped');
  isScannerAttached = signal<boolean>(false);
  lastScannedGhu = signal<string>('');
  scannerBuffer = signal<string>('');
  private scanQueue: string[] = [];
  private isProcessingScan = false;
  private scannerSubscription: Subscription | null = null;
  private bufferSubscription: Subscription | null = null;
  private deviceAttachedSubscription: Subscription | null = null;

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
    showPreview: true,
    showDownload: false,
    showDelete: true,
    viewMode: 'grid'
  };

  private destroy$ = new Subject<void>();

  get totalWeight(): number {
    return (this.scannedConsignments || []).reduce((sum, c) => sum + (Number(c.weight) || 0), 0);
  }

  get totalVolume(): number {
    return (this.scannedConsignments || []).reduce((sum, c) => sum + (Number(c.volume) || 0), 0);
  }

  get eligibleCount(): number {
    return (this.filteredEligibleConsignments || []).length;
  }

  get eligibleTotalWeight(): number {
    return (this.filteredEligibleConsignments || []).reduce((sum, c) => sum + (Number(c.weight) || 0), 0);
  }

  get eligibleTotalVolume(): number {
    return (this.filteredEligibleConsignments || []).reduce((sum, c) => sum + (Number(c.volume) || 0), 0);
  }

  get scannedCount(): number {
    return (this.scannedConsignments || []).length;
  }

  get canMarkDamage(): boolean {
    return Boolean(this.selectedScannedConsignment) && !this.isMarkingDamage;
  }

  get isAllEligibleSelected(): boolean {
    return (
      this.filteredEligibleConsignments.length > 0 &&
      this.selectedConsignments.length === this.filteredEligibleConsignments.length
    );
  }

  get isAllScannedSelected(): boolean {
    return (
      this.scannedConsignments.length > 0 &&
      this.selectedScannedConsignments.length === this.scannedConsignments.length
    );
  }

  get selectedScannedCount(): number {
    return (this.selectedScannedConsignments || []).length;
  }

  get selectedScannedTotalWeight(): number {
    return (this.selectedScannedConsignments || []).reduce((sum, c) => sum + (Number(c.weight) || 0), 0);
  }

  get selectedScannedTotalVolume(): number {
    return (this.selectedScannedConsignments || []).reduce((sum, c) => sum + (Number(c.volume) || 0), 0);
  }

  t(key: string, defaultText: string, params?: Record<string, string | number | boolean | null | undefined>): string {
    return this.translationService.translate(key, defaultText, params);
  }

  ngOnInit(): void {
    this.initColumns();
    this.initForm();
    this.loadBranches();

    // Auto-fetch inventory if initial branch is present
    const initialBranchId = this.hubLoadingForm.get('branchId')?.value;
    if (initialBranchId) {
      this.searchInventory(true);
    }

    this.scannerSubscription = this.scannerService.getScanObservable().subscribe(serial => {
      this.handleScan(serial);
    });

    this.bufferSubscription = this.scannerService.getBufferObservable().subscribe(buf => {
      this.scannerBuffer.set(buf);
      this.cdr.markForCheck();
    });

    this.deviceAttachedSubscription = this.scannerService.getDeviceAttachedObservable().subscribe(attached => {
      this.isScannerAttached.set(attached);
      this.cdr.markForCheck();
    });
  }

  private initColumns(): void {
    this.eligibleColumns = [
      {
        key: 'select',
        type: 'checkbox',
        showHeaderCheckbox: true,
        header: '',
        width: '36px',
        minWidth: '36px',
        maxWidth: '44px',
        align: 'center',
        sortable: false,
        filterable: false
      },
      { key: 'docNumber', header: this.t('label.cnNo', 'CN No'), width: '120px', minWidth: '100px', sortable: true, filterable: true, wrap: false },
      { key: 'ghuNumber', header: this.t('label.ghuNo', 'GHU No'), width: '100px', minWidth: '90px', sortable: true, filterable: true, wrap: false },
      { key: 'customerName', header: this.t('label.customer', 'Customer'), width: '150px', minWidth: '120px', sortable: true, filterable: true, wrap: false },
      { key: 'consignorName', header: this.t('label.consignor', 'Consignor'), width: '150px', minWidth: '120px', sortable: true, filterable: true, wrap: false },
      { key: 'consigneeName', header: this.t('label.consignee', 'Consignee'), width: '150px', minWidth: '120px', sortable: true, filterable: true, wrap: false },
      { key: 'sourceBranchName', header: this.t('label.sourceBranch', 'Source Branch'), width: '110px', minWidth: '100px', sortable: true, filterable: true, wrap: false },
      { key: 'destinationBranchName', header: this.t('label.destinationBranch', 'Destination Branch'), width: '110px', minWidth: '100px', sortable: true, filterable: true, wrap: false },
      { key: 'totalPackages', header: this.t('label.packages', 'Packages'), width: '80px', minWidth: '70px', align: 'center', sortable: true, filterable: true, wrap: false },
      { key: 'totalWeight', header: this.t('label.weight', 'Weight'), width: '80px', minWidth: '70px', align: 'right', sortable: true, filterable: true, wrap: false },
      { key: 'totalVolume', header: this.t('label.volume', 'Volume'), width: '80px', minWidth: '70px', align: 'right', sortable: true, filterable: true, wrap: false },
      { key: 'branchNameCode', header: this.t('label.branch', 'Branch'), width: '100px', minWidth: '90px', sortable: true, filterable: true, wrap: false },
      { key: 'nextLocationNameCode', header: this.t('label.nextLocation', 'Next Location'), width: '110px', minWidth: '90px', sortable: true, filterable: true, wrap: false },
      { key: 'damage', header: this.t('label.damage', 'Damage'), width: '75px', minWidth: '65px', align: 'center', sortable: true, filterable: true, wrap: false, getValue: (r: any) => (r.damage || r.damaged) ? 'Yes' : 'No' },
      { key: 'damageRemarks', header: this.t('label.damageRemarks', 'Damage Remarks'), width: '140px', minWidth: '110px', sortable: true, filterable: true, wrap: false }
    ];

    this.scannedColumns = [
      {
        key: 'select',
        type: 'checkbox',
        showHeaderCheckbox: true,
        header: '',
        width: '36px',
        minWidth: '36px',
        maxWidth: '44px',
        align: 'center',
        sortable: false,
        filterable: false
      },
      {
        key: 'action',
        header: this.t('label.action', 'Action'),
        width: '46px',
        minWidth: '40px',
        maxWidth: '52px',
        align: 'center',
        sortable: false,
        filterable: false
      },
      { key: 'docNumber', header: this.t('label.cnNo', 'CN No'), width: '120px', minWidth: '100px', sortable: true, filterable: true, wrap: false },
      { key: 'ghuNumber', header: this.t('label.ghuNo', 'GHU No'), width: '100px', minWidth: '90px', sortable: true, filterable: true, wrap: false },
      { key: 'customerName', header: this.t('label.customer', 'Customer'), width: '150px', minWidth: '120px', sortable: true, filterable: true, wrap: false },
      { key: 'consignorName', header: this.t('label.consignor', 'Consignor'), width: '150px', minWidth: '120px', sortable: true, filterable: true, wrap: false },
      { key: 'consigneeName', header: this.t('label.consignee', 'Consignee'), width: '150px', minWidth: '120px', sortable: true, filterable: true, wrap: false },
      { key: 'sourceBranchName', header: this.t('label.sourceBranch', 'Source Branch'), width: '110px', minWidth: '100px', sortable: true, filterable: true, wrap: false },
      { key: 'destinationBranchName', header: this.t('label.destinationBranch', 'Destination Branch'), width: '110px', minWidth: '100px', sortable: true, filterable: true, wrap: false },
      { key: 'totalPackages', header: this.t('label.packages', 'Packages'), width: '80px', minWidth: '70px', align: 'center', sortable: true, filterable: true, wrap: false },
      { key: 'totalWeight', header: this.t('label.weight', 'Weight'), width: '80px', minWidth: '70px', align: 'right', sortable: true, filterable: true, wrap: false },
      { key: 'totalVolume', header: this.t('label.volume', 'Volume'), width: '80px', minWidth: '70px', align: 'right', sortable: true, filterable: true, wrap: false },
      { key: 'branchNameCode', header: this.t('label.branch', 'Branch'), width: '100px', minWidth: '90px', sortable: true, filterable: true, wrap: false },
      { key: 'nextLocationNameCode', header: this.t('label.nextLocation', 'Next Location'), width: '110px', minWidth: '90px', sortable: true, filterable: true, wrap: false },
      { key: 'status', header: this.t('label.status', 'Status'), width: '85px', minWidth: '75px', align: 'center', sortable: true, filterable: true, wrap: false },
      { key: 'damage', header: this.t('label.damage', 'Damage'), width: '75px', minWidth: '65px', align: 'center', sortable: true, filterable: true, wrap: false, getValue: (r: any) => (r.damage || r.damaged) ? 'Yes' : 'No' },
      { key: 'damageRemarks', header: this.t('label.damageRemarks', 'Damage Remarks'), width: '140px', minWidth: '110px', sortable: true, filterable: true, wrap: false }
    ];
  }

  ngOnDestroy(): void {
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
    this.destroy$.next();
    this.destroy$.complete();
  }

  // Header checkbox toggle for SortableFilterTable
  onToggleAllEligible(checked: boolean): void {
    if (checked) {
      this.selectedConsignments = [...this.filteredEligibleConsignments];
      this.filteredEligibleConsignments.forEach(item => (item.selected = true));
    } else {
      this.selectedConsignments = [];
      this.filteredEligibleConsignments.forEach(item => (item.selected = false));
    }
    this.cdr.markForCheck();
  }

  onSelectAllEligible(event: any) {
    const checked = Boolean(event?.checked ?? event);
    this.onToggleAllEligible(checked);
  }

  onEligibleRowClick(row: HubConsignmentRow & { selected?: boolean }): void {
    row.selected = !row.selected;
    this.onRowSelect({ checked: row.selected }, row);
  }

  onScannedRowClick(row: HubConsignmentRow & { selected?: boolean }): void {
    this.selectedScannedConsignment = row;
    row.selected = !row.selected;
    this.onScannedRowSelect({ checked: row.selected }, row);
  }

  onToggleAllScanned(checked: boolean): void {
    if (checked) {
      this.selectedScannedConsignments = [...this.scannedConsignments];
      this.scannedConsignments.forEach(item => (item.selected = true));
    } else {
      this.selectedScannedConsignments = [];
      this.scannedConsignments.forEach(item => (item.selected = false));
    }
    this.cdr.markForCheck();
  }

  onSelectAllScanned(event: any): void {
    const checked = Boolean(event?.checked ?? event);
    this.onToggleAllScanned(checked);
  }

  onScannedRowSelect(event: any, row: HubConsignmentRow & { selected?: boolean }): void {
    const checked = Boolean(event?.checked ?? row.selected);
    row.selected = checked;
    if (checked) {
      if (!this.selectedScannedConsignments.some(x => x.id === row.id)) {
        this.selectedScannedConsignments.push(row);
      }
    } else {
      const index = this.selectedScannedConsignments.findIndex(x => x.id === row.id);
      if (index >= 0) {
        this.selectedScannedConsignments.splice(index, 1);
      }
    }
    this.selectedScannedConsignments = [...this.selectedScannedConsignments];
    this.scannedConsignments = [...this.scannedConsignments];
    this.cdr.markForCheck();
  }

  onRowClick(event: any, row: HubConsignmentRow & { selected?: boolean }) {
    row.selected = !row.selected;
    event.checked = row.selected;
    this.onRowSelect(event, row);
  }

  onRowSelect(event: any, row: HubConsignmentRow & { selected?: boolean }) {
    const checked = Boolean(event?.checked ?? row.selected);
    row.selected = checked;
    if (checked) {
      if (!this.selectedConsignments.some(x => x.id === row.id)) {
        this.selectedConsignments.push(row);
      }
    } else {
      const index = this.selectedConsignments.findIndex(x => x.id === row.id);
      if (index >= 0) {
        this.selectedConsignments.splice(index, 1);
      }
    }
    this.selectedConsignments = [...this.selectedConsignments];
    this.filteredEligibleConsignments = [...this.filteredEligibleConsignments];
    this.cdr.markForCheck();
  }

  private resetToInitialState(): void {
    const initialBranch = this.getInitialBranchData();
    const storedBranchId = initialBranch?.id || localStorage.getItem('selectBranchId') || '';

    this.hubLoadingForm.reset(
      {
        branchId: storedBranchId,
        bayId: '',
        destinationBranchId: '',
        dateTime: new Date(),
        scanInput: ''
      },
      { emitEvent: false }
    );

    this.selectedDestBranchData = null;
    this.selectedBayData = null;
    this.selectedLocationBranchData = initialBranch;
    if (initialBranch) {
      this.branchOptions = [initialBranch];
      this.loadInitialBranch(storedBranchId);
    } else {
      this.selectedLocationBranchData = null;
    }

    this.hasSearched = false;
    this.eligibleConsignments = [];
    this.filteredEligibleConsignments = [];
    this.selectedConsignments = [];
    this.scannedConsignments = [];
    this.selectedScannedConsignments = [];
    this.selectedScannedConsignment = null;
    this.lastScannedGhu.set('');

    this.closeDamageDialog();
    this.cdr.markForCheck();
  }

  private initForm(): void {
    const initialBranch = this.getInitialBranchData();
    const storedBranchId = initialBranch?.id || localStorage.getItem('selectBranchId') || '';

    this.selectedLocationBranchData = initialBranch;
    if (initialBranch) {
      this.branchOptions = [initialBranch];
    }

    this.hubLoadingForm = this.fb.group({
      branchId: [storedBranchId, Validators.required],
      bayId: ['', Validators.required],
      destinationBranchId: ['', Validators.required],
      dateTime: [new Date(), Validators.required],
      scanInput: ['']
    });

    this.hubLoadingForm.get('branchId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((branchId: string) => {
        this.selectedBayData = null;
        this.hubLoadingForm.patchValue({ bayId: '' }, { emitEvent: false });
        this.onBranchChanged(branchId || '');
      });

    this.hubLoadingForm.get('destinationBranchId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((destId: string) => {
        const branchId = this.hubLoadingForm.get('branchId')?.value;
        if (destId && branchId && destId === branchId) {
          this.utilityService.showWarn(this.t('errorMessages.destinationCannotBeSameAsCurrent', 'Destination Location cannot be same as Current Location.'));
          this.hubLoadingForm.get('destinationBranchId')?.setValue('', { emitEvent: false });
        }
      });

    this.hubLoadingForm.get('scanInput')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((text: string) => {
        this.applyEligibleFilter(text || '');
      });
  }

  private onBranchChanged(branchId: string): void {
    if (!branchId) {
      this.selectedLocationBranchData = null;
    } else if (!this.selectedLocationBranchData || this.selectedLocationBranchData.id !== branchId) {
      const existing = (this.branchOptions || []).find((b: any) => b.id === branchId);
      if (existing) {
        this.selectedLocationBranchData = existing;
      } else {
        this.loadInitialBranch(branchId);
      }
    }

    this.selectedBayData = null;
    this.hubLoadingForm.patchValue(
      {
        bayId: '',
        scanInput: ''
      },
      { emitEvent: false }
    );

    this.eligibleConsignments = [];
    this.filteredEligibleConsignments = [];
    this.selectedConsignments = [];
    this.scannedConsignments = [];
    this.selectedScannedConsignments = [];
    this.selectedScannedConsignment = null;
    this.lastScannedGhu.set('');

    if (branchId) {
      this.searchInventory(true);
    } else {
      this.hasSearched = false;
      this.cdr.markForCheck();
    }
  }

  private loadInitialBranch(branchId: string): void {
    if (!branchId) return;
    this.adminService.getLocation({
      page: 1,
      limit: 10,
      filters: { id: branchId },
      select: { id: true, nameCode: true, branchName: true, branchCode: true }
    }).subscribe({
      next: (res: any) => {
        const match = res?.data?.data?.[0];
        if (match) {
          const nameCode = match.nameCode
            || (match.branchCode && match.branchName ? `${match.branchCode} - ${match.branchName}` : null)
            || match.branchName
            || match.branchCode
            || match.name
            || this.selectedLocationBranchData?.nameCode
            || match.id;

          const updatedBranch = {
            ...match,
            nameCode,
            label: nameCode,
            name: nameCode
          };
          this.selectedLocationBranchData = updatedBranch;
          if (!this.branchOptions.some((b: any) => b.id === updatedBranch.id)) {
            this.branchOptions.push(updatedBranch);
          }
          this.cdr.markForCheck();
        }
      },
      error: (err: any) => {
        console.error('Error fetching initial branch:', err);
      }
    });
  }

  private loadBranches(): void {
    const branchId = (this.hubLoadingForm?.get('branchId')?.value as string) || localStorage.getItem('selectBranchId') || '';
    if (branchId) {
      this.loadInitialBranch(branchId);
    }
  }

  searchInventory(silent = false): void {
    const branchId = this.hubLoadingForm.get('branchId')?.value;
    if (!branchId) {
      if (!silent) {
        this.utilityService.showWarn(this.t('errorMessages.selectLocationFirst', 'Please select a Location (Branch) first.'));
      }
      return;
    }

    this.isSearching = true;
    const payload = {
      filters: {
        status: 'received',
        branchId: branchId
      },
      select: {
        id: true,
        docNumber: true,
        fcNumber: true,
        ghuName: true,
        docType: true,
        scan: true,
        damage: true,
        damageRemarks: true,
        customerName: true,
        consignorName: true,
        consigneeName: true,
        consignorAddress: true,
        consigneeAddress: true,
        sourceBranchName: true,
        totalPackages: true,
        totalVolume: true,
        totalWeight: true,
        destinationBranchName: true,
        transactions: {
          select: {
            id: true,
            packageNumber: true,
            weight: true,
            volume: true,
            scan: true,
            activityType: true,
            remarks: true,
            damage: true,
            damageRemarks: true,
            bayNumberId: true
          }
        },
        branch: {
          select: { nameCode: true }
        },
        nextLocation: {
          select: { nameCode: true }
        }
      }
    };

    this.hubService.geteligibleCnList(payload)
      .pipe(finalize(() => (this.isSearching = false)))
      .subscribe({
        next: (response: any) => {
          const mapped = this.mapInventoryResponse(response);
          this.eligibleConsignments = mapped.eligible;
          this.scannedConsignments = mapped.scanned;
          const currentFilter = (this.hubLoadingForm.get('scanInput')?.value || '').trim();
          if (currentFilter) {
            this.applyEligibleFilter(currentFilter);
          } else {
            this.filteredEligibleConsignments = [...this.eligibleConsignments];
          }
          this.selectedConsignments = [];
          this.selectedScannedConsignments = [];
          this.selectedScannedConsignment = null;
          this.hasSearched = true;
          this.cdr.markForCheck();
        },
        error: (err: any) => {
          console.error('Hub loading inventory fetch error:', err);
          this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToFetchInventory', 'Failed to fetch inventory for selected trip.'));
          this.eligibleConsignments = [];
          this.scannedConsignments = [];
          this.filteredEligibleConsignments = [];
          this.selectedConsignments = [];
          this.selectedScannedConsignments = [];
          this.selectedScannedConsignment = null;
          this.hasSearched = true;
          this.cdr.markForCheck();
        }
      });
  }

  clearInventory(): void {
    this.hasSearched = false;
    this.eligibleConsignments = [];
    this.filteredEligibleConsignments = [];
    this.selectedConsignments = [];
    this.scannedConsignments = [];
    this.selectedScannedConsignments = [];
    this.selectedScannedConsignment = null;
    this.lastScannedGhu.set('');
    this.hubLoadingForm.patchValue({ scanInput: '' }, { emitEvent: false });
    this.cdr.markForCheck();
  }

  clearSearch(): void {
    this.hubLoadingForm.patchValue({ scanInput: '' });
    this.applyEligibleFilter('');
    this.cdr.markForCheck();
  }

  private applyEligibleFilter(text: string): void {
    const term = text.trim().toLowerCase();
    if (!term) {
      this.filteredEligibleConsignments = [...this.eligibleConsignments];
    } else {
      this.filteredEligibleConsignments = this.eligibleConsignments.filter(row => {
        return (
          (row.docNumber || '').toLowerCase().includes(term) ||
          (row.customerName || '').toLowerCase().includes(term) ||
          (row.consignorName || '').toLowerCase().includes(term) ||
          (row.consigneeName || '').toLowerCase().includes(term) ||
          (row.sourceBranchName || '').toLowerCase().includes(term) ||
          (row.destinationBranchName || '').toLowerCase().includes(term) ||
          (row.ghuNumber || '').toLowerCase().includes(term) ||
          (row.packageNumber || '').toLowerCase().includes(term)
        );
      });
    }
    this.selectedConsignments = [];
    this.filteredEligibleConsignments.forEach(r => (r.selected = false));
  }

  private mapInventoryResponse(res: any): {
    eligible: (HubConsignmentRow & { selected?: boolean })[];
    scanned: HubConsignmentRow[];
  } {
    const data = res?.data?.data ?? res?.data ?? res ?? [];
    const list = Array.isArray(data) ? data : (data && typeof data === 'object' ? [data] : []);

    const eligible: (HubConsignmentRow & { selected?: boolean })[] = [];
    const scanned: HubConsignmentRow[] = [];

    list.forEach((item: any) => {
      const transactions: any[] = item?.transactions || [];

      if (transactions.length > 0) {
        transactions.forEach((txn: any) => {
          const scan = Boolean(txn?.scan);
          const damage = Boolean(txn?.damage);
          const status = scan ? (damage ? 'Damage' : 'Scanned') : 'Eligible';

          const row: HubConsignmentRow & { selected?: boolean } = {
            id: txn?.id || `${item?.id}-${txn?.packageNumber}`,
            cnId: item?.id || '',
            docNumber: item?.docNumber || '',
            docType: item?.docType || '',
            customerName: item?.customerName || '',
            consignorName: item?.consignorName || '',
            consigneeName: item?.consigneeName || '',
            sourceBranchName: item?.sourceBranchName || '',
            destinationBranchName: item?.destinationBranchName || '',
            totalPackages: Number(item?.totalPackages ?? 0),
            totalWeight: Number(item?.totalWeight ?? 0),
            totalVolume: Number(item?.totalVolume ?? 0),
            branchNameCode: item?.branch?.nameCode || '',
            nextLocationNameCode: item?.nextLocation?.nameCode || '',
            scan,
            damage,
            damageRemarks: txn?.damageRemarks || item?.damageRemarks || '',
            transactions,
            ghuNumber: txn?.packageNumber || '',
            weight: Number(txn?.weight ?? item?.totalWeight ?? 0),
            volume: Number(txn?.volume ?? item?.totalVolume ?? 0),
            status,
            damaged: damage,
            packageNumber: txn?.packageNumber || ''
          };

          if (scan) scanned.push(row);
          else eligible.push(row);
        });
      } else {
        const scan = Boolean(item?.scan);
        const damage = Boolean(item?.damage);
        const status = scan ? (damage ? 'Damage' : 'Scanned') : 'Eligible';

        const row: HubConsignmentRow & { selected?: boolean } = {
          id: item?.id || item?.docNumber || '',
          cnId: item?.id || '',
          docNumber: item?.docNumber || '',
          docType: item?.docType || '',
          customerName: item?.customerName || '',
          consignorName: item?.consignorName || '',
          consigneeName: item?.consigneeName || '',
          sourceBranchName: item?.sourceBranchName || '',
          destinationBranchName: item?.destinationBranchName || '',
          totalPackages: Number(item?.totalPackages ?? 0),
          totalWeight: Number(item?.totalWeight ?? 0),
          totalVolume: Number(item?.totalVolume ?? 0),
          branchNameCode: item?.branch?.nameCode || '',
          nextLocationNameCode: item?.nextLocation?.nameCode || '',
          scan,
          damage,
          damageRemarks: item?.damageRemarks || '',
          transactions: [],
          ghuNumber: '',
          weight: Number(item?.totalWeight ?? 0),
          volume: Number(item?.totalVolume ?? 0),
          status,
          damaged: damage,
          packageNumber: ''
        };

        if (scan) scanned.push(row);
        else eligible.push(row);
      }
    });

    return { eligible, scanned };
  }

  // --- HID Scanner Controls & Scan Logic ---
  async toggleScanner(): Promise<void> {
    if (this.isScanningActive()) {
      this.scannerService.stop();
      this.isScanningActive.set(false);
      this.scannerStatus.set('Stopped');
      this.cdr.markForCheck();

      if (this.isScannerAttached()) {
        this.confirmationService.confirm({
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
          this.utilityService.showWarn(
            this.t('errorMessages.scannerNotConnected', 'Scanner is not connected. Please connect a scanner first.')
          );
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

  onManualScanInput(event?: any): void {
    const inputVal = (this.hubLoadingForm.get('scanInput')?.value || '').trim();
    if (inputVal) {
      event?.preventDefault?.();
      event?.stopPropagation?.();
      this.handleScan(inputVal);
    }
  }

  private async processNextScan(): Promise<void> {
    if (this.scanQueue.length === 0) {
      this.isProcessingScan = false;
      this.scannerStatus.set(this.isScanningActive() ? 'Ready' : 'Stopped');
      this.cdr.markForCheck();
      return;
    }

    this.isProcessingScan = true;
    this.scannerStatus.set('Processing');
    this.cdr.markForCheck();

    const input = this.scanQueue.shift();
    if (input) {
      const term = input.trim();
      const alreadyScanned = this.scannedConsignments.find(
        c =>
          (c.ghuNumber && c.ghuNumber.toLowerCase() === term.toLowerCase()) ||
          (c.packageNumber && c.packageNumber.toLowerCase() === term.toLowerCase()) ||
          (c.docNumber && c.docNumber.toLowerCase() === term.toLowerCase())
      );

      if (alreadyScanned) {
        this.utilityService.showWarn(
          this.t('errorMessages.ghuAlreadyScanned', `GHU / Consignment "${term}" is already in the Scanned list.`)
        );
      } else {
        let matches = this.eligibleConsignments.filter(
          c =>
            (c.ghuNumber && c.ghuNumber.toLowerCase() === term.toLowerCase()) ||
            (c.packageNumber && c.packageNumber.toLowerCase() === term.toLowerCase())
        );

        if (matches.length === 0) {
          matches = this.eligibleConsignments.filter(
            c => c.docNumber && c.docNumber.toLowerCase() === term.toLowerCase()
          );
        }

        if (matches.length === 0) {
          this.utilityService.showWarn(
            this.t('errorMessages.ghuNotFound', `GHU / Consignment "${term}" not found in eligible consignments.`)
          );
        } else {
          await this.scanItemsViaApi(matches, term);
        }
      }
    }

    await new Promise(resolve => setTimeout(resolve, 50));
    this.processNextScan();
  }

  private scanItemsViaApi(itemsToScan: HubConsignmentRow[], scannedLabel: string): Promise<void> {
    return new Promise(resolve => {
      const payload = {
        scanPurpose: 'loading',
        items: itemsToScan.map(row => ({
          docNumber: row.docNumber,
          ...(row.packageNumber ? { packageNumber: row.packageNumber } : {})
        }))
      };

      this.hubService.scanHubReceipt(payload).subscribe({
        next: (res: any) => {
          this.utilityService.showSuccess(
            res?.message || this.t('info.scannedSuccessfully', `Successfully scanned "${scannedLabel}".`)
          );
          this.lastScannedGhu.set(scannedLabel);

          // Remove scanned items from eligible list
          const idsToMove = new Set(itemsToScan.map(i => i.id));
          this.eligibleConsignments = this.eligibleConsignments.filter(i => !idsToMove.has(i.id));
          this.filteredEligibleConsignments = this.filteredEligibleConsignments.filter(i => !idsToMove.has(i.id));
          this.selectedConsignments = this.selectedConsignments.filter(i => !idsToMove.has(i.id));

          // Prepend to scanned list
          itemsToScan.forEach(row => {
            row.scan = true;
            row.status = row.damage ? 'Damage' : 'Scanned';
            row.selected = true;
            this.scannedConsignments.unshift(row);
            if (!this.selectedScannedConsignments.some(x => x.id === row.id)) {
              this.selectedScannedConsignments.push(row);
            }
          });

          this.scannedConsignments = [...this.scannedConsignments];
          this.selectedScannedConsignments = [...this.selectedScannedConsignments];
          this.cdr.markForCheck();
          resolve();
        },
        error: (err: any) => {
          console.error('Hub loading scan error:', err);
          this.utilityService.showError(
            err?.error?.message || this.t('errorMessages.scanFailed', 'Failed to scan consignment(s).')
          );
          resolve();
        }
      });
    });
  }

  onScanSelected(): void {
    if (this.isScanning) return;

    const scanTargets = [...(this.selectedConsignments || [])].filter(Boolean);
    if (scanTargets.length === 0) {
      this.utilityService.showWarn('Please select at least one item to scan.');
      return;
    }

    this.isScanning = true;
    this.scanItemsViaApi(scanTargets, `${scanTargets.length} item(s)`).finally(() => {
      this.isScanning = false;
    });
  }

  isGhuNumberBlank(ghu?: string | null): boolean {
    if (ghu === null || ghu === undefined) return true;
    const trimmed = String(ghu).trim();
    return trimmed === '' || trimmed === '-' || trimmed.toLowerCase() === 'unknown' || trimmed.toLowerCase() === 'null';
  }

  // --- DEPS Case Implementation (Same as Trip Execution) ---
  openDepsDialog(row: HubConsignmentRow, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.updateMaxDate();
    const rawGhu = row.ghuNumber || row.packageNumber || '';
    const isBlank = this.isGhuNumberBlank(rawGhu);
    const cleanGhu = isBlank ? '' : String(rawGhu).trim();
    this.selectedGhuForDamage.set(cleanGhu);
    this.isGhuFieldDisabled.set(!isBlank);
    this.selectedCnForDamage.set(row.docNumber || '');
    this.selectedCnIdForDamage.set(row.cnId || row.id || '');
    this.depsType.set('Damage');
    this.depsRemarkReset();
    this.depsImages.set([]);
    this.showDepsDialog.set(true);
    this.fetchGhuDepsHistory(cleanGhu || null, this.selectedCnIdForDamage());
    this.cdr.markForCheck();
  }

  onOpenDepsForSelected(): void {
    if (!this.selectedScannedConsignment) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectConsignmentForDeps', 'Please select a scanned consignment to mark DEPS.')
      );
      return;
    }
    this.openDepsDialog(this.selectedScannedConsignment);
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
      damagePurpose: 'loading',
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

        // Update damage state in scanned & eligible lists
        const updateRow = (r: HubConsignmentRow) => {
          if (
            r.docNumber === cnNumber &&
            (r.ghuNumber === ghu || r.packageNumber === ghu)
          ) {
            r.damage = true;
            r.damaged = true;
            r.damageRemarks = this.damageDialogData.damageRemark;
            if (r.status === 'Scanned') {
              r.status = 'Damage';
            }
          }
        };

        this.scannedConsignments.forEach(updateRow);
        this.eligibleConsignments.forEach(updateRow);
        this.filteredEligibleConsignments.forEach(updateRow);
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

  private normalizeLegBehavior(val: any): string {
    const pickupLabel = this.t('label.pickup', 'Pickup');
    if (!val) return pickupLabel;
    const s = String(typeof val === 'string' ? val : (val?.label || val?.value || '')).trim().toLowerCase();
    if (s.includes('pickup and delivery') || s.includes('pickup & delivery') || s.includes('pickupanddelivery')) {
      return this.t('label.pickupAndDelivery', 'Pickup and Delivery');
    }
    if (s.includes('pickup')) {
      return pickupLabel;
    }
    if (s.includes('linehaul')) {
      return this.t('label.linehaul', 'Linehaul');
    }
    if (s.includes('delivery')) {
      return this.t('label.delivery', 'Delivery');
    }
    return pickupLabel;
  }

  onLoadTrip(): void {
    if (this.isFetchingTripJobs) return;

    const branchId = (this.hubLoadingForm.get('branchId')?.value as string) || '';
    if (!branchId) {
      this.utilityService.showWarn(this.t('errorMessages.locationBranchRequired', 'Location (Branch) is required.'));
      return;
    }

    const bayId = this.hubLoadingForm.get('bayId')?.value;
    if (!bayId) {
      this.utilityService.showWarn(this.t('errorMessages.bayRequired', 'Bay is required.'));
      this.hubLoadingForm.get('bayId')?.markAsTouched();
      return;
    }

    const destinationBranchId = this.hubLoadingForm.get('destinationBranchId')?.value;
    if (!destinationBranchId) {
      this.utilityService.showWarn(this.t('errorMessages.destinationBranchRequired', 'Destination (Branch) is required.'));
      this.hubLoadingForm.get('destinationBranchId')?.markAsTouched();
      return;
    }

    if (this.scannedConsignments.length === 0) {
      this.utilityService.showWarn(this.t('errorMessages.scanAtLeastOneBeforeLoading', 'Please scan at least one consignment before loading.'));
      return;
    }

    if (this.selectedScannedConsignments.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectAtLeastOneScannedGhu', 'Please select at least one scanned consignment / GHU to load trip.')
      );
      return;
    }

    const targetConsignments = this.selectedScannedConsignments;

    const sourceBranch = (this.branchOptions || []).find((b: any) => b.id === branchId) || this.selectedLocationBranchData;
    const destBranch = (this.branchOptions || []).find((b: any) => b.id === destinationBranchId) || this.selectedDestBranchData;

    const sourceBranchName = sourceBranch?.branchName || sourceBranch?.nameCode || '';
    const destBranchName = destBranch?.branchName || destBranch?.nameCode || '';

    const pickupLabel = this.t('label.pickup', 'Pickup');

    const sLat = Number(sourceBranch?.latitude ?? sourceBranch?.lat ?? 0);
    const sLng = Number(sourceBranch?.longitude ?? sourceBranch?.lng ?? 0);
    const dLat = Number(destBranch?.latitude ?? destBranch?.lat ?? 0);
    const dLng = Number(destBranch?.longitude ?? destBranch?.lng ?? 0);

    // Collect unique CN IDs from selected consignments
    const uniqueCnIds = Array.from(
      new Set(
        targetConsignments
          .map((row: any) => row.cnId || row.id)
          .filter(Boolean)
      )
    );

    // Collect unique selected GHU / package numbers
    const selectedGhuNumbers = Array.from(
      new Set(
        targetConsignments
          .map((row: any) => (row.ghuNumber || row.packageNumber || '').toString().trim())
          .filter(Boolean)
      )
    );

    // Build fallback jobs directly from selected scanned consignments grouped by CN
    const cnMap = new Map<string, any>();
    targetConsignments.forEach((row: HubConsignmentRow) => {
      const key = (row.cnId || row.id || '').toString();
      if (!key) return;
      if (!cnMap.has(key)) {
        cnMap.set(key, {
          id: key,
          bookingJobId: key,
          cnId: key,
          cnNumber: row.docNumber,
          jobName: row.docNumber,
          mode: 'Road',
          from: sourceBranchName || row.sourceBranchName,
          to: destBranchName || row.destinationBranchName,
          source: sourceBranchName || row.sourceBranchName,
          destination: destBranchName || row.destinationBranchName,
          sourceLatitude: sLat || undefined,
          sourceLongitude: sLng || undefined,
          pickupLatitude: sLat || undefined,
          pickupLongitude: sLng || undefined,
          sourceLat: sLat || undefined,
          sourceLng: sLng || undefined,
          destinationLatitude: dLat || undefined,
          destinationLongitude: dLng || undefined,
          legBehavior: pickupLabel,
          totalWeight: 0,
          totalVolume: 0,
          loadWeightUom: 'KG',
          loadVolumeUom: 'CFT',
          customer: row.customerName,
          consignor: row.consignorName,
          consignee: row.consigneeName,
          packageNumber: row.packageNumber || row.ghuNumber,
          ghu: row.ghuNumber || row.packageNumber,
          selectedGhus: [] as string[],
          bookingRequest: {
            bookingNo: row.docNumber,
            gcNumber: row.docNumber,
            cnType: row.docType,
            customerName: row.customerName,
            consignorName: row.consignorName,
            consigneeName: row.consigneeName,
            totalWeight: 0,
            totalVolume: 0,
            consignor: {
              name: row.consignorName,
              locationName: sourceBranchName || row.sourceBranchName,
              latitude: sLat || undefined,
              longitude: sLng || undefined
            },
            consignee: {
              name: row.consigneeName,
              locationName: destBranchName || row.destinationBranchName,
              latitude: dLat || undefined,
              longitude: dLng || undefined
            }
          },
          goodsConsignment: {
            id: key,
            docNumber: row.docNumber,
            cnType: row.docType,
            customerName: row.customerName,
            consignorName: row.consignorName,
            consigneeName: row.consigneeName
          }
        });
      }
      const existing = cnMap.get(key);
      const wt = Number(row.weight || 0);
      const vol = Number(row.volume || 0);
      existing.totalWeight += wt;
      existing.totalVolume += vol;
      existing.bookingRequest.totalWeight += wt;
      existing.bookingRequest.totalVolume += vol;
      const ghuVal = (row.ghuNumber || row.packageNumber || '').toString().trim();
      if (ghuVal && !existing.selectedGhus.includes(ghuVal)) {
        existing.selectedGhus.push(ghuVal);
      }
      existing.packageNumber = existing.selectedGhus.join(', ');
      existing.ghu = existing.packageNumber;
      existing.jobName = existing.packageNumber ? `${row.docNumber} (${existing.packageNumber})` : row.docNumber;
    });

    const fallbackJobs = Array.from(cnMap.values());

    const filters = {
      mode: 'Road',
      source: sourceBranchName,
      from: sourceBranchName,
      destination: destBranchName,
      to: destBranchName,
      legBehavior: [pickupLabel],
      bayId: bayId,
      cnIds: uniqueCnIds,
      ghuNumbers: selectedGhuNumbers,
      packageNumbers: selectedGhuNumbers
    };

    const normalizeHubTripJobs = (jobsList: any[]): any[] => {
      return (jobsList || []).map((job: any) => {
        const cnNum = job?.cnNumber || job?.bookingRequest?.gcNumber || job?.bookingRequest?.bookingNo || job?.goodsConsignment?.docNumber || job?.jobName;
        const rawLegBehavior = job?.legBehavior || job?.bookingJob?.legBehavior || job?.bookingRequest?.legBehavior;
        const jobLegBehavior = rawLegBehavior ? this.normalizeLegBehavior(rawLegBehavior) : pickupLabel;
        const matchingFallback = fallbackJobs.find((fb: any) =>
          (fb.cnId && (fb.cnId === job.cnId || fb.cnId === job.id)) ||
          (fb.cnNumber && fb.cnNumber === cnNum)
        );
        const ghuVal = matchingFallback?.ghu || job.ghu || job.packageNumber || selectedGhuNumbers.join(', ');
        const baseName = job?.jobName || cnNum || 'Job';
        const finalJobName = ghuVal && !baseName.includes(ghuVal) ? `${baseName} (${ghuVal})` : baseName;
        return {
          ...job,
          jobName: finalJobName,
          from: sourceBranchName || job.from,
          to: destBranchName || job.to,
          source: sourceBranchName || job.source,
          destination: destBranchName || job.destination,
          sourceLatitude: sLat || job.sourceLatitude || job.sourceLat,
          sourceLongitude: sLng || job.sourceLongitude || job.sourceLng,
          pickupLatitude: sLat || job.pickupLatitude || job.sourceLat,
          pickupLongitude: sLng || job.pickupLongitude || job.sourceLng,
          destinationLatitude: dLat || job.destinationLatitude,
          destinationLongitude: dLng || job.destinationLongitude,
          legBehavior: jobLegBehavior,
          cnNumber: cnNum || job.cnNumber,
          ghu: ghuVal,
          packageNumber: ghuVal,
          selectedGhus: matchingFallback?.selectedGhus || selectedGhuNumbers,
          totalWeight: matchingFallback ? matchingFallback.totalWeight : (job.totalWeight || 0),
          totalVolume: matchingFallback ? matchingFallback.totalVolume : (job.totalVolume || 0)
        };
      });
    };

    if (uniqueCnIds.length > 0) {
      this.isFetchingTripJobs = true;
      this.operationsService.fetchTripJobs({
        cnIds: uniqueCnIds,
        packageNumbers: selectedGhuNumbers,
        ghuNumbers: selectedGhuNumbers
      })
        .pipe(
          finalize(() => {
            this.isFetchingTripJobs = false;
            this.cdr.markForCheck();
          }),
          takeUntil(this.destroy$)
        )
        .subscribe({
          next: (response: any) => {
            const rawJobs = response?.data?.data || response?.data || response?.jobs || [];
            const jobsList = Array.isArray(rawJobs) && rawJobs.length > 0 ? rawJobs : fallbackJobs;
            this.tripPlanningJobs = normalizeHubTripJobs(jobsList);
            this.tripPlanningFilters = filters;
            this.showTripPlanningPopup = true;
            this.cdr.markForCheck();
          },
          error: (_err: any) => {
            this.tripPlanningJobs = normalizeHubTripJobs(fallbackJobs);
            this.tripPlanningFilters = filters;
            this.showTripPlanningPopup = true;
            this.cdr.markForCheck();
          }
        });
    } else {
      this.tripPlanningJobs = normalizeHubTripJobs(fallbackJobs);
      this.tripPlanningFilters = filters;
      this.showTripPlanningPopup = true;
      this.cdr.markForCheck();
    }
  }

  closeTripPlanningDialog(): void {
    this.showTripPlanningPopup = false;
    this.tripPlanningJobs = [];
    this.tripPlanningFilters = null;
  }

  onTripPlanningSaved(_result: any): void {
    this.showTripPlanningPopup = false;
    this.tripPlanningJobs = [];
    this.tripPlanningFilters = null;
    this.utilityService.showSuccess(
      this.t('info.tripPlannedSuccess', 'Trip planned successfully.')
    );
    this.resetToInitialState();

    if (_result?.openResourceAllocation) {
      const tripNumber = (_result?.tripNumber || '').toString().trim();
      const tripId = (_result?.tripId || '').toString().trim();
      if (tripNumber || tripId) {
        this.listStateService.save('TRIP', {
          filterModel: null,
          sortModel: null,
          page: 1,
          searchString: tripNumber || '',
          selectedRow: { id: tripId, tripNumber: tripNumber, tripNo: tripNumber }
        });
      }
      this.tripService.setAutoAllocateTrip({ tripNumber, tripId });
      this.router.navigate(['/masterData/fleet/trip'], {
        queryParams: {
          ...(tripNumber ? { tripNumber, search: tripNumber } : {}),
          ...(tripId ? { tripId } : {})
        },
        state: {
          info: {
            tripId,
            tripNumber,
            returnUrl: this.router.url
          }
        }
      });
    }
  }
}
