import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { TextareaModule } from 'primeng/textarea';
import { primeNgModules } from '@/importPrimeNg';
import { HubManagementService } from '../hub.service';
import { cnManagementService } from '../../cn-management/services/cn-managementService';
import { OrgService } from '@/pages/master/org/org.service';
import { NetworkService } from '@/pages/master/network/network.service';
import { UtilityService } from '@/layout/service/utility.service';

interface ConsignmentRow {
  id: string;
  gcId: string;
  docType: string;
  docNumber: string;
  packageNumber: string;
  branchName: string;
  nextLocationName: string;
  weight: number;
  volume: number;
  status: string;
  damaged: boolean;
  gcNumber: string;
}

interface DamageDialogData {
  damageRemark: string;
  damageType: string;
  damageSeverity: string;
}

@Component({
  selector: 'app-hub-receipt',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TableModule,
    DropdownModule,
    ButtonModule,
    InputTextModule,
    DatePickerModule,
    DialogModule,
    TextareaModule,
    primeNgModules
  ],
  templateUrl: './hub-receipt.component.html',
  styleUrls: ['./hub-receipt.component.scss']
})
export class HubReceiptComponent implements OnInit {

  hubReceiptForm!: FormGroup;

  tripOptions: any[] = [];
  locationOptions: any[] = [];

  expectedConsignments: ConsignmentRow[] = [];
  filteredExpectedConsignments: ConsignmentRow[] = [];
  selectedExpectedConsignments: ConsignmentRow[] = [];
  scannedConsignments: ConsignmentRow[] = [];
  selectedScannedConsignment: ConsignmentRow | null = null;

  isScanning = false;
  isMarkingDamage = false;
  showDamageDialog = false;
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

  get totalWeight(): number {
    return this.scannedConsignments.reduce((sum, c) => sum + (c.weight || 0), 0);
  }

  get totalVolume(): number {
    return this.scannedConsignments.reduce((sum, c) => sum + (c.volume || 0), 0);
  }

  get canScan(): boolean {
    return this.selectedExpectedConsignments.length > 0 && !this.isScanning;
  }

  get canMarkDamage(): boolean {
    return !!this.selectedScannedConsignment && !this.isMarkingDamage;
  }

  constructor(
    private fb: FormBuilder,
    private hubManagementService: HubManagementService,
    private cnManagementService: cnManagementService,
    private orgService: OrgService,
    private networkService: NetworkService,
    private utilityService: UtilityService
  ) { }

  ngOnInit(): void {
    this.initForm();
    this.loadTrips();
    this.loadLocations();
    this.loadExpectedConsignments();
    this.loadScannedConsignments();
  }

  initForm(): void {
    this.hubReceiptForm = this.fb.group({
      vehicleNumber: [{ value: '', disabled: true }],
      tripId: ['', Validators.required],
      driverName: [{ value: '', disabled: true }],
      receivingDate: [new Date(), Validators.required],
      branchId: ['', Validators.required],
      nextLocationId: ['', Validators.required],
      hubReceivingNumber: [''],
      scanInput: ['']
    });

    this.hubReceiptForm.get('tripId')?.valueChanges.subscribe((tripId: string) => {
      const selectedTrip = this.tripOptions.find(t => t.id === tripId);
      if (selectedTrip) {
        this.hubReceiptForm.patchValue({
          vehicleNumber: selectedTrip.vehicleNumber || '',
          driverName: selectedTrip.driverName || ''
        });
      }
    });

    this.hubReceiptForm.get('scanInput')?.valueChanges.subscribe((value: string) => {
      this.filterExpectedConsignments(value || '');
    });
  }

  loadTrips(): void {
    this.orgService.getTrip({}).subscribe({
      next: (res: any) => {
        this.tripOptions = res?.data?.data;
      },
      error: (err: any) => {
        console.error('Trip load error:', err);
        this.utilityService.showError(err?.error?.message || 'Failed to load trips.');
      }
    });
  }

