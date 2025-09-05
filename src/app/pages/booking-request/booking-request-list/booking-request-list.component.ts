import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, takeUntil, Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import { MasterListComponent } from '@/shared/master-list.component';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import type { ColDef } from 'ag-grid-community';

interface BookingRequest {
  id: string;
  brNumber: string;
  cnNumber?: string;
  customerCode: string;
  customerName: string;
  serviceType: string;
  subServiceType: string;
  origin: string;
  destination: string;
  brStatus: string;
  transportMode: string;
  brDate: Date;
  edd: Date;
  rdd: Date;
}

@Component({
  selector: 'app-booking-request-list',
  templateUrl: './booking-request-list.component.html',
  styleUrls: ['./booking-request-list.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    MasterListComponent,
    ButtonModule,
    TooltipModule
  ]
})
export class BookingRequestListComponent implements OnInit, OnDestroy {
  
  private destroy$ = new Subject<void>();
  
  // Data properties
  bookingRequests: BookingRequest[] = [];
  loading = false;
  totalRecords = 0;
  pageSize = 25;
  page = 1;
  limit = 10;
  showAddLabel = "Create BR";
  showEditLabel = "Edit BR";
  showDeleteLabel = "Delete BR";
  showViewLabel = "View BR";
  // MasterListComponent properties
  rowData: any[] = [];
  columnDefs: ColDef[] = [];
  defaultColDef: ColDef = {};
  gridOptions: any = {};
  showActionToolbar = true;
  showGlobalSearch = true;
  showExportButtons = true;
  showPagination = true;
  showAdd = true;
  showEdit = true;
  showDelete = false;
  showView = true;
  tableKey = 'booking-request-list';
  moduleName = 'booking-request';
  componentName = 'booking-request-list';
  
  // Mock data for demonstration
  private mockData: BookingRequest[] = [
    {
      id: '1',
      brNumber: 'BR-2024-001',
      cnNumber: 'CN-2024-001',
      customerCode: 'CUST001',
      customerName: 'ABC Logistics Ltd',
      serviceType: 'FTL',
      subServiceType: 'Door to Door',
      origin: 'Mumbai',
      destination: 'Delhi',
      brStatus: 'Confirmed',
      transportMode: 'Road',
      brDate: new Date('2024-01-15'),
      edd: new Date('2024-01-20'),
      rdd: new Date('2024-01-22')
    },
    {
      id: '2',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '3',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '4',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '5',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '6',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '7',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '8',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '9',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '10',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '11',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '12',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '2',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '2',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '13',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '14',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '2',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
        },
    {
      id: '15',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '16',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '17',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '18',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '19',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '20',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '21',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    },
    {
      id: '22',
      brNumber: 'BR-2024-002',
      customerCode: 'CUST002',
      customerName: 'XYZ Transport Co',
      serviceType: 'PTL',
      subServiceType: 'Hub to Hub',
      origin: 'Bangalore',
      destination: 'Chennai',
      brStatus: 'Draft',
      transportMode: 'Road',
      brDate: new Date('2024-01-16'),
      edd: new Date('2024-01-18'),
      rdd: new Date('2024-01-19')
    }
   
  ];

  constructor(private router: Router) { }

