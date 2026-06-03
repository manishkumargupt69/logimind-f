import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { PartyService } from '../../party.service';

@Component({
  selector: 'app-trip-advance-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, InputTextModule, ButtonModule, UiLabelPipe],
  templateUrl: './trip-advance-form.component.html',
  styleUrl: './trip-advance-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class TripAdvanceFormComponent implements OnInit {
  editForm!: FormGroup;
  addEditType: 'Save' | 'Update' = 'Save';
  isReadOnly = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private partyService: PartyService,
    private utilityService: UtilityService
  ) { }

  ngOnInit(): void {
    this.editForm = this.fb.group({
      advanceType: ['', Validators.required],
      description: ['']
    });

    const state = window.history.state;
    if (state?.row) {
      this.addEditType = 'Update';
      this.partyService.detailTripAdvanceMaster(state.row.id, {}).subscribe((res: any) => {
        const data = res?.data?.data || {};
        this.editForm.patchValue({
          advanceType: data.advanceType || '',
          description: data.description || ''
        });
      });
    }

    if (state?.viewOnly) {
      this.isReadOnly = true;
      this.editForm.disable({ emitEvent: false });
    }
  }

  onSubmit(): void {
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.onUpdateTripAdvance();
  }

  onCancel(): void {
    this.router.navigate(['/master/party/trip-advance-master']);
  }

  onUpdateTripAdvance(): void {
    const id = window?.history?.state?.row?.id;
    const data = {
      advanceType: this.editForm.value.advanceType,
      description: this.editForm.value.description
    };

    if (id) {
      this.partyService.updateTripAdvanceMaster(id, data).subscribe({
        next: (response: any) => {
          this.utilityService.showSuccess(response?.message);
          this.router.navigate(['/master/party/trip-advance-master']);
        },
        error: (err: any) => {
          this.utilityService.showError(err?.message || err?.error?.message);
        }
      });
    } else {
      this.partyService.addTripAdvanceMaster(data).subscribe({
        next: (response: any) => {
          this.utilityService.showSuccess(response?.message);
          this.router.navigate(['/master/party/trip-advance-master']);
        },
        error: (err: any) => {
          this.utilityService.showError(err?.message || err?.error?.message);
        }
      });
    }
  }
}