  loadLocations(): void {
    this.networkService.getLocation({}).subscribe({
      next: (res: any) => {
        this.locationOptions = res?.data?.data;
      },
      error: (err: any) => {
        console.error('Location load error:', err);
        this.utilityService.showError(err?.error?.message || 'Failed to load locations.');
      }
    });
  }

  loadExpectedConsignments(): void {
    const payload: any = {
      include: {
        bookingBranch: { select: { nameCode: true } },
        deliveryBranch: { select: { nameCode: true } },
        gcStatus: { select: { codeValue: true } }
      },
      filters: {
        gcStatus: { codeValue: 'CONFIRMED' }
      }
    };

    this.cnManagementService.getAllBookings(payload).subscribe({
      next: (res: any) => {
        const list = res?.data?.data || [];
        this.expectedConsignments = list.map((item: any) => ({
          id: item.id || '',
          gcId: item.id || '',
          docType: item.docType || '',
          docNumber: item.gcNumber || '',
          gcNumber: item.gcNumber || '',
          packageNumber: item.packageNumber || '',
          branchName: item.bookingBranch?.nameCode || '-',
          nextLocationName: item.deliveryBranch?.nameCode || '-',
          gcDate: item.gcDate || '-',
          deliveryBranch: item.deliveryBranch?.nameCode || '-',
          weight: item.weight || 0,
          volume: item.volume || 0,
          status: item.gcStatus?.codeValue || '',
        }));
        this.filteredExpectedConsignments = [...this.expectedConsignments];
      },
      error: (err: any) => {
        console.error('Bookings load error:', err);
        this.utilityService.showError(err?.error?.message || 'Failed to load expected consignments.');
      }
    });
  }

