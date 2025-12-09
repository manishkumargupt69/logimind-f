import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormControl } from '@angular/forms';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { CheckboxModule } from 'primeng/checkbox';
import { HubManagementService } from '../hub-management/hub.service';

interface Consignment {
  packageType: string;
  id?: string;
  selected?: boolean; // For checkbox selection
  ghuOrCn: string;
  packageNumber: string;
  docNumber: string; // Added for search and display
  packageCount: number;
  weight: number;
  volume: number;
  destination: string;
  damaged?: boolean;
  damageRemarks?: string;
  damageType?: string;
  damageLocation?: string;
  damagePhotoUrl?: string;
  previousDamages?: Array<{ type: string; remarks: string; photoUrl?: string }>;
}

@Component({
  selector: 'app-transport-job-planning',
  standalone: true,
  imports: [
    InputTextModule,
    ButtonModule,
    TableModule,
    CommonModule,
    CardModule,
    FormsModule,
    ReactiveFormsModule,
    DialogModule,
    DropdownModule,
    CalendarModule,
    CheckboxModule,
  ],
  templateUrl: './transport-job-planning.component.html',
  styleUrl: './transport-job-planning.component.scss'
})
export class TransportJobPlanningComponent implements OnInit {
  // Handles select all/deselect all from header checkbox in eligible consignment table
    onSelectAllEligible(event: any) {
      if (event && event.checked) {
        this.selectedConsignments = [...this.filteredEligibleConsignments]; // Select all consignments
        this.filteredEligibleConsignments.forEach(item => item.selected = true); // Update individual checkbox states
      } else {
        this.selectedConsignments = []; // Deselect all
        this.filteredEligibleConsignments.forEach(item => item.selected = false); // Update individual checkbox states
      }
    }
  
    onRowClick(event: any, row: any) {
      row.selected = !row.selected;
      event.checked = row.selected;
      this.onRowSelect(event, row);
    }
  
    onRowSelect(event: any, row: any) {
      if (event.checked) {
        this.selectedConsignments.push(row); // Add row to selected list
      } else {
        const index = this.selectedConsignments.findIndex(x => x.id === row.id);
        if (index >= 0) {
          this.selectedConsignments.splice(index, 1); // Remove row from selected list
        }
      }
      if(this.selectedConsignments.length === this.filteredEligibleConsignments.length) {
        this.onSelectAllEligible({checked: true});
      }else{
        this.selectedConsignments=[...this.selectedConsignments];
        this.filteredEligibleConsignments=[...this.filteredEligibleConsignments];
      }
    }


    // Handles select all/deselect all from header checkbox in scanned consignment table

    onSelectAllScanned(event: any) {
      if (event && event.checked) {
        this.selectedScannedConsignments = [...this.scannedConsignments]; // Select all consignments
        this.scannedConsignments.forEach(item => item.selected = true); // Update individual checkbox states
      } else {
        this.selectedScannedConsignments = []; // Deselect all
        this.scannedConsignments.forEach(item => item.selected = false); // Update individual checkbox states
      }
    }
  
    onRowClickScanned(event: any, row: any) {
      row.selected = !row.selected;
      event.checked = row.selected;
      this.onRowSelectScanned(event, row);
    }
  
