
import { Component, OnInit } from '@angular/core';
import { HubManagementService } from '../hub.service';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormArray, FormControl } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { DialogModule } from 'primeng/dialog';
import { BackButtonComponent } from '@/shared/components/back-button/back-button.component';
import { NetworkService } from '@/pages/master/network/network.service';


export type LocationType = 'Regular' | 'Short' | 'Excess';
export interface SelectedLocation {
  row: string;
  column: number;
  height: number;
  typeId: LocationType;
}

@Component({
  selector: 'app-bay-transfer-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, ButtonModule, DropdownModule, InputTextModule, DialogModule,BackButtonComponent],
  templateUrl: './bay-transfer-form.component.html',
  styleUrls: ['./bay-transfer-form.component.scss']
})
export class BayTransferFormComponent implements OnInit {
  showTypeDialog = false;
  bayTransferForm: FormGroup;
  branchOptions: Array<{ label: string; value: string }> = [];
  // Full possible ranges
  allRows: string[] = Array.from({ length: 10 }, (_, i) => String.fromCharCode(65 + i)); // A-J
  allColumns: number[] = Array.from({ length: 10 }, (_, i) => i + 1); // 1-10
  allHeights: number[] = [1, 2, 3];

  // Dynamic ranges for display
  get rows(): string[] {
    const from = this.bayTransferForm.get('rowFrom')?.value;
    const to = this.bayTransferForm.get('rowTo')?.value;
    if (!from || !to) return [];
    const fromIdx = this.allRows.indexOf(from);
    const toIdx = this.allRows.indexOf(to);
    if (fromIdx === -1 || toIdx === -1) return [];
    return this.allRows.slice(Math.min(fromIdx, toIdx), Math.max(fromIdx, toIdx) + 1);
  }
  get columns(): number[] {
    const from = this.bayTransferForm.get('columnFrom')?.value;
    const to = this.bayTransferForm.get('columnTo')?.value;
    if (!from || !to) return [];
    return this.allColumns.slice(Math.min(from, to) - 1, Math.max(from, to));
  }
  get heights(): number[] {
    const from = this.bayTransferForm.get('heightFrom')?.value;
    const to = this.bayTransferForm.get('heightTo')?.value;
    if (!from || !to) return [];
    return this.allHeights.slice(Math.min(from, to) - 1, Math.max(from, to));
  }
  ngAfterViewInit(): void {
    // Listen for changes to range fields and auto-select locations
    const controls = this.bayTransferForm.controls;
    ['rowFrom','rowTo','columnFrom','columnTo','heightFrom','heightTo'].forEach(field => {
      controls[field].valueChanges.subscribe(() => {
        this.updateSelectedLocationsFromRange();
      });
    });
  }

  updateSelectedLocationsFromRange() {
    // Only in add mode
    if (this.isEditMode) return;
    const rows = this.rows;
    const columns = this.columns;
    const heights = this.heights;
    if (!rows.length || !columns.length || !heights.length) {
      this.selectedLocations = [];
      this.locationTypesArray.clear();
      return;
    }
    const newLocations: SelectedLocation[] = [];
    for (const row of rows) {
      for (const col of columns) {
        for (const h of heights) {
          newLocations.push({ row, column: col, height: h, typeId: 'Regular' });
        }
      }
    }
    this.selectedLocations = newLocations;
    this.locationTypesArray.clear();
    this.selectedLocations.forEach((loc, idx) => {
      const control = new FormControl(loc.typeId);
      control.valueChanges.subscribe(val => {
        if (this.selectedLocations[idx]) {
          this.selectedLocations[idx].typeId = (val ?? 'Regular') as LocationType;
        }
      });
      this.locationTypesArray.push(control);
    });
  }
  locationTypes = [
    { label: 'Regular', value: 'Regular' },
    { label: 'Short', value: 'Short' },
    { label: 'Excess', value: 'Excess' }
  ];
  branchCodeOptions: Array<{ label: string; value: string }> = [];
  selectedLocations: SelectedLocation[] = [];
  locationTypesArray: FormArray<FormControl<string | null>> = new FormArray<FormControl<string | null>>([]);
  isEditMode = false;
  originalLocations: any[] = [];
  editLocationData: any = null;
  showLocationPopup = false;
  popupLocationIdx: number = -1;
  popupVolume: number | null = null;

