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
  selector: 'app-suburb',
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
  templateUrl: './suburb.component.html',
  styleUrl: './suburb.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class SuburbComponent implements OnDestroy {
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
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  facilityType = false;
  moduleName = '';
  componentName = '';
  columnDefs = [];
  showFacilityDialog = false;
  facilityForm: FormGroup;
  salesOfficeOptions: any[] = [];
  serviceOfficeOptions: any[] = [];
  pickupBranchOptions: any[] = [];
  deliveryBranchOptions: any[] = [];
  hubOptions: any[] = [];
  selectedSuburb: any = null;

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

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.geoService.getSuburb(finalPayload);
  };

  constructor(private route: ActivatedRoute) {
    this.facilityForm = this.fb.group({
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

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      include: {
        city: { select: { name: true } },
        state: { select: { nameCode: true } },
        country: { select: { nameCode: true } },
        postalCode: { include: { postalCodeArea: { select: { code: true } } } }
      },
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra
    };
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

  getData(payload: any) {
    this.geoService.getSuburb(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/geo-location/Suburb/suburb-form'], {
      info: {
        master: 'suburb',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  async editData(row: any) {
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
    this.geoService.getPostalCode({ page: 1, limit: 10000, include: { area: true } }).subscribe((res: any) => {
      const allAreas = res?.data?.data?.flatMap((pc: any) => pc?.area) || [];
      const codeToIdMap = new Map<string, string>();
      allAreas.forEach((area: any) => {
        if (area?.code && area?.id) codeToIdMap.set(area.code, area.id);
      });
      const processed = {
        ...selected,
        postalCode: Array.isArray(selected.postalCode)
          ? selected.postalCode.map((p: any) => codeToIdMap.get(p?.postalCodeArea?.code)).filter((id: any) => !!id)
          : []
      };
      this.router.navigate(['/master/geo-location/Suburb/suburb-form'], {
        info: {
          master: 'suburb',
          initialValue: processed,
          returnUrl: this.router.url
        }
      });
    });
  }

  viewData(row: any) {
    if (!row) {
      this.geoService.getSuburb(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.notAllowedToEdit', 'You are not allowed to edit this record.')
      );
      return;
    }
    this.geoService.getPostalCode({ page: 1, limit: 10000, include: { area: true } }).subscribe((res: any) => {
      const allAreas = res?.data?.data?.flatMap((pc: any) => pc?.area) || [];
      const codeToIdMap = new Map<string, string>();
      allAreas.forEach((area: any) => {
        if (area?.code && area?.id) codeToIdMap.set(area.code, area.id);
      });
      const processed = {
        ...selected,
        postalCode: Array.isArray(selected.postalCode)
          ? selected.postalCode.map((p: any) => codeToIdMap.get(p?.postalCodeArea?.code)).filter((id: any) => !!id)
          : []
      };
      this.router.navigate(['/master/geo-location/Suburb/suburb-form'], {
        info: {
          master: 'suburb',
          initialValue: processed,
          returnUrl: this.router.url,
          viewOnly: true
        }
      });
    });
  }

  confirmDelete(item: string | any | any[]) {
    const idArray = Array.isArray(item)
      ? item.map((row: any) => row.id || row).filter((id: any) => !!id)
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
        `Are you sure you want to delete ${idArray.length} suburb(s)?`
      ),
      header: this.uiLabelPipe.transform('dialogs.deleteConfirmation', 'Delete Confirmation'),
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.geoService.deleteSuburb(idArray).subscribe({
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
    this.selectedSuburb = selected;

    this.loadSalesOfficeOptions();
    this.loadServiceOfficeOptions();
    this.loadPickupBranchOptions();
    this.loadDeliveryBranchOptions();
    this.loadHubOptions();

    const clientWiseSuburb = this.selectedSuburb.MST_ADM_GEO_City_ClientWise?.[0] || {};

    this.facilityForm.patchValue({
      salesOfficeId: clientWiseSuburb.salesOfficeId || this.selectedSuburb.salesOfficeId || null,
      serviceOfficeId: clientWiseSuburb.serviceOfficeId || this.selectedSuburb.serviceOfficeId || null,
      pickupBranchId: clientWiseSuburb.pickupBranchId || this.selectedSuburb.pickupBranchId || null,
      deliveryBranchId: clientWiseSuburb.deliveryBranchId || this.selectedSuburb.deliveryBranchId || null,
      hubId: clientWiseSuburb.hubId || this.selectedSuburb.hubId || null
    });

    this.showFacilityDialog = true;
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
    const suburbId = this.selectedSuburb.id;

    const updatePayload = {
      suburbId: suburbId,
      salesOfficeId: formValue.salesOfficeId,
      serviceOfficeId: formValue.serviceOfficeId,
      pickupBranchId: formValue.pickupBranchId,
      deliveryBranchId: formValue.deliveryBranchId,
      hubId: formValue.hubId
    };

    this.geoService.facilitySuburb(updatePayload).subscribe({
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
    this.selectedSuburb = null;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}