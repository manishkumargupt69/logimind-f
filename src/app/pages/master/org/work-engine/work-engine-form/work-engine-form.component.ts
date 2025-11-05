import { Component, inject, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { Location } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { MultiSelectModule } from 'primeng/multiselect';
import { ButtonModule } from 'primeng/button';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from 'src/app/shared/services/common-function.service';
import { UtilityService } from '@/layout/service/utility.service';

@Component({
  selector: 'app-work-engine-form',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownModule, CalendarModule, MultiSelectModule, ButtonModule],
  templateUrl: './work-engine-form.component.html',
  styleUrl: './work-engine-form.component.scss'
})

export class WorkEngineFormComponent implements OnInit {
  private location = inject(Location);
  @Input() model: any = { details: [] };
  @Input() mode: 'add' | 'edit' = 'add';
  @Output() close = new EventEmitter<void>();



  constructor(
    private router: Router,
    private http: HttpClient,
    private commonFunctionService: CommonFunctionService,
    private utilityService: UtilityService
  ) { }



  validateDates() {
    // Use a custom error message for this form
    this.dateError = this.commonFunctionService.validateDateRange(
      this.model.fromDate,
      this.model.toDate,
      'To date can’t be Befor From date.'
    );
  }



  documentTypeOptions: any[] = [];
  departmentOptions: any[] = [];
  levelOptions: any[] = [];
  roleOptions: any[] = [];
  submitted = false;

  dateError: string | null = null;


  ngOnInit(): void {
    // Prefill model and mode from router state if available
    const state = this.location.getState() as any;
    console.log('Location state:', state);
    if (state && state.initialValue) {
      console.log('Prefilling model with:', state.initialValue);
      this.model = state.initialValue;
      this.mode = 'edit';
    } else {
      console.log('No initialValue found in location state.');
    }
    console.log('Model after ngOnInit:', this.model);
    // Always ensure details is an array
    if (!this.model.details) {
      this.model.details = [];
    }
    this.loadDocumentTypeOptions();
    this.loadDepartmentOptions();
    this.loadLevelOptions();
    this.loadRoleOptions();
    // Always show 3 rows in the table, filling with empty rows if needed
    while (this.model.details.length < 3) {
      this.addDetailRow();
    }
  }

  onReset() {
    this.model.fromDate = null;
    this.model.toDate = null;
    this.model.documentTypeId = null;
    this.model.details = [];
    this.submitted = false;
    for (let i = 0; i < 3; i++) {
      this.addDetailRow();
    }
  }

  addWorkEngine() {
    this.submitted = true;
    // Date validation: From Date must not be after To Date
    this.dateError = this.commonFunctionService.validateDateRange(
      this.model.fromDate,
      this.model.toDate,
      'From date can’t be after To date.'
    );
    if (this.dateError) return;

    // Transform form model to required payload structure
    const payload = {
      id: this.model.id,
      documentTypeId: this.model.documentTypeId,
      fromDate: this.model.fromDate ? new Date(this.model.fromDate).toISOString() : null,
      toDate: this.model.toDate ? new Date(this.model.toDate).toISOString() : null,
      levels: (this.model.details || []).map((row: any) => ({
        levelId: row.levelId,
        level: row.level, // Add this line to include the 'level' property
        departmentId: row.departmentId,
        fromValue: row.from,
        toValue: row.to,
        roles: row.roleIds
      }))
    };

    const isEdit = this.mode === 'edit';
    let url = environment.baseUrl + (isEdit ? 'WorkEngine/update-WorkEngine/' + (this.model.id || '') : 'WorkEngine/add-WorkEngine/');
    const httpCall = isEdit ? this.http.put<any>(url, payload) : this.http.post<any>(url, payload);
    httpCall.subscribe({
      next: (res: any) => {
        // Show success snackbar and navigate back
        this.utilityService.openSnackBar('Work Engine ' + (isEdit ? 'updated' : 'added') + ' successfully');
        this.onBack();
      },
      error: (err: any) => {
        // handle error, e.g., show a message
        this.utilityService.openSnackBar('Failed to ' + (isEdit ? 'update' : 'add') + ' Work Engine');
      }
    });
  }

  loadDocumentTypeOptions() {
    const url = environment.baseUrl + 'quick/search-generalCode';
    const payload = { filters: { codeType: 'DocumentType' } };
    this.http.post<any>(url, payload).subscribe({
      next: (res) => {
        this.documentTypeOptions = res?.data?.data || [];
      },
      error: () => {
        this.documentTypeOptions = [];
      }
    });
  }

  loadDepartmentOptions() {
    const url = environment.baseUrl + 'department/search-department';
    this.http.post<any>(url, {}).subscribe({
      next: (res) => {
        this.departmentOptions = res?.data?.data || [];
        console.log('Loaded departmentOptions:', this.departmentOptions);
        console.log('Details departmentId values:', this.model.details.map((row: any) => row.departmentId));

      },
      error: () => {
        this.departmentOptions = [];
      }
    });
  }

