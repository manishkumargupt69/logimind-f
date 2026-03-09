import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { CheckboxModule } from 'primeng/checkbox';
import { ProcessService } from '../../process.service';
import { OrgService } from '@/pages/master/org/org.service';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';

@Component({
  selector: 'app-process-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, InputTextModule, ButtonModule, DropdownModule, CheckboxModule, UiLabelPipe],
  templateUrl: './process-form.component.html',
  styleUrl: './process-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ProcessFormComponent {
  private utilityService = new UtilityService();
  editForm!: FormGroup;
  eventsOptions: any[] = [];
  addEditType: 'Save' | 'Update' = 'Save';
  tabularFieldData: { [key: string]: any[] } = {};
  isReadOnly = false;
  departmentOptions: any[] = [];
  endpoints : any = {
    department: 'department/search-department'
  }; 
  constructor(
    private fb: FormBuilder,
    private router: Router,
    private http: HttpClient,
    private processService: ProcessService,
    private orgService: OrgService,
    private commonFunctionService: CommonFunctionService
  ) { }

  ngOnInit(): void {
    this.editForm = this.fb.group({
      name: ['', Validators.required],
      departmentId: ['', Validators.required],
      description: ['', Validators.required]
    });
    this.loadDepartmentOptions();
    const state = window.history.state;
    if (state && state.row) {
      this.addEditType = 'Update';
      // If editing, fetch detail and patch form
      this.processService.detailProcess(state.row.id, {}).subscribe((res: any) => {
        const data = res?.data?.data || {};
        this.editForm.patchValue({
          name: data.name || '',
          departmentId: data.departmentId || '',
          description: data.description || ''
        });
      });
    } else {
      this.addEditType = 'Save';
    }
    if (state && state.viewOnly) {
      this.isReadOnly = true;
      this.editForm.disable({ emitEvent: false });
    }
  }


  onSubmit() {
    if (this.editForm.valid) {
      this.onUpdateProcess();
    }
  }

  onCancel() {
    this.router.navigate(['/master/process/process']);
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
            this.utilityService.openSnackBar(response?.data?.message);
            this.router.navigate(['/master/process/process']);
          },
          error: (err: any) => {
            const errorMessage = err?.error?.message;
            this.utilityService.openSnackBar(errorMessage);
          }
        });
      } else {
        this.processService.addProcess(data).subscribe({
          next: (response: any) => {
            this.utilityService.openSnackBar(response?.data?.message);
            this.router.navigate(['/master/process/process']);
          },
          error: (err: any) => {
            const errorMessage = err?.error?.message;
            this.utilityService.openSnackBar(errorMessage);
          }
        });
      }
    }
  }

  loadDepartmentOptions() {
    this.orgService.getDepartment({
      sortBy: 'nameCode',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.departmentOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }

  onDepartmentDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.department}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.departmentOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode,
      }));
    });
  }

}
