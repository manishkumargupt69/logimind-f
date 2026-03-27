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
import { MODULE_ENDPOINTS, COMPONENT_ENDPOINTS } from '@/apiEndPoint';

@Component({
  selector: 'app-sub-module',
  standalone: true,
  imports: [
    CommonModule,
    DialogModule,
    DropdownModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    FormsModule,
    ConfirmDialogModule,
    UiLabelPipe
  ],
  templateUrl: './sub-module.component.html',
  styleUrl: './sub-module.component.scss'
})
export class SubModuleComponent implements OnInit {

  public isEditMode = false;
  viewOnly = false;

  private http = inject(HttpClient);
  private router = inject(Router);
  private utilityService = inject(UtilityService);
  private uiLabelPipe = inject(UiLabelPipe);
  private navigationDataService = inject(NavigationDataService);
  private processService = inject(ProcessService);
  private commonFunctionService = inject(CommonFunctionService);

  endpoints = {
    searchModule: MODULE_ENDPOINTS['GET_ALL'],
    menuMaster: COMPONENT_ENDPOINTS['GET_ALL']
  };

  optionsMap: any = { moduleId: [] };

  model: any = {
    moduleId: '',
    subModules: []
  };

  selectedSubModules: any[] = [];
  subModuleOptions: any[] = [];

  loading = true;
  isMobile = false;

  showDeleteDialog = false;
  deleteTarget: any = null;
  showAddModuleDialog = false;

  editingSubService: any = null;

  ngOnInit(): void {

    const nav = window.history.state;

    if (nav?.viewOnly) this.viewOnly = true;

    const formData =
      this.navigationDataService.getData() ||
      nav?.row?.SubModule?.[0] ||
      { moduleId: nav?.row?.id };

    if (formData) {
      this.model = { ...this.model, ...formData };

      if (formData.moduleId) {
        this.isEditMode = true;
      }
    }

    this.checkMobile();
    window.addEventListener('resize', this.checkMobile.bind(this));

    this.loadModuleOptions();
  }

  loadModuleOptions() {
    const url = environment.baseUrls.api + this.endpoints.searchModule;

    const payload = {
      include: { moduleName: true },
      sortBy: 'nameCode',
      sortOrder: 'asc'
    };

    this.http.post(url, payload).subscribe((res: any) => {

      this.optionsMap['moduleId'] = (res?.data?.data || []).map((e: any) => ({
        id: e.id,
        moduleName: e.moduleName,
        nameCode: e.nameCode
      }));

      this.loading = false;

      if (this.model.moduleId) {
        this.fetchAndPatchSubModules(this.model.moduleId);
      }
    });
  }

  fetchAndPatchSubModules(moduleId: string) {
    if (!moduleId) return;

    // Step 1: Load dropdown options
    const optionsPayload = {
      filters: { componentType: 'Sub-Module' },
      sortBy: 'componentName',
      sortOrder: 'asc'
    };
    this.http.post(environment.baseUrls.api + this.endpoints.menuMaster, optionsPayload).subscribe((menuRes: any) => {
        this.subModuleOptions = menuRes?.data?.data || [];
        const payload = { filters: { moduleId } };
        this.processService.getSubModule(payload).subscribe((res: any) => {
          const data = res?.data?.data || [];
          this.selectedSubModules = data.map((s: any) => ({
            id: s.id,
            subModuleId: s.subModuleId,
            description: s.description || '',
            editing: false
          }));
        });
      });
  }

  onModuleChange() {
    this.selectedSubModules = [];
    this.editingSubService = null;
  }

  loadSubModuleOptions() {
    if (!this.model.moduleId) {
      this.subModuleOptions = [];
      return;
    }

    const selected = this.optionsMap['moduleId'].find((e: any) => e.id === this.model.moduleId);
    const payload = {
      filters: {
        componentType: 'Sub-Module',
        moduleName: selected?.moduleName?.moduleName || ''
      },
      sortBy: 'componentName',
      sortOrder: 'asc'
    };

    this.http.post(environment.baseUrls.api + this.endpoints.menuMaster, payload).subscribe((res: any) => {
        this.subModuleOptions = res?.data?.data || [];
      });
  }