  loadLevelOptions() {
    const url = environment.baseUrl + 'quick/search-generalCode';
    const payload = { filters: { codeType: 'level' } };
    this.http.post<any>(url, payload).subscribe({
      next: (res) => {
        this.levelOptions = res?.data?.data || [];
      },
      error: () => {
        this.levelOptions = [];
      }
    });
  }

  loadRoleOptions() {
    const url = environment.baseUrl + 'role/search-role';
    this.http.post<any>(url, {}).subscribe({
      next: (res) => {
        this.roleOptions = res?.data?.data || [];
      },
      error: () => {
        this.roleOptions = [];
      }
    });
  }

  addDetailRow() {
    if (this.model.details.length >= 3) {
      return;
    }
    let fromValue = null;
    if (this.model.details.length === 0) {
      fromValue = 1;
    } else {
      const prev = this.model.details[this.model.details.length - 1];
      fromValue = (prev && prev.to != null && !isNaN(prev.to)) ? (Number(prev.to) + 1) : null;
    }
    this.model.details.push({ departmentId: null, levelId: null, from: fromValue, to: null, roleIds: [] });
  }

  onToChange(index: number) {
    // Validate current row: to must be strictly greater than from (not equal or less)
    const row = this.model.details[index];
    if (row.from != null && row.to != null && Number(row.to) <= Number(row.from)) {
      row.to = null;
      row.error = 'To value must be greater than From value (not equal or less).';
      return;
    } else {
      row.error = null;
    }
    // When a 'to' value changes, update the next row's 'from' value
    if (index < this.model.details.length - 1) {
      const nextRow = this.model.details[index + 1];
      const currentTo = this.model.details[index].to;
      nextRow.from = (currentTo != null && !isNaN(currentTo)) ? (Number(currentTo) + 1) : null;
      // Validate next row: next.to must be strictly greater than next.from
      if (nextRow.from != null && nextRow.to != null && Number(nextRow.to) <= Number(nextRow.from)) {
        nextRow.error = 'To value must be greater than From value (not equal or less).';
      } else {
        nextRow.error = null;
      }
    }
  }

  onFromChange(index: number) {
    // Validate current row: from <= to
    const row = this.model.details[index];
    if (row.from != null && row.to != null && Number(row.from) > Number(row.to)) {
      row.from = null;
      row.error = 'From value must be less than or equal to To value.';
      return;
    } else {
      row.error = null;
    }
    // Validate previous row: previous.to < current.from
    if (index > 0) {
      const prevRow = this.model.details[index - 1];
      if (prevRow.to != null && row.from != null && Number(row.from) !== Number(prevRow.to) + 1) {
        row.from = Number(prevRow.to) + 1;
        row.error = 'From value must be previous To + 1.';
      }
    }
  }

  removeDetailRow(index: number) {
    this.model.details.splice(index, 1);
  }

  onBack() {
    this.close.emit();
  }

  onLevelChange(index: number) {
    // Validate that levels are in strict order (l1, l2, l3) and max 3 rows
    if (!this.levelOptions || !this.model.details) return;
    // Helper to extract the numeric part from codeValue (e.g., l1 => 1)
    const getLevelNumber = (levelId: any) => {
      const level = this.levelOptions.find((opt: any) => opt.id === levelId);
      if (!level || !level.codeValue) return null;
      const match = /l(\d+)/i.exec(level.codeValue);
      return match ? parseInt(match[1], 10) : null;
    };
    let lastLevelNum = null;
    let errorSet = false;
    for (let i = 0; i < this.model.details.length; i++) {
      const row = this.model.details[i];
      const levelNum = getLevelNumber(row.levelId);
      if (levelNum == null) {
        row.levelError = null;
        continue;
      }
      if (i === 0 && levelNum !== 1) {
        row.levelError = 'First level must be l1.';
        errorSet = true;
      } else if (lastLevelNum !== null && levelNum !== lastLevelNum + 1) {
        row.levelError = `Level must be l${lastLevelNum + 1}.`;
        errorSet = true;
      } else {
        row.levelError = null;
      }
      lastLevelNum = levelNum;
    }
    // Prevent more than 3 levels
    if (this.model.details.length > 3) {
      for (let i = 3; i < this.model.details.length; i++) {
        this.model.details[i].levelError = 'No more than 3 levels allowed.';
      }
    }
    return !errorSet;
  }

  isFormValid(): boolean {
    // Check top-level required fields
    if (!this.model.documentTypeId || !this.model.fromDate || !this.model.toDate) return false;
    if (this.dateError) return false;
    // Check details rows
    if (!this.model.details || this.model.details.length === 0) return false;
    for (const row of this.model.details) {
      if (!row.departmentId || !row.levelId || !row.from || !row.to || !row.roleIds || row.roleIds.length === 0) return false;
      if (row.error || row.levelError) return false;
    }
    return true;
  }
}