    onRowSelectScanned(event: any, row: any) {
      if (event.checked) {
        this.selectedScannedConsignments.push(row); // Add row to selected list
      } else {
        const index = this.selectedScannedConsignments.findIndex(x => x.id === row.id);
        if (index >= 0) {
          this.selectedScannedConsignments.splice(index, 1); // Remove row from selected list
        }
      }
      if(this.selectedScannedConsignments.length === this.scannedConsignments.length) {
        this.onSelectAllScanned({checked: true});
      }else{
        this.selectedScannedConsignments=[...this.selectedScannedConsignments];
        this.scannedConsignments=[...this.scannedConsignments];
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
  
    previousDamages: Array<{ type: string; remarks: string; photoUrl?: string }> = [];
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
      let damages = this.allPreviousDamages[key] || this.allPreviousDamages['DEFAULT'] || [];
      // Ensure all entries have a 'location' property
      damages = damages.map(d => ({
        ...d,
        location: Object.prototype.hasOwnProperty.call(d, 'location') ? (d as any).location : '-'
      }));
      // For demo: always show data if nothing found
      if (!damages || damages.length === 0) {
        damages = this.allPreviousDamages['DEFAULT'].map(d => ({
          ...d,
          location: d.location !== undefined ? d.location : '-'
        }));
      }
      this.previousDamages = damages;
    }
    search = { ghuOrCn: '', packageNumber: '', destination: '' };
    filteredEligibleConsignments: Consignment[] = [];
    selectedConsignments: Consignment[] = [];
    selectedScannedConsignments: Consignment[] = [];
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
   
    this.scannedConsignments = [];
    this.filteredEligibleConsignments = [...this.eligibleConsignments];
    this.selectedConsignments = [];
    }
    eligibleConsigmentList() {
    this.hubService.geteligibleCnList({ page: 1, limit: 1000 , include: {  transactions: true ,branch:true, nextLocation:true} }).subscribe((response: any) => {
      let data = response.data.data;
      let list: any[] = [];
      if (Array.isArray(data)) {
        list = data;
      } else if (data && typeof data === 'object') {
        list = [data];
      }
      // Map and flatten for UI
      // For GC, flatten each transaction as a separate consignment row
      const eligible: any[] = [];
      const scanned: any[] = [];
      list.forEach((item: any) => {
        if (item.docType === 'GC' && Array.isArray(item.transactions) && item.transactions.length > 0) {
          item.transactions.forEach((tx: any) => {
            const cons = {
              ...item,
              packageNumber: tx.packageNumber,
              weight: tx.weight,
              volume: tx.volume,
              damage: tx.damage,
              damageRemarks: tx.damageRemarks,
              activityType: tx.activityType,
              scan: tx.scan,
              remarks: tx.remarks,
              damageType: tx.damageType,
              damageLocation: tx.damageLocation,
              damagePhotoUrl: tx.damagePhotoUrl,
              transactionId: tx.id,
              docNumber: item.docNumber || '',
              branchName: item.branch?.branchName || '',
              nextLocationName: item.nextLocation?.branchName || '',
              transactions: undefined
            };
            if (tx.scan) {
              scanned.push(cons);
            } else {
              eligible.push(cons);
            }
          });
        } else {
          const cons = {
            ...item,
            docNumber: item.docNumber || '',
            branchName: item.branch?.branchName || '',
            nextLocationName: item.nextLocation?.branchName || ''
          };
          if (item.scan) {
            scanned.push(cons);
          } else {
            eligible.push(cons);
          }
        }
      });
      this.eligibleConsignments = eligible;
      this.scannedConsignments = scanned;
      this.filteredEligibleConsignments = [...this.eligibleConsignments];
      this.selectedConsignments = [];
    });
  }
    onScan() {
      // Scan by GHU/CN/Package# (ghuOrCn or packageNumber only)
      const code = (this.hubLoadingForm.get('scanInput')?.value || '').trim();
      if (!code) return;
      const idx = this.eligibleConsignments.findIndex(c => {
        const ghuOrCn = c.ghuOrCn ? c.ghuOrCn.toLowerCase() : '';
        const packageNumber = c.packageNumber ? c.packageNumber.toLowerCase() : '';
        const searchCode = code.toLowerCase();
        return ghuOrCn === searchCode || packageNumber === searchCode;
      });
      if (idx === -1) {
        alert('Consignment not found or already scanned.');
        this.hubLoadingForm.get('scanInput')?.setValue('');
        return;
      }
      // Before moving to scanned, call scanEligibleList API
      const consignment = this.eligibleConsignments[idx];
      const payload = { docNumber: consignment.docNumber, packageNumber: consignment.packageNumber };
      this.hubService.scanEligibleList(payload).subscribe({
        next: (res: any) => {
          // On success, move to scanned (preserve previous scanned)
          this.scannedConsignments = [...this.scannedConsignments, consignment];
          this.eligibleConsignments.splice(idx, 1);
          this.filteredEligibleConsignments = [...this.eligibleConsignments];
          this.selectedConsignments = [];
          this.hubLoadingForm.get('scanInput')?.setValue('');
        },
        error: (err: any) => {
          alert('Scan failed: ' + (err?.error?.message || 'Unknown error'));
        }
      });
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
      this.damagePhotoFile = null;
      this.damagePhotoUrl = null;
      this.previousDamages = this.editingConsignment.previousDamages || [];
      this.showDamageDialog = true;
      this.showScanActionDialog = false;
      this.scanActionConsignment = null;
    }
  
