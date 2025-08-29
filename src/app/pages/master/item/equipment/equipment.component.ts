import { Component, ViewEncapsulation, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterService } from '../../master.service';
import { ItemService } from '../item.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { take } from 'rxjs';

@Component({
  selector: 'app-equipment',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './equipment.component.html',
  styleUrl: './equipment.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class EquipmentComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private itemService = inject(ItemService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);
  private roleManagementService = inject(RoleManagementService);

  rowData: any[] = [];
  totalItems: number = 0;
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };
  columnDefs = [];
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
  exportFn = (payload: any) => this.itemService.getEquipment(payload);
  constructor(private route: ActivatedRoute) { }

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
    this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
      if (event.master === 'equipment') {
        this.handleFormSubmit(event?.value, event?.id);
      }
    })
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'equipment') {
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
    };
    this.itemService.getEquipment(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/item/equipment/equipment-form'], {
      info: {
        master: 'equipment',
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
    this.router.navigate(['/master/item/equipment/equipment-form'], {
      info: {
        master: 'equipment',
        initialValue: selected,
        returnUrl: this.router.url
      }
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
      this.utilityService.openSnackBar('Please select at least one equipment to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} equipment(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.itemService.deleteEquipment(idArray).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Equipment(s) deleted successfully');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            this.utilityService.openSnackBar(err?.error?.message || 'Error deleting job(s)');
          }
        });
      },
    });
  }

  handleFormSubmit(value: any, id: any) {
    const payload = {
      ...value
    };

    if (id) {
      this.itemService.updateEquipment(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully');
          this.router.navigate(['/master/item/equipment']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err?.error?.message);
        }
      });
    } else {
      this.itemService.addEquipment(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully');
          this.router.navigate(['/master/item/equipment']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err?.error?.message);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/item/equipment']);
  }


}