  loadScannedConsignments(): void {
    const payload: any = {
      include: {
        bookingBranch: { select: { nameCode: true } },
        deliveryBranch: { select: { nameCode: true } },
        gcStatus: { select: { codeValue: true } }
      },
      filters: {
        gcStatus: { codeValue: 'Scanned' }
      }
    };

    this.cnManagementService.getAllBookings(payload).subscribe({
      next: (res: any) => {
        const list = res?.data?.data || [];
        this.scannedConsignments = list.map((item: any) => ({
          id: item.id || '',
          gcId: item.id || '',
          docType: item.docType || '',
          docNumber: item.gcNumber || '',
          gcNumber: item.gcNumber || '',
          packageNumber: item.packageNumber || '',
          branchName: item.bookingBranch?.nameCode || '-',
          nextLocationName: item.deliveryBranch?.nameCode || '-',
          weight: item.weight || 0,
          volume: item.volume || 0,
          status: item.gcStatus?.codeValue || '',
        }));
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message || 'Failed to load scanned consignments.');
      }
    });
  }

  filterExpectedConsignments(searchValue: string): void {
    const searchText = searchValue.trim().toLowerCase();

    if (!searchText) {
      this.filteredExpectedConsignments = [...this.expectedConsignments];
      return;
    }

    this.filteredExpectedConsignments = this.expectedConsignments.filter(row =>
      (row.docNumber || '').toLowerCase().includes(searchText)
    );
  }

  onScan(): void {
    let scanTargets: ConsignmentRow[] = [];

    if (this.selectedExpectedConsignments.length > 0) {
      scanTargets = [...this.selectedExpectedConsignments];
    } else {
      const scanValue = (this.hubReceiptForm.get('scanInput')?.value || '').trim().toLowerCase();
      if (scanValue) {
        const match = this.expectedConsignments.find(row =>
          (row.docNumber || '').toLowerCase() === scanValue
        );
        if (match) scanTargets = [match];
      }
    }

    if (scanTargets.length === 0 || this.isScanning) {
      return;
    }
    this.isScanning = true;
    const payload = {
      items: scanTargets.map(row => ({
        docNumber: row.gcNumber,
        ...(row.packageNumber ? { packageNumber: row.packageNumber } : {})
      }))
    };

    this.hubManagementService.scanHubReceipt(payload).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message || 'Consignment(s) scanned successfully.');

        const responseItems: any[] = res?.data || [];
        const newScanned: ConsignmentRow[] = responseItems.map((item: any) => {
          const d = item?.data;
          const originalRow = scanTargets.find(r => r.docNumber === item.docNumber)
            || this.expectedConsignments.find(r => r.docNumber === item.docNumber);
          return {
            id: d?.id || originalRow?.id || '',
            gcId: d?.gcId || originalRow?.gcId || '',
            docType: d?.docType || originalRow?.docType || '',
            docNumber: d?.docNumber || item?.docNumber || '',
            gcNumber: d?.docNumber || item?.docNumber || '',
            packageNumber: originalRow?.packageNumber || '',
            branchName: originalRow?.branchName || '-',
            nextLocationName: originalRow?.nextLocationName || '-',
            weight: originalRow?.weight || 0,
            volume: originalRow?.volume || 0,
            status: d?.status || '',
            damaged: d?.damage ?? false
          };
        });

        const scannedIds = new Set(scanTargets.map(r => r.id));
        this.expectedConsignments = this.expectedConsignments.filter(row => !scannedIds.has(row.id));
        this.scannedConsignments = [...this.scannedConsignments, ...newScanned];
        this.selectedExpectedConsignments = [];
        this.selectedScannedConsignment = null;
        this.hubReceiptForm.get('scanInput')?.setValue('');
        this.filterExpectedConsignments('');
        this.isScanning = false;
      },
      error: (err: any) => {
        this.isScanning = false;
        console.error('Scan error:', err);
        this.utilityService.showError(err?.error?.message || 'Failed to scan consignment(s).');
      }
    });
  }

  onMarkDamage(): void {
    if (this.isMarkingDamage || !this.selectedScannedConsignment) return;
    this.damageDialogData = { damageRemark: '', damageType: '', damageSeverity: '' };
    this.showDamageDialog = true;
  }

  onConfirmDamage(): void {
    const row = this.selectedScannedConsignment;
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

    this.hubManagementService.hubReceiptDamage(payload).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message || 'Damage marked successfully.');

        this.scannedConsignments = this.scannedConsignments.map(r =>
          r.id === row.id ? { ...r, damaged: true } : r
        );
        this.selectedScannedConsignment = this.scannedConsignments.find(r => r.id === row.id) || null;

        this.isMarkingDamage = false;
        this.showDamageDialog = false;
      },
      error: (err: any) => {
        this.isMarkingDamage = false;
        console.error('Mark damage error:', err);
        this.utilityService.showError(err?.error?.message || 'Failed to mark damage.');
      }
    });
  }

  onCancelDamage(): void {
    this.showDamageDialog = false;
    this.damageDialogData = { damageRemark: '', damageType: '', damageSeverity: '' };
  }

  onSubmit(): void {
    if (this.hubReceiptForm.invalid) return;

    const formVal = this.hubReceiptForm.getRawValue();

    const payload = {
      tripId: formVal.tripId,
      branchId: formVal.branchId,
      vehicleNumber: formVal.vehicleNumber,
      driverName: formVal.driverName,
      receivingDate: formVal.receivingDate instanceof Date
        ? formVal.receivingDate.toISOString()
        : formVal.receivingDate,
      hubReceivingNumber: formVal.hubReceivingNumber || '',
      nextLocationId: formVal.nextLocationId,
      totalWeight: this.totalWeight,
      totalVolume: this.totalVolume,
      details: this.scannedConsignments.map(c => ({
        gcId: c.gcId,
        docType: c.docType,
        docNumber: c.docNumber,
        gcNumber: c.gcNumber,
        weight: c.weight,
        volume: c.volume,
        damaged: c.damaged,
        status: c.status
      }))
    };

    this.hubManagementService.addHubReceipt(payload).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message || 'Hub receipt saved successfully.');
        this.resetForm();
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message || 'Failed to save hub receipt.');
      }
    });
  }

  resetForm(): void {
    this.hubReceiptForm.reset({ receivingDate: new Date() });
    this.expectedConsignments = [];
    this.filteredExpectedConsignments = [];
    this.scannedConsignments = [];
    this.selectedExpectedConsignments = [];
    this.selectedScannedConsignment = null;
    this.isScanning = false;
    this.loadExpectedConsignments();
    this.loadScannedConsignments();
  }
}