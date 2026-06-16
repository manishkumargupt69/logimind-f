import { Component, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { CommonModule } from '@angular/common';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { FleetService } from '../../fleet.service';
import { TripAdvanceService } from '../tripAdvanceService';

@Component({
  selector: 'app-trip-advance-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, InputTextModule, ButtonModule, DropdownModule],
  templateUrl: './trip-advance-form.component.html',
  styleUrl: './trip-advance-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class TripAdvanceFormComponent implements OnInit {
  private translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private utilityService = new UtilityService();
  editForm!: FormGroup;
  advanceTypeOptions: any[] = [];
  addEditType: 'Save' | 'Update' = 'Save';
  isReadOnly = false;
  endpoints: any = {
    advanceType: 'quick/search-generalCode'
  };

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private tripAdvanceService: TripAdvanceService,
    private commonFunctionService: CommonFunctionService
  ) { }

  ngOnInit(): void {
    this.editForm = this.fb.group({
      advanceTypeId: ['', Validators.required],
      description: ['']
    });

    this.loadAdvanceTypeOptions();

    const state = window.history.state;
    if (state && state.row) {
      this.addEditType = 'Update';
      const payload = {
        include: {
          advanceType: { select: { codeValue: true } }
        }
      };
      this.tripAdvanceService.detailTripAdvance(state.row.id, payload).subscribe((res: any) => {
        const data = res?.data?.data || {};
        this.editForm.patchValue({
          advanceTypeId: data.advanceTypeId || '',
          description: data.description || ''
        });
      });
    } else {
      this.addEditType = 'Save';
    }

    if (state && state.viewOnly) {
      this.isReadOnly = true;
      this.editForm.disable({ emitEvent: false });
    }
  }

  onSubmit(): void {
    if (this.editForm.valid) {
      this.onUpdateTripAdvance();
    }
  }

  onCancel(): void {
    this.router.navigate(['/masterData/fleet/trip-advance-master']);
  }

  onUpdateTripAdvance(): void {
    if (this.editForm.valid) {
      const id = window?.history?.state?.row?.id;
      const data = {
        advanceTypeId: this.editForm.value.advanceTypeId,
        description: this.editForm.value.description
      };
      if (id) {
        this.tripAdvanceService.updateTripAdvance(id, data).subscribe({
          next: (response: any) => {
            this.utilityService.showSuccess(response?.message);
            this.router.navigate(['/masterData/fleet/trip-advance-master']);
          },
          error: (err: any) => {
            this.utilityService.showError(err?.message);
          }
        });
      } else {
        this.tripAdvanceService.addTripAdvance(data).subscribe({
          next: (response: any) => {
            this.utilityService.showSuccess(response?.message);
            this.router.navigate(['/masterData/fleet/trip-advance-master']);
          },
          error: (err: any) => {
            this.utilityService.showError(err?.message);
          }
        });
      }
    }
  }

  loadAdvanceTypeOptions(): void {
    const endpoint = `${environment.baseUrls.api}${this.endpoints.advanceType}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      '',
      'codeValue',
      {
        filters: { codeType: 'TripAdvanceType' },
        select: { id: true, codeType: true, codeValue: true },
        sortBy: 'codeValue',
        sortOrder: 'asc'
      }
    ).subscribe((res: any) => {
      this.advanceTypeOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  onAdvanceTypeDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.advanceType}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      {
        filters: { codeType: 'TripAdvanceType' },
        select: { id: true, codeType: true, codeValue: true },
        sortBy: 'codeValue',
        sortOrder: 'asc'
      }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.advanceTypeOptions = arr.map((item: any) => ({
        value: item.id,
        label: item.codeValue
      }));
    });
  }
}