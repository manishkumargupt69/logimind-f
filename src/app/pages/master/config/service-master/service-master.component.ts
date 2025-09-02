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
import { Select } from 'primeng/select';

@Component({
  selector: 'app-service-master',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './service-master.component.html',
  styleUrl: './service-master.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ServiceMasterComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private configService = inject(ConfigService);
  private formEvents = inject(MasterFormEventsService);
  private fieldConfigService = inject(MasterFieldConfigService);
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
  columnDefs = []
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

  exportFn = (payload: any) => this.configService.getService(payload); // <-- assumes a getService API method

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
      if (event.master === 'service') {
        this.handleFormSubmit(event?.value, event?.id);
      }
    });

    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'service') {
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
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {}),
      include: {
        serviceName: { Select: { codeValue: true } }
      }
    };

    this.configService.getService(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  addData() {
    this.router.navigate(['/master/config/service/service-form'], {
      info: {
        master: 'service',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/config/service/service-form'], {
      info: {
        master: 'service',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }

  confirmDelete(ids: string | string[]) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.openSnackBar('Please select at least one service to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} service(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.configService.deleteService(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('Service(s) deleted successfully.');
          },
          error: () => {
            this.utilityService.openSnackBar('Error deleting service(s).');
          }
        });
      },
    });
  }

  handleFormSubmit(value: any, id: any) {
    const payload = { ...value };

    if (id) {
      this.configService.updateService(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data updated successfully');
          this.router.navigate(['/master/config/service']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err?.error?.message);
        }
      });
    } else {
      this.configService.addService(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data created successfully');
          this.router.navigate(['/master/config/service']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err?.error?.message);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/config/service']);
  }
}
