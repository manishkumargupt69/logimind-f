

import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { DatePickerModule } from 'primeng/datepicker';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { TextareaModule } from 'primeng/textarea';
import { CheckboxModule } from 'primeng/checkbox';
import { primeNgModules } from '@/importPrimeNg';
import { HubManagementService } from '../hub.service';
import { UtilityService } from '@/layout/service/utility.service';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { FleetService } from '@/pages/masterData/fleet/fleet.service';
import { AdminService } from '@/pages/masterData/admin/admin.service';

interface HubConsignmentRow {
  id: string;
  docType: string;
  docNumber: string;
  cnNumber?: string | null;
  fcNumber?: string | null;
  ghuNumber?: string | null;
  ghuName?: string | null;
  status: string;
  branchName: string;
  nextLocationName: string;
  branchId?: string | null;
  nextLocationId?: string | null;
  packageNumber: string;
  weight: number;
  volume: number;
  scan?: boolean;
  damage?: boolean;
  damageRemarks?: string;
  damaged?: boolean;
}

interface DamageDialogData {
  damageRemark: string;
  damageType: string;
  damageSeverity: string;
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
    primeNgModules
  ],
  templateUrl: './hub-loading.component.html',
  styleUrls: ['./hub-loading.component.scss']
})
export class HubLoadingComponent implements OnInit, OnDestroy {
  // Handles select all/deselect all from header checkbox in eligible consignment table
  onSelectAllEligible(event: any) {
    const checked = Boolean(event?.checked);
    if (checked) {
      this.selectedConsignments = [...this.filteredEligibleConsignments];
      this.filteredEligibleConsignments.forEach(item => (item.selected = true));
    } else {
      this.selectedConsignments = [];
      this.filteredEligibleConsignments.forEach(item => (item.selected = false));
    }
  }

  onRowClick(event: any, row: HubConsignmentRow & { selected?: boolean }) {
    row.selected = !row.selected;
    event.checked = row.selected;
    this.onRowSelect(event, row);
  }

  onRowSelect(event: any, row: HubConsignmentRow & { selected?: boolean }) {
    const checked = Boolean(event?.checked);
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
    // Keep UI in sync
    this.selectedConsignments = [...this.selectedConsignments];
    this.filteredEligibleConsignments = [...this.filteredEligibleConsignments];
  }

  hubLoadingForm!: FormGroup;

  tripOptions: any[] = [];
  branchOptions: any[] = [];

  hasSearched = false;
  isSearching = false;
  isScanning = false;
  layoutMode: 'side' | 'list' = 'side';
  isMarkingDamage = false;
  isLoadingTrip = false;

  eligibleConsignments: (HubConsignmentRow & { selected?: boolean })[] = [];
  filteredEligibleConsignments: (HubConsignmentRow & { selected?: boolean })[] = [];
  selectedConsignments: (HubConsignmentRow & { selected?: boolean })[] = [];

  scannedConsignments: HubConsignmentRow[] = [];
  selectedScannedConsignment: HubConsignmentRow | null = null;

  showDamageDialog = false;
  damageDialogData: DamageDialogData = {
    damageRemark: '',
    damageType: '',
    damageSeverity: ''
  };

  private destroy$ = new Subject<void>();

  damageTypeOptions = [
    { label: 'Package', value: 'Package' },
    { label: 'CN', value: 'CN' }
  ];

  damageSeverityOptions = [
    { label: 'Minor', value: 'Minor' },
    { label: 'Major', value: 'Major' }
  ];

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

  constructor(
    private fb: FormBuilder,
    private hubService: HubManagementService,
    private fleetService: FleetService,
    private adminService: AdminService,
    private utilityService: UtilityService
  ) { }

