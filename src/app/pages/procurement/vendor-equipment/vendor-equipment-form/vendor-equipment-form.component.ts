import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { CommonModule } from '@angular/common';
import { DatePickerModule } from 'primeng/datepicker';
import { ProcurementService } from '../../procurement.service';
import { CheckboxModule } from 'primeng/checkbox';

@Component({
  selector: 'app-vendor-equipment-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    InputTextModule,
    ButtonModule,
    DropdownModule,
    DatePickerModule,
    CheckboxModule
  ],
  templateUrl: './vendor-equipment-form.component.html',
  styleUrl: './vendor-equipment-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class VendorEquipmentFormComponent implements OnInit {
  private utilityService = new UtilityService();
  editForm!: FormGroup;

  addEditType: 'Save' | 'Update' = 'Save';
  isReadOnly = false;
  isEditMode = false;
  equipmentId: string | null = null;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private procurementService: ProcurementService
  ) { }

  ngOnInit(): void {
    this.initForm();

    const state = window.history.state;
    if (state && state.row && state.row.id) {
      this.isEditMode = true;
      this.equipmentId = state.row.id;
      this.addEditType = 'Update';
      this.getEquipmentDetails(state.row.id);
    } else {
      this.addEditType = 'Save';
    }

    if (state && state.viewOnly) {
      this.isReadOnly = true;
      this.editForm.disable({ emitEvent: false });
    }
  }

  initForm(): void {
    this.editForm = this.fb.group({
      equipmentName: ['', Validators.required],
      equipmentType: ['', Validators.required],
      make: [''],
      model: [''],
      serialNumber: [''],
      purchaseDate: [null],
      amcUpto: [null],
      isActive: [true]
    });
  }

  getEquipmentDetails(id: string): void {
    if (!id) return;

    this.procurementService.detailVendorEquipment(id, {}).subscribe({
      next: (res: any) => {
        const equipmentData = res?.data?.data;
        if (equipmentData) {
          this.patchFormWithData(equipmentData);
        }
      },
      error: (err: any) => {
        this.utilityService.openSnackBar(err?.error?.message);
      }
    });
  }

  patchFormWithData(data: any): void {
    if (!data) return;

    this.editForm.patchValue({
      equipmentName: data.equipmentName || '',
      equipmentType: data.equipmentType || '',
      make: data.make || '',
      model: data.model || '',
      serialNumber: data.serialNumber || '',
      purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : null,
      amcUpto: data.amcUpto ? new Date(data.amcUpto) : null,
      isActive: data.isActive !== undefined ? data.isActive : true
    }, { emitEvent: false });

    this.editForm.updateValueAndValidity();
  }

  cleanPayload(payload: any): any {
    return Object.fromEntries(
      Object.entries(payload).filter(([key, value]) =>
        value !== null && value !== '' && value !== undefined
      )
    );
  }

  onSubmit(): void {
    if (!this.editForm.valid) {
      this.utilityService.openSnackBar('Please fill all required fields');
      return;
    }
    const loginInfoStr = localStorage.getItem('loginInfo');
    const loginInfo = loginInfoStr ? JSON.parse(loginInfoStr) : null;
    const vendorId = loginInfo?.userData?.userVendor?.[0]?.vendorId;

    if (!vendorId) {
      this.utilityService.openSnackBar('Vendor ID not found. Please login again.');
      return;
    }

    const formValue = this.editForm.value;
    const payload = this.cleanPayload({
      ...formValue,
      vendorId: vendorId
    });
    const request$ = this.isEditMode && this.equipmentId
      ? this.procurementService.updateVendorEquipment(this.equipmentId, payload)
      : this.procurementService.addVendorEquipment(payload);

    request$.subscribe({
      next: (response: any) => {
        this.utilityService.openSnackBar(
          response?.message
        );
        this.router.navigate(['/procurement/vendorEquipment']);
      },
      error: (err: any) => {
        const errorMessage = err?.error?.message;
        this.utilityService.openSnackBar(errorMessage);
      }
    });
  }

  onCancel(): void {
    this.router.navigate(['/procurement/vendorEquipment']);
  }

  onReset(): void {
    this.editForm.reset({
      isActive: true
    });
  }
}