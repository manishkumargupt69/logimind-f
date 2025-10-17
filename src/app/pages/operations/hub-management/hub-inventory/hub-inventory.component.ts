import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { CalendarModule } from 'primeng/calendar';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';

interface InventoryItem {
  cnNumber: string;
  packages: number;
  ghuNumber: string;
  ghuType: string;
  bayId: string;
  origin: string;
  destination: string;
  consignee: string;
  ageing: number;
  expectedDeliveryDate: string;
}

@Component({
  selector: 'app-hub-inventory',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TableModule,
    CalendarModule,
    ButtonModule,
    InputTextModule
  ],
  templateUrl: './hub-inventory.component.html',
  styleUrls: ['./hub-inventory.component.scss']
})
export class HubInventoryComponent implements OnInit {
  inventorySearchForm!: FormGroup;
  inventoryList: InventoryItem[] = [];
  filteredList: InventoryItem[] = [];

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.inventorySearchForm = this.fb.group({
      location: [''],
      customer: [''],
      consignee: [''],
      ghuType: [''],
      ghuNumber: [''],
      cnNumber: [''],
      packageNumber: [''],
      ageingDays: [''],
      receivedDateFrom: [''],
      receivedDateTo: [''],
      origin: [''],
      destination: [''],
      nextLocation: ['']
    });
    // Static data
    this.inventoryList = [
      {
        cnNumber: 'CN1001',
        packages: 5,
        ghuNumber: 'GHU100',
        ghuType: 'TypeA',
        bayId: 'Bay1',
        origin: 'OriginA',
        destination: 'DestA',
        consignee: 'ConsigneeA',
        ageing: 2,
        expectedDeliveryDate: '2025-10-12'
      },
      {
        cnNumber: 'CN1002',
        packages: 3,
        ghuNumber: 'GHU101',
        ghuType: 'TypeB',
        bayId: 'Bay2',
        origin: 'OriginB',
        destination: 'DestB',
        consignee: 'ConsigneeB',
        ageing: 1,
        expectedDeliveryDate: '2025-10-13'
      }
    ];
    this.filteredList = [...this.inventoryList];
  }

  onSearch() {
    // Simple filter logic for demo
    const form = this.inventorySearchForm.value;
    this.filteredList = this.inventoryList.filter(row => {
      let match = true;
      if (form.cnNumber && !row.cnNumber.includes(form.cnNumber)) match = false;
      if (form.ghuNumber && !row.ghuNumber.includes(form.ghuNumber)) match = false;
      if (form.destination && !row.destination.includes(form.destination)) match = false;
      // Add more filter logic as needed
      return match;
    });
  }
}
