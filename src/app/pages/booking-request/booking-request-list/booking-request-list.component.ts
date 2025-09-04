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
  
  // Data properties
  bookingRequests: BookingRequest[] = [];
  loading = false;
  totalRecords = 0;
  pageSize = 25;
  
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
    this.loadBookingRequests();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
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
