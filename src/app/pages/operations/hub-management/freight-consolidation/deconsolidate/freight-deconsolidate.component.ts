import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { TextareaModule } from 'primeng/textarea';
import { primeNgModules } from '@/importPrimeNg';
import { NetworkService } from '@/pages/master/network/network.service';
import { UtilityService } from '@/layout/service/utility.service';
import { HubManagementService } from '../../hub.service';
import { of, Subject } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, finalize, map, switchMap, takeUntil } from 'rxjs/operators';

interface FreightGhuRow {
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
}

interface DamageDialogData {
  damageRemark: string;
  damageType: string;
  damageSeverity: string;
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
    RouterLink,
    primeNgModules
  ],
  templateUrl: './freight-deconsolidate.component.html',
  styleUrls: ['./freight-deconsolidate.component.scss']
})
export class FreightDeconsolidateComponent implements OnInit, OnDestroy {
  deconsolidateForm!: FormGroup;

  branchOptions: any[] = [];
  fcaOptions: any[] = [];

  hasSearched = false;
  isSearching = false;
  isRefreshing = false;
  isScanning = false;
  isSaving = false;

  eligibleItems: FreightGhuRow[] = [];
  filteredEligibleItems: FreightGhuRow[] = [];
  selectedEligibleItems: FreightGhuRow[] = [];

  scannedItems: FreightGhuRow[] = [];
  selectedScannedItem: FreightGhuRow | null = null;

  private destroy$ = new Subject<void>();
  private branchTypeahead$ = new Subject<string>();
  private fcaTypeahead$ = new Subject<string>();

  showDamageDialog = false;
  isMarkingDamage = false;
  damageDialogData: DamageDialogData = {
    damageRemark: '',
    damageType: '',
    damageSeverity: ''
  };

  damageTypeOptions = [
    { label: 'Package', value: 'Package' },
    { label: 'CN', value: 'CN' }
  ];

  damageSeverityOptions = [
    { label: 'Minor', value: 'Minor' },
    { label: 'Major', value: 'Major' }
  ];

  get canMarkDamage(): boolean {
    return Boolean(this.selectedScannedItem);
  }

  get eligibleTotalWeight(): number {
    return this.filteredEligibleItems.reduce((sum, c) => sum + (c.totalWeight || 0), 0);
  }

  get eligibleTotalVolume(): number {
    return this.filteredEligibleItems.reduce((sum, c) => sum + (c.totalVolume || 0), 0);
  }

  get scannedTotalWeight(): number {
    return this.scannedItems.reduce((sum, c) => sum + (c.totalWeight || 0), 0);
  }

  get scannedTotalVolume(): number {
    return this.scannedItems.reduce((sum, c) => sum + (c.totalVolume || 0), 0);
  }

  constructor(
    private fb: FormBuilder,
    private hubService: HubManagementService,
    private networkService: NetworkService,
    private utilityService: UtilityService
  ) { }

