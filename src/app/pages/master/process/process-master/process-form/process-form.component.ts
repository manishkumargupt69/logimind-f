import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { CheckboxModule } from 'primeng/checkbox';
import { ProcessService } from '../../process.service';
import { environment } from 'src/environment/environment';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';

@Component({
  selector: 'app-process-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, InputTextModule, ButtonModule, CheckboxModule, UiLabelPipe, LazyDropdownComponent],
  templateUrl: './process-form.component.html',
  styleUrl: './process-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ProcessFormComponent implements OnInit {
  private utilityService = new UtilityService();
  editForm!: FormGroup;
  addEditType: 'Save' | 'Update' = 'Save';
  tabularFieldData: { [key: string]: any[] } = {};
  isReadOnly = false;
  selectedDepartmentOption: any = null;
  departmentEndpoint = environment.baseUrls.api + 'department/search-department';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private processService: ProcessService
  ) { }

  ngOnInit(): void {
    this.editForm = this.fb.group({
      name: ['', Validators.required],
      departmentId: ['', Validators.required],
      description: ['', Validators.required]
    });
    const state = window.history.state;
    if (state && state.row) {
      this.addEditType = 'Update';
      this.getProcessDetails(state.row.id);
    } else {
      this.addEditType = 'Save';
    }
    if (state && state.viewOnly) {
      this.isReadOnly = true;
      this.editForm.disable({ emitEvent: false });
    }
  }

  get departmentPayload(): any {
    return { sortBy: 'nameCode', sortOrder: 'asc' };
  }

  getProcessDetails(id: string): void {
    const payload = {
      include: {
        department: { select: { id: true, nameCode: true } }
      }
    };

    this.processService.detailProcess(id, payload).subscribe((res: any) => {
      const data = res?.data?.data || res?.data || {};
      this.patchFormWithInitialValue(data);
    });
  }

  patchFormWithInitialValue(initialValue: any): void {
    if (!initialValue) return;

    this.selectedDepartmentOption = initialValue.department
      ? { ...initialValue.department, id: initialValue.departmentId || initialValue.department.id }
      : null;

    this.editForm.patchValue({
      name: initialValue.name || '',
      departmentId: initialValue.departmentId || initialValue.department?.id || null,
      description: initialValue.description || ''
    }, { emitEvent: false });

    this.editForm.updateValueAndValidity();
  }

  onSubmit() {
    if (this.editForm.valid) {
      this.onUpdateProcess();
    }
  }

  onCancel() {
    this.router.navigate(['/master/process/process']);
  }

  onReset(): void {
    this.editForm.reset({
      name: '',
      departmentId: null,
      description: ''
    });
    this.selectedDepartmentOption = null;
  }

  onUpdateProcess() {
    if (this.editForm.valid) {
      const id = window?.history?.state?.row?.id;
      const data = {
        name: this.editForm.value.name,
        departmentId: this.editForm.value.departmentId,
        description: this.editForm.value.description
      };
      if (id) {
        this.processService.updateProcess(id, data).subscribe({
          next: (response: any) => {
            this.utilityService.showSuccess(response?.message);
            this.router.navigate(['/master/process/process']);
          },
          error: (err: any) => {
            const errorMessage = err?.message;
            this.utilityService.showError(errorMessage);
          }
        });
      } else {
        this.processService.addProcess(data).subscribe({
          next: (response: any) => {
            this.utilityService.showSuccess(response?.message);
            this.router.navigate(['/master/process/process']);
          },
          error: (err: any) => {
            const errorMessage = err?.message;
            this.utilityService.showError(errorMessage);
          }
        });
      }
    }
  }

  onDepartmentValueChange(departmentId: any): void {
    this.editForm.get('departmentId')?.setValue(departmentId);
  }

  onDepartmentSelect(option: any): void {
    this.selectedDepartmentOption = option;
  }

}