  addNewSubModuleRow() {
    if (this.selectedSubModules.length > 0) {
      const last = this.selectedSubModules[this.selectedSubModules.length - 1];
      if (!last.subModuleId) {
        this.utilityService.openSnackBar(
          this.uiLabelPipe.transform('errorMessages.selectSubModule', 'Please select a sub module in the current row before adding a new one.')
        );
        return;
      }
    }
    const row = { subModuleId: '', description: '', editing: true };
    this.selectedSubModules.push(row);
    this.editingSubService = row;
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
    const payload = {
      moduleId: this.model.moduleId,
      subModuleId: sub.subModuleId,
      description: sub.description || ''
    };

    if (!sub.id) {
      this.processService.addSubModule(payload).subscribe((res: any) => {
        sub.id = res?.data?.id;
        sub.editing = false;
        this.editingSubService = null;
        this.utilityService.openSnackBar(res?.message);
      });
    } else {
      this.processService.updateSubModule(sub.id, payload).subscribe((res: any) => {
        sub.editing = false;
        this.editingSubService = null;
        this.utilityService.openSnackBar(res?.message);
      });
    }
  }

  deleteSubModuleRow(sub: any) {
    if (sub.id) {
      this.processService.deleteSubModule([sub.id]).subscribe((res: any) => {
        this.selectedSubModules = this.selectedSubModules.filter(s => s !== sub);
        this.utilityService.openSnackBar(res?.message);
      });
    } else {
      this.selectedSubModules = this.selectedSubModules.filter(s => s !== sub);
    }
  }

  confirmDeleteSubModuleRow(sub: any) {
    this.deleteTarget = sub;
    this.showDeleteDialog = true;
  }

  handleDeleteConfirmed() {
    if (this.deleteTarget) {
      this.deleteSubModuleRow(this.deleteTarget);
      this.deleteTarget = null;
      this.showDeleteDialog = false;
    }
  }

  handleDeleteCancelled() {
    this.deleteTarget = null;
    this.showDeleteDialog = false;
  }

  checkMobile() {
    this.isMobile = window.innerWidth <= 768;
  }

  getSubModuleName(id: string): string {
    const found = this.subModuleOptions.find(x => x.id === id);
    return found ? found.componentName : '';
  }

onModuleDropdownTypeahead(event: any) {
  const searchTerm = event?.filter ?? '';
  const endpoint = environment.baseUrls.api + this.endpoints.searchModule;

  this.commonFunctionService
    .typeaheadDropdown(endpoint, searchTerm, 'nameCode', {
      sortBy: 'nameCode',
      sortOrder: 'asc',
      include: { moduleName: true }
    })
    .subscribe((res: any) => {
      this.optionsMap['moduleId'] = (res?.data?.data || []).map((e: any) => ({
        id: e.id,
        moduleName: e.moduleName,
        nameCode: e.nameCode
      }));
    });
}

onSubModuleDropdownTypeahead(event: any) {
  const searchTerm = event?.filter ?? '';
  const endpoint = environment.baseUrls.api + this.endpoints.menuMaster;
  const selected = this.optionsMap['moduleId'].find((e: any) => e.id === this.model.moduleId);
  this.commonFunctionService
    .typeaheadDropdown(endpoint, searchTerm, 'componentName', {
      filters: { componentType: 'Sub-Module', moduleName: selected?.moduleName?.moduleName || '' },
      sortBy: 'componentName',
      sortOrder: 'asc'
    })
    .subscribe((res: any) => {
      this.subModuleOptions = res?.data?.data || [];
    });
}

openAddModuleDialog() {
  this.showAddModuleDialog = true;
}

cancelSubModuleEdit(sub: any) {
  if (!sub.id) {
    this.selectedSubModules = this.selectedSubModules.filter(s => s !== sub);
  } else {
    sub.editing = false;
  }

  this.editingSubService = null;
}
}