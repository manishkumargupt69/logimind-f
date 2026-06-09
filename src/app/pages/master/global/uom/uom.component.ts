import { TranslationService } from '@/core/i18n/translation.service';
import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { GlobalService } from '../global.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { primeNgModules } from '@/importPrimeNg';

@Component({
  selector: 'app-uom',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule, ReactiveFormsModule, primeNgModules],
  templateUrl: './uom.component.html',
  styleUrl: './uom.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class UomComponent implements OnDestroy {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private globalService = inject(GlobalService);
  private utilityService = inject(UtilityService);
  private roleManagementService = inject(RoleManagementService);
  private route = inject(ActivatedRoute);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService);
  private translationService = inject(TranslationService);
  private fb = inject(FormBuilder);


  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showSubEventForm = false;
  moduleName = '';
  componentName = '';
  columnDefs = [];
  showAliasDialog = false;
  showAliasButton = false;
  selectedAliasOptions: any[] = [];
  selectedUom: any = null;
  isSuperAdmin = this.commonfunctionservice.isCurrentUserSuperAdmin();
  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  aliasForm: FormGroup = this.fb.group({
    uomId: ['', Validators.required],
    value: ['', Validators.required],
    aliasName: ['', Validators.required]
  });

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      ...(this.lastPayload.sortBy ? { sortBy: this.lastPayload.sortBy } : { sortBy: 'createdAt' }),
      ...(this.lastPayload.sortOrder ? { sortOrder: this.lastPayload.sortOrder } : { sortOrder: 'desc' }),
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra,
      include: {
        type: { select: { codeValue: true } }
      }
    };
  }

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.globalService.getUom(finalPayload);
  };
  
  ngOnInit(): void {
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
    });

    if(this.commonfunctionservice.isCurrentUserClientAdmin()){
      this.showAliasButton = true;
    }

    this.getData(this.lastPayload);
    this.setToolbarPermissions();
  }

  onSelectionChange(event: any) {
    const selectedRows = event;
    this.selectedUom = selectedRows || {};
  }


  openAliasDialog(row: any): void {
    if (!row) {
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.selectedAliasOptions = selected.optionDetails||[];
    if (selected.id){
      this.aliasForm.patchValue({
        uomId: selected.id,
        value: '',
        aliasName: ''
      }); 
    }
    this.showAliasDialog = true;
  }

  onOptionChange(event: any) {
    const selectedOption = this.selectedAliasOptions.find((o: any) => event.value === o.value);
    this.aliasForm.patchValue({ aliasName: selectedOption?.aliasName || '' });
  }

  // Update the submitAliasUpdate function
  submitAliasUpdate(): void {
    if (this.aliasForm.invalid) {
      this.utilityService.showWarn(
        this.translationService.translate('errorMessages.requiredValidation', 'Please fill all required fields.')
      );
      return;
    }
    const formValue = this.aliasForm.value;
    const aliasId = this.selectedUom?.id;
    if (!aliasId) {
      this.utilityService.showWarn(
        this.translationService.translate('errorMessages.noUomSelected', 'No UOM selected for alias update.')
      );
      return;
    }
    const dataObject = {
      uomId: formValue.uomId||aliasId,
      value: formValue.value,
      aliasName: formValue.aliasName
    }

    this.globalService.upsertAlias(dataObject).subscribe({
      next: (response: any) => {
        this.utilityService.showSuccess(response?.message);
        this.closeAliasDialog();
        this.getData(this.lastPayload);
      },
      error: (error: any) => {
        this.utilityService.showError(error?.error?.message);
      }
    });
  }

  closeAliasDialog(): void {
    this.showAliasDialog = false;
    this.aliasForm.reset();
    this.selectedAliasOptions = [];
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write') && this.isSuperAdmin;
    this.showEdit = permissions.includes('write') && this.isSuperAdmin;
    this.showDelete = permissions.includes('delete') && this.isSuperAdmin;
  }

  getData(payload: any) {
    this.globalService.getUom(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  addData() {
    this.router.navigate(['/master/global/uom/uom-form'], {
      queryParams: {
        mode: 'add',
        returnUrl: this.router.url
      }
    });
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.showWarn(
        this.translationService.translate('errorMessages.selectRowToEdit', 'Please select a row to edit.')
      );
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    // if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
    //   this.utilityService.showWarn(
    //     this.translationService.translate('errorMessages.notAllowedToEdit', 'You are not allowed to edit this record.')
    //   );
    //   return;
    // }
    this.router.navigate(['/master/global/uom/uom-form'], {
      state: { row: selected }
    });
  }

  viewData(row: any) {
    if (!row) {
    this.globalService.getUom(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/global/uom/uom-form'], {
      state: {
        row: selected,
        viewOnly: true
      }
    });
  }

  confirmDelete(ids: string | string[]) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.showWarn(
        this.translationService.translate('errorMessages.selectRowToDelete', 'Please select at least one row to delete.')
      );
      return;
    }

    const messageText = this.translationService.translate(
      'dialogs.deleteConfirmationMessage',
      `Are you sure you want to delete ${idArray.length} UOM(s)?`
    );
    const headerText = this.translationService.translate('dialogs.deleteConfirmation', 'Delete Confirmation');

    this.confirmationService.confirm({
      message: messageText,
      header: headerText,
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.globalService.deleteUom(idArray).subscribe({
          next: (response: any) => {
            this.getData(this.lastPayload);
             this.utilityService.showSuccess(response?.message);
          },
          error: (err: any) => {
             this.utilityService.showError(err?.message);
          }
        });
      },
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}


