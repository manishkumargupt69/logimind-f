
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { TableModule } from 'primeng/table';

@Component({
  selector: 'app-freight-consolidation',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    InputTextModule,
    ButtonModule,
    DropdownModule,
    TableModule
  ],
  templateUrl: './freight-consolidation.component.html',
  styleUrls: ['./freight-consolidation.component.scss']
})
export class FreightConsolidationComponent implements OnInit {
  form!: FormGroup;
  scannedPackages: any[] = [];
  demoPackages = [
    { ghuNumber: 'GHU001', gcNumber: 'GC1001', packageNumber: 'PKG001', origin: 'Origin A', destination: 'Dest B', weight: 10 },
    { ghuNumber: 'GHU002', gcNumber: 'GC1002', packageNumber: 'PKG002', origin: 'Origin B', destination: 'Dest C', weight: 12 },
    { ghuNumber: 'GHU003', gcNumber: 'GC1003', packageNumber: 'PKG003', origin: 'Origin C', destination: 'Dest D', weight: 8 }
  ];

  fcDestinationOptions = [
    { label: 'Delhi Hub', value: 'Delhi Hub' },
    { label: 'Mumbai Hub', value: 'Mumbai Hub' },
    { label: 'Bangalore Hub', value: 'Bangalore Hub' }
  ];
  outputGhuTypeOptions = [
    { label: 'Truck', value: 'Truck' },
    { label: 'Van', value: 'Van' },
    { label: 'Container', value: 'Container' }
  ];

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      fcLocation: [{ value: 'Current Hub', disabled: true }],
      fcNumber: [{ value: 'Auto', disabled: true }],
      fcDate: [{ value: new Date(), disabled: true }],
      fcDestination: [null, Validators.required],
      outputGhuType: [null, Validators.required],
      ghuNumber: [null, Validators.required],
      ghuCapacityWeight: [{ value: '', disabled: true }],
      ghuCapacityVolume: [{ value: '', disabled: true }],
      ghuActualWeight: [{ value: '', disabled: true }],
      scanInput: ['']
    });
  }

  onScan() {
    // Simulate scan logic
    if (this.form.value.scanInput) {
      this.scannedPackages.push({
        ghuNumber: 'GHU001',
        gcNumber: this.form.value.scanInput,
        packageNumber: 'PKG001',
        origin: 'Origin A',
        destination: 'Dest B',
        weight: 10
      });
      this.form.patchValue({ scanInput: '' });
    }
  }

  onSave() {
    // Save logic here
    alert('Freight Consolidation Saved!');
  }
}
