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

@Component({
  selector: 'app-service-master-form',
  standalone: true,
  imports: [CommonModule, DialogModule, DropdownModule, TableModule, ButtonModule, InputTextModule, FormsModule],
  templateUrl: './service-master-form.component.html',
  styleUrl: './service-master-form.component.scss'
}) export class ServiceMasterFormComponent implements OnInit {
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
    this.loadServiceOptions();
    if (!this.model.subServices || this.model.subServices.length === 0) {
      this.model.subServices = [this.getEmptySubServiceRow()];
    }
  }

  loadServiceOptions() {
    // Use real API base URL from environment
    const url = environment.baseUrl + 'service/search-service';
    const payload = { page: 1, limit: 100, include: { serviceName: true } };
    this.http.post(url, payload).subscribe((response: any) => {
      this.optionsMap['serviceId'] = (response?.data?.data || []).map((s: any) => ({
        id: s.id,
        serviceName: s.serviceName
      }));
      this.loading = false;
    });
  }

  onServiceChange() {
    // TODO: Load sub-services for selected service from API
    // Example: this.loadSubServices(this.model.serviceId);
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
      serviceName: this.selectedQuickCode,
      description: this.newServiceDescription
    };
    this.http.post(url, payload).subscribe(() => {
      this.closeAddServiceDialog();
      // Optionally reload service options or show a success message
    });
  }
}