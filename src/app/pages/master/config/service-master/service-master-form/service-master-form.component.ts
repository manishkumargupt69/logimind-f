
import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { ConfigService } from '../../config.service';
import { environment } from 'src/environment/environment';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { Router } from '@angular/router';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { NavigationDataService } from '@/shared/services/navigation-data.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { primeNgModules } from '@/importPrimeNg';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { ITEM_ENDPOINTS } from '@/apiEndPoint';

@Component({
  selector: 'app-service-master-form',
  standalone: true,
  imports: [CommonModule, DialogModule, DropdownModule, TableModule, ButtonModule, InputTextModule, FormsModule, ConfirmDialogModule, primeNgModules, LazyDropdownComponent],
  templateUrl: './service-master-form.component.html',
  styleUrl: './service-master-form.component.scss'
})
export class ServiceMasterFormComponent implements OnInit {
  public isEditMode = false;
  viewOnly = false;
  subServiceNameOptions: any[] = [];
  readonly subServiceNameEndpoint = ITEM_ENDPOINTS.GET_ALL;
  readonly subServiceNamePayload = { filters: { goodsService: { codeValue: 'Services' } },select:{nameCode: true, id:true, description:true},sortBy: 'nameCode', sortOrder: 'asc' };

  constructor(private cdr: ChangeDetectorRef, private utilityService: UtilityService) {}

