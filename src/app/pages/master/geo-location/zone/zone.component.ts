import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from 'src/app/shared/master-list.component';
import { GeoServiceService } from 'src/app/pages/master/geo-location/geo-service.service'
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterService } from '../../master.service';
import { Subject, takeUntil } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';

@Component({
  selector: 'app-zone',
  standalone: true,
  providers: [ConfirmationService,],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './zone.component.html',
  styleUrl: './zone.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ZoneComponent implements OnDestroy {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private geoService = inject(GeoServiceService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);
  private roleManagementService = inject(RoleManagementService);
  private commonfunctionservice = inject(CommonFunctionService)

  private destroy$ = new Subject<void>();
  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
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
    suppressFilterSync: true,
  };

  // theme = themeQuartz.withParams({ accentColor: 'blue' });
  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.geoService.getZone(finalPayload);
  };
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

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      include: {
        geo: {
          include: {
            state: { select: { nameCode: true } },
            city: { select: { name: true } },
            zone: { select: { name: true } },
            suburb: { select: { name: true } },
            region: { select: { name: true } },
            postalCode: { select: { code: true } }
          }
        }
      },
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra
    };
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
    this.geoService.getZone(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });

  }

  async addData() {
    this.router.navigate(['/master/geo-location/zone/zone-form'], {
      info: {
        master: 'zone',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }
  viewData(row: any) {
    if (!row) {
      this.geoService.getZone(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/geo-location/zone/zone-form'], {
      info: {
        master: 'zone',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
      }
    });
  }
  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    // Before navigating, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.openSnackBar('You are not allowed to edit this record.');
      return;
    }
    // Map geo to geoIds for dynamic form multi-select (like userCompany in user)
    let geoIds: string[] = [];
    if (Array.isArray(selected.geo)) {
      // Use correct id field based on geoType
      if (selected.geoType && selected.geo.length > 0) {
        switch (selected.geoType.toLowerCase()) {
          case 'state':
            geoIds = selected.geo.map((g: any) => g.stateId || g.id).filter(Boolean);
            break;
          case 'city':
            geoIds = selected.geo.map((g: any) => g.cityId || g.id).filter(Boolean);
            break;
          case 'country':
            geoIds = selected.geo.map((g: any) => g.countryId || g.id).filter(Boolean);
            break;
          case 'suburb':
            geoIds = selected.geo.map((g: any) => g.suburbId || g.id).filter(Boolean);
            break;
          case 'postalcode':
          case 'postal code':
            geoIds = selected.geo.map((g: any) => g.postalCodeId || g.id).filter(Boolean);
            break;
          case 'subZone':
            geoIds = selected.geo.map((g: any) => g.subZoneId || g.id).filter(Boolean);
            break;
          default:
            geoIds = selected.geo.map((g: any) => g.id).filter(Boolean);
        }
      } else {
        geoIds = selected.geo.map((g: any) => g.id).filter(Boolean);
      }
    }
    const processed = {
      ...selected,
      geo: geoIds
    };

    this.router.navigate(['/master/geo-location/zone/zone-form'], {
      info: {
        master: 'zone',
        initialValue: processed,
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
      this.utilityService.openSnackBar('Please select at least one zone to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} zone(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.geoService.deleteZone(idArray).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Zone(s) deleted successfully.');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            console.error('Delete API error:', err);
            this.utilityService.openSnackBar('Error deleting zone(s).');
          }
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

}
