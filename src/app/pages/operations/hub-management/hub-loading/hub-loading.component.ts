
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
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
  damageRemarks?: string;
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
    CalendarModule,
    ButtonModule,
    InputTextModule
  ],
  templateUrl: './hub-loading.component.html',
  styleUrls: ['./hub-loading.component.scss']
})
export class HubLoadingComponent implements OnInit {
  showDamageDialog = false;
  damageDialogConsignments: Consignment[] = [];
  damageRemarkInput = '';
  editingConsignment: Consignment | null = null;
  showSelectAllWarning = false;
  // Log changes to weight/volume for demo
  onWeightChange(row: Consignment) {
    console.log('Weight changed:', row);
  }
  onVolumeChange(row: Consignment) {
    console.log('Volume changed:', row);
  }
  hubLoadingForm!: FormGroup;
  tripOptions = [
    { label: 'Trip 001', value: '001' },
    { label: 'Trip 002', value: '002' }
  ];
  // scanInput is now part of the form
  eligibleConsignments: Consignment[] = [];
  selectedConsignments: Consignment[] = [];
  scannedConsignments: Consignment[] = [];
  get totalWeight(): number {
    console.log('Calculating total weight');
    return (this.scannedConsignments || [])?.reduce((sum: number, c: Consignment) => sum + (c.weight || 0), 0);
  }

  get totalVolume(): number {
    console.log('Calculating total volume');
    return (this.scannedConsignments || [])?.reduce((sum: number, c: Consignment) => sum + (c.volume || 0), 0);
  }
  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.damageDialogConsignments = [];
    this.editingConsignment = null;
    this.hubLoadingForm = this.fb.group({
      vehicleNumber: [''],
      tripNumber: [''],
      driverName: [''],
      dateTime: [new Date()],
      location: ['Current Hub'],
      toLocation: [''],
      transportMode: [''],
      scanInput: ['']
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
      },
      {
        packageType: 'GHU',
        ghuOrCn: 'GHU123',
        packageNumber: 'PKG012',
        packageCount: 1,
        weight: 5,
        volume: 2,
        destination: 'South'
      },
      {
        packageType: 'CN',
        ghuOrCn: 'CN654',
        packageNumber: 'PKG013',
        packageCount: 4,
        weight: 16,
        volume: 8,
        destination: 'North'
      },
      {
        packageType: 'GHU',
        ghuOrCn: 'GHU456',
        packageNumber: 'PKG014',
        packageCount: 2,
        weight: 10,
        volume: 5,
        destination: 'East'
      },
      {
        packageType: 'CN',
        ghuOrCn: 'CN987',
        packageNumber: 'PKG015',
        packageCount: 5,
        weight: 20,
        volume: 10,
        destination: 'West'
      },
      {
        packageType: 'GHU',
        ghuOrCn: 'GHU999',
        packageNumber: 'PKG016',
        packageCount: 2,
        weight: 7,
        volume: 3,
        destination: 'Central'
      },
      {
        packageType: 'CN',
        ghuOrCn: 'CN888',
        packageNumber: 'PKG017',
        packageCount: 3,
        weight: 9,
        volume: 4,
        destination: 'Metro'
      }
    ];
    this.scannedConsignments = [];
  }

  onScan() {
    // Scan by GHU/CN/Package# (ghuOrCn or packageNumber)
    const code = (this.hubLoadingForm.get('scanInput')?.value || '').trim();
    if (!code) return;
    const idx = this.eligibleConsignments.findIndex(c =>
      c.ghuOrCn.toLowerCase() === code.toLowerCase() ||
      c.packageNumber.toLowerCase() === code.toLowerCase()
    );
    if (idx === -1) {
      alert('Consignment not found or already scanned.');
      this.hubLoadingForm.get('scanInput')?.setValue('');
      return;
    }
    const consignment = this.eligibleConsignments.splice(idx, 1)[0];
    this.scannedConsignments.push({ ...consignment, damaged: false });
    this.hubLoadingForm.get('scanInput')?.setValue('');
  }
   // Auto-calc total weight and volume from scanned consignments

  onMarkDamage() {
    // Gather all selected consignments (from eligible and scanned)
    const allSelected = [
      ...this.eligibleConsignments.filter(c => this.selectedConsignments.includes(c)),
      ...this.scannedConsignments.filter(c => this.selectedConsignments.includes(c))
    ];
    // If any already damaged with remarks, show dialog to update/add more
    const alreadyDamaged = allSelected.filter(c => c.damaged && c.damageRemarks);
    if (alreadyDamaged.length > 0) {
      this.damageDialogConsignments = alreadyDamaged;
      this.editingConsignment = alreadyDamaged[0];
      this.damageRemarkInput = alreadyDamaged[0].damageRemarks || '';
      this.showDamageDialog = true;
    } else {
      // Otherwise, prompt for new remarks for each selected
      allSelected.forEach(c => {
        c.damaged = true;
        c.damageRemarks = '';
      });
      if (allSelected.length > 0) {
        this.damageDialogConsignments = allSelected;
        this.editingConsignment = allSelected[0];
        this.damageRemarkInput = '';
        this.showDamageDialog = true;
      }
    }
}
  // Called when user saves damage remarks in dialog
  saveDamageRemark() {
    if (this.editingConsignment) {
      this.editingConsignment.damaged = true;
      this.editingConsignment.damageRemarks = this.damageRemarkInput;
    }
    // Move to next consignment in dialog, or close
    const idx = this.damageDialogConsignments.indexOf(this.editingConsignment!);
    if (idx < this.damageDialogConsignments.length - 1) {
      this.editingConsignment = this.damageDialogConsignments[idx + 1];
      this.damageRemarkInput = this.editingConsignment.damageRemarks || '';
    } else {
      this.showDamageDialog = false;
      this.editingConsignment = null;
      this.damageRemarkInput = '';
      this.damageDialogConsignments = [];
    }
  }
  // Called when user cancels damage dialog
  cancelDamageDialog() {
    this.showDamageDialog = false;
    this.editingConsignment = null;
    this.damageRemarkInput = '';
    this.damageDialogConsignments = [];
  }

  getRowClass(row:any) {
    return this.selectedConsignments && this.selectedConsignments.includes(row) ? 'selected-row' : '';
  }

  onSelectAll() {
    // Move all eligible consignments to scanned
    while (this.eligibleConsignments.length > 0) {
      const consignment = this.eligibleConsignments.shift();
      if (consignment !== undefined) {
        this.scannedConsignments.push({
          packageType: consignment.packageType,
          ghuOrCn: consignment.ghuOrCn,
          packageNumber: consignment.packageNumber,
          packageCount: consignment.packageCount,
          weight: consignment.weight,
          volume: consignment.volume,
          destination: consignment.destination,
          damaged: false,
          damageRemarks: ''
        });
      }
    }
  }

  onFormSubmit() {
    // Save logic here
    alert('Hub Loading saved!');
  }

}
