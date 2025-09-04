import { Component, ViewEncapsulation, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmationService } from 'primeng/api';
import { ConfigService } from '../config.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { take } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';

@Component({
  selector: 'app-service-job-mapping',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './service-job-mapping.component.html',
  styleUrls: ['./service-job-mapping.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class ServiceJobMappingComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private configService = inject(ConfigService);
  private formEvents = inject(MasterFormEventsService);
  private configFieldService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private route = inject(ActivatedRoute);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';
  columnDefs = [];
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

  exportFn = (payload: any) => this.configService.getServiceJobMapping(payload);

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

    this.formEvents.formSubmit$.subscribe(event => {
      console.log('Form submit event received:', event.master, event.value);
      if (event.master === 'serviceJobMap' || event.master === 'service-job-map') {
        this.handleFormSubmit(event.value, event.id);
      } else {
        console.warn('Ignored form submit event for master:', event.master);
      }
    });

    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'service-job-map') {
        this.handleFormCancel();
      }
    });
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
  }

  getData(payload: any) {
    const apiPayload = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { serviceName: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {}),
      include: {
        service: true
      }
    };

    this.configService.getServiceJobMapping(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/config/servicejobmap/servicejobmapservice-form'], {
      info: {
        master: 'service-job-map',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/config/service-job-map/form'], {
      info: {
        master: 'service-job-map',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }

  confirmDelete(ids: string | string[]) {
    const idArray = Array.isArray(ids) ? ids : [ids];
    if (idArray.length === 0) {
      this.utilityService.openSnackBar('Please select at least one mapping to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} mapping(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.configService.deleteServiceJobMapping(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('Mapping(s) deleted successfully.');
          },
          error: () => {
            this.utilityService.openSnackBar('Error deleting mapping(s).');
          }
        });
      }
    });
  }
  handleFormSubmit(value: any, id: any) {
    console.log('handleFormSubmit called');
    console.log('Received form value:', value);
    console.log('Received ID:', id);

    if (!value.serviceJobMap || !Array.isArray(value.serviceJobMap)) {
      console.error('Invalid serviceJobMap data:', value.serviceJobMap);
      this.utilityService.openSnackBar('Invalid form data structure');
      return;
    }

    const firstItem = value.serviceJobMap[0];

    if (!firstItem) {
      console.error('No items found in serviceJobMap');
      this.utilityService.openSnackBar('No service-job mapping data found');
      return;
    }

    console.log(`Processing first serviceJobMap item:`, firstItem);

    let jobIdsArray: any[] = [];

    if (Array.isArray(firstItem.jobIds)) {
      jobIdsArray = firstItem.jobIds.map((job: any) => {
        if (typeof job === 'object' && job !== null) {
          const extractedId = job.id ?? job.jobId ?? job.value ?? job;
          console.log(`Extracted job ID from object:`, extractedId);
          return extractedId;
        }
        console.log(`Job ID is primitive:`, job);
        return job;
      });
    } else if (firstItem.jobIds) {
      if (typeof firstItem.jobIds === 'object' && firstItem.jobIds !== null) {
        const singleId = firstItem.jobIds.id ?? firstItem.jobIds.jobId ?? firstItem.jobIds.value ?? firstItem.jobIds;
        console.log(`Single jobIds object extracted ID:`, singleId);
        jobIdsArray = [singleId];
      } else {
        console.log(`Single jobIds primitive value:`, firstItem.jobIds);
        jobIdsArray = [firstItem.jobIds];
      }
    } else {
      console.warn(`No jobIds found in first item`, firstItem);
    }

    const payload = {
      serviceId: firstItem.serviceNameId, // renamed to serviceId
      jobIds: jobIdsArray
    };

    console.log('✅ Final Payload:', payload);

    if (id) {
      console.log('Updating existing mapping with ID:', id);
      this.configService.updateServiceJobMapping(id, payload).subscribe({
        next: (response) => {
          console.log('Update API response:', response);
          this.utilityService.openSnackBar('Data Updated Successfully');
          this.router.navigate(['/master/config/service-job-map']);
        },
        error: (err) => {
          console.error('Update API error:', err);
          this.utilityService.openSnackBar(err?.error?.message || 'Error updating service job mapping');
        }
      });
    } else {
      console.log('Creating new mapping with payload:', payload);
      this.configService.addServiceJobMapping(payload).subscribe({
        next: (response) => {
          console.log('Create API response:', response);
          this.utilityService.openSnackBar('Data Created Successfully');
          this.router.navigate(['/master/config/service-job-map']);
        },
        error: (err) => {
          console.error('Create API error:', err);
          this.utilityService.openSnackBar(err?.error?.message || 'Error creating service job mapping');
        }
      });
    }
  }



  handleFormCancel() {
    this.router.navigate(['/master/config/service-job-map']);
  }
}
