import { TranslationService } from '@/core/i18n/translation.service';
import { Component, OnDestroy, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import type { ColDef } from 'ag-grid-community';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { Subject } from 'rxjs';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { PartyService } from '../party.service';

@Component({
  selector: 'app-trip-advance-master',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './trip-advance-master.component.html',
  styleUrl: './trip-advance-master.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class TripAdvanceMasterComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private partyService = inject(PartyService);
  private roleManagementService = inject(RoleManagementService);
  private commonFunctionService = inject(CommonFunctionService);
  private translationService = inject(TranslationService);
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showSubAdvanceTypeForm = false;
  moduleName = '';
  componentName = '';
  columnDefs: ColDef[] = [
    {
      field: 'subAdvTypes',
      headerName: this.translationService.translate('label.subAdvanceType', 'Sub Advance Type'),
      isNested: true,
      insertAfter: 'description',
      nestedHeaders: [
        {
          field: 'subAdvType',
          headerName: this.translationService.translate('label.subAdvanceType', 'Sub Advance Type')
        },
        {
          field: 'withoutTripAllow',
          headerName: this.translationService.translate('label.withoutTrip', 'Without Trip')
        },
        {
          field: 'advanceGoOn',
          headerName: this.translationService.translate('label.advanceGoOn', 'Advance Go On')
        }
      ]
    } as ColDef
  ];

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

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.partyService.getTripAdvanceMaster(finalPayload);
  };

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
  }

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: this.lastPayload.search } : {}),
      ...(this.lastPayload.sortBy ? { sortBy: this.lastPayload.sortBy } : { sortBy: 'createdAt' }),
      ...(this.lastPayload.sortOrder ? { sortOrder: this.lastPayload.sortOrder } : { sortOrder: 'desc' }),
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra,
      include: {
        subAdvTypes: true,
        advanceType: {select: { codeValue: true }}
      }
    };
  }

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  setToolbarPermissions(): void {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
    this.showSubAdvanceTypeForm = permissions.includes('write');
  }

  getData(payload: any): void {
    this.partyService.getTripAdvanceMaster(this.buildPayload(payload)).subscribe(response => {
      this.rowData = (response?.data?.data || []).map((row: any) => ({
        ...row,
        subAdvTypes: this.mapSubAdvanceTypes(row.subAdvTypes)
      }));
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  addData(): void {
    this.router.navigate(['/master/party/trip-advance-master/trip-advance-form'], {
      queryParams: {
        mode: 'add',
        moduleName: this.moduleName,
        componentName: this.componentName,
        returnUrl: this.router.url
      }
    });
  }

  editData(row: any): void {
    if (!row) {
      this.utilityService.showWarn('Please select a row to edit.');
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonFunctionService.canEditByClientId(selected?.clientId)) {
      this.utilityService.showWarn('You are not allowed to edit this record.');
      return;
    }

    this.router.navigate(['/master/party/trip-advance-master/trip-advance-form'], {
      queryParams: {
        mode: 'edit',
        moduleName: this.moduleName,
        componentName: this.componentName,
        returnUrl: this.router.url
      },
      state: { row: selected }
    });
  }

  viewData(row: any): void {
    if (!row) {
      this.getData(this.lastPayload);
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/party/trip-advance-master/trip-advance-form'], {
      queryParams: {
        mode: 'view',
        moduleName: this.moduleName,
        componentName: this.componentName,
        returnUrl: this.router.url
      },
      state: {
        row: selected,
        viewOnly: true
      }
    });
  }

  confirmDelete(item: string | any | any[]): void {
    const idArray = Array.isArray(item)
      ? item.map((row: any) => row.id || row).filter((id: any) => !!id)
      : typeof item === 'string'
        ? [item]
        : item && typeof item === 'object' && item.id
          ? [item.id]
          : [];

    if (idArray.length === 0) {
      this.utilityService.showWarn('Please select at least one trip advance master to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} trip advance master(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.partyService.deleteTripAdvanceMaster(idArray).subscribe({
          next: () => {
            this.utilityService.showSuccess('Trip advance master(s) deleted successfully.');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            this.utilityService.showError(err?.error?.message || 'Error deleting trip advance master(s).');
          }
        });
      }
    });
  }

  onSubAdvanceType(row: any): void {
    if (!row) {
      this.utilityService.showWarn('Please select a row to edit.');
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/party/trip-advance-master/sub-advance-type-form'], {
      queryParams: {
        moduleName: this.moduleName,
        componentName: this.componentName,
        returnUrl: this.router.url
      },
      state: { row: selected }
    });
  }

  private mapSubAdvanceTypes(subAdvTypes: any[] = []): any[] {
    return subAdvTypes.map((sub) => ({
      subAdvType: sub.subAdvType || '',
      withoutTripAllow: sub.withoutTripAllow
        ? this.translationService.translate('label.yes', 'Yes')
        : this.translationService.translate('label.no', 'No'),
      advanceGoOn: sub.previousTripAdvance
        ? this.translationService.translate('label.previousTrip', 'Previous Trip')
        : this.translationService.translate('label.nextTrip', 'Next Trip')
    }));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}


