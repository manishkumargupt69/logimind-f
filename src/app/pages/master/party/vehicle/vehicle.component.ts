import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { PartyService } from '../party.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterService } from '../../master.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject, takeUntil } from 'rxjs';
import { CommonFunctionService } from '@/shared/services/common-function.service';

@Component({
  selector: 'app-vehicle',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './vehicle.component.html',
  styleUrl: './vehicle.component.scss',
  encapsulation: ViewEncapsulation.None
})

export class VehicleComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private partyService = inject(PartyService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);
  private roleManagementService = inject(RoleManagementService)
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService)

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 15, search: '', sortBy: '', sortOrder: '' };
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
    minWidth: 150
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
    return this.partyService.getVehicle(finalPayload);
  };

  // buildPayload(extra = {}) {
  //   return {
  //     page: this.lastPayload.page,
  //     limit: this.lastPayload.limit,
  //     ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
  //     sortBy:  'createdAt',
  //     sortOrder: this.lastPayload.sortOrder || 'desc',
  //     ...extra,
  //     include: {
  //       vehicleStatus: { select: { codeValue: true } },
  //       vehicleType: { select: { vehicleType: true } },
  //       segment: { select: { codeValue: true } },
  //       fleetTraffic: { select: { fleetTrafficName: true } },
  //       ownershipType: { select: { codeValue: true } },
  //       gpsDevices: {
  //         include: {
  //           vendor: { select: { nameCode: true } }
  //         }
  //       },
  //       insurances: {
  //         include: {
  //           insuranceVendor: { select: { nameCode: true } },
  //           claimStatus: { select: { codeValue: true } },
  //           insuranceType: { select: { codeValue: true } }
  //         }
  //       },
  //       ownershipHistories: true,
  //       preferredCustomers: {
  //         include: {
  //           customer: { select: { nameCode: true } }
  //         }
  //       }
  //     }
  //   };
  // }
  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...extra,
      include: {
        vehicleStatus: { select: { codeValue: true } },
        vehicleType: { select: { vehicleType: true } },
        segment: { select: { codeValue: true } },
        fleetTraffic: { select: { fleetTrafficName: true } },
        ownershipType: { select: { codeValue: true } },
        gpsDevices: {
          include: {
            vendor: { select: { nameCode: true } }
          }
        },
        insurances: {
          include: {
            insuranceVendor: { select: { nameCode: true } },
            claimStatus: { select: { codeValue: true } },
            insuranceType: { select: { codeValue: true } }
          }
        },
        ownershipHistories: true,
        preferredCustomers: {
          include: {
            customer: { select: { nameCode: true } }
          }
        }
      }
    };
  }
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
    this.partyService.getVehicle(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/party/vehicle/vehicle-form'], {
      info: {
        master: 'vehicle',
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
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.openSnackBar('You are not allowed to edit this record.');
      return;
    }
    this.router.navigate(['/master/party/vehicle/vehicle-form'], {
      info: {
        master: 'vehicle',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }
  viewData(row: any) {
    if (!row) {
      this.partyService.getVehicle(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/party/vehicle/vehicle-form'], {
      info: {
        master: 'vehicle',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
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
      this.utilityService.openSnackBar('Please select at least one vehicle to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} vehicle(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.partyService.deleteVehicle(idArray).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Vehicle(s) deleted successfully');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            this.utilityService.openSnackBar(err.error.message);
          }
        });
      },
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