  ngOnInit(): void {
    const storedBranchId = localStorage.getItem('selectBranchId') || '';

    this.deconsolidateForm = this.fb.group({
      branchId: [storedBranchId || '', Validators.required],
      fcaNumber: ['', Validators.required],
      scanInput: ['']
    });

    this.initTypeahead();
    this.loadBranchOptions(storedBranchId);

    this.deconsolidateForm.get('scanInput')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((value: string) => {
        this.filterEligible(value || '');
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onBranchTypeahead(searchText: string): void {
    this.branchTypeahead$.next(searchText || '');
  }

  onFcaTypeahead(searchText: string): void {
    this.fcaTypeahead$.next(searchText || '');
  }

  onClearFilters(): void {
    const storedBranchId = localStorage.getItem('selectBranchId') || '';
    this.deconsolidateForm.reset({
      branchId: storedBranchId || '',
      fcaNumber: '',
      scanInput: ''
    });

    this.hasSearched = false;
    this.eligibleItems = [];
    this.filteredEligibleItems = [];
    this.selectedEligibleItems = [];
    this.scannedItems = [];
    this.selectedScannedItem = null;
  }

  onSearch(): void {
    if (this.isSearching) return;

    const branchId = (this.deconsolidateForm.get('branchId')?.value as string) || '';
    const fcaNumber = (this.deconsolidateForm.get('fcaNumber')?.value as string) || '';

    if (!branchId || !fcaNumber) {
      this.deconsolidateForm.get('branchId')?.markAsTouched();
      this.deconsolidateForm.get('fcaNumber')?.markAsTouched();
      this.utilityService.showWarn('Location (Branch) and FCA Number are mandatory to search.');
      return;
    }

    this.hasSearched = true;
    this.selectedEligibleItems = [];
    this.selectedScannedItem = null;

    this.refreshFcaItems({ mode: 'search', clearScanInput: true });
  }

  onScan(): void {
    const branchId = (this.deconsolidateForm.get('branchId')?.value as string) || '';
    const fcaNumber = (this.deconsolidateForm.get('fcaNumber')?.value as string) || '';
    if (!this.hasSearched || !branchId || !fcaNumber) {
      this.utilityService.showWarn('Please search with Location (Branch) and FCA Number before scanning.');
      return;
    }

    let scanTargets: FreightGhuRow[] = [];

    if (this.selectedEligibleItems.length > 0) {
      scanTargets = [...this.selectedEligibleItems];
    } else {
      const scanValue = (this.deconsolidateForm.get('scanInput')?.value || '').trim().toLowerCase();
      if (scanValue) {
        const ghuMatch = this.eligibleItems.find(row => {
          const ghuSrNo = (row.ghuSrNo || row.packageNumber || '').toString().toLowerCase();
          return ghuSrNo === scanValue;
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

    if (scanTargets.length === 0 || this.isScanning) return;

    this.isScanning = true;

    const payload = {
      scanPurpose: 'deconsolidation',
      items: scanTargets.map(row => ({
        docNumber: row.gcNumber,
        ...(row.packageNumber ? { packageNumber: row.packageNumber } : {})
      }))
    };

    this.hubService.scanHubReceipt(payload).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message || 'GHU(s) scanned successfully.');
        this.selectedEligibleItems = [];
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

  onMarkDamage(): void {
    if (this.isMarkingDamage || !this.selectedScannedItem) return;
    this.damageDialogData = { damageRemark: '', damageType: '', damageSeverity: '' };
    this.showDamageDialog = true;
  }

  onCancelDamage(): void {
    this.showDamageDialog = false;
    this.damageDialogData = { damageRemark: '', damageType: '', damageSeverity: '' };
  }

  onConfirmDamage(): void {
    const row = this.selectedScannedItem;
    if (!row) return;

    if (!this.damageDialogData.damageRemark || !this.damageDialogData.damageType || !this.damageDialogData.damageSeverity) {
      return;
    }

    this.isMarkingDamage = true;

    const payload: any = {
      docNumber: row.gcNumber,
      damageRemark: this.damageDialogData.damageRemark,
      damageType: this.damageDialogData.damageType,
      damageSeverity: this.damageDialogData.damageSeverity
    };

    if (row.packageNumber) {
      payload.packageNumber = row.packageNumber;
    }

    this.hubService.hubReceiptDamage(payload).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message || 'Damage marked successfully.');
        this.isMarkingDamage = false;
        this.showDamageDialog = false;
        this.refreshFcaItems({ mode: 'refresh' });
      },
      error: (err: any) => {
        this.isMarkingDamage = false;
        console.error('Deconsolidate mark damage error:', err);
        this.utilityService.showError(err?.error?.message || 'Failed to mark damage.');
      }
    });
  }

  onDeconsolidate(): void {
    if (this.isSaving) return;

    if (this.deconsolidateForm.invalid) {
      this.deconsolidateForm.markAllAsTouched();
      this.utilityService.showWarn('Please fill mandatory filters.');
      return;
    }

    if (this.scannedItems.length === 0) {
      this.utilityService.showWarn('Please scan at least one GHU to deconsolidate.');
      return;
    }

    const branchId = (this.deconsolidateForm.get('branchId')?.value as string) || '';
    const fcaNumber = (this.deconsolidateForm.get('fcaNumber')?.value as string) || '';

    const payload: any = {
      branchId,
      fcaNumber,
      items: this.scannedItems.map(i => ({
        id: i.id,
        gcId: i.gcId,
        docNumber: i.docNumber,
        packageNumber: i.packageNumber
      }))
    };

    this.isSaving = true;

    this.hubService.deconsolidateFca(payload)
      .pipe(
        finalize(() => (this.isSaving = false)),
        catchError((err: any) => {
          console.error('Deconsolidate save error:', err);
          this.utilityService.showError(err?.error?.message || 'Failed to deconsolidate.');
          return of(null);
        })
      )
      .subscribe((res: any) => {
        if (!res) return;
        this.utilityService.showSuccess('Deconsolidated successfully.');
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

    this.fcaTypeahead$
      .pipe(
        debounceTime(300),
        map(v => (v || '').trim()),
        distinctUntilChanged(),
        switchMap((term) => this.hubService.searchFcaNumbers({ search: term }).pipe(catchError(() => of([])))),
        takeUntil(this.destroy$)
      )
      .subscribe((options: any[]) => {
        this.fcaOptions = options || [];
      });
  }

  private loadBranchOptions(branchId?: string): void {
    const selectedBranchId = (branchId || (this.deconsolidateForm.get('branchId')?.value as string) || '').toString();

    const payload: any = {
      page: 1,
      limit: 100,
      sortBy: 'nameCode',
      sortOrder: 'asc',
      ...(selectedBranchId ? { filters: { id: selectedBranchId } } : {})
    };

    this.networkService.getLocation(payload).subscribe({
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
    return this.networkService.getLocation(payload).pipe(map((res: any) => res?.data?.data || []));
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
    const list = (res?.data?.data || res?.data || res || []) as any[];
    if (!Array.isArray(list)) return { eligible: [], scanned: [] };

    const rows: FreightGhuRow[] = [];
    list.forEach((item: any) => {
      const docNumber = item?.docNumber || item?.gcNumber || item?.docNo || '';
      const branchName = item?.branch?.nameCode || item?.bookingBranch?.nameCode || item?.branchName || '-';
      const nextLocationName = item?.nextLocation?.nameCode || item?.deliveryBranch?.nameCode || item?.nextLocationName || '-';

      const transactions = Array.isArray(item?.transactions) ? item.transactions : null;
      if (transactions && transactions.length > 0) {
        transactions.forEach((tx: any) => {
          const damaged = Boolean(tx?.damage ?? item?.damage ?? false);
          const isScanned = Boolean(tx?.scan);
          rows.push({
            id: tx?.id || item?.id || `${item?.id || docNumber}-${tx?.packageNumber || ''}`,
            transactionId: tx?.id || '',
            gcId: item?.gcId || item?.id || '',
            docNumber: (tx?.docNumber || docNumber || '').toString(),
            gcNumber: (tx?.docNumber || docNumber || '').toString(),
            packageNumber: tx?.packageNumber || item?.packageNumber || '',
            branchName: branchName || '-',
            nextLocationName: nextLocationName || '-',
            totalWeight: Number(tx?.weight ?? item?.weight ?? 0),
            totalVolume: Number(tx?.volume ?? item?.volume ?? 0),
            quantity: Number(tx?.quantity ?? item?.quantity ?? 0),
            ghuSrNo: tx?.packageNumber || item?.packageNumber || '',
            ghuName: tx?.ghuName || item?.ghuName || '',
            status: isScanned ? (damaged ? 'Damage' : 'Scanned') : (damaged ? 'Damage' : 'Eligible'),
            damaged,
            isScanned
          });
        });
      } else {
        const damaged = Boolean(item?.damage ?? false);
        rows.push({
          id: item?.id || docNumber || '',
          gcId: item?.gcId || item?.id || '',
          docNumber: docNumber || '',
          gcNumber: docNumber || '',
          packageNumber: item?.packageNumber || '',
          branchName: branchName || '-',
          nextLocationName: nextLocationName || '-',
          totalWeight: Number(item?.weight ?? 0),
          totalVolume: Number(item?.volume ?? 0),
          quantity: Number(item?.quantity ?? 0),
          ghuSrNo: item?.packageNumber || '',
          ghuName: item?.ghuName || '',
          status: damaged ? 'Damage' : (item?.status?.codeValue || item?.gcStatus?.codeValue || item?.status || ''),
          damaged
        });
      }
    });

    return {
      eligible: rows.filter(r => !r.isScanned),
      scanned: rows.filter(r => !!r.isScanned)
    };
  }

  private refreshFcaItems(options: { mode: 'search' | 'refresh'; clearScanInput?: boolean }): void {
    if (!this.hasSearched) return;
    if (options.mode === 'search' && this.isSearching) return;
    if (options.mode === 'refresh' && (this.isRefreshing || this.isSearching)) return;

    const branchId = (this.deconsolidateForm.get('branchId')?.value as string) || '';
    const fcaNumber = (this.deconsolidateForm.get('fcaNumber')?.value as string) || '';
    if (!branchId || !fcaNumber) return;

    if (options.clearScanInput) {
      this.deconsolidateForm.get('scanInput')?.setValue('', { emitEvent: true });
    }

    if (options.mode === 'search') {
      this.isSearching = true;
    } else {
      this.isRefreshing = true;
    }

    this.hubService.getFcaDetails({ branchId, fcaNumber })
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
      });
  }
}