  constructor(
    private fb: FormBuilder,
    private hubService: HubManagementService,
    private http: HttpClient,
    private networkService: NetworkService
  ) {
    this.bayTransferForm = this.fb.group({
      branchId: ['', Validators.required],
      rowFrom: ['', Validators.required],
      rowTo: ['', Validators.required],
      columnFrom: [1, [Validators.required, Validators.min(1)]],
      columnTo: [10, [Validators.required, Validators.min(1)]],
      heightFrom: [1, [Validators.required, Validators.min(1)]],
      heightTo: [3, [Validators.required, Validators.min(1)]],
      locationTypesArray: this.locationTypesArray
    });
  }

  ngOnInit(): void {
    // Get branch options
    this.networkService.getLocation({ page: 1, limit: 100, sortBy: 'branchName', sortOrder: 'asc' }).subscribe(res => {
      this.branchOptions = res.data.data.map((b: any) => ({ label: b.branchCode, value: b.id }));
    });

    // Detect edit mode by checking for id in route (pseudo, replace with actual route logic)
    const url = window.location.href;
    const match = url.match(/id=([^&]+)/);
    if (match && match[1]) {
      this.isEditMode = true;
      const id = match[1];
      this.hubService.getBaytransferDetail(id).subscribe((res: any) => {
        // Patch form and pre-select locations
        if (res && res.data) {
          this.bayTransferForm.patchValue({ branchId: { label: res.data.branchCode, value: res.data.branchId } });
          if (Array.isArray(res.data.locations)) {
            this.originalLocations = res.data.locations.map((loc: any) => ({
              row: loc.row,
              column: loc.column,
              height: loc.height,
              typeId: loc.type || 'Regular',
              volume: loc.volume || null
            }));
            this.selectedLocations = this.originalLocations.map(loc => ({
              row: loc.row,
              column: loc.column,
              height: loc.height,
              typeId: loc.type || 'Regular'
            }));
            this.locationTypesArray.clear();
            this.selectedLocations.forEach((loc, idx) => {
              const control = new FormControl(loc.typeId);
              control.valueChanges.subscribe(val => {
                if (this.selectedLocations[idx]) {
                  this.selectedLocations[idx].typeId = (val ?? 'Regular') as LocationType;
                }
              });
              this.locationTypesArray.push(control);
            });
          }
        }
      });
    }
  }

  // Double-click handler for original locations
  onMiniCellDblClick(row: string, column: number, height: number) {
    if (!this.isEditMode) return;
    // Find if this is an original location
    const idx = this.selectedLocations.findIndex(l => l.row === row && l.column === column && l.height === height);
    const origIdx = this.originalLocations.findIndex(l => l.row === row && l.column === column && l.height === height);
    if (idx > -1 && origIdx > -1) {
      this.popupLocationIdx = idx;
      this.editLocationData = { ...this.selectedLocations[idx] };
      this.popupVolume = this.originalLocations[origIdx].volume || null;
      this.showLocationPopup = true;
    }
  }
 get hasNewLocations(): boolean {
    if (!this.isEditMode) return false;
    // A new location is one that is in selectedLocations but not in originalLocations
    return this.selectedLocations.some(sel =>
      !this.originalLocations.some(orig =>
        orig.row === sel.row && orig.column === sel.column && orig.height === sel.height
      )
    );
  }
  toggleMiniCell(row: string, column: number, height: number) {
    // In add mode, disable manual selection; only allow in edit mode
    if (!this.isEditMode) return;
    const idx = this.selectedLocations.findIndex(
      l => l.row === row && l.column === column && l.height === height
    );
    // If in edit mode and this is an original location, do not allow toggle (use double-click for edit)
    if (this.isEditMode && this.originalLocations.some(l => l.row === row && l.column === column && l.height === height)) {
      return;
    }
    if (idx > -1) {
      this.selectedLocations.splice(idx, 1);
      this.locationTypesArray.removeAt(idx);
      this.selectedLocations = [...this.selectedLocations]; // force change detection
    } else {
      this.selectedLocations = [
        ...this.selectedLocations,
        { row, column, height, typeId: 'Regular' }
      ];
      const idxNew = this.selectedLocations.length - 1;
      const control = new FormControl('Regular');
      control.valueChanges.subscribe(val => {
        if (this.selectedLocations[idxNew]) {
          this.selectedLocations[idxNew].typeId = (val ?? 'Regular') as LocationType;
        }
      });
      this.locationTypesArray.push(control);
      this.selectedLocations = [...this.selectedLocations];
    }
  }
  isMiniCellSelected(row: string, column: number, height: number): boolean {
    return this.selectedLocations.some(
      l => l.row === row && l.column === column && l.height === height
    );
  }

