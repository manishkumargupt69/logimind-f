
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil, Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import { MasterListComponent } from '@/shared/master-list.component';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import type { ColDef } from 'ag-grid-community';
import { UtilityService } from '@/layout/service/utility.service';
import { ConfigService } from '@/pages/master/config/config.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { BookingService } from '../services/booking.service';
import { ServiceJobsDialogComponent } from '@/shared/components/service-jobs-dialog/service-jobs-dialog.component';
import { MasterDataService } from '../services/master-data.service';


@Component({
  selector: 'app-booking-request-list',
  templateUrl: './booking-request-list.component.html',
  styleUrls: ['./booking-request-list.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    MasterListComponent,
    ButtonModule,
    TooltipModule,
    ConfirmDialogModule,
    ServiceJobsDialogComponent
  ],
  providers: [ConfirmationService],
})
export class BookingRequestListComponent implements OnInit, OnDestroy {
  selectedRow: any = null;
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private config_Service = inject(ConfigService);
  private bookingService = inject(BookingService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showConfirmBr = true;
  showView = false;
  showAddLabel = "Create BR";
  showEditLabel = "Edit BR";
  showDeleteLabel = "Delete BR";
  showViewLabel = "View BR";
  
  // Service Jobs Dialog
  serviceJobsDialogVisible = false;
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
  exportFn = (payload: any) => this.config_Service.getJob(payload);
  constructor(private route: ActivatedRoute ,  private masterDataService: MasterDataService,) { }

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
    this.loadBookingStatus()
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
    const apiPayload = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {}),
    
    };
    this.bookingService.getAllBookings(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['operations/booking-request/create'], {
      info: {
        master: 'BR',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }
loadBookingStatus(){
   const bookingRequestPayload = { filters: { codeType: 'BookingStatus' } };
    this.masterDataService.getQuickCode(bookingRequestPayload).subscribe({
      next: (response: any) => {
        this.bookingStatusOptions = response?.data?.data
      },
      error: (error: any) => {
        this.bookingStatusOptions = [];
      }
    });
}
bookingStatusOptions:any[] = [];
  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    // Before navigating, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;
     // Set default to 'Draft' if not already set
     const confirmed = this.bookingStatusOptions.find((opt:any) => opt.id === selected?.brStatusId);
     if (confirmed ) {
   this.router.navigate(['operations/booking-request/create'], {
      info: {
        master: 'BR',
        initialValue: selected,
        returnUrl: this.router.url
      },
      queryParams: { 
        mode: 'edit', 
        id: selected.id 
      } 
    });
       }else{
          this.utilityService.openSnackBar('Only confirmed BR can be edited.');
       }
  
 
   
  }
  async confirmBr(row: any) {
  if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    // Before calling api, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;
    console.log(selected?.id, 'row');
     this.bookingService.confirmBooking(selected?.id).subscribe(response => {
      if(response && response['status'] === 'success'){
        this.utilityService.openSnackBar('Booking confirmed successfully.');
        this.getData(this.lastPayload);
      }
    }); 
  }

  navigateToServiceJobs(): void {
    this.serviceJobsDialogVisible = true;
  }

  closeServiceJobsDialog(): void {
    this.serviceJobsDialogVisible = false;
  }
  confirmDelete(ids: string | string[]) {
    console.log(ids,'idsssss')
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.openSnackBar('Please select at least one BR to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} Br(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.bookingService.deleteBooking(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('BR(s) deleted successfully.');
          },
          error: (err) => {
            this.utilityService.openSnackBar('Error deleting Br(s).');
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
// export class BookingRequestListComponent implements OnInit, OnDestroy {
  
//   private destroy$ = new Subject<void>();
  
//   // Data properties
//   bookingRequests: BookingRequest[] = [];
//   loading = false;
//   totalRecords = 0;
//   pageSize = 25;
//   page = 1;
//   limit = 10;
//   showAddLabel = "Create BR";
//   showEditLabel = "Edit BR";
//   showDeleteLabel = "Delete BR";
//   showViewLabel = "View BR";
//   // MasterListComponent properties
//   rowData: any[] = [];
//   columnDefs: ColDef[] = [];
//   defaultColDef: ColDef = {};
//   gridOptions: any = {};
//   showActionToolbar = true;
//   showGlobalSearch = true;
//   showExportButtons = true;
//   showPagination = true;
//   showAdd = true;
//   showEdit = true;
//   showDelete = false;
//   showView = true;
//   tableKey = 'booking-request-list';
//   moduleName = 'booking-request';
//   componentName = 'booking-request-list';
  
//   // Mock data for demonstration
//   private mockData: BookingRequest[] = [
//     {
//       id: '1',
//       brNumber: 'BR-2024-001',
//       cnNumber: 'CN-2024-001',
//       customerCode: 'CUST001',
//       customerName: 'ABC Logistics Ltd',
//       serviceType: 'FTL',
//       subServiceType: 'Door to Door',
//       origin: 'Mumbai',
//       destination: 'Delhi',
//       brStatus: 'Confirmed',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-15'),
//       edd: new Date('2024-01-20'),
//       rdd: new Date('2024-01-22')
//     },
//     {
//       id: '2',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '3',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '4',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '5',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '6',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '7',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '8',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '9',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '10',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '11',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '12',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '2',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '2',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '13',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '14',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '2',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//         },
//     {
//       id: '15',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '16',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '17',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '18',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '19',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '20',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '21',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     },
//     {
//       id: '22',
//       brNumber: 'BR-2024-002',
//       customerCode: 'CUST002',
//       customerName: 'XYZ Transport Co',
//       serviceType: 'PTL',
//       subServiceType: 'Hub to Hub',
//       origin: 'Bangalore',
//       destination: 'Chennai',
//       brStatus: 'Draft',
//       transportMode: 'Road',
//       brDate: new Date('2024-01-16'),
//       edd: new Date('2024-01-18'),
//       rdd: new Date('2024-01-19')
//     }
   
//   ];

//   constructor(private router: Router) { }

//   ngOnInit(): void {
//     this.initializeGrid();
//     this.loadBookingRequests();
//   }

//   ngOnDestroy(): void {
//     this.destroy$.next();
//     this.destroy$.complete();
//   }

//   initializeGrid(): void {
//     this.columnDefs = [
//       {
//         field: 'brNumber',
//         headerName: 'BR Number',
//         sortable: true,
//         filter: true,
//         width: 150
//       },
//       {
//         field: 'cnNumber',
//         headerName: 'CN Number',
//         sortable: true,
//         filter: true,
//         width: 150,
//         valueGetter: (params: any) => params.data.cnNumber || '-'
//       },
//       {
//         field: 'customerName',
//         headerName: 'Customer',
//         sortable: true,
//         filter: true,
//         width: 200,
//         cellRenderer: (params: any) => {
//           return `
//             <div style="display: flex; flex-direction: column;">
//               <span style="font-weight: 500;">${params.data.customerName}</span>
//               <small style="color: #666;">${params.data.customerCode}</small>
//             </div>
//           `;
//         }
//       },
//       {
//         field: 'serviceType',
//         headerName: 'Service',
//         sortable: true,
//         filter: true,
//         width: 150,
//         cellRenderer: (params: any) => {
//           return `
//             <div style="display: flex; flex-direction: column;">
//               <span style="font-weight: 500;">${params.data.serviceType}</span>
//               <small style="color: #666;">${params.data.subServiceType}</small>
//             </div>
//           `;
//         }
//       },
//       {
//         field: 'origin',
//         headerName: 'Origin',
//         sortable: true,
//         filter: true,
//         width: 120
//       },
//       {
//         field: 'destination',
//         headerName: 'Destination',
//         sortable: true,
//         filter: true,
//         width: 120
//       },
//       {
//         field: 'brStatus',
//         headerName: 'BR Status',
//         sortable: true,
//         filter: true,
//         width: 130,
//         cellRenderer: (params: any) => {
//           const status = params.data.brStatus;
//           const statusClass = this.getStatusStyleClass(status);
//           return `<span class="status-chip ${statusClass}">${status}</span>`;
//         }
//       },
//       {
//         field: 'transportMode',
//         headerName: 'Transport Mode',
//         sortable: true,
//         filter: true,
//         width: 140
//       },
//       {
//         field: 'brDate',
//         headerName: 'BR Date',
//         sortable: true,
//         filter: true,
//         width: 120,
//         valueFormatter: (params: any) => {
//           return params.value ? new Date(params.value).toLocaleDateString() : '';
//         }
//       }
//     ];

//     this.defaultColDef = {
//       resizable: true,
//       sortable: true,
//       filter: true,
//       flex: 1,
//       minWidth: 100
//     };

//     this.gridOptions = {
//       rowSelection: 'single',
//       suppressRowClickSelection: false,
//       onRowClicked: (event: any) => {
//         this.onRowClicked(event);
//       }
//     };
//   }

//   loadBookingRequests(): void {
//     this.loading = true;
//     // Simulate API call
//     setTimeout(() => {
//       this.bookingRequests = [...this.mockData];
//       this.rowData = this.bookingRequests;
//       this.totalRecords = this.mockData.length;
//       this.loading = false;
//     }, 500);
//   }

//   onRowClicked(event: any): void {
//     console.log('Row clicked:', event.data);
//   }

//   onPayloadChange(payload: any): void {
//     console.log('Payload changed:', payload);
//     // Here you would typically call your API with the payload
//     // For now, we'll just reload the data
//     this.loadBookingRequests();
//   }

//   onAdd(): void {
//     this.navigateToCreate();
//   }

//   onEdit(selectedRow: any): void {
//     if (selectedRow && selectedRow) {
//       this.editBookingRequest(selectedRow?.id);
//     }
//   }

//   onView(): void {
//     // Handle view action
//     console.log('View action triggered');
//   }

//   onDelete(selectedIds: string[]): void {
//     // Handle delete action
//     console.log('Delete action triggered for IDs:', selectedIds);
//   }

//   exportFn = (payload: any): Observable<any> => {
//     // Implement export functionality
//     console.log('Exporting data with payload:', payload);
//     return new Observable();
//   };

//   refreshData(): void {
//     this.loadBookingRequests();
//   }

//   exportData(): void {
//     // Implement export functionality
//     console.log('Exporting data...');
//   }

//   viewBookingRequest(id: string): void {
//     this.router.navigate(['view', id]);
//   }

//   editBookingRequest(id: string): void {
//     this.router.navigate(['operations/booking-request/create'], { 
//       queryParams: { 
//         mode: 'edit', 
//         id: id 
//       } 
//     });
//   }

//   viewStatus(id: string): void {
//     this.router.navigate(['status'], { queryParams: { brId: id } });
//   }

//   navigateToCreate(): void {
//     this.router.navigate(['operations/booking-request/create']);
//   }

//   navigateToServiceJobs(): void {
//     this.router.navigate(['operations/service-jobs']);
//   }

//   canEdit(status: string): boolean {
//     const editableStatuses = ['Draft', 'Confirmed'];
//     return editableStatuses.includes(status);
//   }

//   getStatusStyleClass(status: string): string {
//     const statusClasses: { [key: string]: string } = {
//       'Draft': 'status-draft',
//       'Confirmed': 'status-confirmed',
//       'Cancelled': 'status-cancelled',
//       'Planned': 'status-planned',
//       'InTransit': 'status-intransit',
//       'Failed Delivery': 'status-failed',
//       'Return to Consignor': 'status-return',
//       'Disposed': 'status-disposed',
//       'Delivered': 'status-delivered',
//       'Billed': 'status-billed'
//     };
//     return statusClasses[status] || 'status-default';
//   }
// }
