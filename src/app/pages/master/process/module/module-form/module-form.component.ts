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
import { QuickCodeService } from '@/pages/master/quickCode/quick-code.service';
import { COMPONENT_ENDPOINTS, QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';

@Component({
  selector: 'app-module-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, InputTextModule, ButtonModule, DropdownModule, CheckboxModule, UiLabelPipe],
  templateUrl: './module-form.component.html',
  styleUrl: './module-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ModuleFormComponent {
  private utilityService = new UtilityService();
  editForm!: FormGroup;
  eventsOptions: any[] = [];
  addEditType: 'Save' | 'Update' = 'Save';
  tabularFieldData: { [key: string]: any[] } = {};
  isReadOnly = false;
  moduleOptions: any[] = [];
  endpoints: any = {
    quickCode: QUICK_CODE_ENDPOINTS.GET_ALL,
    menuMaster: COMPONENT_ENDPOINTS.GET_ALL
  };
  constructor(
    private fb: FormBuilder,
    private router: Router,
    private http: HttpClient,
    private processService: ProcessService,
    private commonFunctionService: CommonFunctionService,
    private quickService: QuickCodeService,
    private orgService: OrgService
  ) { }

  ngOnInit(): void {
    this.editForm = this.fb.group({
      moduleNameId: ['', Validators.required],
      description: ['', Validators.required]
    });
    this.loadModuleOptions();
    const state = window.history.state;
    if (state && state.row) {
      this.addEditType = 'Update';
      // If editing, fetch detail and patch form
      this.processService.detailModule(state.row.id, {}).subscribe((res: any) => {
        const data = res?.data?.data || {};
        this.editForm.patchValue({
          moduleNameId: data.moduleNameId || '',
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
      this.onUpdateModule();
    }
  }

  onCancel() {
    this.router.navigate(['/master/process/module']);
  }

  onUpdateModule() {
    if (this.editForm.valid) {
      const id = window?.history?.state?.row?.id;
      const data = {
        moduleNameId: this.editForm.value.moduleNameId,
        description: this.editForm.value.description
      };
      if (id) {
        this.processService.updateModule(id, data).subscribe({
          next: (response: any) => {
            this.utilityService.openSnackBar(response?.message);
            this.router.navigate(['/master/process/module']);
          },
          error: (err: any) => {
            const errorMessage = err?.message;
            this.utilityService.openSnackBar(errorMessage);
          }
        });
      } else {
        this.processService.addModule(data).subscribe({
          next: (response: any) => {
            this.utilityService.openSnackBar(response?.message);
            this.router.navigate(['/master/process/module']);
          },
          error: (err: any) => {
            const errorMessage = err?.message;
            this.utilityService.openSnackBar(errorMessage);
          }
        });
      }
    }
  }

  loadModuleOptions() {
    this.orgService.getComponent({
      sortBy: 'moduleName',
      sortOrder: 'asc',
      filters: { componentType: 'Module' },
    }).subscribe((res: any) => {
      this.moduleOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.moduleName,
        value: item.id
      }));
    });
  }

  onModuleDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.menuMaster}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'moduleName',
      { sortBy: 'moduleName', sortOrder: 'asc', filters: { componentType: 'Module' } }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.moduleOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.moduleName,
      }));
    });
  }

}
