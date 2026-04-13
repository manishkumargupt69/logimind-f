import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DatePickerModule } from 'primeng/datepicker';
import { primeNgModules } from '@/importPrimeNg';
import { HubManagementService } from '../hub.service';
import { cnManagementService } from '../../cn-management/services/cn-managementService';
import { OrgService } from '@/pages/master/org/org.service';
import { NetworkService } from '@/pages/master/network/network.service';

interface ConsignmentRow {
  id: string;
  gcId: string;
  docType: string;
  docNumber: string;
  branchName: string;
  nextLocationName: string;
  weight: number;
  volume: number;
  status: string;
  damaged: boolean;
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
  selectedConsignments: ConsignmentRow[] = [];
  scannedConsignments: ConsignmentRow[] = [];
  selectedScannedConsignment: ConsignmentRow | null = null;
  isScanning = false;
  isMarkingDamage = false;

  get totalWeight(): number {
    return this.scannedConsignments.reduce((sum, c) => sum + (c.weight || 0), 0);
  }

  get totalVolume(): number {
    return this.scannedConsignments.reduce((sum, c) => sum + (c.volume || 0), 0);
  }

  constructor(
    private fb: FormBuilder,
    private hubManagementService: HubManagementService,
    private cnManagementService: cnManagementService,
    private orgService: OrgService,
    private networkService: NetworkService
  ) { }

  ngOnInit(): void {
    this.initForm();
    this.loadTrips();
    this.loadLocations();
    this.loadExpectedConsignments();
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
      error: (err: any) => console.error('Trip load error:', err)
    });
  }

  loadLocations(): void {
    this.networkService.getLocation({}).subscribe({
      next: (res: any) => {
        this.locationOptions = res?.data?.data;
      },
      error: (err: any) => console.error('Location load error:', err)
    });
  }

  loadExpectedConsignments(): void {
    this.cnManagementService.getAllBookings({}).subscribe({
      next: (res: any) => {
        const list = res?.data?.data || [];
        this.expectedConsignments = list.map((item: any) => ({
          id: item.id,
          gcId: item.id,
          docType: item.docType || '-',
          docNumber: item.docNumber || item.gcNumber || '-',
          branchName: item.branchName || '-',
          nextLocationName: item.nextLocationName || '-',
          weight: item.weight || 0,
          volume: item.volume || 0,
          status: item.status || 'ok',
          damaged: false
        }));
        this.filteredExpectedConsignments = [...this.expectedConsignments];
      },
      error: (err: any) => console.error('Bookings load error:', err)
    });
  }

  getRowClass(row: ConsignmentRow): string {
    return row.damaged ? 'selected-row' : '';
  }

  filterExpectedConsignments(searchValue: string): void {
    const searchText = searchValue.trim().toLowerCase();

    if (!searchText) {
      this.filteredExpectedConsignments = [...this.expectedConsignments];
      this.selectedConsignments = this.selectedConsignments.filter(selected =>
        this.expectedConsignments.some(row => row.id === selected.id)
      );
      return;
    }

    this.filteredExpectedConsignments = this.expectedConsignments.filter(row =>
      (row.docNumber || '').toLowerCase().includes(searchText)
    );
    this.selectedConsignments = this.selectedConsignments.filter(selected =>
      this.filteredExpectedConsignments.some(row => row.id === selected.id)
    );
  }

  onScan(): void {
    const scanValue = (this.hubReceiptForm.get('scanInput')?.value || '').trim().toLowerCase();
    const selectedRows = [...this.selectedConsignments];

    let scanTargets: ConsignmentRow[] = selectedRows;

    if (!scanTargets.length && scanValue) {
      const matchedConsignment = this.expectedConsignments.find(row =>
        (row.docNumber || '').toLowerCase() === scanValue
      );

      if (matchedConsignment) {
        scanTargets = [matchedConsignment];
      }
    }

    if (!scanTargets.length || this.isScanning) {
      return;
    }

    this.isScanning = true;

    const payload = {
      consignments: scanTargets.map(row => ({
        id: row.id,
        gcId: row.gcId,
        docNumber: row.docNumber
      }))
    };

    this.hubManagementService.scanHubReceiptQr(payload).subscribe({
      next: () => {
        const scannedIds = new Set(scanTargets.map(row => row.id));

        this.expectedConsignments = this.expectedConsignments.filter(row => !scannedIds.has(row.id));
        this.scannedConsignments = [
          ...this.scannedConsignments,
          ...scanTargets.map(row => ({ ...row, damaged: row.damaged || false, status: 'scanned' }))
        ];
        this.selectedConsignments = [];
        this.selectedScannedConsignment = null;
        this.hubReceiptForm.get('scanInput')?.setValue('');
        this.filterExpectedConsignments('');
        this.isScanning = false;
      },
      error: (err: any) => {
        this.isScanning = false;
        console.error('Scan error:', err);
      }
    });
  }

  onMarkDamage(): void {
    if (!this.selectedScannedConsignment || this.isMarkingDamage) {
      return;
    }

    this.isMarkingDamage = true;

    const payload = {
      id: this.selectedScannedConsignment.id,
      gcId: this.selectedScannedConsignment.gcId,
      docNumber: this.selectedScannedConsignment.docNumber,
      status: 'damage'
    };

    this.hubManagementService.markHubReceiptDamage(payload).subscribe({
      next: () => {
        this.scannedConsignments = this.scannedConsignments.map(row =>
          row.id === this.selectedScannedConsignment?.id
            ? { ...row, damaged: true, status: 'damage' }
            : row
        );

        this.selectedScannedConsignment = this.scannedConsignments.find(
          row => row.id === payload.id
        ) || null;
        this.isMarkingDamage = false;
      },
      error: (err: any) => {
        this.isMarkingDamage = false;
        console.error('Mark damage error:', err);
      }
    });
  }

  onSelectAll(): void {
    this.selectedConsignments = [...this.filteredExpectedConsignments];
  }

  onMarkMissing(): void {
    this.selectedConsignments.forEach(c => {
      this.expectedConsignments = this.expectedConsignments.filter(e => e.id !== c.id);
      this.scannedConsignments.push({ ...c, damaged: false, status: 'missing' });
    });
    this.selectedConsignments = [];
    this.filterExpectedConsignments(this.hubReceiptForm.get('scanInput')?.value || '');
  }

  onMarkAllMissing(): void {
    this.expectedConsignments.forEach(c => {
      this.scannedConsignments.push({ ...c, damaged: false, status: 'missing' });
    });
    this.expectedConsignments = [];
    this.selectedConsignments = [];
    this.filteredExpectedConsignments = [];
  }

  onSubmit(): void {
    if (this.hubReceiptForm.invalid) return;

    const formVal = this.hubReceiptForm.value;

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
        weight: c.weight,
        volume: c.volume,
        damaged: c.damaged,
        status: c.status
      }))
    };

    this.hubManagementService.addHubReceipt(payload).subscribe({
      next: (res: any) => {
        console.log('Hub Receipt saved:', res);
        this.resetForm();
      },
      error: (err: any) => console.error('Save error:', err)
    });
  }

  resetForm(): void {
    this.hubReceiptForm.reset({ receivingDate: new Date() });
    this.expectedConsignments = [];
    this.filteredExpectedConsignments = [];
    this.scannedConsignments = [];
    this.selectedConsignments = [];
    this.selectedScannedConsignment = null;
    this.isScanning = false;
    this.loadExpectedConsignments();
  }
}
