import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// PrimeNG Modules
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { TableModule } from 'primeng/table';
import { ChipModule } from 'primeng/chip';
import { TooltipModule } from 'primeng/tooltip';

interface SearchCriteria {
  brNumber?: string;
  cnNumber?: string;
  customerId?: string;
  serviceType?: string;
  subServiceType?: string;
  brStatus?: string;
  origin?: string;
  destination?: string;
  transportMode?: string;
}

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
    FormsModule,
    CardModule,
    ButtonModule,
    InputTextModule,
    DropdownModule,
    TableModule,
    ChipModule,
    TooltipModule
  ]
})
export class BookingRequestListComponent implements OnInit, OnDestroy {
  
  private destroy$ = new Subject<void>();
  
  // Search and data properties
  searchCriteria: SearchCriteria = {};
  bookingRequests: BookingRequest[] = [];
  loading = false;
  totalRecords = 0;
  pageSize = 25;
  
  // Dropdown options
  customerOptions: any[] = [];
  serviceOptions: any[] = [];
  subServiceOptions: any[] = [];
  statusOptions: any[] = [];
  transportModeOptions: any[] = [];
  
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
    this.initializeOptions();
    this.loadBookingRequests();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeOptions(): void {
    // Initialize dropdown options
    this.customerOptions = [
      { id: '1', name: 'ABC Logistics Ltd', code: 'CUST001' },
      { id: '2', name: 'XYZ Transport Co', code: 'CUST002' },
      { id: '3', name: 'Global Shipping Inc', code: 'CUST003' }
    ];

    this.serviceOptions = [
      { label: 'FTL - Full Truck Load', value: 'FTL' },
      { label: 'PTL - Partial Truck Load', value: 'PTL' },
      { label: 'LTL - Less Than Truck Load', value: 'LTL' },
      { label: 'Express', value: 'Express' }
    ];

    this.subServiceOptions = [
      { label: 'Door to Door', value: 'Door to Door' },
      { label: 'Door to Hub', value: 'Door to Hub' },
      { label: 'Hub to Door', value: 'Hub to Door' },
      { label: 'Hub to Hub', value: 'Hub to Hub' }
    ];

    this.statusOptions = [
      { label: 'Draft', value: 'Draft' },
      { label: 'Confirmed', value: 'Confirmed' },
      { label: 'Cancelled', value: 'Cancelled' },
      { label: 'Planned', value: 'Planned' },
      { label: 'InTransit', value: 'InTransit' },
      { label: 'Failed Delivery', value: 'Failed Delivery' },
      { label: 'Return to Consignor', value: 'Return to Consignor' },
      { label: 'Disposed', value: 'Disposed' },
      { label: 'Delivered', value: 'Delivered' },
      { label: 'Billed', value: 'Billed' }
    ];

    this.transportModeOptions = [
      { label: 'Road', value: 'Road' },
      { label: 'Rail', value: 'Rail' },
      { label: 'Air', value: 'Air' },
      { label: 'Sea', value: 'Sea' }
    ];
  }

  searchBookingRequests(): void {
    this.loading = true;
    // Simulate API call
    setTimeout(() => {
      this.filterData();
      this.loading = false;
    }, 500);
  }

  private filterData(): void {
    let filtered = [...this.mockData];
    
    if (this.searchCriteria.brNumber) {
      filtered = filtered.filter(br => 
        br.brNumber.toLowerCase().includes(this.searchCriteria.brNumber!.toLowerCase())
      );
    }
    
    if (this.searchCriteria.cnNumber) {
      filtered = filtered.filter(br => 
        br.cnNumber?.toLowerCase().includes(this.searchCriteria.cnNumber!.toLowerCase())
      );
    }
    
    if (this.searchCriteria.customerId) {
      filtered = filtered.filter(br => br.id === this.searchCriteria.customerId);
    }
    
    if (this.searchCriteria.serviceType) {
      filtered = filtered.filter(br => br.serviceType === this.searchCriteria.serviceType);
    }
    
    if (this.searchCriteria.subServiceType) {
      filtered = filtered.filter(br => br.subServiceType === this.searchCriteria.subServiceType);
    }
    
    if (this.searchCriteria.brStatus) {
      filtered = filtered.filter(br => br.brStatus === this.searchCriteria.brStatus);
    }
    
    if (this.searchCriteria.origin) {
      filtered = filtered.filter(br => 
        br.origin.toLowerCase().includes(this.searchCriteria.origin!.toLowerCase())
      );
    }
    
    if (this.searchCriteria.destination) {
      filtered = filtered.filter(br => 
        br.destination.toLowerCase().includes(this.searchCriteria.destination!.toLowerCase())
      );
    }
    
    if (this.searchCriteria.transportMode) {
      filtered = filtered.filter(br => br.transportMode === this.searchCriteria.transportMode);
    }
    
    this.bookingRequests = filtered;
    this.totalRecords = filtered.length;
  }

  clearSearch(): void {
    this.searchCriteria = {};
    this.loadBookingRequests();
  }

  loadBookingRequests(): void {
    this.loading = true;
    // Simulate API call
    setTimeout(() => {
      this.bookingRequests = [...this.mockData];
      this.totalRecords = this.mockData.length;
      this.loading = false;
    }, 500);
  }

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
    this.router.navigate(['edit', id]);
  }

  viewStatus(id: string): void {
    this.router.navigate(['status'], { queryParams: { brId: id } });
  }

  navigateToCreate(): void {
    this.router.navigate(['operations/booking-request/create']);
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
