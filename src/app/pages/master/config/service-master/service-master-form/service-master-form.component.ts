
import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { ConfigService } from '../../config.service';

@Component({
  selector: 'app-service-master-form',
  standalone: true,
  imports: [CommonModule, DialogModule, DropdownModule, TableModule, ButtonModule, InputTextModule, FormsModule],
  templateUrl: './service-master-form.component.html',
  styleUrl: './service-master-form.component.scss'
})
export class ServiceMasterFormComponent implements OnInit {
  private configService = inject(ConfigService);
  services: any[] = [];
  selectedService: any = null;
  subServices: any[] = [];
  showAddServiceDialog = false;
  newService = { name: '', description: '' };
  subServiceCols = [
    { field: 'name', header: 'Sub Service Name' },
    { field: 'description', header: 'Description' },
    { field: 'actions', header: 'Actions' }
  ];
  editingRow: any = null;

  ngOnInit(): void {
    this.loadServices();
  }

  loadServices() {
    this.configService.getService({ page: 1, limit: 100 }).subscribe((response: any) => {
      this.services = response?.data?.data || [];
    });
  }

  onServiceChange() {
    // Load sub-services for selected service from API if available
    if (!this.selectedService?.id) {
      this.subServices = [];
      return;
    }
    // Example: Replace with actual API call for sub-services
    // this.configServicee.getSubServices({ serviceId: this.selectedService.id }).subscribe((response: any) => {
    //   this.subServices = response?.data?.data || [];
    // });
  }

  addSubService() {
    this.subServices.push({ id: Date.now(), name: '', description: '', editing: true });
    this.editingRow = this.subServices[this.subServices.length - 1];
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
    this.subServices = this.subServices.filter(s => s !== row);
  }

  openAddServiceDialog() {
    this.showAddServiceDialog = true;
    this.newService = { name: '', description: '' };
  }

  saveNewService() {
    if (this.newService.name) {
      // Example: Replace with actual API call to add service
      this.configService.addService(this.newService).subscribe(() => {
        this.loadServices();
        this.showAddServiceDialog = false;
      });
    }
  }

  cancelAddService() {
    this.showAddServiceDialog = false;
  }
}

