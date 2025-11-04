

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
import { HubManagementService } from '../hub.service';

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
  damageType?: string;
  damageLocation?: string;
  damagePhotoUrl?: string;
  previousDamages?: Array<{ type: string; remarks: string; location: string; photoUrl?: string }>;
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
  // Handles select all/deselect all from header checkbox in eligible consignment table
  onSelectAllEligible(event: any) {
    if (event && event.checked) {
      this.selectedConsignments = [...(this.filteredEligibleConsignments || [])];
    } else {
      this.selectedConsignments = [];
    }
  }
  showPrevDamageTable = false;
  // Show previous damages dialog for a consignment
  showPrevDamageListForConsignment(consignment: any) {
    this.loadPreviousDamagesForConsignment(consignment);
    this.showPrevDamageList = true;
  }
showScanActionDialog: boolean = false;
  scanActionConsignment: Consignment | null = null;


  showDamageDialog = false;
  showPrevDamageList = false;
  damageRemarkInput = '';
  damageTypeInput = '';
  damageLocationInput = '';
  damagePhotoFile: File | null = null;
  damagePhotoUrl: string | null = null;
  editingConsignment: Consignment | null = null;
  // Demo static previous damages per consignment
  allPreviousDamages: { [key: string]: Array<{ type: string; remarks: string; location: string; photoUrl?: string }> } = {
    'PKG001': [
      { type: 'Torn Label', remarks: 'Label partially torn, barcode visible', location: 'Top', photoUrl: 'assets/demo/damage1.jpg' },
      { type: 'Wet', remarks: 'Package wet at bottom, contents dry', location: 'Bottom', photoUrl: 'assets/demo/damage2.jpg' }
    ],
    'PKG002': [
      { type: 'Crushed Corner', remarks: 'Box corner crushed, minor dent', location: 'Front Left', photoUrl: 'assets/demo/damage3.jpg' }
    ],
    'PKG011': [
      { type: 'Seal Broken', remarks: 'Seal broken, contents checked', location: 'Back', photoUrl: 'assets/demo/damage4.jpg' },
      { type: 'Wet', remarks: 'Minor water marks', location: 'Side', photoUrl: 'assets/demo/damage2.jpg' }
    ],
    // Default demo data for any consignment
    'DEFAULT': [
      { type: 'Box Tear', remarks: 'Tear on side, tape applied', location: 'Side', photoUrl: 'assets/demo/damage1.jpg' },
      { type: 'Dented', remarks: 'Corner dented, no content loss', location: 'Corner', photoUrl: 'assets/demo/damage3.jpg' }
    ]
  };

  previousDamages: Array<{ type: string; remarks: string; location: string; photoUrl?: string }> = [];
  damageTypeOptions = [
    { label: 'Full Damage', value: 'Full Damage' },
    { label: 'Partial Damage', value: 'Partial Damage' },
    { label: 'Minor Damage', value: 'Minor Damage' }
  ];

  // Call this when opening the damage dialog for a consignment
  showDamageDialogForConsignment(consignment: any) {
    this.editingConsignment = consignment;
    this.showDamageDialog = true;
    this.loadPreviousDamagesForConsignment(consignment);
  }

  // Loads static previous damages for the selected consignment
  loadPreviousDamagesForConsignment(consignment: any) {
    const key = consignment?.packageNumber || consignment?.ghuOrCn;
    this.previousDamages = this.allPreviousDamages[key] || this.allPreviousDamages['DEFAULT'] || [];
    // For demo: always show data if nothing found
    if (!this.previousDamages || this.previousDamages.length === 0) {
      this.previousDamages = this.allPreviousDamages['DEFAULT'];
    }
  }
  search = { ghuOrCn: '', packageNumber: '', destination: '' };
  filteredEligibleConsignments: Consignment[] = [];
  selectedConsignments: Consignment[] = [];
  scannedConsignments: Consignment[] = [];
  latestScannedConsignment: Consignment | null = null;
  eligibleConsignments: Consignment[] = [];
  hubLoadingForm!: FormGroup;
  damageDialogConsignments: Consignment[] = [];
  tripOptions = [
    { label: 'Trip 001', value: '001' },
    { label: 'Trip 002', value: '002' }
  ];
  get totalWeight(): number {
    return (this.scannedConsignments || [])?.reduce((sum: number, c: Consignment) => sum + (c.weight || 0), 0);
  }
  get totalVolume(): number {
    return (this.scannedConsignments || [])?.reduce((sum: number, c: Consignment) => sum + (c.volume || 0), 0);
  }
  constructor(private fb: FormBuilder ,private hubService: HubManagementService) {}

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
    this.eligibleConsigmentList();
  // Static data
  // this.eligibleConsignments = [
  //     {
  //       packageType: 'GHU',
  //       ghuOrCn: 'GHU789',
  //       packageNumber: 'PKG010',
  //       packageCount: 3,
  //       weight: 12,
  //       volume: 6,
  //       destination: 'VisMin'
  //     },
  //     {
  //       packageType: 'CN',
  //       ghuOrCn: 'CN321',
  //       packageNumber: 'PKG011',
  //       packageCount: 2,
  //       weight: 8,
  //       volume: 4,
  //       destination: 'NCR'
  //     },
  //     {
  //       packageType: 'GHU',
  //       ghuOrCn: 'GHU123',
  //       packageNumber: 'PKG012',
  //       packageCount: 1,
  //       weight: 5,
  //       volume: 2,
  //       destination: 'South'
  //     },
  //     {
  //       packageType: 'CN',
  //       ghuOrCn: 'CN654',
  //       packageNumber: 'PKG013',
  //       packageCount: 4,
  //       weight: 16,
  //       volume: 8,
  //       destination: 'North'
  //     },
  //     {
  //       packageType: 'GHU',
  //       ghuOrCn: 'GHU456',
  //       packageNumber: 'PKG014',
  //       packageCount: 2,
  //       weight: 10,
  //       volume: 5,
  //       destination: 'East'
  //     },
  //     {
  //       packageType: 'CN',
  //       ghuOrCn: 'CN987',
  //       packageNumber: 'PKG015',
  //       packageCount: 5,
  //       weight: 20,
  //       volume: 10,
  //       destination: 'West'
  //     },
  //     {
  //       packageType: 'GHU',
  //       ghuOrCn: 'GHU999',
  //       packageNumber: 'PKG016',
  //       packageCount: 2,
  //       weight: 7,
  //       volume: 3,
  //       destination: 'Central'
  //     },
  //     {
  //       packageType: 'CN',
  //       ghuOrCn: 'CN888',
  //       packageNumber: 'PKG017',
  //       packageCount: 3,
  //       weight: 9,
  //       volume: 4,
  //       destination: 'Metro'
  //     }
  //   ];
  this.scannedConsignments = [];
  this.filteredEligibleConsignments = [...this.eligibleConsignments];
  this.selectedConsignments = [];
  }
  eligibleConsigmentList() {
  this.hubService.geteligibleCnList({ page: 1, limit: 1000 }).subscribe((response: any) => {
    let data = response.data.data;
    if (Array.isArray(data)) {
      this.eligibleConsignments = data;
    } else if (data && typeof data === 'object') {
      this.eligibleConsignments = [data];
    } else {
      this.eligibleConsignments = [];
    }
    this.filteredEligibleConsignments = [...this.eligibleConsignments];
    console.log('Eligible Consignments:', this.eligibleConsignments);
    console.log('Filtered Eligible Consignments:', this.filteredEligibleConsignments);
  });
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
    // Select the consignment in the table, let user choose Scan or Mark Damage
    const consignment = this.eligibleConsignments[idx];
    this.selectedConsignments = [consignment];
    this.hubLoadingForm.get('scanInput')?.setValue('');
    // Optionally, scroll to the selected row (UI polish, not required for core logic)
  }


  cancelScanActionDialog() {
    this.showScanActionDialog = false;
    this.scanActionConsignment = null;
  }

  onScanFromScanDialog() {
    if (!this.scanActionConsignment) return;
    const idx = this.eligibleConsignments.findIndex(c => c.packageNumber === this.scanActionConsignment!.packageNumber);
    if (idx !== -1) {
      const consignment = this.eligibleConsignments.splice(idx, 1)[0];
      this.scannedConsignments.push({ ...consignment, damaged: false });
      this.filteredEligibleConsignments = this.eligibleConsignments.filter(c => this.filterConsignment(c));
    }
    this.cancelScanActionDialog();
  }

  onMarkDamageFromScan() {
    if (!this.scanActionConsignment) return;
    this.editingConsignment = this.scanActionConsignment;
    this.damageTypeInput = '';
    this.damageRemarkInput = '';
    this.damageLocationInput = '';
    this.damagePhotoFile = null;
    this.damagePhotoUrl = null;
    this.previousDamages = this.editingConsignment.previousDamages || [];
    this.showDamageDialog = true;
    this.showScanActionDialog = false;
    this.scanActionConsignment = null;
  }

  onScanSelected(rows: Consignment[] | Consignment) {
    // Support both single and multi-select
    let toScan: Consignment[] = [];
    if (Array.isArray(rows)) {
      toScan = rows;
    } else if (rows) {
      toScan = [rows];
    }
    toScan.forEach(row => {
      const idx = this.eligibleConsignments.findIndex(c => c.packageNumber === row.packageNumber);
      if (idx !== -1) {
        const consignment = this.eligibleConsignments.splice(idx, 1)[0];
        this.scannedConsignments.push({ ...consignment, damaged: false });
      }
    });
    this.filteredEligibleConsignments = this.eligibleConsignments.filter(c => this.filterConsignment(c));
    this.selectedConsignments = [];
  }

  onMarkDamageSelected(rows: Consignment[] | Consignment) {
    // Only allow if exactly one selected
    let row: Consignment | null = null;
    if (Array.isArray(rows)) {
      if (rows.length !== 1) return;
      row = rows[0];
    } else {
      row = rows;
    }
    if (!row) return;
    this.editingConsignment = row;
    this.damageTypeInput = '';
    this.damageRemarkInput = '';
    this.damageLocationInput = '';
    this.damagePhotoFile = null;
    this.damagePhotoUrl = null;
    this.previousDamages = row.previousDamages || [];
    this.showDamageDialog = true;
  }

  onDamagePhotoUpload(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.damagePhotoFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.damagePhotoUrl = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }
   // Auto-calc total weight and volume from scanned consignments
  compareConsignments(a: any, b: any): boolean {
    if (!a || !b) return false;
    return (a.packageNumber || a.ghuOrCn) === (b.packageNumber || b.ghuOrCn);
  }
  saveDamageRemark() {
    if (this.editingConsignment) {
      // Save to previous damages
      const newDamage = {
        type: this.damageTypeInput,
        remarks: this.damageRemarkInput,
        location: this.damageLocationInput,
        photoUrl: this.damagePhotoUrl || ''
      };
      if (!this.editingConsignment.previousDamages) {
        this.editingConsignment.previousDamages = [];
      }
      this.editingConsignment.previousDamages.push(newDamage);
      // Set current damage info
      this.editingConsignment.damaged = true;
      this.editingConsignment.damageType = this.damageTypeInput;
      this.editingConsignment.damageRemarks = this.damageRemarkInput;
      this.editingConsignment.damageLocation = this.damageLocationInput;
      this.editingConsignment.damagePhotoUrl = this.damagePhotoUrl || '';
      // Only update in scannedConsignments (do not move)
      const idx = this.scannedConsignments.findIndex(c => c.packageNumber === this.editingConsignment!.packageNumber);
      if (idx !== -1) {
        this.scannedConsignments[idx] = { ...this.scannedConsignments[idx], ...this.editingConsignment };
      }
      this.showDamageDialog = false;
      this.editingConsignment = null;
      this.damageRemarkInput = '';
      this.damageTypeInput = '';
      this.damageLocationInput = '';
      this.damagePhotoFile = null;
      this.damagePhotoUrl = null;
    }
  }
  cancelDamageDialog() {
    this.showDamageDialog = false;
    this.editingConsignment = null;
    this.damageRemarkInput = '';
    this.damageTypeInput = '';
    this.damageLocationInput = '';
    this.damagePhotoFile = null;
    this.damagePhotoUrl = null;
  }
  // Called when Mark Damage is clicked for the latest scanned consignment
  onMarkDamageLatest() {
    if (this.latestScannedConsignment) {
      this.showDamageDialogForConsignment(this.latestScannedConsignment);
    }
  }
  getRowClass(row:any) {
  return this.selectedConsignments && this.selectedConsignments.includes(row) ? 'selected-row' : '';
  }

  onSearchChange() {
    this.filteredEligibleConsignments = this.eligibleConsignments.filter(c => this.filterConsignment(c));
  this.selectedConsignments = [];
  }

  filterConsignment(c: Consignment): boolean {
    const ghuOrCn = this.search.ghuOrCn.trim().toLowerCase();
    const packageNumber = this.search.packageNumber.trim().toLowerCase();
    const destination = this.search.destination.trim().toLowerCase();
    return (
      (!ghuOrCn || c.ghuOrCn.toLowerCase().includes(ghuOrCn)) &&
      (!packageNumber || c.packageNumber.toLowerCase().includes(packageNumber)) &&
      (!destination || c.destination.toLowerCase().includes(destination))
    );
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
  // Auto-move consignment to scanned list when user types in scan input
  onScanInputChange(value: any) {
    const code = (value || '').trim();
    if (!code) {
      this.latestScannedConsignment = null;
      return;
    }
    // Find in eligibleConsignments
    const idx = this.eligibleConsignments.findIndex((c: Consignment) =>
      c.ghuOrCn.toLowerCase() === code.toLowerCase() ||
      c.packageNumber.toLowerCase() === code.toLowerCase()
    );
    if (idx !== -1) {
      const consignment = this.eligibleConsignments.splice(idx, 1)[0];
      if (consignment) {
        this.scannedConsignments.push({ ...consignment, damaged: false });
        this.filteredEligibleConsignments = this.eligibleConsignments.filter((c: Consignment) => this.filterConsignment(c));
        this.selectedConsignments = [];
        this.latestScannedConsignment = consignment;
        // Do NOT clear scan input
      }
    }
  }
  onFormSubmit() {
    // Save logic here
    alert('Hub Loading saved!');
  }

}
