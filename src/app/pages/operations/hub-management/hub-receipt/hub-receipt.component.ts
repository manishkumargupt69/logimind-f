import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import {primeNgModules} from '@/importPrimeNg';

interface Consignment {
  packageType: string;
  ghuOrCn: string;
  packageNumber: string;
  packageCount: number;
  weight: number;
  volume: number;
  destination: string;
  damaged?: boolean;
  status?: string;
  remarks?: string;
}

import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';

@Component({
  selector: 'app-hub-receipt',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TableModule,
    DropdownModule,
    CalendarModule,
    ButtonModule,
    InputTextModule,
    primeNgModules
  ],
  templateUrl: './hub-receipt.component.html',
  styleUrls: ['./hub-receipt.component.scss']
})
export class HubReceiptComponent implements OnInit {
  activeReceipt: any = null;
  pendingReceipts = [
    {
      tripNumber: '001',
      fromLocation: 'NCR',
      ghuCount: 3,
      vehicleNumber: 'UP32AB1234',
      vehicleType: 'Truck',
      startDate: '23-Oct-2025 09:00',
      weight: 25,
      volume: 12,
      expectedDate: '23-Oct-2025 11:00'
    },
    {
      tripNumber: '002',
      fromLocation: 'South Luzon',
      ghuCount: 2,
      vehicleNumber: 'MH12CD5678',
      vehicleType: 'Van',
      startDate: '23-Oct-2025 08:30',
      weight: 18,
      volume: 8,
      expectedDate: '23-Oct-2025 10:30'
    }
  ];
  get totalWeight(): number {
    return this.scannedConsignments.reduce((sum, c) => sum + (c.weight || 0), 0);
  }

  get totalVolume(): number {
    return this.scannedConsignments.reduce((sum, c) => sum + (c.volume || 0), 0);
  }

  getRowClass(row: any): string {
    // Highlight if damaged, or customize as needed
    return row.damaged ? 'selected-row' : '';
  }

  // Alias for template compatibility
  onMarkAllMissing() {
    this.onMarkMissing();
  }
  hubReceiptForm!: FormGroup;
  tripOptions = [
    { label: 'Trip 001', value: '001' },
    { label: 'Trip 002', value: '002' }
  ];
  expectedConsignments: Consignment[] = [];
  selectedConsignments: Consignment[] = [];
  scannedConsignments: Consignment[] = [];
  selectedScannedConsignments: Consignment[] = [];

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.resetReceipt();
  }

  // Called when user clicks Receive on a pending receipt
  onReceiveReceipt(receipt: any) {
    this.activeReceipt = receipt;
    this.hubReceiptForm = this.fb.group({
      vehicleNumber: [receipt.vehicleNumber],
      tripNumber: [receipt.tripNumber],
      driverName: [''],
      dateTime: [new Date()],
      location: ['Current Hub'],
      toLocation: [receipt.fromLocation || ''],
      scanInput: [''],
      transportMode: [receipt.vehicleType || '']
    });
    // Demo: generate static consignments for this receipt
    this.expectedConsignments = [
      {
        packageType: 'GHU',
        ghuOrCn: receipt.tripNumber + '-GHU1',
        packageNumber: 'PKG' + receipt.tripNumber + '01',
        packageCount: 2,
        weight: 10,
        volume: 5,
        destination: receipt.fromLocation
      },
      {
        packageType: 'CN',
        ghuOrCn: receipt.tripNumber + '-CN2',
        packageNumber: 'PKG' + receipt.tripNumber + '02',
        packageCount: 1,
        weight: 7,
        volume: 3,
        destination: receipt.fromLocation
      }
    ];
    this.scannedConsignments = [];
    this.selectedConsignments = [];
    this.selectedScannedConsignments = [];
  }

  // Reset form and tables for a new receipt
  resetReceipt() {
    this.activeReceipt = null;
    this.hubReceiptForm = this.fb.group({
      vehicleNumber: [''],
      tripNumber: [''],
      driverName: [''],
      dateTime: [new Date()],
      location: ['Current Hub'],
      toLocation: [''],
      scanInput: [''],
      transportMode: ['']
    });
    this.expectedConsignments = [];
    this.scannedConsignments = [];
    this.selectedConsignments = [];
    this.selectedScannedConsignments = [];
  }

  onScan() {
    // Simulate scanning: move first selected or first expected consignment to scanned
    let consignment: any;
    if (this.selectedConsignments.length > 0) {
      consignment = this.selectedConsignments[0];
      this.expectedConsignments = this.expectedConsignments.filter(c => c !== consignment);
      this.selectedConsignments = [];
    } else if (this.expectedConsignments.length > 0) {
      consignment = this.expectedConsignments.shift();
    }
    if (consignment) {
      this.scannedConsignments.push({
        ...consignment,
        damaged: false,
        status: 'Ok',
        remarks: ''
      });
    }
    this.hubReceiptForm.get('scanInput')?.setValue('');
  }

  onMarkDamage() {
    // Mark selected expected consignments as damaged and move to scanned
    this.selectedConsignments.forEach(c => {
      // Remove from expected
      this.expectedConsignments = this.expectedConsignments.filter(ec => ec !== c);
      // Add to scanned as damaged
      this.scannedConsignments.push({
        ...c,
        damaged: true,
        status: 'Damaged',
        remarks: 'Damaged on receipt'
      });
    });
    this.selectedConsignments = [];
  }

  onSelectAll() {
    this.selectedConsignments = [...this.expectedConsignments];
  }

  onMarkMissing() {
    // Mark all remaining expected consignments as missing
    this.expectedConsignments.forEach(c => {
      this.scannedConsignments.push({
        ...c,
        damaged: false,
        status: 'Missing',
        remarks: 'Not received (missing)'
      });
    });
    this.expectedConsignments = [];
    this.selectedConsignments = [];
  }

  onSubmit() {
    // Save logic: remove processed receipt from pending, reset UI
    if (this.activeReceipt) {
      this.pendingReceipts = this.pendingReceipts.filter(r => r !== this.activeReceipt);
    }
    this.resetReceipt();
    alert('Hub Receipt saved!');
  }
}