  setLocationType(idx: number, type: LocationType) {
    this.selectedLocations[idx].typeId = type;
  }
  trackByLocation(index: number, loc: SelectedLocation) {
    return loc.row + '-' + loc.column + '-' + loc.height;
  }
  // Remove openTypeDialog for create mode
  resetSelectedLocations() {
    this.selectedLocations = [];
    this.locationTypesArray.clear();
  }
  // Remove closeTypeDialog and confirmSubmit for create mode

  saveBayTransfer() {
    if (this.bayTransferForm.valid && this.selectedLocations.length > 0) {
      const form = this.bayTransferForm.value;
      const branchId = form.branchId.value;
      // Always call add API, even in edit mode
      const BayMasterDetail = this.selectedLocations.map(loc => ({
        row: loc.row,
        column: loc.column,
        height: loc.height,
        bayCode: `BAY-${loc.row}-${loc.column}-${loc.height}`,
        locationName: `${loc.row}-${loc.column}-${loc.height}`,
         "capacityVolume": 0
      }));
      const payload = {
        branchId,
        rowFrom: form.rowFrom,
        rowTo: form.rowTo,
        columnFrom: form.columnFrom,
        columnTo: form.columnTo,
        heightFrom: form.heightFrom,
        heightTo: form.heightTo,
        BayMasterDetail,
       
      };
      this.hubService.addBaytransfer(payload).subscribe({
        next: (res) => {
          // handle success (show toast, reset form, etc)
        },
        error: (err) => {
          // handle error (show error toast, etc)
        }
      });
    }
  }

  // Helper to get edit id from url
  getEditIdFromUrl(): string | null {
    const url = window.location.href;
    const match = url.match(/id=([^&]+)/);
    return match && match[1] ? match[1] : null;
  }

  // Popup handlers
  onPopupCancel() {
    this.showLocationPopup = false;
    this.editLocationData = null;
    this.popupLocationIdx = -1;
    this.popupVolume = null;
  }

  onPopupSave() {
    if (this.popupLocationIdx > -1 && this.editLocationData) {
      // Update local state for the edited location
      this.selectedLocations[this.popupLocationIdx].typeId = this.editLocationData.typeId;
      const origIdx = this.originalLocations.findIndex(l => l.row === this.editLocationData.row && l.column === this.editLocationData.column && l.height === this.editLocationData.height);
      if (origIdx > -1) {
        this.originalLocations[origIdx].typeId = this.editLocationData.typeId;
        this.originalLocations[origIdx].volume = this.popupVolume;
      }
      // Prepare only the single edited location for update
      const loc = this.editLocationData;
      const payload = {
        id: this.getEditIdFromUrl(),
        branchId: this.bayTransferForm.value.branchId.value,
        locations: [{
          row: loc.row,
          column: loc.column,
          height: loc.height,
          bayCode: `BAY-${loc.row}-${loc.column}-${loc.height}`,
          locationName: `${loc.row}-${loc.column}-${loc.height}`,
          typeId: loc.typeId,
          volume: this.popupVolume
        }]
      };
      this.hubService.updateBaytransfer(payload).subscribe({
        next: () => {
          this.onPopupCancel();
        },
        error: () => {
          // Optionally show error toast
        }
      });
    }
  }

  handleMiniCellDblClick(row: string, col: number, h: number) {
    if (
      this.isEditMode &&
      this.isMiniCellSelected(row, col, h) &&
      this.originalLocations.some(l => l.row === row && l.column === col && l.height === h)
    ) {
      this.onMiniCellDblClick(row, col, h);
    }
  }
}
