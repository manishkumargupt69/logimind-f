import { Component, ViewEncapsulation, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { NetworkService } from '../network.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ItemService } from '../../item/item.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { Subscription } from 'rxjs';
import { MasterService } from '../../master.service';
import { RoleManagementService } from '@/shared/services/role-management.service';

@Component({
  selector: 'app-location',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './location.component.html',
  styleUrl: './location.component.scss'
})
export class LocationComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private itemService = inject(ItemService);
  private NetworkService = inject(NetworkService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);
  private roleManagementService = inject(RoleManagementService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '' };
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
    minWidth: 150
  };
  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };
  exportFn = (payload: any) => this.itemService.getArticle(payload);
  constructor(private route: ActivatedRoute){}
  ngOnInit(): void {
    // First try to get from query params
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        // Store in session storage for persistence
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        // If no query params, try to get from session storage
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
    });
    this.getData(this.lastPayload);
    this.setToolbarPermissions();

    this.formEvents.formSubmit$.subscribe((event: any) => {
      if (event.master === 'location') {
        this.handleFormSubmit(event.value, event?.id);
      }
    });

    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'location') {
        this.handleFormCancel();
      }
    });
  }
  onTablePayload(payload: any) {
    this.lastPayload = payload;
    this.getData(payload);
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
        branchStatus: { select: { codeValue: true } },
        branchType: { select: { codeValue: true } },
        postalCode: { select: { code: true } },
        state: { select: { name: true } },
        city: { select: { name: true } },
        user: { select: { name: true}}
      }
    };

    this.NetworkService.getLocation(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  addData() {
    this.router.navigate(['master/network/location/location-form'], {
      info: {
        master: 'location',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return
    }
    // Before navigating, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;
    console.log(selected, 'row');
    this.router.navigate(['master/network/location/location-form'], {
      info: {
        master: 'location',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }

  confirmDelete(ids: string | string[]) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.openSnackBar('Please select at least one location to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} location(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.NetworkService.deleteLocation(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('Location(s) deleted successfully.');
          },
          error: (err) => {
            console.error('Delete API error:', err);
            this.utilityService.openSnackBar('Error deleting location(s).');
          }
        });
      }
    });

  }
  handleFormSubmit(value: any, id: any) {
    // Remove keys with null or undefined values
    const payload = Object.fromEntries(
      Object.entries(value).filter(([_, v]) => v !== null && v !== undefined)
    );

    console.log(payload, 'payload');

    if (id) {
      // Update
      this.NetworkService.updateLocation(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully.');
          this.router.navigate(['master/network/location']);
        }, error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        },
      });
    } else {
      // Add
      this.NetworkService.addLocation(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully.');
          this.router.navigate(['master/network/location']);
        }, error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        },
      });
    }
  }


  handleFormCancel() {
    this.router.navigate(['master/network/location']);
  }


}
