import { Component, inject, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { environment } from 'src/environment/environment';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { Router } from '@angular/router';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { NavigationDataService } from '@/shared/services/navigation-data.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { ProcessService } from '../../process.service';

@Component({
  selector: 'app-sub-module',
  standalone: true,
  imports: [CommonModule, DialogModule, DropdownModule, TableModule, ButtonModule, InputTextModule, FormsModule, ConfirmDialogModule, UiLabelPipe],
  templateUrl: './sub-module.component.html',
  styleUrl: './sub-module.component.scss'
})
export class SubModuleComponent implements OnInit {
  public isEditMode = false;
  viewOnly = false;

  private commonFunctionService = inject(CommonFunctionService);
  endpoints = {
    searchModule: 'module/search-module',
    quickCode: 'quick/search-generalCode'
  };

  onModuleDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = environment.baseUrl + this.endpoints.searchModule;
    const filterKey = 'nameCode';
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      filterKey,
      { sortBy: 'nameCode', sortOrder: 'asc', include: { moduleName: true } }
    ).subscribe((response: any) => {
      this.optionsMap['moduleId'] = (response?.data?.data || []).map((e: any) => ({
        id: e.id,
        moduleName: e.moduleName?.moduleName || e.moduleName,
        nameCode: e.nameCode
      }));
    });
  }

  onSubModuleDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = environment.baseUrl + this.endpoints.quickCode;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'Sub-Module' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((response: any) => {
      this.subModuleOptions = response?.data?.data || [];
    });
  }

  isMobile = false;
  showDeleteDialog: boolean = false;
  deleteTarget: any = null;

  confirmDeleteSubModuleRow(sub: any): void {
    this.deleteTarget = sub;
    this.showDeleteDialog = true;
  }

  handleDeleteConfirmed(): void {
    if (this.deleteTarget) {
      this.deleteSubModuleRow(this.deleteTarget);
      this.showDeleteDialog = false;
      this.deleteTarget = null;
    }
  }

  handleDeleteCancelled(): void {
    this.showDeleteDialog = false;
    this.deleteTarget = null;
  }

  mainFormErrorMessage: string = '';
  private router = inject(Router);
  private navigationDataService = inject(NavigationDataService);

  errorMessage: string = '';
  private utilityService = inject(UtilityService);
  private uiLabelPipe = inject(UiLabelPipe);
  selectedSubModules: any[] = [];
  subModuleOptions: any[] = [];
  private processService = inject(ProcessService);

  // Helper to get sub module name from id
  getSubModuleName(id: string): string {
    const found = this.subModuleOptions.find(opt => opt.id === id);
    return found ? found.codeValue : '';
  }

  editingSubService: any = null;
  private http = inject(HttpClient);

  // fields: any[] = [
  //   { name: 'moduleId', label: 'Module', config: { type: 'select', validations: { required: true }, optionLabel: 'moduleName', optionValue: 'id' }, placeholder: 'Select module' },
  //   {
  //     name: 'subModules',
  //     label: 'Sub Modules',
  //     config: {
  //       type: 'tabular',
  //       tabular: {
  //         columns: [
  //           { name: 'subModuleName', label: 'Sub Module Name', type: 'text', placeholder: 'Enter sub module name', validations: { required: true } },
  //           { name: 'description', label: 'Description', type: 'text', placeholder: 'Enter description' }
  //         ]
  //       }
  //     }
  //   }
  // ];

  optionsMap: { [key: string]: any[] } = {
    moduleId: [],
    subModules: []
  };
  model: any = { moduleId: '', subModules: [], description: '' };
  loading = true;
  editingRow: any = null;
  showAddModuleDialog = false;
  quickCodeOptions: any[] = [];
  selectedQuickCode: any = null;
  newServiceDescription: string = '';

  ngOnInit(): void {
    // Detect viewOnly mode from navigation state
    const nav = window.history.state;
    if (nav && nav.viewOnly) {
      this.viewOnly = true;
    }
    // Prefill form if data is passed via router state
    const formData = this.navigationDataService.getData() || nav?.row?.SubModule?.[0] || { moduleId: nav?.row?.id };
    if (formData) {
      this.model = { ...this.model, ...formData };
      // Set the dropdown selection if moduleId is present
      if (formData.moduleId) {
        this.model.moduleId = formData.moduleId;
        this.isEditMode = true;
        this.fetchAndPatchSubModules(this.model.moduleId);
      }
      // If subModules is present in formData, use it (legacy)
      if (formData.subModules) {
        this.selectedSubModules = formData.subModules.map((s: any) => ({ ...s }));
      }
    }
    this.checkMobile();
    window.addEventListener('resize', this.checkMobile.bind(this));
    this.loadModuleOptions();
    if (!this.model.subModules || this.model.subModules.length === 0) {
      this.model.subModules = [this.getEmptySubModuleRow()];
    }
  }

  fetchAndPatchSubModules(moduleId: string) {
    if (!moduleId) return;
    // Always load all sub module options first
    const quickCodePayload = {
      filters: { codeType: 'Sub-Module' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    };
    this.http.post(environment.baseUrl + this.endpoints.quickCode, quickCodePayload).subscribe((quickCodeRes: any) => {
      this.subModuleOptions = quickCodeRes?.data?.data || [];
      // Now fetch selected sub modules for this module
      const payload = {
        filters: { moduleId },
        include: { subModule: { select: { codeValue: true } } }
      };
      this.processService.getSubModule(payload).subscribe((response: any) => {
        const subModules = response?.data?.data || [];
        this.selectedSubModules = subModules.map((s: any) => ({
          id: s.id,
          subModuleId: s.subModuleId,
          description: s.description || '',
          editing: false
        }));
      });
    });
  }

  checkMobile() {
    this.isMobile = window.innerWidth <= 768;
  }

  loadModuleOptions() {
    // Use real API base URL from environment
    const url = environment.baseUrl + this.endpoints.searchModule;
    const payload = { include: { moduleName: true }, sortBy: 'nameCode', sortOrder: 'asc' };
    this.http.post(url, payload).subscribe((response: any) => {
      this.optionsMap['moduleId'] = (response?.data?.data || []).map((e: any) => ({
        id: e.id,
        moduleName: e.moduleName?.moduleName || e.moduleName,
        nameCode: e.nameCode
      }));
      this.loading = false;
      // After loading options, if moduleId is set, load sub modules
      if (this.model.moduleId) {
        this.onModuleChange();
      }
    });
  }

  onModuleChange() {
    // Find selected module
    const selected = this.optionsMap['moduleId'].find((e: any) => e.id === this.model.moduleId);
    // Clear existing sub modules when changing module
    this.selectedSubModules = [];
    this.editingSubService = null;
  }

  addNewSubModuleRow() {
    // Validation: Only add new row if previous row is filled
    if (this.selectedSubModules.length > 0) {
      const last = this.selectedSubModules[this.selectedSubModules.length - 1];
      if (!last.subModuleId) {
        this.utilityService.openSnackBar(
          this.uiLabelPipe.transform('errorMessages.selectSubModule', 'Please select a sub module in the current row before adding a new one.')
        );
        return;
      }
    }
    this.selectedSubModules.push({ subModuleId: '', description: '', editing: true });
    this.editingSubService = this.selectedSubModules[this.selectedSubModules.length - 1];
    this.loadSubModuleOptions();
  }

  editSubModuleRow(sub: any) {
    sub.editing = true;
    this.editingSubService = sub;
    this.loadSubModuleOptions();
  }

  saveSubModuleEdit(sub: any) {
    if (!sub.subModuleId) {
      this.utilityService.openSnackBar(
        this.uiLabelPipe.transform('errorMessages.selectSubModule', 'Please select a sub module.')
      );
      return;
    }
    const isDuplicate = this.selectedSubModules.some((s: any) => s !== sub && s.subModuleId === sub.subModuleId);
    if (isDuplicate) {
      this.utilityService.openSnackBar(
        this.uiLabelPipe.transform('errorMessages.duplicateSubModule', 'Duplicate sub module is not allowed.')
      );
      return;
    }
    if (!sub.id) {
      const payload = {
        moduleId: this.model.moduleId,
        subModuleId: sub.subModuleId,
        description: sub.description || ''
      };
      this.processService.addSubModule(payload).subscribe((response: any) => {
        if (response?.data?.id) {
          sub.id = response.data.id;
        }
        sub.editing = false;
        this.editingSubService = null;
        this.utilityService.openSnackBar(response?.message);
      });
    } else {
      const payload = {
        moduleId: this.model.moduleId,
        subModuleId: sub.subModuleId,
        description: sub.description || ''
      };
      this.processService.updateSubModule(sub.id, payload).subscribe((response: any) => {
        sub.editing = false;
        this.editingSubService = null;
        this.utilityService.openSnackBar(response?.message);
      });
    }
  }

  cancelSubModuleEdit(sub: any) {
    if (!sub.id) {
      this.selectedSubModules = this.selectedSubModules.filter(s => s !== sub);
    } else {
      sub.editing = false;
    }
    this.editingSubService = null;
    if (this.model?.subModules) {
      this.model.subModules = this.model.subModules.filter((s: any) => s !== sub || s.id);
    }
  }

  deleteSubModuleRow(sub: any) {
    if (sub.id) {
      this.processService.deleteSubModule([sub.id]).subscribe((response: any) => {
        this.selectedSubModules = this.selectedSubModules.filter(s => s !== sub);
        this.utilityService.openSnackBar(response?.message);
      });
    } else {
      this.selectedSubModules = this.selectedSubModules.filter(s => s !== sub);
      this.utilityService.openSnackBar('Sub module deleted successfully');
    }
  }

  loadSubModuleOptions() {
    const payload = {
      filters: { codeType: 'Sub-Module' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    };
    this.http.post(environment.baseUrl + this.endpoints.quickCode, payload).subscribe((response: any) => {
      this.subModuleOptions = response?.data?.data || [];
    });
  }

  getEmptySubModuleRow(): any {
    return { subModuleName: '', description: '', editing: true };
  }

  addSubModule() {
    this.model.subModules.push(this.getEmptySubModuleRow());
    this.editingRow = this.model.subModules[this.model.subModules.length - 1];
  }

  editSubModule(row: any) {
    row.editing = true;
    this.editingRow = row;
  }

  saveSubModule(row: any) {
    row.editing = false;
    this.editingRow = null;
  }

  deleteSubModule(row: any) {
    this.model.subModules = this.model.subModules.filter((s: any) => s !== row);
  }

  openAddModuleDialog() {
    this.showAddModuleDialog = true;
    this.loadQuickCodeOptions();
  }

  closeAddModuleDialog() {
    this.showAddModuleDialog = false;
    this.errorMessage = '';
    this.selectedQuickCode = null;
    this.newServiceDescription = '';
  }

  loadQuickCodeOptions() {
    const url = environment.baseUrl + this.endpoints.quickCode;
    const payload = { filters: { codeType: 'Sub-Module' }, sortBy: 'codeValue', sortOrder: 'asc' };
    this.http.post(url, payload).subscribe((response: any) => {
      this.quickCodeOptions = response?.data?.data || [];
    });
  }

}