  private commonFunctionService = inject(CommonFunctionService);
  // Centralized API endpoints
  endpoints = {
    searchService: 'service/search-service',
    searchItems: 'item/search-item',
    quickCode: 'quick/search-generalCode',
    addSubService: 'subService/add-subService',
    updateSubService: 'subService/update-subService',
    deleteSubService: 'subService/delete-subService',
    addService: 'service/add-service',
  };
  // Typeahead handler for the service dropdown
  onServiceDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = environment.baseUrls.api + this.endpoints.searchService;
    // Add sortBy and sortOrder for dropdown
    const filterKey = 'nameCode';
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      filterKey,
      { sortBy: 'nameCode', filters:{id:this.model.serviceId}, sortOrder: 'asc', include: { serviceName: true, SubService: true } }
    ).subscribe((response: any) => {
      this.optionsMap['serviceId'] = (response?.data?.data || []).map((s: any) => ({
        id: s.id,
        serviceName: s.serviceName,
        SubService: s.SubService || []
      }));
    });
  }

  onQuickCodeDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = environment.baseUrls.api + this.endpoints.quickCode;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'ServiceName' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((response: any) => {
      this.quickCodeOptions = response?.data?.data || [];
    });
  }
  isMobile = false;
  showDeleteDialog: boolean = false;
  deleteTarget: any = null;

  confirmDeleteSubServiceRow(sub: any): void {
    this.deleteTarget = sub;
    this.showDeleteDialog = true;
  }

  handleDeleteConfirmed(): void {
    if (this.deleteTarget) {
      this.deleteSubServiceRow(this.deleteTarget);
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

  goBack() {
    this.router.navigate(['/master/config/service']);
  }
  errorMessage: string = '';
  selectedServiceSubServices: any[] = [];
  editingSubService: any = null;
  private http = inject(HttpClient);

  fields: any[] = [
    { name: 'serviceId', label: 'Service', config: { type: 'select', validations: { required: true }, optionLabel: 'serviceName', optionValue: 'id' }, placeholder: 'Select service' },
    {
      name: 'subServices',
      label: 'Sub Services',
      config: {
        type: 'tabular',
        tabular: {
          columns: [
            { name: 'subServiceName', label: 'Sub Service Name', type: 'text', placeholder: 'Enter sub service name', validations: { required: true } },
            { name: 'description', label: 'Description', type: 'text', placeholder: 'Enter description' }
          ]
        }
      }
    }
  ];

  optionsMap: { [key: string]: any[] } = {
    serviceId: [],
    subServices: []
  };
  model: any = { serviceId: '', subServices: [] };
  loading = true;
  editingRow: any = null;
  showAddServiceDialog = false;
  quickCodeOptions: any[] = [];
  selectedQuickCode: any = null;
  newServiceDescription: string = '';

  ngOnInit(): void {
    // Detect viewOnly mode from navigation state
    // this.loadSubServiceOptions();
    const nav = window.history.state;
    if (nav && nav.viewOnly) {
      this.viewOnly = true;
    }
    // Prefill form if data is passed via router state
    const formData = this.navigationDataService.getData()|| nav?.row?.SubService?.[0] || {serviceMasterId: nav?.row?.id};
    if (formData) {
      this.model = { ...this.model, ...formData };
      // Set the dropdown selection if serviceMasterId is present
      if (formData.serviceMasterId) {
        this.model.serviceId = formData.serviceMasterId;
        this.model.serviceNameId= nav?.row?.serviceNameId;
        this.isEditMode = true;
      }
      // If subServices is present in formData, use it
      if (formData.subServices) {
        this.selectedServiceSubServices = formData.subServices.map((s: any) => ({ ...s }));
      }
    }
    this.checkMobile();
    window.addEventListener('resize', this.checkMobile.bind(this));
    this.loadServiceOptions();
    if (!this.model.subServices || this.model.subServices.length === 0) {
      this.model.subServices = [this.getEmptySubServiceRow()];
    }
  }

  checkMobile() {
    this.isMobile = window.innerWidth <= 768;
  }

  loadServiceOptions() {
    // Use real API base URL from environment
    const url = environment.baseUrls.api + this.endpoints.searchService;
    const payload = {filters:{id:this.model.serviceId}, include: { serviceName: true, SubService: true }, sortBy: 'nameCode', sortOrder: 'asc' };
    this.http.post(url, payload).subscribe((response: any) => {
      this.optionsMap['serviceId'] = (response?.data?.data || []).map((s: any) => ({
        id: s.id,
        serviceName: s.serviceName,
        SubService: s.SubService || []
      }));
      this.loading = false;
      // After loading options, if serviceId is set, load sub services
      if (this.model.serviceId) {
        this.onServiceChange();
      }
    });
  }

  loadSubServiceOptions() {
    const payload = { filters: { goodsService:{codeValue: 'Services'} }, select:{nameCode: true, id:true, description:true}, sortBy: 'nameCode', sortOrder: 'asc' };
        this.http.post(`${environment.baseUrls.api}${this.endpoints.searchItems}`, payload).subscribe((res: any) => {
            const arr = res?.data?.data || [];
            this.subServiceNameOptions = arr.map((s: any) => ({
                id: s.id,
                codeValue: s.nameCode,
                description: s.description
            }));
        });
  }

  onServiceChange() {
    // Find selected service and set its subservices
    const selected = this.optionsMap['serviceId'].find((s: any) => s.id === this.model.serviceId);
    // If API response includes SubService array, set it
    if (selected && selected.SubService) {
      this.selectedServiceSubServices = selected.SubService.map((sub: any) => ({ ...sub }));
    } else {
      this.selectedServiceSubServices = [];
    }
    this.editingSubService = null;
  }

  addNewSubServiceRow() {
    // Validation: Only add new row if previous row is filled
    if (this.selectedServiceSubServices.length > 0) {
      const last = this.selectedServiceSubServices[this.selectedServiceSubServices.length - 1];
      if (!last.subServiceNameId) {
        this.utilityService.showWarn('Please fill all fields in the current row before adding a new one.');
        return;
      }
    }
    this.selectedServiceSubServices.push({ subServiceNameId: '', name:'', description: '', editing: true });
    this.editingSubService = this.selectedServiceSubServices[this.selectedServiceSubServices.length - 1];
  }

  onSubServiceNameOptionSelect(sub: any, option: any) {
    const selectedId = option?.id;
    // sub service cannot be same as parent service
    if (this.model.serviceNameId === selectedId) {
      this.utilityService.showWarn('Service and subservice cannot be the same.');
      setTimeout(() => {
        sub.subServiceNameId = '';
        sub.name = '';
        sub.description = '';
        this.cdr.detectChanges();
      }, 1);
      return;
    }
    // Check for duplicate
    const isDuplicate = this.selectedServiceSubServices.some(
      (s: any) => s !== sub && s.subServiceNameId && s.subServiceNameId === selectedId
    );
    if (isDuplicate) {
      this.utilityService.showWarn('Duplicate subservice not allowed.');
      setTimeout(() => {
        sub.subServiceNameId = '';
        sub.name = '';
        sub.description = '';
        this.cdr.detectChanges();
      }, 1);
      return;
    }
    sub.name = option?.nameCode || '';
    sub.description = option?.description || '';
    this.cdr.detectChanges();
  }

  onSubServiceNameChange(sub: any) {
    //check model.serviceId and subServiceNameId cant be same 
    if (this.model.serviceNameId === sub.subServiceNameId) {
      this.utilityService.showWarn('Service and subservice cannot be the same.');
      setTimeout(() => {
        sub.subServiceNameId = '';
        sub.name = '';
        sub.description = '';
        this.cdr.detectChanges();
      }, 1);
      return;
    }
    // Check for duplicate in other rows
    const isDuplicate = this.selectedServiceSubServices.some((s: any) => s !== sub && s.subServiceNameId && s.subServiceNameId === sub.subServiceNameId);
    if (isDuplicate) {
      this.utilityService.showWarn('Duplicate subservice not allowed.');
      setTimeout(() => {
        sub.subServiceNameId = '';
        sub.name = '';
        sub.description = '';
        this.cdr.detectChanges();
      }, 1);
      return;
    }else{
      //set description based on subServiceNameId
      const found = this.subServiceNameOptions.find((s: any) => s.id === sub.subServiceNameId);
      if(found){
        sub.description = found.description || '';
        sub.name = found.codeValue || '';
        this.cdr.detectChanges();
      }else{
        setTimeout(() => {
        sub.name = '';
        sub.description = '';
        this.cdr.detectChanges();
      }, 1);
      }
    }
  }

  editSubServiceRow(sub: any) {
    sub.editing = true;
    this.editingSubService = sub;
  }

  saveSubServiceEdit(sub: any) {
    if (!sub.subServiceNameId) {
      this.utilityService.showWarn('Please Select subservice.');
      return;
    }
    // Check for duplicate in other rows
    const nameToCheck = sub.subServiceNameId;
    const isDuplicate = this.selectedServiceSubServices.some((s: any) => s !== sub && s.subServiceNameId && s.subServiceNameId === nameToCheck);
    if (isDuplicate) {
      this.utilityService.showWarn('Duplicate subservice not allowed.');
      return;
    }
    if (!sub.id) {
      // New subservice, call API
      const url = environment.baseUrls.api + this.endpoints.addSubService;
      const payload = {
        subServiceNameId: sub.subServiceNameId,
        description: sub.description,
        name: sub.name,
        serviceMasterId: this.model.serviceId
      };
      this.http.post(url, payload).subscribe((response: any) => {
        if (response?.data?.id) {
          sub.id = response.data.id;
        }
        sub.editing = false;
        this.editingSubService = null;
        this.utilityService.showSuccess('Subservice added successfully');
      });
    } else {
      // Existing subservice, call update API
      const url = environment.baseUrls.api + `${this.endpoints.updateSubService}/${sub.id}`;
      const payload = {
        subServiceNameId: sub.subServiceNameId,
        description: sub.description,
        name: sub.name,
        serviceMasterId: this.model.serviceId
      };
      this.http.put(url, payload).subscribe(() => {
        sub.editing = false;
        this.editingSubService = null;
        this.utilityService.showSuccess('Subservice updated successfully');
      });
    }
  }

  cancelSubServiceEdit(sub: any) {
    if (!sub.id) {
      // Remove if it's a new row
      this.selectedServiceSubServices = this.selectedServiceSubServices.filter(s => s !== sub);
    } else {
      sub.editing = false;
    }
    this.editingSubService = null;
    // Also remove unsaved row from model.subServices if present
    if (this.model?.subServices) {
      this.model.subServices = this.model.subServices.filter((s: any) => s !== sub || s.id);
    }
  }

  deleteSubServiceRow(sub: any) {
    const updateTabularFromField = () => {
      if (this.selectedServiceSubServices.length > 0) {
        const lastTo = this.selectedServiceSubServices[this.selectedServiceSubServices.length - 1].to || '';
        this.selectedServiceSubServices = this.selectedServiceSubServices.map(row => ({ ...row, from: lastTo }));
      }
    };
    if (sub.id) {
      const url = environment.baseUrls.api + `${this.endpoints.deleteSubService}/${sub.id}`;
      this.http.delete(url).subscribe(() => {
        this.selectedServiceSubServices = this.selectedServiceSubServices.filter(s => s !== sub);
        updateTabularFromField();
        this.loadServiceOptions();
      });
    } else {
      this.selectedServiceSubServices = this.selectedServiceSubServices.filter(s => s !== sub);
      updateTabularFromField();
    }
  }

  getEmptySubServiceRow(): any {
    return { subServiceName: '', description: '', editing: true };
  }

  addSubService() {
    this.model.subServices.push(this.getEmptySubServiceRow());
    this.editingRow = this.model.subServices[this.model.subServices.length - 1];
  }

  editSubService(row: any) {
    row.editing = true;
    this.editingRow = row;
  }

  saveSubService(row: any) {
    row.editing = false;
    this.editingRow = null;
  }

  deleteSubService(row: any) {
    this.model.subServices = this.model.subServices.filter((s: any) => s !== row);
  }

  onCancel() {
    // TODO: Emit close event to parent
  }

  onSubmit() {
    // TODO: Implement submit logic with direct HTTP call
  }

  openAddServiceDialog() {
    this.showAddServiceDialog = true;
    this.loadQuickCodeOptions();
  }

  closeAddServiceDialog() {
    this.showAddServiceDialog = false;
    this.errorMessage = '';
    this.selectedQuickCode = null;
    this.newServiceDescription = '';
  }

  loadQuickCodeOptions() {
    const url = environment.baseUrls.api + this.endpoints.quickCode;
    const payload = { filters: { codeType: 'ServiceName' }, sortBy: 'codeValue', sortOrder: 'asc' };
    this.http.post(url, payload).subscribe((response: any) => {
      this.quickCodeOptions = response?.data?.data || [];
    });
  }

  saveNewService() {
    const url = environment.baseUrls.api + this.endpoints.addService;
    const payload = {
      serviceNameId: this.selectedQuickCode,
      description: this.newServiceDescription
    };
    this.http.post(url, payload).subscribe({
      next: () => {
        this.closeAddServiceDialog();
        this.errorMessage = '';
        this.utilityService.showSuccess('service added successfully ');
        this.loadServiceOptions(); // Reload the service options so the new service appears
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to add service.';
      }
    });
  }
}
