import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { PartyService } from '../party.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterService } from '../../master.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject } from 'rxjs';

@Component({
  selector: 'app-customer-contract',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './customer-contract.component.html',
  styleUrl: './customer-contract.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class CustomerContractComponent implements OnDestroy {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private partyService = inject(PartyService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();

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
  exportFn = (payload: any) => this.partyService.getContract(payload);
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
    let apiPayload : any = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : { sortBy: 'createdAt' }),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : { sortOrder: 'desc' }),
      ...(payload.filters ? { filters: payload.filters } : {}),
      include: {
        attachments: true,
        customer: { select: { nameCode: true } },
        liabilities: {
          include: {
            mainClauseCode: { select: { codeValue: true } },
            subClauseCode: { select: { codeValue: true } },
            rateUoMCode: { select: { codeValue: true } }
          }
        },
        category: { select: { codeValue: true } },
        rateCharts: {
          include: {
            rateBasisCode: { select: { codeValue: true } },
            service: { select: { nameCode: true } },
            subService: { select: { name: true } },
            materialType: { select: { nameCode: true } },
            vehicleType: { select: { vehicleType: true } }
          }
        },
        status: { select: { codeValue: true } }
      }
    };
    let versions=structuredClone(apiPayload.include);
    delete versions.status;
    apiPayload.include = {...apiPayload.include, versions:{include:versions}};
    this.partyService.getContract(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

async addData() {
  this.router.navigate(['/master/party/customer-contract/customer-contract-form'], {
    state: {
      info: {
        master: 'customerContract',
        initialValue: null,
        returnUrl: this.router.url
      }
    }
  });
}

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/party/customer-contract/customer-contract-form'], {
      state: {
        info: {
          master: 'customerContract',
          initialValue: selected,
          returnUrl: this.router.url
        }
      }
    });
  }
  viewData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to view.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/party/customer-contract/customer-contract-form'], {
      state: {
        info: {
          master: 'customerContract',
          initialValue: selected,
          returnUrl: this.router.url,
          viewOnly: true
        }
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
      this.utilityService.openSnackBar('Please select at least one customer contract to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} customer contract(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.partyService.deleteContract(idArray).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Customer contract(s) deleted successfully');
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
