import { Component, inject, ViewEncapsulation } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MasterListComponent } from '@/shared/master-list.component';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { ConfigService } from '@/pages/master/config/config.service';
import { BookingService } from '@/pages/booking-request/services/booking.service';
import { TranslationService } from '@/core/i18n/translation.service';

@Component({
  selector: 'app-non-transport-job-planning-list',
  standalone: true,
  imports: [
    CommonModule,
    MasterListComponent,
    ButtonModule,
    TooltipModule
  ],
  templateUrl: './non-transport-job-planning-list.component.html',
  styleUrl: './non-transport-job-planning-list.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class NonTransportJobPlanningListComponent {
  private router = inject(Router);
  private roleManagementService = inject(RoleManagementService);
  private configService = inject(ConfigService);
  private bookingService = inject(BookingService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);


  rowData: any[] = [];
  totalItems = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };

  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showPlanning = false;

  moduleName = '';
  componentName = '';

  columnDefs: any[] = [];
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

  exportFn = (payload: any) => this.configService.getJob(payload);

  constructor(private route: ActivatedRoute) {}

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

  planJob(event: any): void {
    const selectedRows = event?.selectedRows || [];

  }

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  addData(): void {
    const navInfo = {
      master: 'non-transport-job-planning',
      initialValue: {},
      returnUrl: this.router.url
    };

    this.router.navigate(['/operations/non-transport-job-planning/add'], {
      info: navInfo,
      state: { info: navInfo }
    });
  }

  private setToolbarPermissions(): void {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = false
    this.showAdd = false;
    this.showEdit = false;
    this.showDelete = false;
    this.showPlanning = permissions.includes('write');
  }

  private getData(payload: any): void {
    const apiPayload = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {}),
      filters: { jobType: 'NON_TRANSPORT', status:'Due' }
    };

    this.bookingService.getAllBookingExecutionPlan(apiPayload).subscribe((response) => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }
}