  ngOnInit(): void {
    this.initForm();
    this.loadBranches({ reloadTripsAfterLoad: true });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private resetToInitialState(): void {
    const storedBranchId = localStorage.getItem('selectBranchId') || '';

    this.hubLoadingForm.reset(
      {
        branchId: storedBranchId,
        tripId: '',
        vehicleNumber: '',
        driverName: '',
        dateTime: new Date(),
        toLocation: '',
        transportMode: '',
        scanInput: ''
      },
      { emitEvent: false }
    );

    this.tripOptions = [];
    this.hasSearched = false;
    this.eligibleConsignments = [];
    this.filteredEligibleConsignments = [];
    this.selectedConsignments = [];
    this.scannedConsignments = [];
    this.selectedScannedConsignment = null;

    this.showDamageDialog = false;
    this.damageDialogData = {
      damageRemark: '',
      damageType: '',
      damageSeverity: ''
    };

    if (storedBranchId) {
      this.loadTrips();
    }
  }

  private initForm(): void {
    const storedBranchId = localStorage.getItem('selectBranchId') || '';

    this.hubLoadingForm = this.fb.group({
      branchId: [storedBranchId, Validators.required],
      tripId: [''],
      vehicleNumber: [''],
      driverName: [''],
      dateTime: [new Date(), Validators.required],
      toLocation: [''],
      transportMode: [''],
      scanInput: ['']
    });

    this.hubLoadingForm.get('branchId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((branchId: string) => {
        this.onBranchChanged(branchId || '');
      });

    this.hubLoadingForm.get('tripId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((tripId: string) => {
        const selectedTrip = (this.tripOptions || []).find(t => t?.id === tripId);
        if (selectedTrip) {
          this.hubLoadingForm.patchValue({
            vehicleNumber: selectedTrip.vehicleNumber || '',
            driverName: selectedTrip.driverName || ''
          });
        } else {
          this.hubLoadingForm.patchValue({
            vehicleNumber: '',
            driverName: ''
          });
        }
      });
  }

  private onBranchChanged(branchId: string): void {
    this.tripOptions = [];
    this.hubLoadingForm.patchValue(
      {
        tripId: '',
        vehicleNumber: '',
        driverName: '',
        scanInput: ''
      },
      { emitEvent: false }
    );

    this.hasSearched = false;
    this.eligibleConsignments = [];
    this.filteredEligibleConsignments = [];
    this.selectedConsignments = [];
    this.scannedConsignments = [];
    this.selectedScannedConsignment = null;

    if (branchId) {
      this.loadTrips();
    }
  }

  private loadBranches(options?: { reloadTripsAfterLoad?: boolean }): void {
    this.adminService.getLocation({ page: 1, limit: 1000, sortBy: 'nameCode', sortOrder: 'asc' }).subscribe({
      next: (res: any) => {
        this.branchOptions = res?.data?.data || [];

        const branchId = (this.hubLoadingForm.get('branchId')?.value as string) || '';
        if (options?.reloadTripsAfterLoad && branchId) {
          this.loadTrips();
        }
      },
      error: (err: any) => {
        console.error('Branch load error:', err);
        this.utilityService.showError(err?.error?.message || 'Failed to load branch.');
      }
    });
  }

  loadTrips(): void {
    const branchId = (this.hubLoadingForm.get('branchId')?.value as string) || '';
    if (!branchId) {
      this.tripOptions = [];
      return;
    }

    const branchName = this.getSelectedBranchNameForTrip();
    if (!branchName) {
      // On initial page load, branch options may not be loaded yet
      if (!this.branchOptions || this.branchOptions.length === 0) {
        this.loadBranches({ reloadTripsAfterLoad: true });
      }
      this.tripOptions = [];
      return;
    }

    // Requirement: for trip search don't send id; send branch label/name.
    // Hub Loading: filter should be for source and via only.
    const payload: any = {
      page: 1,
      limit: 1000,
      filters: {
        OR: [
          { source: { contains: branchName } },
          { via: { contains: branchName } }
        ]
      }
    };

    this.fleetService.getTrip(payload).subscribe({
      next: (res: any) => {
        const trips = res?.data?.data || [];
        this.tripOptions = trips.filter((t: any) => {
          const src = (t?.source || '').toString();
          const via = t?.via;
          const viaMatch = Array.isArray(via)
            ? via.some((v: any) => (v || '').toString().includes(branchName))
            : (via || '').toString().includes(branchName);
          return src.includes(branchName) || viaMatch;
        });
      },
      error: (err: any) => {
        console.error('Trip load error:', err);
        this.utilityService.showError(err?.error?.message || 'Failed to load trips.');
        this.tripOptions = [];
      }
    });
  }

  private getSelectedBranchNameForTrip(): string {
    const branchId = (this.hubLoadingForm.get('branchId')?.value as string) || '';
    const match = (this.branchOptions || []).find((l: any) => l?.id === branchId);

    const directName = (match?.branchName || match?.branch?.branchName || match?.name || '').toString().trim();
    if (directName) return directName;

    const nameCode = (match?.nameCode || '').toString().trim();
    if (!nameCode) return '';

    const idx = nameCode.indexOf(' (');
    return idx > 0 ? nameCode.slice(0, idx) : nameCode;
  }

  onSearchEligibleConsignments(): void {
    if (this.isSearching) return;

    const branchId = (this.hubLoadingForm.get('branchId')?.value as string) || '';
    if (!branchId) {
      this.utilityService.showWarn('Location (Branch) is required.');
      return;
    }

    const searchText = (this.hubLoadingForm.get('scanInput')?.value || '').toString().trim();
    if (!searchText) {
      this.utilityService.showWarn('Please enter CN No / GHU No / FC Number to search.');
      return;
    }

    this.isSearching = true;

    const payload: any = {
      branchId,
      searchValue: searchText
    };

    this.hubService
      .geteligibleCnList(payload)
      .pipe(finalize(() => (this.isSearching = false)))
      .subscribe({
        next: (response: any) => {
          const mapped = this.mapInventoryResponse(response);
          this.eligibleConsignments = mapped.eligible;
          this.scannedConsignments = mapped.scanned;
          this.filteredEligibleConsignments = [...this.eligibleConsignments];
          this.selectedConsignments = [];
          this.selectedScannedConsignment = null;
          this.hasSearched = true;
        },
        error: (err: any) => {
          console.error('Hub loading search error:', err);
          this.utilityService.showError(err?.error?.message || 'Failed to search eligible consignments.');
          this.eligibleConsignments = [];
          this.scannedConsignments = [];
          this.filteredEligibleConsignments = [];
          this.selectedConsignments = [];
          this.selectedScannedConsignment = null;
          this.hasSearched = true;
        }
      });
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
      const cnNumber = (item?.cnNumber ?? null) as string | null;
      const fcNumber = (item?.fcNumber ?? null) as string | null;
      const ghuNumber = (item?.ghuNumber ?? item?.ghuCode ?? null) as string | null;
      const docNumber = (cnNumber || fcNumber || ghuNumber || '').toString();

      const scan = Boolean(item?.scan);
      const damage = Boolean(item?.damage);
      const status = scan ? (damage ? 'Damage' : 'Scanned') : 'Eligible';

      const branchId = (item?.branchId ?? null) as string | null;
      const nextLocationId = (item?.nextLocationId ?? null) as string | null;

      const branchName =
        (this.branchOptions || []).find((b: any) => b?.id === branchId)?.nameCode
        || (branchId || '-');

      const row: HubConsignmentRow & { selected?: boolean } = {
        id: docNumber || `${branchId || 'BR'}-${ghuNumber || 'ITEM'}`,
        docType: fcNumber ? 'FC' : (cnNumber ? 'CN' : 'GHU'),
        docNumber,
        cnNumber,
        fcNumber,
        ghuNumber,
        ghuName: (item?.ghuName ?? null) as string | null,
        status,
        branchName: (item?.branchName ?? branchName) as string,
        nextLocationName: (item?.nextLocationName ?? '') as string | '',
        branchId,
        nextLocationId,
        packageNumber: (ghuNumber || '').toString(),
        weight: Number(item?.weight ?? 0),
        volume: Number(item?.volume ?? 0),
        scan,
        damage,
        damageRemarks: (item?.damageRemarks || '').toString(),
        damaged: damage
      };

      if (scan) scanned.push(row);
      else eligible.push(row);
    });

    return { eligible, scanned };
  }

  onScanSelected(): void {
    if (this.isScanning) return;

    const scanTargets = [...(this.selectedConsignments || [])].filter(Boolean);
    if (scanTargets.length === 0) {
      this.utilityService.showWarn('Please select at least one item to scan.');
      return;
    }

    this.isScanning = true;

    const payload = {
      scanPurpose: 'loading',
      items: scanTargets.map(row => ({
        docNumber: row.docNumber,
        ...(row.packageNumber ? { packageNumber: row.packageNumber } : {})
      }))
    };

    this.hubService.scanHubReceipt(payload).pipe(finalize(() => (this.isScanning = false))).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message || 'Consignment(s) scanned successfully.');

        // Move scanned rows locally
        const scannedIds = new Set(scanTargets.map(r => r.id));
        const moved = this.eligibleConsignments.filter(r => scannedIds.has(r.id));
        this.scannedConsignments = [
          ...this.scannedConsignments,
          ...moved.map(r => ({
            ...r,
            scan: true,
            status: r.damage ? 'Damage' : 'Scanned'
          }))
        ];

        this.eligibleConsignments = this.eligibleConsignments
          .filter(r => !scannedIds.has(r.id))
          .map(r => ({ ...r, selected: false }));
        this.filteredEligibleConsignments = [...this.eligibleConsignments];
        this.selectedConsignments = [];
      },
      error: (err: any) => {
        console.error('Hub loading scan error:', err);
        this.utilityService.showError(err?.error?.message || 'Failed to scan consignment(s).');
      }
    });
  }

  onMarkDamage(): void {
    if (this.isMarkingDamage || !this.selectedScannedConsignment) return;
    this.damageDialogData = { damageRemark: '', damageType: '', damageSeverity: '' };
    this.showDamageDialog = true;
  }

  onCancelDamage(): void {
    this.showDamageDialog = false;
    this.damageDialogData = { damageRemark: '', damageType: '', damageSeverity: '' };
  }

  onConfirmDamage(): void {
    const row = this.selectedScannedConsignment;
    if (!row) return;

    if (!this.damageDialogData.damageRemark || !this.damageDialogData.damageType || !this.damageDialogData.damageSeverity) {
      return;
    }

    this.isMarkingDamage = true;

    const payload: any = {
      damagePurpose: 'loading',
      docNumber: row.docNumber,
      damageRemark: this.damageDialogData.damageRemark,
      damageType: this.damageDialogData.damageType,
      damageSeverity: this.damageDialogData.damageSeverity
    };

    if (row.packageNumber) {
      payload.packageNumber = row.packageNumber;
    }

    this.hubService.hubReceiptDamage(payload).pipe(finalize(() => (this.isMarkingDamage = false))).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message || 'Damage marked successfully.');
        this.showDamageDialog = false;

        // Update local row
        const idx = this.scannedConsignments.findIndex(r => r.id === row.id);
        if (idx >= 0) {
          this.scannedConsignments[idx] = {
            ...this.scannedConsignments[idx],
            damage: true,
            damaged: true,
            damageRemarks: this.damageDialogData.damageRemark,
            status: 'Damage'
          };
        }
      },
      error: (err: any) => {
        console.error('Hub loading mark damage error:', err);
        this.utilityService.showError(err?.error?.message || 'Failed to mark damage.');
      }
    });
  }

  onLoadTrip(): void {
    if (this.isLoadingTrip) return;

    const branchId = (this.hubLoadingForm.get('branchId')?.value as string) || '';
    if (!branchId) {
      this.utilityService.showWarn('Location (Branch) is required.');
      return;
    }

    if (this.scannedConsignments.length === 0) {
      this.utilityService.showWarn('Please scan at least one consignment before loading.');
      return;
    }

    const tripId = (this.hubLoadingForm.get('tripId')?.value as string) || '';
    const selectedTrip = (this.tripOptions || []).find(t => t?.id === tripId);

    const scheduleId =
      (selectedTrip?.scheduleId || selectedTrip?.schedule?.id || selectedTrip?.tripScheduleId || '') as string;

    const dateTime = this.hubLoadingForm.get('dateTime')?.value;
    const loadingDate = dateTime ? new Date(dateTime).toISOString() : new Date().toISOString();

    const payload: any = {
      ...(tripId ? { tripId } : {}),
      branchId,
      vehicleNumber: (this.hubLoadingForm.get('vehicleNumber')?.value || selectedTrip?.vehicleNumber || '').toString(),
      driverName: (this.hubLoadingForm.get('driverName')?.value || selectedTrip?.driverName || '').toString(),
      ...(scheduleId ? { scheduleId } : {}),
      loadingDate,
      totalWeight: this.totalWeight,
      totalVolume: this.totalVolume,
      details: this.scannedConsignments.map(row => ({
        gcId: (row.id || '').toString(),
        docType: (row.docType || '').toString(),
        docNumber: (row.docNumber || '').toString(),
        weight: Number(row.weight ?? 0),
        volume: Number(row.volume ?? 0),
        destination: (row.nextLocationName || '').toString(),
        damaged: Boolean(row.damage ?? row.damaged ?? false)
      }))
    };

    this.isLoadingTrip = true;
    this.hubService.hubLoading(payload).pipe(finalize(() => (this.isLoadingTrip = false))).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message || 'Hub loading saved successfully.');
        this.resetToInitialState();
      },
      error: (err: any) => {
        console.error('Hub loading error:', err);
        this.utilityService.showError(err?.error?.message || 'Failed to load trip.');
      }
    });
  }

}