    onScanSelected(rows: Consignment[] | Consignment) {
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
          this.scannedConsignments.push({ ...consignment, damaged: false, selected: false });
        }
      });
      this.filteredEligibleConsignments = this.eligibleConsignments.filter(c => this.filterConsignment(c));
      this.selectedConsignments = [];
    }

    onUndoScanSelected(rows: Consignment[] | Consignment) {
      let toUndo: Consignment[] = [];
      if (Array.isArray(rows)) {
        toUndo = rows;
      } else if (rows) {
        toUndo = [rows];
      }
      toUndo.forEach(row => {
        row.selected = false;
        const idx = this.scannedConsignments.findIndex(c => c.packageNumber === row.packageNumber);
        if (idx !== -1) {
          const consignment = this.scannedConsignments.splice(idx, 1)[0];
          this.selectedConsignments.push({ ...consignment, selected: false });
        } 
      });
      this.eligibleConsignments = [...this.eligibleConsignments, ...toUndo];
      this.filteredEligibleConsignments = this.eligibleConsignments.filter(c => this.filterConsignment(c));
      this.selectedScannedConsignments = [];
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
      this.damagePhotoFile = null;
      this.damagePhotoUrl = null;
      let damages = row.previousDamages || [];
      damages = damages.map(d => ({
        ...d,
        location: Object.prototype.hasOwnProperty.call(d, 'location') ? (d as any).location : '-'
      }));
      this.previousDamages = damages;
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
        this.damagePhotoFile = null;
        this.damagePhotoUrl = null;
      }
    }
    cancelDamageDialog() {
      this.showDamageDialog = false;
      this.editingConsignment = null;
      this.damageRemarkInput = '';
      this.damageTypeInput = '';
      this.damagePhotoFile = null;
      this.damagePhotoUrl = null;
    }
    // Called when Mark Damage is clicked for the latest scanned consignment
    onMarkDamageLatest() {
      if (this.latestScannedConsignment) {
        this.showDamageDialogForConsignment(this.latestScannedConsignment);
      }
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
            docNumber: consignment.docNumber,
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
      // Find in eligibleConsignments by ghuOrCn or packageNumber only
      const idx = this.eligibleConsignments.findIndex((c: Consignment) => {
        const ghuOrCn = c.ghuOrCn ? c.ghuOrCn.toLowerCase() : '';
        const packageNumber = c.packageNumber ? c.packageNumber.toLowerCase() : '';
        const searchCode = code.toLowerCase();
        return ghuOrCn === searchCode || packageNumber === searchCode;
      });
      if (idx !== -1) {
        const consignment = this.eligibleConsignments[idx];
        const payload = { docNumber: consignment.docNumber, packageNumber: consignment.packageNumber };
        this.hubService.scanEligibleList(payload).subscribe({
          next: (res: any) => {
            // On success, move to scanned (preserve previous scanned)
            this.scannedConsignments = [...this.scannedConsignments, consignment];
            this.eligibleConsignments.splice(idx, 1);
            this.filteredEligibleConsignments = [...this.eligibleConsignments];
            this.selectedConsignments = [];
            this.latestScannedConsignment = consignment;
          },
          error: (err: any) => {
            alert('Scan failed: ' + (err?.error?.message || 'Unknown error'));
          }
        });
      }
    }
    onFormSubmit() {
      // Save logic here
      alert('Hub Loading saved!');
    }
    

}
