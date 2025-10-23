

import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { MultiSelectModule } from 'primeng/multiselect';
import { ButtonModule } from 'primeng/button';
import { environment } from 'src/environment/environment';

@Component({
  selector: 'app-work-engine-form',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownModule, CalendarModule, MultiSelectModule, ButtonModule],
  templateUrl: './work-engine-form.component.html',
  styleUrl: './work-engine-form.component.scss'
})
export class WorkEngineFormComponent implements OnInit {
  private router = inject(Router);
  private http = inject(HttpClient);


  model: any = { details: [] };
  documentTypeOptions: any[] = [];
  departmentOptions: any[] = [];
  levelOptions: any[] = [];
  roleOptions: any[] = [];
  submitted = false;


  ngOnInit(): void {
    this.loadDocumentTypeOptions();
    this.loadDepartmentOptions();
    this.loadLevelOptions();
    this.loadRoleOptions();
    if (!this.model.details.length) {
      this.addDetailRow();
    }
  }

  onReset() {
    this.model = { details: [] };
    this.submitted = false;
    this.addDetailRow();
  }

  addWorkEngine() {
    this.submitted = true;
    // Add validation here if needed
    const url = environment.baseUrl + 'WorkEngine/add-WorkEngine/';
    this.http.post<any>(url, this.model).subscribe({
      next: (res: any) => {
        // handle success, e.g., show a message or navigate
        this.onBack();
      },
      error: (err: any) => {
        // handle error, e.g., show a message
        alert('Failed to add Work Engine');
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
    let fromValue = 1;
    if (this.model.details.length === 0) {
      fromValue = 0;
    } else {
      const prev = this.model.details[this.model.details.length - 1];
      fromValue = (prev && prev.to != null && !isNaN(prev.to)) ? (Number(prev.to) + 1) : 1;
    }
    this.model.details.push({ departmentId: null, levelId: null, from: fromValue, to: null, roleIds: [] });
  }

  onToChange(index: number) {
    // Validate current row: from <= to
    const row = this.model.details[index];
    if (row.from != null && row.to != null && Number(row.from) > Number(row.to)) {
      row.to = null;
      row.error = 'To value must be greater than or equal to From value.';
      return;
    } else {
      row.error = null;
    }
    // When a 'to' value changes, update the next row's 'from' value
    if (index < this.model.details.length - 1) {
      const nextRow = this.model.details[index + 1];
      const currentTo = this.model.details[index].to;
      nextRow.from = (currentTo != null && !isNaN(currentTo)) ? (Number(currentTo) + 1) : 1;
      // Validate next row: next.from must be > current.to
      if (nextRow.from != null && nextRow.to != null && Number(nextRow.from) > Number(nextRow.to)) {
        nextRow.error = 'To value must be greater than or equal to From value.';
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
    this.router.navigate(['/master/org/work-engine']);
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
}