  ngOnInit(): void {
    this.initializeGrid();
    this.loadBookingRequests();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  initializeGrid(): void {
    this.columnDefs = [
      {
        field: 'brNumber',
        headerName: 'BR Number',
        sortable: true,
        filter: true,
        width: 150
      },
      {
        field: 'cnNumber',
        headerName: 'CN Number',
        sortable: true,
        filter: true,
        width: 150,
        valueGetter: (params: any) => params.data.cnNumber || '-'
      },
      {
        field: 'customerName',
        headerName: 'Customer',
        sortable: true,
        filter: true,
        width: 200,
        cellRenderer: (params: any) => {
          return `
            <div style="display: flex; flex-direction: column;">
              <span style="font-weight: 500;">${params.data.customerName}</span>
              <small style="color: #666;">${params.data.customerCode}</small>
            </div>
          `;
        }
      },
      {
        field: 'serviceType',
        headerName: 'Service',
        sortable: true,
        filter: true,
        width: 150,
        cellRenderer: (params: any) => {
          return `
            <div style="display: flex; flex-direction: column;">
              <span style="font-weight: 500;">${params.data.serviceType}</span>
              <small style="color: #666;">${params.data.subServiceType}</small>
            </div>
          `;
        }
      },
      {
        field: 'origin',
        headerName: 'Origin',
        sortable: true,
        filter: true,
        width: 120
      },
      {
        field: 'destination',
        headerName: 'Destination',
        sortable: true,
        filter: true,
        width: 120
      },
      {
        field: 'brStatus',
        headerName: 'BR Status',
        sortable: true,
        filter: true,
        width: 130,
        cellRenderer: (params: any) => {
          const status = params.data.brStatus;
          const statusClass = this.getStatusStyleClass(status);
          return `<span class="status-chip ${statusClass}">${status}</span>`;
        }
      },
      {
        field: 'transportMode',
        headerName: 'Transport Mode',
        sortable: true,
        filter: true,
        width: 140
      },
      {
        field: 'brDate',
        headerName: 'BR Date',
        sortable: true,
        filter: true,
        width: 120,
        valueFormatter: (params: any) => {
          return params.value ? new Date(params.value).toLocaleDateString() : '';
        }
      }
    ];

    this.defaultColDef = {
      resizable: true,
      sortable: true,
      filter: true,
      flex: 1,
      minWidth: 100
    };

    this.gridOptions = {
      rowSelection: 'single',
      suppressRowClickSelection: false,
      onRowClicked: (event: any) => {
        this.onRowClicked(event);
      }
    };
  }

  loadBookingRequests(): void {
    this.loading = true;
    // Simulate API call
    setTimeout(() => {
      this.bookingRequests = [...this.mockData];
      this.rowData = this.bookingRequests;
      this.totalRecords = this.mockData.length;
      this.loading = false;
    }, 500);
  }

  onRowClicked(event: any): void {
    console.log('Row clicked:', event.data);
  }

  onPayloadChange(payload: any): void {
    console.log('Payload changed:', payload);
    // Here you would typically call your API with the payload
    // For now, we'll just reload the data
    this.loadBookingRequests();
  }

  onAdd(): void {
    this.navigateToCreate();
  }

  onEdit(selectedRow: any): void {
    if (selectedRow && selectedRow) {
      this.editBookingRequest(selectedRow?.id);
    }
  }

  onView(): void {
    // Handle view action
    console.log('View action triggered');
  }

  onDelete(selectedIds: string[]): void {
    // Handle delete action
    console.log('Delete action triggered for IDs:', selectedIds);
  }

  exportFn = (payload: any): Observable<any> => {
    // Implement export functionality
    console.log('Exporting data with payload:', payload);
    return new Observable();
  };

  refreshData(): void {
    this.loadBookingRequests();
  }

  exportData(): void {
    // Implement export functionality
    console.log('Exporting data...');
  }

  viewBookingRequest(id: string): void {
    this.router.navigate(['view', id]);
  }

  editBookingRequest(id: string): void {
    this.router.navigate(['operations/booking-request/create'], { 
      queryParams: { 
        mode: 'edit', 
        id: id 
      } 
    });
  }

  viewStatus(id: string): void {
    this.router.navigate(['status'], { queryParams: { brId: id } });
  }

  navigateToCreate(): void {
    this.router.navigate(['operations/booking-request/create']);
  }

  navigateToServiceJobs(): void {
    this.router.navigate(['operations/service-jobs']);
  }

  canEdit(status: string): boolean {
    const editableStatuses = ['Draft', 'Confirmed'];
    return editableStatuses.includes(status);
  }

  getStatusStyleClass(status: string): string {
    const statusClasses: { [key: string]: string } = {
      'Draft': 'status-draft',
      'Confirmed': 'status-confirmed',
      'Cancelled': 'status-cancelled',
      'Planned': 'status-planned',
      'InTransit': 'status-intransit',
      'Failed Delivery': 'status-failed',
      'Return to Consignor': 'status-return',
      'Disposed': 'status-disposed',
      'Delivered': 'status-delivered',
      'Billed': 'status-billed'
    };
    return statusClasses[status] || 'status-default';
  }
}
