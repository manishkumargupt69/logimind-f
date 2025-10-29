import { Component, inject, OnInit } from '@angular/core';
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

@Component({
  selector: 'app-service-master-form',
  standalone: true,
  imports: [CommonModule, DialogModule, DropdownModule, TableModule, ButtonModule, InputTextModule, FormsModule, ConfirmDialogModule],
  templateUrl: './service-master-form.component.html',
  styleUrl: './service-master-form.component.scss'
})
export class ServiceMasterFormComponent implements OnInit {
  private commonFunctionService = inject(CommonFunctionService);
  // Typeahead handler for the service dropdown
  onServiceDropdownTypeahead(event: any) {
    console.log('Typeahead event:', event);
    const searchTerm = event?.filter ?? '';
    const endpoint = environment.baseUrl + 'service/search-service';
    // Filter on the nested property for codeValue
    const filterKey = 'serviceName.codeValue';
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, filterKey).subscribe((response: any) => {
      this.optionsMap['serviceId'] = (response?.data?.data || []).map((s: any) => ({
        id: s.id,
        serviceName: s.serviceName,
        SubService: s.SubService || []
      }));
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
  private utilityService = inject(UtilityService);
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
    // Prefill form if data is passed via router state
    const formData = this.navigationDataService.getData();
    console.log('[ServiceMasterForm] Received formData from NavigationDataService:', formData);
    if (formData) {
      this.model = { ...this.model, ...formData };
      // Set the dropdown selection if serviceMasterId is present
      if (formData.serviceMasterId) {
        this.model.serviceId = formData.serviceMasterId;
        console.log('[ServiceMasterForm] serviceId set from serviceMasterId:', this.model.serviceId);
        // Do NOT call onServiceChange here; call it after options are loaded
      }
      console.log('[ServiceMasterForm] Model after merging formData:', this.model);
      // If subServices is present in formData, use it
      if (formData.subServices) {
        this.selectedServiceSubServices = formData.subServices.map((s: any) => ({ ...s }));
        console.log('[ServiceMasterForm] selectedServiceSubServices set from formData:', this.selectedServiceSubServices);
      }
    } else {
      console.log('[ServiceMasterForm] No formData found in NavigationDataService.');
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
    const url = environment.baseUrl + 'service/search-service';
    const payload = { include: { serviceName: true, SubService: true } };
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
      if (!last.name || !last.description) {
        this.utilityService.openSnackBar('Please fill all fields in the current row before adding a new one.');
        return;
      }
    }
    this.selectedServiceSubServices.push({ name: '', description: '', editing: true });
    this.editingSubService = this.selectedServiceSubServices[this.selectedServiceSubServices.length - 1];
  }

  editSubServiceRow(sub: any) {
    sub.editing = true;
    this.editingSubService = sub;
  }

  saveSubServiceEdit(sub: any) {
    if (!sub.name || sub.name.trim() === '') {
      this.utilityService.openSnackBar('Please enter a name for the subservice.');
      return;
    }
    if (!sub.id) {
      // New subservice, call API
      const url = environment.baseUrl + 'subService/add-subService';
      const payload = {
        name: sub.name,
        description: sub.description,
        serviceMasterId: this.model.serviceId
      };
      this.http.post(url, payload).subscribe((response: any) => {
        if (response?.data?.id) {
          sub.id = response.data.id;
        }
        sub.editing = false;
        this.editingSubService = null;
        this.utilityService.openSnackBar('Subservice added successfully');
      });
    } else {
      // Existing subservice, call update API
      const url = environment.baseUrl + `subService/update-subService/${sub.id}`;
      const payload = {
        name: sub.name,
        description: sub.description,
        serviceMasterId: this.model.serviceId
      };
      this.http.put(url, payload).subscribe(() => {
        sub.editing = false;
        this.editingSubService = null;
        this.utilityService.openSnackBar('Subservice updated successfully');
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
      const url = environment.baseUrl + `subService/delete-subService/${sub.id}`;
      this.http.delete(url).subscribe(() => {
        this.selectedServiceSubServices = this.selectedServiceSubServices.filter(s => s !== sub);
        updateTabularFromField();
        this.loadServiceOptions();
        this.utilityService.openSnackBar('Subservice deleted successfully');
      });
    } else {
      this.selectedServiceSubServices = this.selectedServiceSubServices.filter(s => s !== sub);
      updateTabularFromField();
      this.utilityService.openSnackBar('Subservice deleted successfully');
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
    const url = environment.baseUrl + 'quick/search-generalCode';
    const payload = { filters: { codeType: 'ServiceName' } };
    this.http.post(url, payload).subscribe((response: any) => {
      this.quickCodeOptions = response?.data?.data || [];
    });
  }

  saveNewService() {
    const url = environment.baseUrl + 'service/add-service';
    const payload = {
      serviceNameId: this.selectedQuickCode,
      description: this.newServiceDescription
    };
    this.http.post(url, payload).subscribe({
      next: () => {
        this.closeAddServiceDialog();
        this.errorMessage = '';
        this.utilityService.openSnackBar('service added successfully ');
        this.loadServiceOptions(); // Reload the service options so the new service appears
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to add service.';
      }
    });
  }
}