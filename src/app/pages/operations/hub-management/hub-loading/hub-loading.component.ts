import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';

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

@Component({
  selector: 'app-hub-loading',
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
  templateUrl: './hub-loading.component.html',
  styleUrls: ['./hub-loading.component.scss']
})
export class HubLoadingComponent implements OnInit {
  hubLoadingForm!: FormGroup;
  tripOptions = [
    { label: 'Trip 001', value: '001' },
    { label: 'Trip 002', value: '002' }
  ];
  scanInput: string = '';
  eligibleConsignments: Consignment[] = [];
  selectedConsignments: Consignment[] = [];
  scannedConsignments: Consignment[] = [];

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.hubLoadingForm = this.fb.group({
      vehicleNumber: [''],
      tripNumber: [''],
      driverName: [''],
      dateTime: [new Date()],
      location: ['Current Hub'],
      toLocation: [''],
      transportMode: ['']
    });
    // Static data
    this.eligibleConsignments = [
      {
        packageType: 'GHU',
        ghuOrCn: 'GHU789',
        packageNumber: 'PKG010',
        packageCount: 3,
        weight: 12,
        volume: 6,
        destination: 'VisMin'
      },
      {
        packageType: 'CN',
        ghuOrCn: 'CN321',
        packageNumber: 'PKG011',
        packageCount: 2,
        weight: 8,
        volume: 4,
        destination: 'NCR'
      }
    ];
    this.scannedConsignments = [];
  }

  onScan() {
    // Simulate scanning: move first eligible consignment to scanned
    if (this.eligibleConsignments.length > 0) {
      const consignment = this.eligibleConsignments.shift();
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
      this.scanInput = '';
    }
  }

  onMarkDamage() {
    // Mark selected scanned consignments as damaged
    this.scannedConsignments.forEach(c => {
      if (this.selectedConsignments.includes(c)) {
        c.damaged = true;
      }
    });
  }

  onSelectAll() {
    this.selectedConsignments = [...this.eligibleConsignments];
  }

  onSubmit() {
    // Save logic here
    alert('Hub Loading saved!');
  }
}
