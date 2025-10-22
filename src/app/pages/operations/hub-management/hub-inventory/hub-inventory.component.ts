
// ...existing code...
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { CalendarModule } from 'primeng/calendar';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { CheckboxModule } from 'primeng/checkbox';
import { CardModule } from 'primeng/card';

interface SearchField {
  key: string;
  label: string;
  type: string;
  options?: { label: string; value: any }[];
}

interface InventoryItem {
  id?: string;
  name?: string;
  type?: string;
  location?: string;
  quantity?: number;
  status?: string;
  cnNumber?: string;
  packages?: number;
  ghuNumber?: string;
  ghuType?: string;
  bayId?: string;
  origin?: string;
  destination?: string;
  consignee?: string;
  ageing?: number;
  expectedDeliveryDate?: string;
  [key: string]: any;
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
    InputTextModule,
    DropdownModule,
    CheckboxModule,
    CardModule
  ],
  templateUrl: './hub-inventory.component.html',
  styleUrls: ['./hub-inventory.component.scss']
})
export class HubInventoryComponent implements OnInit {
  inventorySearchForm!: FormGroup;
  inventoryList: InventoryItem[] = [];
  filteredList: InventoryItem[] = [];
  inventory: InventoryItem[] = [];
  searchFields: SearchField[] = [
    { key: 'location', label: 'Location', type: 'dropdown', options: [
      { label: 'My Hub', value: 'my-hub' },
      { label: 'Hub 1', value: 'Hub 1' },
      { label: 'Hub 2', value: 'Hub 2' },
      { label: 'Hub 3', value: 'Hub 3' },
    ] },
    { key: 'customer', label: 'Customer', type: 'dropdown', options: [
      { label: 'All', value: '' },
      { label: 'Customer A', value: 'Customer A' },
      { label: 'Customer B', value: 'Customer B' },
    ] },
    { key: 'consignee', label: 'Consignee', type: 'dropdown', options: [
      { label: 'All', value: '' },
      { label: 'Consignee A', value: 'Consignee A' },
      { label: 'Consignee B', value: 'Consignee B' },
    ] },
    { key: 'ghuType', label: 'GHU Type', type: 'dropdown', options: [
      { label: 'All', value: '' },
      { label: 'TypeA', value: 'TypeA' },
      { label: 'TypeB', value: 'TypeB' },
    ] },
    { key: 'ghuNumber', label: 'GHU#', type: 'text' },
    { key: 'cnNumber', label: 'CN#', type: 'text' },
    { key: 'packageNumber', label: 'Package#', type: 'text' },
    { key: 'ageingDays', label: 'Ageing Days', type: 'text' },
    { key: 'receivedDateFrom', label: 'Received Date From', type: 'date' },
    { key: 'receivedDateTo', label: 'Received Date To', type: 'date' },
    { key: 'origin', label: 'Origin', type: 'text' },
    { key: 'destination', label: 'Destination', type: 'text' },
    { key: 'nextLocation', label: 'Next Location', type: 'text' },
  ];
  search: { [key: string]: any } = {
    location: 'my-hub',
    customer: '',
    consignee: '',
    ghuType: '',
    ghuNumber: '',
    cnNumber: '',
    packageNumber: '',
    ageingDays: '',
    receivedDateFrom: '',
    receivedDateTo: '',
    origin: '',
    destination: '',
    nextLocation: ''
  };

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.inventorySearchForm = this.fb.group({
      location: [''], // Existing field
      customer: [''], // Existing field
      consignee: [''], // Existing field
      ghuType: [''], // Existing field
      ghuNumber: [''], // Existing field
      cnNumber: [''], // Existing field
      packageNumber: [''], // Existing field
      ageingDays: [''], // Existing field
      receivedDateFrom: [''], // Existing field
      receivedDateTo: [''], // Existing field
      origin: [''], // Existing field
      destination: [''], // Existing field
      nextLocation: [''] // Existing field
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
    // Static inventory data
    this.inventory = [
      { id: 'INV001', name: 'Pallet A', type: 'Pallet', location: 'Hub 1', quantity: 20, status: 'Available' },
      { id: 'INV002', name: 'Box B', type: 'Box', location: 'Hub 2', quantity: 50, status: 'In Transit' },
      { id: 'INV003', name: 'Crate C', type: 'Crate', location: 'Hub 1', quantity: 10, status: 'Damaged' },
      { id: 'INV004', name: 'Container D', type: 'Container', location: 'Hub 3', quantity: 5, status: 'Available' },
      { id: 'INV005', name: 'Pallet E', type: 'Pallet', location: 'Hub 2', quantity: 30, status: 'Available' },
    ];
    this.searchFields = [
      { key: 'id', label: 'Inventory ID', type: 'text' },
      { key: 'name', label: 'Name', type: 'text' },
      { key: 'type', label: 'Type', type: 'text' },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'status', label: 'Status', type: 'text' },
    ];
    this.search = {};
  }

  validationErrors: string[] = [];

  onSearch() {
    this.validationErrors = [];
    const form = this.inventorySearchForm.value;
    // Validation: Received Date From <= To
    if (form.receivedDateFrom && form.receivedDateTo) {
      const from = new Date(form.receivedDateFrom);
      const to = new Date(form.receivedDateTo);
      if (from > to) {
        this.validationErrors.push('Received Date From cannot be after Received Date To.');
      }
    }
    // Validation: Ageing Days positive integer
    if (form.ageingDays && (!/^[0-9]+$/.test(form.ageingDays) || +form.ageingDays < 0)) {
      this.validationErrors.push('Ageing Days must be a positive number.');
    }
    // Add more validations as needed
    if (this.validationErrors.length > 0) return;
    // Simple filter logic for demo
    this.filteredList = this.inventoryList.filter(row => {
      let match = true;
      if (form.cnNumber && !(row.cnNumber ?? '').includes(form.cnNumber)) match = false;
      if (form.ghuNumber && !(row.ghuNumber ?? '').includes(form.ghuNumber)) match = false;
      if (form.destination && !(row.destination ?? '').includes(form.destination)) match = false;
      // Add more filter logic as needed
      return match;
    });
  }

  get filteredInventory(): InventoryItem[] {
    return this.inventory.filter(item => {
      return this.searchFields.every(field => {
        const value = this.search[field.key]?.toLowerCase() || '';
        return !value || (item[field.key] + '').toLowerCase().includes(value);
      });
    });
  }

  addSearchField(key: string, label: string, type: string = 'text') {
    if (!this.searchFields.find(f => f.key === key)) {
      this.searchFields.push({ key, label, type });
    }
  }

  // View all packages in a CN# (open modal/dialog)
  viewPackages(row: InventoryItem): void {
    // TODO: Open modal with package details for row
    alert('View packages for CN#: ' + row.cnNumber);
  }

  // Mark consignment as damaged (open dialog/form)
  markDamage(row: InventoryItem): void {
    // TODO: Open dialog to mark as damaged
    alert('Mark as damaged: ' + row.cnNumber);
  }
}
