import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';

interface Consignment {
  packageType: string;
  ghuOrCn: string;
  packageNumber: string;
  packageCount: number;
  weight: number;
  volume: number;
  destination: string;
  damaged?: boolean;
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
    InputTextModule
  ],
  templateUrl: './hub-receipt.component.html',
  styleUrls: ['./hub-receipt.component.scss']
})
export class HubReceiptComponent implements OnInit {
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
    this.hubReceiptForm = this.fb.group({
      vehicleNumber: [''],
      tripNumber: [''],
      driverName: [''],
      dateTime: [new Date()],
      location: ['Current Hub'],
      scanInput: ['']
    });
    // Static data
    this.expectedConsignments = [
      {
        packageType: 'GHU',
        ghuOrCn: 'GHU123',
        packageNumber: 'PKG001',
        packageCount: 2,
        weight: 10,
        volume: 5,
        destination: 'NCR'
      },
      {
        packageType: 'CN',
        ghuOrCn: 'CN456',
        packageNumber: 'PKG002',
        packageCount: 1,
        weight: 7,
        volume: 3,
        destination: 'South Luzon'
      }
    ];
    this.scannedConsignments = [];
  }

  onScan() {
    // Simulate scanning: move first expected consignment to scanned
    if (this.expectedConsignments.length > 0) {
      const consignment = this.expectedConsignments.shift();
      if (consignment) {
        this.scannedConsignments.push({
          packageType: consignment.packageType,
          ghuOrCn: consignment.ghuOrCn,
          packageNumber: consignment.packageNumber,
          packageCount: consignment.packageCount,
          weight: consignment.weight,
          volume: consignment.volume,
          destination: consignment.destination,
          damaged: false
        });
      }
      this.hubReceiptForm.get('scanInput')?.setValue('');
    }
  }

  onMarkDamage() {
    // Mark selected scanned consignments as damaged
    this.scannedConsignments.forEach(c => {
      if (this.selectedScannedConsignments.includes(c)) {
        c.damaged = true;
      }
    });
  }

  onSelectAll() {
    this.selectedConsignments = [...this.expectedConsignments];
  }

  onMarkMissing() {
    // Mark all remaining expected consignments as missing (for demo, just clear)
    this.expectedConsignments = [];
  }

  onSubmit() {
    // Save logic here
    alert('Hub Receipt saved!');
  }
}
