import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-operations-dashboard',
  templateUrl: './operations-dashboard.component.html',
  styleUrls: ['./operations-dashboard.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    CardModule,
    ButtonModule
  ]
})
export class OperationsDashboardComponent {
  
  operations = [
    {
      title: 'Booking Request',
      description: 'Create and manage logistics booking requests',
      icon: 'pi pi-truck',
      route: '/operations/booking-request',
      color: 'primary'
    }
    // Future operations can be added here
  ];

  constructor(private router: Router) {}

  navigateToOperation(route: string): void {
    this.router.navigate([route]);
  }
}
