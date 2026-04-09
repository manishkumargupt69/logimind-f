import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from 'src/app/shared/master-list.component';
import { GeoServiceService } from 'src/app/pages/master/geo-location/geo-service.service'
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterService } from '../../master.service';
import { Subject, takeUntil } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { CommonModule } from '@angular/common';
import { NetworkService } from '../../network/network.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';

@Component({
  selector: 'app-postal-code',
  standalone: true,
  providers: [ConfirmationService, UiLabelPipe],
  imports: [
    MasterListComponent,
    ConfirmDialogModule,
    DialogModule,
    ButtonModule,
    DropdownModule,
    ReactiveFormsModule,
    CommonModule,
    UiLabelPipe
  ],
  templateUrl: './postal-code.component.html',
  styleUrl: './postal-code.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class PostalCodeComponent implements OnDestroy {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private geoService = inject(GeoServiceService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService);
  private fb = inject(FormBuilder);
  private networkService = inject(NetworkService);
  private uiLabelPipe = inject(UiLabelPipe);

  rowData: any[] = [];
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  facilityType = false;
  moduleName = '';
  componentName = '';
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  columnDefs = [];
  showFacilityDialog = false;
  facilityForm: FormGroup;
  areaOptions: any[] = [];
  salesOfficeOptions: any[] = [];
  serviceOfficeOptions: any[] = [];
  pickupBranchOptions: any[] = [];
  deliveryBranchOptions: any[] = [];
  hubOptions: any[] = [];
  selectedPostalCode: any = null;

  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true,
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.geoService.getPostalCode(finalPayload);
  };

  constructor(private route: ActivatedRoute) {
    this.facilityForm = this.fb.group({
      postalCodeId: [null, Validators.required],
      salesOfficeId: [null, Validators.required],
      serviceOfficeId: [null],
      pickupBranchId: [null, Validators.required],
      deliveryBranchId: [null, Validators.required],
      hubId: [null, Validators.required]
    });
  }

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
    this.getData(this.lastPayload);
    this.setToolbarPermissions();
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
    this.facilityType = permissions.includes('write');
  }

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      include: {
        country: { select: { nameCode: true } },
        state: { select: { nameCode: true } },
        city: { select: { name: true } },
        area: {
          include: {
            MST_ADM_GEO_City_ClientWise: true
          }
        }
      },
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra
    };
  }

  getData(payload: any) {
    this.geoService.getPostalCode(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/geo-location/postal-code/postal-code-form'], {
      info: {
        master: 'postalCode',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  viewData(row: any) {
    if (!row) {
      this.geoService.getPostalCode(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/geo-location/postal-code/postal-code-form'], {
      info: {
        master: 'postalCode',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
      }
    });
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.selectRowToEdit', 'Please select a row to edit.')
      );
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.notAllowedToEdit', 'You are not allowed to edit this record.')
      );
      return;
    }
    this.router.navigate(['/master/geo-location/postal-code/postal-code-form'], {
      info: {
        master: 'postalCode',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }

  confirmDelete(item: string | any | any[]): void {
    const idArray: string[] = Array.isArray(item)
      ? item.map((row: any) => row?.id ?? row).filter((id: any) => !!id)
      : typeof item === 'string'
        ? [item]
        : item && typeof item === 'object' && item.id
          ? [item.id]
          : [];

    if (idArray.length === 0) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.selectRowToDelete', 'Please select at least one row to delete.')
      );
      return;
    }

    this.confirmationService.confirm({
      message: this.uiLabelPipe.transform(
        'dialogs.deleteConfirmationMessage',
        `Are you sure you want to delete ${idArray.length} item(s)?`
      ),
      header: this.uiLabelPipe.transform('dialogs.deleteConfirmation', 'Delete Confirmation'),
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.geoService.deletePostalCode(idArray).subscribe({
          next: (res: any) => {
            this.utilityService.showSuccess(res?.data?.message || res?.message);
            this.getData(this.lastPayload);
          },
          error: (err) => {
            this.utilityService.showError(err?.error?.message || err?.message);
          }
        });
      }
    });
  }

  openDialog(row: any): void {
    if (!row) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.selectRowToUpdateFacility', 'Please select a row to update facility type.')
      );
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;
    this.selectedPostalCode = selected;

    this.areaOptions = (selected.area || []).map((area: any) => ({
      label: `${area.name} (${area.code})`,
      value: area.id,
      area
    }));

    this.loadSalesOfficeOptions();
    this.loadServiceOfficeOptions();
    this.loadPickupBranchOptions();
    this.loadDeliveryBranchOptions();
    this.loadHubOptions();

    const selectedArea =
      selected.area?.find((area: any) => area?.MST_ADM_GEO_City_ClientWise?.length) ||
      selected.area?.[0] ||
      null;

    this.applyAreaFacilityValues(selectedArea?.id ?? null);

    this.showFacilityDialog = true;
  }

  onAreaChange(areaId: string | null): void {
    this.applyAreaFacilityValues(areaId);
  }

  private applyAreaFacilityValues(areaId: string | null): void {
    const selectedArea = this.selectedPostalCode?.area?.find((area: any) => area?.id === areaId) || null;
    const clientWiseArea = selectedArea?.MST_ADM_GEO_City_ClientWise?.[0] || {};

    this.facilityForm.patchValue({
      postalCodeId: selectedArea?.id || null,
      salesOfficeId: clientWiseArea.salesOfficeId || this.selectedPostalCode?.salesOfficeId || null,
      serviceOfficeId: clientWiseArea.serviceOfficeId || this.selectedPostalCode?.serviceOfficeId || null,
      pickupBranchId: clientWiseArea.pickupBranchId || this.selectedPostalCode?.pickupBranchId || null,
      deliveryBranchId: clientWiseArea.deliveryBranchId || this.selectedPostalCode?.deliveryBranchId || null,
      hubId: clientWiseArea.hubId || this.selectedPostalCode?.hubId || null
    });
  }

  loadSalesOfficeOptions(): void {
    const payload = { sortBy: 'nameCode', sortOrder: 'asc' };
    this.networkService.getLocation(payload).subscribe((res: any) => {
      this.salesOfficeOptions = (res?.data?.data || []).map((location: any) => ({
        label: location.nameCode,
        value: location.id
      }));
    });
  }

  loadServiceOfficeOptions(): void {
    const payload = { sortBy: 'nameCode', sortOrder: 'asc' };
    this.networkService.getLocation(payload).subscribe((res: any) => {
      this.serviceOfficeOptions = (res?.data?.data || []).map((location: any) => ({
        label: location.nameCode,
        value: location.id
      }));
    });
  }

  loadPickupBranchOptions(): void {
    const payload = { sortBy: 'nameCode', sortOrder: 'asc' };
    this.networkService.getLocation(payload).subscribe((res: any) => {
      this.pickupBranchOptions = (res?.data?.data || []).map((location: any) => ({
        label: location.nameCode,
        value: location.id
      }));
    });
  }

  loadDeliveryBranchOptions(): void {
    const payload = { sortBy: 'nameCode', sortOrder: 'asc' };
    this.networkService.getLocation(payload).subscribe((res: any) => {
      this.deliveryBranchOptions = (res?.data?.data || []).map((location: any) => ({
        label: location.nameCode,
        value: location.id
      }));
    });
  }

  loadHubOptions(): void {
    const payload = { sortBy: 'nameCode', sortOrder: 'asc' };
    this.networkService.getLocation(payload).subscribe((res: any) => {
      this.hubOptions = (res?.data?.data || []).map((location: any) => ({
        label: location.nameCode,
        value: location.id
      }));
    });
  }

  onSalesOfficeTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const payload = { sortBy: 'nameCode', sortOrder: 'asc', ...(searchTerm && { search: { nameCode: searchTerm } }) };
    this.networkService.getLocation(payload).subscribe((res: any) => {
      this.salesOfficeOptions = (res?.data?.data || []).map((location: any) => ({ value: location.id, label: location.nameCode }));
    });
  }

  onServiceOfficeTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const payload = { sortBy: 'nameCode', sortOrder: 'asc', ...(searchTerm && { search: { nameCode: searchTerm } }) };
    this.networkService.getLocation(payload).subscribe((res: any) => {
      this.serviceOfficeOptions = (res?.data?.data || []).map((location: any) => ({ value: location.id, label: location.nameCode }));
    });
  }

  onPickupBranchTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const payload = { sortBy: 'nameCode', sortOrder: 'asc', ...(searchTerm && { search: { nameCode: searchTerm } }) };
    this.networkService.getLocation(payload).subscribe((res: any) => {
      this.pickupBranchOptions = (res?.data?.data || []).map((location: any) => ({ value: location.id, label: location.nameCode }));
    });
  }

  onDeliveryBranchTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const payload = { sortBy: 'nameCode', sortOrder: 'asc', ...(searchTerm && { search: { nameCode: searchTerm } }) };
    this.networkService.getLocation(payload).subscribe((res: any) => {
      this.deliveryBranchOptions = (res?.data?.data || []).map((location: any) => ({ value: location.id, label: location.nameCode }));
    });
  }

  onHubTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const payload = { sortBy: 'nameCode', sortOrder: 'asc', ...(searchTerm && { search: { nameCode: searchTerm } }) };
    this.networkService.getLocation(payload).subscribe((res: any) => {
      this.hubOptions = (res?.data?.data || []).map((location: any) => ({ value: location.id, label: location.nameCode }));
    });
  }

  submitFacilityUpdate(): void {
    if (this.facilityForm.invalid) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.requiredValidation', 'Please fill all required fields.')
      );
      return;
    }

    const formValue = this.facilityForm.value;

    const updatePayload = {
      postalCodeId: formValue.postalCodeId,
      salesOfficeId: formValue.salesOfficeId,
      serviceOfficeId: formValue.serviceOfficeId,
      pickupBranchId: formValue.pickupBranchId,
      deliveryBranchId: formValue.deliveryBranchId,
      hubId: formValue.hubId
    };

    this.geoService.facilityPostalCode(updatePayload).subscribe({
      next: (response: any) => {
        this.utilityService.showSuccess(response?.data?.message || response?.message);
        this.closeFacilityDialog();
        this.getData(this.lastPayload);
      },
      error: (error) => {
        this.utilityService.showError(error?.error?.message);
      }
    });
  }

  closeFacilityDialog(): void {
    this.showFacilityDialog = false;
    this.facilityForm.reset();
    this.selectedPostalCode = null;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
